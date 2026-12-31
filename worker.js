
import { buildPushPayload } from '@block65/webcrypto-web-push';

const SUPABASE_URL = 'https://xiyhkomfeqebpxyqqmgw.supabase.co';

async function supabaseRequest(env, path, options = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
}

async function sendPush(env, userId, title, body) {
  const response = await supabaseRequest(
    env,
    `push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&select=endpoint,p256dh,auth`
  );

  if (!response.ok) throw new Error('Impossible de lire les abonnements.');

  const subscriptions = await response.json();

  const vapid = {
    subject: env.VAPID_SUBJECT,
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY
  };

  await Promise.allSettled(subscriptions.map(async sub => {
    const subscription = {
      endpoint: sub.endpoint,
      expirationTime: null,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth
      }
    };

    const payload = await buildPushPayload({
      data: {
        title,
        body,
        url: '/'
      },
      options: { ttl: 86400 }
    }, subscription, vapid);

    const result = await fetch(sub.endpoint, payload);

    if (result.status === 404 || result.status === 410) {
      await supabaseRequest(
        env,
        `push_subscriptions?endpoint=eq.${encodeURIComponent(sub.endpoint)}`,
        { method: 'DELETE' }
      );
    }
  }));
}

async function handlePush(request, env) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY ||
      !env.VAPID_PUBLIC_KEY ||
      !env.VAPID_PRIVATE_KEY ||
      !env.VAPID_SUBJECT) {
    return Response.json({ error: 'Configuration incomplète.' }, { status: 500 });
  }

  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');

  if (!token) {
    return Response.json({ error: 'Connexion requise.' }, { status: 401 });
  }

  const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${token}`
    }
  });

  if (!authResponse.ok) {
    return Response.json({ error: 'Session invalide.' }, { status: 401 });
  }

  const currentUser = await authResponse.json();
  const { type, id } = await request.json();

  if (!id || !['message', 'comment'].includes(type)) {
    return Response.json({ error: 'Demande invalide.' }, { status: 400 });
  }

  let recipientId;
  let title;
  let body;

  if (type === 'message') {
    const result = await supabaseRequest(
      env,
      `author_messages?id=eq.${encodeURIComponent(id)}&select=sender_id,recipient_id,subject,kind`
    );

    const rows = await result.json();
    const message = rows[0];

    if (!message || message.sender_id !== currentUser.id) {
      return Response.json({ error: 'Message non autorisé.' }, { status: 403 });
    }

    recipientId = message.recipient_id;
    title = 'Nouveau message sur ZYVORA';
    body = message.kind === 'sponsorship'
      ? 'Tu as reçu une proposition de sponsoring.'
      : 'Tu as reçu un nouveau message.';
  }

  if (type === 'comment') {
    const result = await supabaseRequest(
      env,
      `book_comments?id=eq.${encodeURIComponent(id)}&select=user_id,book_id`
    );

    const rows = await result.json();
    const comment = rows[0];

    if (!comment || comment.user_id !== currentUser.id) {
      return Response.json({ error: 'Commentaire non autorisé.' }, { status: 403 });
    }

    const bookResult = await supabaseRequest(
      env,
      `books?id=eq.${encodeURIComponent(comment.book_id)}&select=author_id,title`
    );

    const books = await bookResult.json();
    const book = books[0];

    if (!book || book.author_id === currentUser.id) {
      return Response.json({ status: 'ignored' });
    }

    recipientId = book.author_id;
    title = 'Nouveau commentaire sur ZYVORA';
    body = `Quelqu’un a commenté ton histoire « ${book.title} ».`;
  }

  if (recipientId && recipientId !== currentUser.id) {
    await sendPush(env, recipientId, title, body);
  }

  return Response.json({ status: 'ok' });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return Response.json({ status: 'ok', app: 'ZYVORA' });
    }

    if (url.pathname === '/api/push/public-key') {
      if (!env.VAPID_PUBLIC_KEY) {
        return Response.json(
          { error: 'Clé publique non configurée' },
          { status: 500 }
        );
      }

      return Response.json(
        { publicKey: env.VAPID_PUBLIC_KEY },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (url.pathname === '/api/push/notify' && request.method === 'POST') {
      try {
        return await handlePush(request, env);
      } catch (error) {
        return Response.json(
          { error: error.message || 'Erreur d’envoi.' },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
