
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return Response.json({
        status: 'ok',
        app: 'ZYVORA'
      });
    }

    if (url.pathname === '/api/push/public-key') {
      if (!env.VAPID_PUBLIC_KEY) {
        return Response.json(
          { error: 'Clé publique non configurée' },
          { status: 500 }
        );
      }

      return Response.json({
        publicKey: env.VAPID_PUBLIC_KEY
      }, {
        headers: {
          'Cache-Control': 'no-store'
        }
      });
    }

    return env.ASSETS.fetch(request);
  }
};
