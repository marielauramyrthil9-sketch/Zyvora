import React, { useEffect, useMemo, useState } from 'react';
import { supabase, configured } from './supabase';
import {
  BookOpen, Compass, Library, PenLine, Search, User, LogOut,
  Plus, Heart, ArrowLeft, Save, Send, Menu, X, Sparkles,
  BookMarked, ChevronRight, Bookmark, Trash2, Edit3,
  CheckCircle2, Clock, BookPlus, Mail, HelpCircle, ShieldCheck,
  Handshake, Reply, Camera
} from 'lucide-react';

const genres = ['Romance','Dark Romance','Thriller','Mystère','Action','Fantastique','Science-fiction','BL','LGBTQ+','Aventure','Horreur','Drame','Jeunesse'];

const demoBooks = [
  { id:'demo-1', title:'Les promesses de minuit', author_name:'Équipe ZYVORA', genre:'Romance', description:'Une rencontre inattendue bouleverse deux destins.', cover_url:'', published:true },
  { id:'demo-2', title:'Le royaume des cendres', author_name:'Équipe ZYVORA', genre:'Fantastique', description:'Dans un royaume oublié, une héritière découvre un pouvoir interdit.', cover_url:'', published:true },
  { id:'demo-3', title:'Derrière les silences', author_name:'Équipe ZYVORA', genre:'Mystère', description:'Chaque secret a un prix. Chaque indice rapproche du danger.', cover_url:'', published:true }
];

export default function App(){
  const [session,setSession]=useState(null);
  const [authReady,setAuthReady]=useState(!configured);
  const [page,setPage]=useState(configured?'auth':'home');
  const [books,setBooks]=useState(demoBooks);
  const [myBooks,setMyBooks]=useState([]);
  const [selected,setSelected]=useState(null);
  const [chapters,setChapters]=useState([]);
  const [library,setLibrary]=useState([]);
  const [progress,setProgress]=useState({});
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [loading,setLoading]=useState(false);
  const [authMode,setAuthMode]=useState('login');
  const [mobileNav,setMobileNav]=useState(false);
  const [studioTab,setStudioTab]=useState('all');
  const [profileTab,setProfileTab]=useState('about');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [avatarLoading,setAvatarLoading]=useState(false);
  const [coverFile,setCoverFile]=useState(null);
  const [coverPreview,setCoverPreview]=useState('');
  const [bookForm,setBookForm]=useState({title:'',description:'',genre:'Romance',cover_url:''});
  const [chapterForm,setChapterForm]=useState({id:null,title:'',content:'',chapter_number:1});
  const [activeChapter,setActiveChapter]=useState(null);
  const [messages,setMessages]=useState([]);
  const [likes,setLikes]=useState([]);
  const [comments,setComments]=useState([]);
  const [commentText,setCommentText]=useState('');
  const [compose,setCompose]=useState({recipient_id:'',book_id:null,kind:'message',subject:'',body:''});
  const [messageFilter,setMessageFilter]=useState('received');

  const configuredBackend=configured;
  const user=session?.user;

  const say=(message)=>{
    setNotice(message);
    window.clearTimeout(window.__zyvoraNotice);
    window.__zyvoraNotice=window.setTimeout(()=>setNotice(''),4500);
  };

  async function loadBooks(){
    if(!configuredBackend){setBooks(demoBooks);return;}
    const {data,error}=await supabase.from('books').select('*').eq('published',true).order('updated_at',{ascending:false});
    if(error){say(error.message);return;}
    setBooks(data||[]);
  }

  async function loadMyBooks(){
    if(!user||!configuredBackend)return;
    const {data,error}=await supabase.from('books').select('*').eq('author_id',user.id).order('updated_at',{ascending:false});
    if(error){say(error.message);return;}
    setMyBooks(data||[]);
  }

  async function loadLibrary(){
    if(!user||!configuredBackend)return;
    const [{data:items,error},{data:reads}] = await Promise.all([
      supabase.from('library').select('book_id').eq('user_id',user.id),
      supabase.from('reading_progress').select('book_id,last_chapter_number').eq('user_id',user.id)
    ]);
    if(error){say(error.message);return;}
    setLibrary((items||[]).map(x=>x.book_id));
    const map={};
    (reads||[]).forEach(x=>map[x.book_id]=x.last_chapter_number||1);
    setProgress(map);
  }

  async function loadMessages(){
    if(!user||!configuredBackend){setMessages([]);return;}
    const {data,error}=await supabase.from('author_messages').select('*')
      .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order('created_at',{ascending:false});
    if(error){say(`Messages : ${error.message}`);return;}
    setMessages(data||[]);
  }

  useEffect(()=>{
    if(!configuredBackend){
      setAuthReady(true);
      return;
    }

    let alive=true;

    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,current)=>{
      if(!alive)return;
      setSession(current);
      setPage(current?'home':'auth');
      setAuthReady(true);
    });

    supabase.auth.getSession().then(({data})=>{
      if(!alive)return;
      const current=data?.session||null;
      setSession(current);
      setPage(current?'home':'auth');
      setAuthReady(true);
    }).catch(()=>{
      if(alive){
        setSession(null);
        setPage('auth');
        setAuthReady(true);
      }
    });

    return ()=>{
      alive=false;
      subscription.unsubscribe();
    };
  },[]);

  useEffect(()=>{loadBooks();},[session]);

  useEffect(()=>{
    if(user){loadMyBooks();loadLibrary();loadMessages();}
    else{
      setMyBooks([]);
      setLibrary([]);
      setProgress({});
      setMessages([]);
    }
  },[user]);

  // Notifications des messages reçus
  useEffect(()=>{
    if(!user||!configuredBackend)return;

    const channel=supabase.channel(`zyvora-messages-${user.id}`)
      .on('postgres_changes',{
        event:'INSERT',
        schema:'public',
        table:'author_messages',
        filter:`recipient_id=eq.${user.id}`
      },(payload)=>{
        const incoming=payload.new;
        setMessages(old=>[incoming,...old.filter(m=>m.id!==incoming.id)]);
        say(incoming.kind==='sponsorship'
          ?'Tu as reçu une nouvelle proposition de sponsoring.'
          :'Tu as reçu un nouveau message.');
      })
      .subscribe();

    return ()=>{supabase.removeChannel(channel);};
  },[user,configuredBackend]);

  // Notifications des nouveaux commentaires
  useEffect(()=>{
    if(!user||!configuredBackend)return;

    const channel=supabase.channel(`zyvora-comments-${user.id}`)
      .on('postgres_changes',{
        event:'INSERT',
        schema:'public',
        table:'book_comments'
      },async(payload)=>{
        const incoming=payload.new;
        if(incoming.user_id===user.id)return;

        const {data:book}=await supabase.from('books')
          .select('author_id,title')
          .eq('id',incoming.book_id)
          .maybeSingle();

        if(book?.author_id===user.id){
          say(`Nouveau commentaire sur « ${book.title} ».`);
        }

        if(selected?.id===incoming.book_id){
          const {data}=await supabase.from('book_comments')
            .select('*, profiles(display_name,avatar_url)')
            .eq('id',incoming.id)
            .maybeSingle();

          if(data){
            setComments(old=>old.some(c=>c.id===data.id)?old:[data,...old]);
          }
        }
      })
      .subscribe();

    return ()=>{supabase.removeChannel(channel);};
  },[user,configuredBackend,selected?.id]);

  // Conversion de la clé publique VAPID
  function decodeVapidKey(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
  }

  // Activation des notifications push sur cet appareil
  async function enablePushNotifications() {
    if (!user || !configuredBackend) {
      say('Connecte-toi pour activer les notifications.');
      return;
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      say('Navigateur incompatible avec les notifications push.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        say('Autorise les notifications dans ton navigateur.');
        return;
      }

      const response = await fetch('/api/push/public-key', {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error('Clé publique inaccessible.');
      }

      const { publicKey } = await response.json();

      if (!publicKey) {
        throw new Error('Clé publique manquante.');
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(publicKey)
        });
      }

      const keys = subscription.toJSON().keys;

      if (!keys?.p256dh || !keys?.auth) {
        throw new Error('Impossible de récupérer les clés de notification.');
      }

      const { p256dh, auth } = keys;

      const { error } = await supabase.from('push_subscriptions').upsert({
        user_id: user.id,
        endpoint: subscription.endpoint,
        p256dh,
        auth
      }, { onConflict: 'endpoint' });

      if (error) throw error;

      say('Notifications activées sur cet appareil.');
    } catch (error) {
      console.error(error);
      say(error.message || 'Échec de l’activation des notifications.');
    }
  }

  // Connexion et création de compte
  async function authenticate(event){
    event.preventDefault();

    if(!configuredBackend){
      say('Connecte Supabase pour activer les comptes.');
      return;
    }

    setLoading(true);

    const result=authMode==='signup'
      ?await supabase.auth.signUp({email,password,options:{data:{display_name:displayName}}})
      :await supabase.auth.signInWithPassword({email,password});

    setLoading(false);

    if(result.error)say(result.error.message);
    else say(authMode==='signup'?'Compte créé. Vérifie ton e-mail si la confirmation est activée.':'Connexion réussie.');
  }

  // Ajouter ou changer la photo de profil
  async function uploadAvatar(event){
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file)return;

    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
      say('Choisis une image JPG, PNG ou WebP.');
      return;
    }

    if(file.size>5*1024*1024){
      say('La photo doit faire 5 Mo maximum.');
      return;
    }

    if(!user||!configuredBackend){
      say('Connecte-toi pour ajouter une photo.');
      return;
    }

    setAvatarLoading(true);

    const extension=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
    const path=`${user.id}/avatar.${extension}`;

    const {error}=await supabase.storage.from('profile-photos').upload(path,file,{
      upsert:true,
      contentType:file.type,
      cacheControl:'3600'
    });

    if(error){
      setAvatarLoading(false);
      say(`Photo non envoyée : ${error.message}`);
      return;
    }

    const {data}=supabase.storage.from('profile-photos').getPublicUrl(path);
    const avatarUrl=`${data.publicUrl}?t=${Date.now()}`;

    const {error:updateError}=await supabase.auth.updateUser({
      data:{avatar_url:avatarUrl}
    });

    setAvatarLoading(false);

    if(updateError){
      say(updateError.message);
      return;
    }

    setSession(current=>current?{
      ...current,
      user:{
        ...current.user,
        user_metadata:{
          ...current.user.user_metadata,
          avatar_url:avatarUrl
        }
      }
    }:current);

    say('Photo de profil mise à jour !');
  }

  // Supprimer la photo de profil
  async function removeAvatar(){
    if(!user)return;

    setAvatarLoading(true);

    const {error}=await supabase.auth.updateUser({
      data:{avatar_url:null}
    });

    setAvatarLoading(false);

    if(error){
      say(error.message);
      return;
    }

    setSession(current=>current?{
      ...current,
      user:{
        ...current.user,
        user_metadata:{
          ...current.user.user_metadata,
          avatar_url:null
        }
      }
    }:current);

    say('Photo de profil supprimée.');
  }

  async function logout(){
    await supabase.auth.signOut();
    setSession(null);
    setPage('auth');
  }

  async function openBook(book){
    if(configuredBackend&&!user){
      setPage('auth');
      say('Connecte-toi pour découvrir les histoires.');
      return;
    }

    setSelected(book);
    setPage('reader');
    setActiveChapter(null);
    setChapters([]);
    setLikes([]);
    setComments([]);
    setCommentText('');

    if(configuredBackend&&!String(book.id).startsWith('demo-')){
      const [chapterResult,likeResult,commentResult]=await Promise.all([
        supabase.from('chapters').select('*').eq('book_id',book.id).order('chapter_number'),
        supabase.from('book_likes').select('id,user_id').eq('book_id',book.id),
        supabase.from('book_comments').select('*, profiles(display_name,avatar_url)').eq('book_id',book.id).order('created_at',{ascending:false})
      ]);

      if(chapterResult.error)say(chapterResult.error.message);
      else setChapters(chapterResult.data||[]);

      if(likeResult.error)say(likeResult.error.message);
      else setLikes(likeResult.data||[]);

      if(commentResult.error)say(commentResult.error.message);
      else setComments(commentResult.data||[]);
    }
  }

  async function toggleLike(){
    if(!user){
      say('Connecte-toi pour aimer une histoire.');
      setPage('auth');
      return;
    }

    if(!selected||String(selected.id).startsWith('demo-'))return;

    const existing=likes.find(l=>l.user_id===user.id);

    if(existing){
      const {error}=await supabase.from('book_likes').delete().eq('id',existing.id);
      if(error)say(error.message);
      else setLikes(old=>old.filter(l=>l.id!==existing.id));
    }else{
      const {data,error}=await supabase.from('book_likes')
        .insert({book_id:selected.id,user_id:user.id})
        .select('id,user_id').single();

      if(error)say(error.message);
      else setLikes(old=>old.some(l=>l.id===data.id)?old:[...old,data]);
    }
  }

  async function postComment(event){
    event.preventDefault();

    if(!user){
      say('Connecte-toi pour commenter.');
      setPage('auth');
      return;
    }

    if(!selected||String(selected.id).startsWith('demo-'))return;

    const body=commentText.trim();
    if(!body)return;

    const {data,error}=await supabase.from('book_comments')
      .insert({book_id:selected.id,user_id:user.id,body})
      .select('*, profiles(display_name,avatar_url)').single();

    if(error){
      say(`Commentaire impossible : ${error.message}`);
      return;
    }

    setComments(old=>old.some(c=>c.id===data.id)?old:[data,...old]);
    setCommentText('');
    say('Commentaire publié !');
  }

  async function deleteComment(comment){
    if(!user||comment.user_id!==user.id)return;

    const {error}=await supabase.from('book_comments').delete().eq('id',comment.id);

    if(error)say(error.message);
    else{
      setComments(old=>old.filter(c=>c.id!==comment.id));
      say('Commentaire supprimé.');
    }
  }

  async function saveProgress(bookId,chapterNumber){
    if(!user||!configuredBackend||String(bookId).startsWith('demo-'))return;
    const {error}=await supabase.from('reading_progress').upsert(
      {user_id:user.id,book_id:bookId,last_chapter_number:chapterNumber},
      {onConflict:'user_id,book_id'}
    );
    if(error)say(error.message);
    else setProgress(old=>({...old,[bookId]:chapterNumber}));
  }

  async function readChapter(chapter){
    setActiveChapter(chapter);
    if(selected)await saveProgress(selected.id,chapter.chapter_number);
  }

  async function toggleLibrary(book){
    if(!user){say('Connecte-toi pour gérer ta bibliothèque.');setPage('auth');return;}
    if(!configuredBackend||String(book.id).startsWith('demo-')){
      say('Cette fonction sera disponible pour les histoires publiées sur ZYVORA.');
      return;
    }
    const exists=library.includes(book.id);
    const result=exists
      ?await supabase.from('library').delete().eq('book_id',book.id).eq('user_id',user.id)
      :await supabase.from('library').insert({book_id:book.id,user_id:user.id});
    if(result.error)say(result.error.message);
    else{
      setLibrary(old=>exists?old.filter(id=>id!==book.id):[...old,book.id]);
      say(exists?'Histoire retirée de ta bibliothèque.':'Histoire ajoutée à ta bibliothèque.');
    }
  }
    async function createBook(event){
    event.preventDefault();
    if(!user){say('Connecte-toi pour écrire.');setPage('auth');return;}
    if(!configuredBackend){say('Configure Supabase pour sauvegarder un livre.');return;}
    setLoading(true);
    let coverUrl=bookForm.cover_url||null;

    if(coverFile){
      const extension=coverFile.name.split('.').pop()?.toLowerCase()||'jpg';
      const path=`${user.id}/${crypto.randomUUID()}.${extension}`;
      const {error}=await supabase.storage.from('book-covers').upload(path,coverFile,{upsert:false,contentType:coverFile.type});
      if(error){setLoading(false);say(`Couverture non envoyée : ${error.message}`);return;}
      coverUrl=supabase.storage.from('book-covers').getPublicUrl(path).data.publicUrl;
    }

    const {data,error}=await supabase.from('books').insert({
      author_id:user.id,title:bookForm.title,description:bookForm.description,
      genre:bookForm.genre,cover_url:coverUrl,published:false
    }).select().single();

    setLoading(false);
    if(error){say(error.message);return;}

    setMyBooks(old=>[data,...old]);
    setSelected(data);
    setChapters([]);
    setChapterForm({id:null,title:'Chapitre 1',content:'',chapter_number:1});
    setBookForm({title:'',description:'',genre:'Romance',cover_url:''});
    setCoverFile(null);
    setCoverPreview('');
    setPage('editor');
    say('Brouillon créé. Tu peux commencer ton chapitre 1.');
  }

  async function openWriter(book){
    setSelected(book);
    setActiveChapter(null);
    setPage('editor');
    const {data,error}=await supabase.from('chapters').select('*').eq('book_id',book.id).order('chapter_number');
    if(error){say(error.message);return;}
    setChapters(data||[]);
    const firstUnwritten=(data||[]).length+1;

    if((data||[]).length){
      setChapterForm({id:null,title:`Chapitre ${firstUnwritten}`,content:'',chapter_number:firstUnwritten});
      say(`Ton manuscrit est retrouvé. ${data.length} chapitre(s) enregistré(s).`);
    }else{
      setChapterForm({id:null,title:'Chapitre 1',content:'',chapter_number:1});
    }
  }

  function editChapter(chapter){
    setChapterForm({id:chapter.id,title:chapter.title,content:chapter.content,chapter_number:chapter.chapter_number});
    window.scrollTo?.({top:0,behavior:'smooth'});
  }

  async function saveChapter(event){
    event.preventDefault();
    if(!selected||!user||!configuredBackend){say('Connexion et configuration Supabase nécessaires.');return;}
    const payload={book_id:selected.id,title:chapterForm.title,content:chapterForm.content,chapter_number:Number(chapterForm.chapter_number)};
    const result=chapterForm.id
      ?await supabase.from('chapters').update(payload).eq('id',chapterForm.id).select().single()
      :await supabase.from('chapters').insert(payload).select().single();

    if(result.error){say(result.error.message);return;}

    setChapters(old=>[...old.filter(c=>c.id!==result.data.id),result.data].sort((a,b)=>a.chapter_number-b.chapter_number));
    setChapterForm({...chapterForm,id:result.data.id});
    say('Chapitre sauvegardé. Tu peux revenir plus tard : il restera dans ce livre.');
  }

  function newChapter(){
    const next=(chapters.reduce((n,c)=>Math.max(n,Number(c.chapter_number)||0),0))+1;
    setChapterForm({id:null,title:`Chapitre ${next}`,content:'',chapter_number:next});
    window.scrollTo?.({top:0,behavior:'smooth'});
  }

  async function publishBook(){
    if(!selected||!configuredBackend||!user)return;
    const {error}=await supabase.from('books').update({published:true}).eq('id',selected.id).eq('author_id',user.id);
    if(error)say(error.message);
    else{
      setMyBooks(old=>old.map(b=>b.id===selected.id?{...b,published:true}:b));
      setSelected(old=>old?{...old,published:true}:old);
      say('Histoire publiée !');
      await loadBooks();
    }
  }

  async function unpublishBook(book){
    const ok=window.confirm('Remettre cette histoire en brouillon ? Elle ne sera plus visible dans Découvrir.');
    if(!ok)return;
    const {error}=await supabase.from('books').update({published:false}).eq('id',book.id).eq('author_id',user.id);
    if(error)say(error.message);
    else{
      setMyBooks(old=>old.map(b=>b.id===book.id?{...b,published:false}:b));
      await loadBooks();
      say('Histoire remise en brouillon.');
    }
  }

  async function deleteBook(book){
    const ok=window.confirm(`Supprimer définitivement « ${book.title} » et tous ses chapitres ? Cette action est irréversible.`);
    if(!ok)return;
    const id=book.id;
    const steps=[
      await supabase.from('chapters').delete().eq('book_id',id),
      await supabase.from('library').delete().eq('book_id',id),
      await supabase.from('reading_progress').delete().eq('book_id',id)
    ];
    const failed=steps.find(x=>x.error);
    if(failed){say(`Suppression interrompue : ${failed.error.message}`);return;}
    const {error}=await supabase.from('books').delete().eq('id',id).eq('author_id',user.id);
    if(error){say(error.message);return;}
    setMyBooks(old=>old.filter(b=>b.id!==id));
    setBooks(old=>old.filter(b=>b.id!==id));
    if(selected?.id===id){setSelected(null);setPage('studio');}
    say('Histoire supprimée.');
  }

  function openContact(book,kind='message'){
    if(!user){say('Connecte-toi pour contacter cet auteur.');setPage('auth');return;}
    if(!book?.author_id){say('Le profil de cet auteur n’est pas encore disponible pour la messagerie.');return;}
    if(book.author_id===user.id){say('Tu ne peux pas t’envoyer un message à toi-même.');return;}
    setCompose({recipient_id:book.author_id,book_id:book.id,kind,subject:kind==='sponsorship'?'Proposition de partenariat':'',body:''});
    setPage('compose');
  }

  async function sendMessage(event){
    event.preventDefault();
    if(!user||!configuredBackend){say('Connecte-toi pour envoyer un message.');return;}
    if(!compose.recipient_id){say('Destinataire introuvable.');return;}
    setLoading(true);
    const {error}=await supabase.from('author_messages').insert({
      sender_id:user.id,recipient_id:compose.recipient_id,book_id:compose.book_id||null,
      kind:compose.kind,subject:compose.subject.trim(),body:compose.body.trim()
    });
    setLoading(false);
    if(error){say(`Envoi impossible : ${error.message}`);return;}
    setCompose({recipient_id:'',book_id:null,kind:'message',subject:'',body:''});
    await loadMessages();
    setPage('messages');
    say('Ton message a été envoyé.');
  }

  async function markRead(message){
    if(!user||message.recipient_id!==user.id||message.read_at)return;
    const now=new Date().toISOString();
    const {error}=await supabase.from('author_messages').update({read_at:now}).eq('id',message.id);
    if(!error)setMessages(old=>old.map(m=>m.id===message.id?{...m,read_at:now}:m));
  }

  function replyTo(message){
    const recipient=message.sender_id===user?.id?message.recipient_id:message.sender_id;
    setCompose({recipient_id:recipient,book_id:message.book_id,kind:'message',subject:`Re: ${message.subject||'Message ZYVORA'}`,body:''});
    setPage('compose');
  }

  const visibleBooks=useMemo(()=>books.filter(b=>`${b.title} ${b.author_name||''} ${b.genre}`.toLowerCase().includes(query.toLowerCase())),[books,query]);
  const libraryBooks=books.filter(b=>library.includes(b.id));
  const filteredMine=myBooks.filter(b=>studioTab==='all'?true:studioTab==='drafts'?!b.published:b.published);
  const featured=books[0]||demoBooks[0];
  const unreadCount=messages.filter(m=>m.recipient_id===user?.id&&!m.read_at).length;
  const visibleMessages=messages.filter(m=>
  messageFilter==='received'
    ?m.recipient_id===user?.id
    :m.sender_id===user?.id
);
  const sentCount=messages.filter(m=>m.sender_id===user?.id).length;
  const publishedCount=myBooks.filter(b=>b.published).length;
  const nav=[['home','Accueil',BookOpen],['discover','Découvrir',Compass],['library','Bibliothèque',Library],['studio','Écrire',PenLine],['profile','Profil',User]];

  function go(next){
    if(configuredBackend&&!user&&next!=='auth'){
      setPage('auth');
      setMobileNav(false);
      return;
    }
    setPage(next);
    setMobileNav(false);
    window.scrollTo?.({top:0,behavior:'smooth'});
  }

  if(configuredBackend&&!authReady){
    return <div className="app"><main><section className="auth-wrap"><div className="auth-card"><span className="eyebrow">ZYVORA</span><h1>Ouverture de ton univers…</h1><p className="muted">Vérification de ta connexion.</p></div></section></main></div>;
  }

  return <div className="app">
    <header className="topbar">
      <button className="brand" onClick={()=>go('home')} aria-label="Accueil ZYVORA">
        <span className="brand-mark">Z</span>
        <span className="brand-word">ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span>
      </button>
      <div className="desktop-nav">
        {nav.map(([id,label,Icon])=><button key={id} className={page===id?'nav active':'nav'} onClick={()=>go(id)}><Icon size={17}/>{label}</button>)}
      </div>
      <div className="top-actions">
        {user&&<button className="icon-btn message-icon" onClick={()=>go('messages')} title="Messages"><Mail size={18}/>{unreadCount>0&&<span className="message-count">{unreadCount}</span>}</button>}
        {user?<button className="icon-btn" onClick={logout} title="Déconnexion"><LogOut size={18}/></button>:<button className="login-btn" onClick={()=>go('auth')}>Connexion</button>}
        <button className="icon-btn mobile-menu" onClick={()=>setMobileNav(!mobileNav)} aria-label="Ouvrir le menu">{mobileNav?<X/>:<Menu/>}</button>
      </div>
    </header>

    {mobileNav&&<div className="mobile-panel">
      {nav.map(([id,label,Icon])=><button key={id} onClick={()=>go(id)}><Icon size={18}/>{label}</button>)}
      {user&&<button onClick={()=>go('messages')}><Mail size={18}/>Messages {unreadCount?`(${unreadCount})`:''}</button>}
      <button onClick={()=>go('help')}><HelpCircle size={18}/>Centre d’aide</button>
      <button onClick={()=>go('policies')}><ShieldCheck size={18}/>Règles et politiques</button>
    </div>}

    <main>
      {notice&&<div className="toast">{notice}</div>}
      {!configuredBackend&&<div className="setup-banner"><Sparkles size={17}/> Mode aperçu : connecte Supabase pour sauvegarder tes histoires.</div>}

      {page==='home'&&<>
        <section className="welcome-line">
          <span className="eyebrow">UN ESPACE POUR LES HISTOIRES QUI RESTENT</span>
          <h1>Entre dans ton prochain <em>univers.</em></h1>
          <p>Lis, découvre et écris des histoires qui te ressemblent.</p>
        </section>

        <section className="featured-panel">
          <div className="featured-copy">
            <span className="eyebrow"><Sparkles size={13}/> SÉLECTION ZYVORA</span>
            <span className="featured-kicker">À LA UNE</span>
            <h2>{featured.title}</h2>
            <p className="featured-description">{featured.description}</p>
            <div className="featured-meta"><span>{featured.genre}</span><span>Par {featured.author_name||'Auteur'}</span></div>
            <div className="featured-actions">
              <button className="primary" onClick={()=>openBook(featured)}>Lire l'histoire <ChevronRight size={17}/></button>
              <button className="round-action" onClick={()=>toggleLibrary(featured)} aria-label="Ajouter à la bibliothèque"><Bookmark size={18}/></button>
            </div>
          </div>
          <button className="featured-cover" onClick={()=>openBook(featured)}>
            {featured.cover_url?<img src={featured.cover_url} alt="Couverture"/>:<div className="cover-placeholder"><span>✦</span><BookOpen size={48}/><b>{featured.title}</b><small>ZYVORA EDITIONS</small></div>}
          </button>
        </section>

        <section className="home-section">
          <div className="section-heading"><div><span className="eyebrow">À DÉCOUVRIR</span><h2>Des histoires pour toi</h2></div><button className="text-link" onClick={()=>go('discover')}>Tout voir <ChevronRight size={16}/></button></div>
          <div className="book-row">{visibleBooks.slice(0,8).map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>
        </section>

        {user&&myBooks.length>0&&<section className="home-section">
          <div className="section-heading"><div><span className="eyebrow">REPRENDRE TON TRAVAIL</span><h2>Mes histoires</h2></div><button className="text-link" onClick={()=>go('studio')}>Voir tout</button></div>
          <div className="book-row">{myBooks.slice(0,5).map(b=><BookCard key={b.id} book={b} onOpen={()=>openWriter(b)}/>)}</div>
        </section>}

        <section className="home-section category-section">
          <div className="section-heading"><div><span className="eyebrow">CHOISIS TON AMBIANCE</span><h2>Explorer les genres</h2></div></div>
          <div className="genre-chips">{genres.map(g=><button key={g} onClick={()=>{setQuery(g);go('discover');}}>{g}<ChevronRight size={14}/></button>)}</div>
        </section>

        <section className="author-callout">
          <div><span className="eyebrow">TON HISTOIRE A SA PLACE ICI</span><h2>Le prochain univers pourrait être le tien.</h2><p>Crée ton histoire, façonne tes personnages et partage ton imagination.</p></div>
          <button className="secondary" onClick={()=>go('studio')}>Ouvrir mon espace d'écriture <PenLine size={17}/></button>
        </section>
      </>}
            {page==='discover'&&<section className="section page-section">
        <span className="eyebrow">TROUVE TON PROCHAIN COUP DE CŒUR</span>
        <h1>Découvrir</h1>
        <div className="searchbar"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un livre, un auteur, un genre..."/>{query&&<button onClick={()=>setQuery('')}><X/></button>}</div>
        <div className="genres compact">{genres.map(g=><button key={g} className={query===g?'chosen':''} onClick={()=>setQuery(query===g?'':g)}>{g}</button>)}</div>
        <div className="book-grid">{visibleBooks.map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>
        {!visibleBooks.length&&<p className="empty">Aucun livre ne correspond à cette recherche.</p>}
      </section>}

      {page==='library'&&<section className="section page-section">
        <span className="eyebrow">TES LECTURES</span>
        <h1>Ma bibliothèque</h1>
        <p className="muted">Tes histoires enregistrées et tes lectures en cours.</p>
        {!user?<Empty message="Connecte-toi pour retrouver tes livres favoris." action="Se connecter" onClick={()=>go('auth')}/>:<>
          {libraryBooks.length?<div className="book-grid">{libraryBooks.map(b=><div className="library-card" key={b.id}><BookCard book={b} onOpen={openBook}/><div className="library-actions"><button className="secondary" onClick={()=>openBook(b)}><BookOpen size={15}/> Lire</button><button className="text-link" onClick={()=>toggleLibrary(b)}>Retirer</button></div></div>)}</div>:<Empty message="Ta bibliothèque est vide. Découvre une histoire et ajoute-la ici." action="Découvrir" onClick={()=>go('discover')}/>}
        </>}
      </section>}

      {page==='studio'&&<section className="section page-section">
        <span className="eyebrow">TON ESPACE CRÉATIF</span>
        <h1>Mes histoires</h1>
        <p className="muted">Retrouve tes brouillons, continue tes chapitres ou publie ton manuscrit.</p>
        {!user?<Empty message="Connecte-toi pour écrire et retrouver tes histoires." action="Se connecter" onClick={()=>go('auth')}/>:<>
          <div className="studio-toolbar">
            <div className="studio-tabs">
              <button className={studioTab==='all'?'chosen':''} onClick={()=>setStudioTab('all')}>Toutes ({myBooks.length})</button>
              <button className={studioTab==='drafts'?'chosen':''} onClick={()=>setStudioTab('drafts')}>Brouillons ({myBooks.filter(b=>!b.published).length})</button>
              <button className={studioTab==='published'?'chosen':''} onClick={()=>setStudioTab('published')}>Publiées ({publishedCount})</button>
            </div>
            <button className="primary" onClick={()=>{setSelected(null);setPage('newbook');}}><Plus size={17}/> Nouvelle histoire</button>
          </div>
          {filteredMine.length?<div className="my-stories">{filteredMine.map(b=><article className="my-story" key={b.id}>
            <div className="my-story-cover">{b.cover_url?<img src={b.cover_url} alt=""/>:<BookOpen size={28}/>}</div>
            <div className="my-story-info">
              <span className="eyebrow">{b.published?'PUBLIÉE':'BROUILLON'} · {b.genre}</span>
              <h3>{b.title}</h3><p>{b.description}</p>
              <div className="my-story-actions">
                <button className="primary" onClick={()=>openWriter(b)}><Edit3 size={15}/> Continuer à écrire</button>
                {b.published?<button className="secondary" onClick={()=>unpublishBook(b)}>Remettre en brouillon</button>:null}
                <button className="danger-link" onClick={()=>deleteBook(b)}><Trash2 size={15}/> Supprimer</button>
              </div>
            </div>
          </article>)}</div>:<Empty message="Tu n'as pas encore créé d'histoire dans cet espace." action="Créer ma première histoire" onClick={()=>setPage('newbook')}/>}
        </>}
      </section>}

      {page==='newbook'&&<section className="section page-section">
        <button className="back" onClick={()=>go('studio')}><ArrowLeft size={17}/> Mes histoires</button>
        <span className="eyebrow">NOUVEAU MANUSCRIT</span>
        <h1>Créer une histoire</h1>
        <form className="panel form-grid" onSubmit={createBook}>
          <h3><Plus size={19}/> Les informations du livre</h3>
          <label>Titre<input required maxLength="120" value={bookForm.title} onChange={e=>setBookForm({...bookForm,title:e.target.value})} placeholder="Le titre de ton histoire"/></label>
          <label>Genre<select value={bookForm.genre} onChange={e=>setBookForm({...bookForm,genre:e.target.value})}>{genres.map(g=><option key={g}>{g}</option>)}</select></label>
          <label className="full">Description<textarea required rows="3" value={bookForm.description} onChange={e=>setBookForm({...bookForm,description:e.target.value})} placeholder="Présente ton histoire en quelques lignes."/></label>
          <label className="full">Couverture du livre<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
            const f=e.target.files?.[0]||null;
            if(!f)return;
            if(!['image/jpeg','image/png','image/webp'].includes(f.type)){say('Choisis une image JPG, PNG ou WebP.');return;}
            if(f.size>5*1024*1024){say('La couverture doit faire 5 Mo maximum.');return;}
            setCoverFile(f);
            setCoverPreview(URL.createObjectURL(f));
          }}/><small className="tiny">JPG, PNG ou WebP · 5 Mo maximum.</small></label>
          {coverPreview&&<img className="cover-preview" src={coverPreview} alt="Aperçu couverture"/>}
          <button className="primary full" disabled={loading}>{loading?'Création...':'Créer le brouillon et écrire'} <PenLine size={17}/></button>
        </form>
      </section>}

      {page==='editor'&&selected&&<section className="section page-section">
        <button className="back" onClick={()=>go('studio')}><ArrowLeft size={17}/> Mes histoires</button>
        <span className="eyebrow">MON MANUSCRIT</span>
        <h1>{selected.title}</h1>
        <div className="editor-layout">
          <aside className="chapter-sidebar">
            <h3>Chapitres ({chapters.length})</h3>
            {chapters.map(c=><button key={c.id} className={chapterForm.id===c.id?'chapter-selected':''} onClick={()=>editChapter(c)}>Chapitre {c.chapter_number}<small>{c.title}</small></button>)}
            <button className="secondary full" onClick={newChapter}><BookPlus size={16}/> Ajouter un chapitre</button>
          </aside>
          <form className="panel form-grid editor-form" onSubmit={saveChapter}>
            <div className="editor-heading"><div><span className="eyebrow">ÉDITION DU MANUSCRIT</span><h3>{chapterForm.id?'Modifier le chapitre':'Nouveau chapitre'}</h3></div><span className="save-hint"><Clock size={14}/> Enregistre régulièrement</span></div>
            <label>Titre du chapitre<input required value={chapterForm.title} onChange={e=>setChapterForm({...chapterForm,title:e.target.value})}/></label>
            <label>Numéro<input type="number" min="1" value={chapterForm.chapter_number} onChange={e=>setChapterForm({...chapterForm,chapter_number:e.target.value})}/></label>
            <label className="full">Ton texte<textarea className="writing-area" required rows="20" value={chapterForm.content} onChange={e=>setChapterForm({...chapterForm,content:e.target.value})} placeholder="Écris ici. Ton chapitre sera conservé quand tu appuieras sur Enregistrer."/></label>
            <div className="editor-buttons">
              <button className="primary" type="submit"><Save size={17}/> Enregistrer le chapitre</button>
              <button className="secondary" type="button" onClick={newChapter}><Plus size={17}/> Nouveau chapitre</button>
              {selected.published?<button className="secondary" type="button" onClick={()=>unpublishBook(selected)}>Remettre en brouillon</button>:<button className="secondary" type="button" onClick={publishBook}><Send size={17}/> Publier l'histoire</button>}
            </div>
          </form>
        </div>
      </section>}

      {page==='reader'&&selected&&<section className="section page-section">
        <button className="back" onClick={()=>go('discover')}><ArrowLeft size={17}/> Retour</button>
        <div className="reader-head">
          <div className="cover large">{selected.cover_url?<img src={selected.cover_url} alt="Couverture"/>:<BookOpen size={55}/>}</div>
          <div>
            <span className="eyebrow">{selected.genre}</span>
            <h1>{selected.title}</h1>
            <p className="muted">Par {selected.author_name||'Auteur'}</p>
            <p>{selected.description}</p>
            <button className="secondary" onClick={()=>toggleLibrary(selected)}><Heart size={17}/>{library.includes(selected.id)?'Dans ma bibliothèque':'Ajouter à ma bibliothèque'}</button>
            <div className="reader-contact-actions">
              <button className="secondary" onClick={()=>openContact(selected,'message')}><Mail size={16}/> Contacter l’auteur</button>
              <button className="secondary" onClick={()=>openContact(selected,'sponsorship')}><Handshake size={16}/> Proposer un sponsoring</button>
            </div>
          </div>
        </div>

        <div className="interaction-panel panel">
          <button className="secondary" onClick={toggleLike}>
            <Heart size={18} fill={likes.some(l=>l.user_id===user?.id)?'currentColor':'none'}/>
            J’aime · {likes.length}
          </button>

          <h2>Commentaires ({comments.length})</h2>

          <form className="comment-form" onSubmit={postComment}>
            <textarea
              rows="3"
              maxLength="2000"
              value={commentText}
              onChange={e=>setCommentText(e.target.value)}
              placeholder="Écris ton commentaire..."
              required
            />
            <button className="primary" type="submit">
              <Send size={16}/> Publier le commentaire
            </button>
          </form>

          <div className="comment-list">
            {comments.map(comment=><article className="comment-card" key={comment.id}>
              <div className="comment-author">
                <div className="comment-avatar">
                  {comment.profiles?.avatar_url
                    ? <img src={comment.profiles.avatar_url} alt="Photo de profil"/>
                    : <User size={17}/>}
                </div>
                <div className="comment-author-info">
                  <strong>{comment.profiles?.display_name||'Lecteur'}</strong>
                  <small>{new Date(comment.created_at).toLocaleString('fr-FR')}</small>
                </div>
              </div>
              <p>{comment.body}</p>
              {user?.id===comment.user_id&&<button className="danger-link" onClick={()=>deleteComment(comment)}><Trash2 size={14}/> Supprimer</button>}
            </article>)}
            {!comments.length&&<p className="empty">Aucun commentaire pour le moment. Sois le premier à commenter !</p>}
          </div>
        </div>

        <div className="reader-content">
          {activeChapter?<>
            <button className="back" onClick={()=>setActiveChapter(null)}><ArrowLeft size={17}/> Tous les chapitres</button>
            <span className="eyebrow">CHAPITRE {activeChapter.chapter_number}</span>
            <h2>{activeChapter.title}</h2>
            <article className="chapter-text">{activeChapter.content}</article>
            <button className="primary" onClick={()=>{
              const next=chapters.find(c=>c.chapter_number>activeChapter.chapter_number);
              if(next)readChapter(next);
              else say('Tu es à jour : aucun autre chapitre pour le moment.');
            }}>Chapitre suivant <ChevronRight size={17}/></button>
          </>:<>
            <h2>Chapitres</h2>
            {chapters.length?chapters.map(c=><button className="chapter-row" key={c.id} onClick={()=>readChapter(c)}>
              <span>Chapitre {c.chapter_number} · {c.title}</span>
              {progress[selected.id]===c.chapter_number?<CheckCircle2 size={17}/>:<BookOpen size={17}/>}
            </button>):<p className="empty">Aucun chapitre disponible pour le moment.</p>}
          </>}
        </div>
      </section>}

      {page==='compose'&&<section className="section page-section">
        <button className="back" onClick={()=>go('messages')}><ArrowLeft size={17}/> Messages</button>
        <span className="eyebrow">BOÎTE DE MESSAGERIE ZYVORA</span>
        <h1>{compose.kind==='sponsorship'?'Proposition de sponsoring':'Nouveau message'}</h1>
        <form className="panel form-grid" onSubmit={sendMessage}>
          <p className="muted full">Ton message sera envoyé directement dans la boîte de réception du destinataire.</p>
          <label className="full">Objet<input value={compose.subject} maxLength="160" onChange={e=>setCompose({...compose,subject:e.target.value})} placeholder="Objet du message"/></label>
          <label className="full">Message<textarea required minLength="1" maxLength="5000" rows="9" value={compose.body} onChange={e=>setCompose({...compose,body:e.target.value})} placeholder="Écris ton message ici..."/></label>
          <button className="primary full" disabled={loading}><Send size={17}/>{loading?'Envoi...':'Envoyer le message'}</button>
        </form>
      </section>}

      {page==='messages'&&<section className="section page-section">
        <span className="eyebrow">ÉCHANGES PRIVÉS</span>
        <h1>Messages</h1>
        {!user?<Empty message="Connecte-toi pour accéder à tes messages." action="Se connecter" onClick={()=>go('auth')}/>:<>
          <div className="studio-tabs message-tabs">
            <button className={messageFilter==='received'?'chosen':''} onClick={()=>setMessageFilter('received')}>Reçus ({messages.filter(m=>m.recipient_id===user.id).length})</button>
            <button className={messageFilter==='sent'?'chosen':''} onClick={()=>setMessageFilter('sent')}>Envoyés ({sentCount})</button>
            <button className="secondary" onClick={loadMessages}>Actualiser</button>
          </div>
          {visibleMessages.length?<div className="message-list">{visibleMessages.map(m=><article className="message-card" key={m.id} onClick={()=>markRead(m)}>
            <div className="message-top"><span className="eyebrow">{m.kind==='sponsorship'?'PROPOSITION DE SPONSORING':'MESSAGE'}</span><small>{new Date(m.created_at).toLocaleString('fr-FR')}</small></div>
            <h3>{m.subject||'(Sans objet)'}</h3>
            <p>{m.body}</p>
            <small>{m.sender_id===user.id?'Envoyé par toi':'Reçu dans ta boîte'}</small>
            <div className="message-actions">
              <button className="secondary" onClick={(e)=>{e.stopPropagation();replyTo(m);}}><Reply size={15}/> Répondre</button>
              {m.recipient_id===user.id&&!m.read_at&&<span className="unread-label">Non lu</span>}
            </div>
          </article>)}</div>:<Empty message={messageFilter==='received'?'Tu n’as pas encore reçu de message.':'Tu n’as pas encore envoyé de message.'} action="Retour à l’accueil" onClick={()=>go('home')}/>}
        </>}
      </section>}

      {page==='help'&&<section className="section page-section">
        <span className="eyebrow">ASSISTANCE ZYVORA</span>
        <h1>Centre d’aide</h1>
        <p className="muted">Quelques repères pour utiliser la plateforme.</p>
        <div className="help-grid">
          <div className="panel"><h3><BookOpen size={19}/> Lire une histoire</h3><p>Ouvre Découvrir, choisis une histoire puis sélectionne un chapitre. Ajoute-la à ta bibliothèque pour la retrouver plus facilement.</p></div>
          <div className="panel"><h3><PenLine size={19}/> Écrire et continuer</h3><p>Dans Écrire, crée une histoire. Pour reprendre un manuscrit, ouvre-le avec « Continuer à écrire ». Enregistre chaque chapitre dans le même livre.</p></div>
          <div className="panel"><h3><Mail size={19}/> Messages privés</h3><p>Depuis une histoire, utilise « Contacter l’auteur ». Les réponses et les messages reçus se trouvent dans Messages.</p></div>
          <div className="panel"><h3><Handshake size={19}/> Sponsoring</h3><p>Une personne intéressée par un partenariat peut envoyer une proposition à l’auteur depuis la page de son histoire. Les conditions doivent être discutées clairement entre les parties.</p></div>
          <div className="panel"><h3><Trash2 size={19}/> Supprimer une histoire</h3><p>Dans Écrire, retrouve ton histoire puis appuie sur « Supprimer ». La suppression du livre et de ses chapitres est définitive.</p></div>
          <div className="panel"><h3><HelpCircle size={19}/> Besoin d’aide ?</h3><p>Le centre d’aide de ZYVORA sera enrichi au fur et à mesure du développement. Ne partage jamais ton mot de passe avec quelqu’un.</p></div>
        </div>
      </section>}

      {page==='policies'&&<section className="section page-section">
        <span className="eyebrow">COMMUNAUTÉ ET CONFIANCE</span>
        <h1>Règles et politiques</h1>
        <div className="panel policy-content">
          <p className="muted">Version initiale des règles de la communauté ZYVORA. Elles seront précisées avant l’ouverture publique complète.</p>
          <h3>1. Respect de la communauté</h3><p>Les insultes ciblées, le harcèlement, les menaces, la discrimination et la divulgation d’informations privées sans autorisation ne sont pas acceptés.</p>
          <h3>2. Droits d’auteur</h3><p>Publie uniquement des textes, images et couvertures que tu as créés ou que tu as le droit d’utiliser. Ne copie pas le travail d’un autre auteur en prétendant qu’il est tien.</p>
          <h3>3. Contenus et sécurité</h3><p>Présente honnêtement le genre et la nature de ton histoire. Les contenus sensibles doivent être signalés clairement. N’utilise pas ZYVORA pour publier des contenus illégaux ou menacer quelqu’un.</p>
          <h3>4. Messages et sponsoring</h3><p>Les messages doivent rester respectueux. Les propositions de partenariat doivent être honnêtes et préciser les attentes. Ne partage jamais tes mots de passe, codes de connexion ou informations bancaires dans une conversation.</p>
          <h3>5. Modération</h3><p>ZYVORA se réserve le droit d’examiner les signalements et de limiter les contenus ou comptes qui enfreignent les règles, selon les moyens disponibles.</p>
          <h3>6. Évolution des règles</h3><p>Ces règles constituent une première base et pourront être mises à jour. L’utilisation de la plateforme implique le respect des règles en vigueur.</p>
        </div>
      </section>}

      {page==='auth'&&<section className="auth-wrap">
        <div className="auth-card">
          <span className="eyebrow">BIENVENUE DANS TON UNIVERS</span>
          <h1>{authMode==='login'?'Ravi de te revoir.':'Rejoins ZYVORA.'}</h1>
          <p className="muted">{authMode==='login'?'Connecte-toi pour retrouver tes histoires.':'Crée ton compte lecteur et auteur.'}</p>
          <form onSubmit={authenticate}>
            {authMode==='signup'&&<label>Nom affiché<input required value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Ton nom ou pseudo"/></label>}
            <label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.com"/></label>
            <label>Mot de passe<input type="password" required minLength="8" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label>
            <button className="primary full" disabled={loading}>{loading?'Patiente...':authMode==='login'?'Se connecter':'Créer mon compte'}</button>
          </form>
          <button className="text-link switch-auth" onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'Pas encore de compte ? Inscris-toi':'Déjà membre ? Connecte-toi'}</button>
        </div>
      </section>}

      {page==='profile'&&<section className="section page-section profile-page">
        {!user?<Empty message="Connecte-toi pour accéder à ton profil." action="Se connecter" onClick={()=>go('auth')}/>:<>
          <div style={{
            position:'relative',
            overflow:'hidden',
            borderRadius:'22px',
            padding:'28px 20px 24px',
            marginBottom:'20px',
            background:'linear-gradient(135deg,#211025 0%,#39213f 55%,#6a3448 100%)',
            border:'1px solid rgba(209,173,112,.35)',
            color:'#fff8ef',
            textAlign:'center'
          }}>
            <div style={{
              position:'absolute',
              width:'190px',
              height:'190px',
              borderRadius:'50%',
              background:'rgba(209,173,112,.10)',
              top:'-95px',
              right:'-55px'
            }}/>
            <div style={{
              position:'absolute',
              width:'140px',
              height:'140px',
              borderRadius:'50%',
              border:'1px solid rgba(240,211,155,.18)',
              bottom:'-85px',
              left:'-45px'
            }}/>
            <span style={{
              position:'relative',
              display:'inline-block',
              color:'#f0d39b',
              fontSize:'11px',
              letterSpacing:'3px',
              marginBottom:'16px'
            }}>MON UNIVERS ZYVORA</span>

            <div style={{
              position:'relative',
              width:'104px',
              height:'104px',
              margin:'0 auto 14px',
              borderRadius:'50%',
              padding:'4px',
              background:'linear-gradient(135deg,#f0d39b,#a77b42)',
              boxShadow:'0 8px 28px rgba(0,0,0,.3)'
            }}>
              <div style={{
                width:'100%',
                height:'100%',
                borderRadius:'50%',
                overflow:'hidden',
                background:'#f4ecdf',
                color:'#39213f',
                display:'flex',
                alignItems:'center',
                justifyContent:'center'
              }}>
                {user.user_metadata?.avatar_url
                  ?<img src={user.user_metadata.avatar_url} alt="Photo de profil" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  :<User size={42}/>}
              </div>
            </div>

            <h1 style={{
              position:'relative',
              margin:'0 0 5px',
              fontFamily:'Georgia,serif',
              fontSize:'27px',
              color:'#fff8ef'
            }}>{user.user_metadata?.display_name||'Membre ZYVORA'}</h1>
            <p style={{
              position:'relative',
              margin:'0',
              color:'#d9ccdc',
              fontSize:'13px',
              overflowWrap:'anywhere'
            }}>{user.email}</p>

            <div style={{
              position:'relative',
              display:'flex',
              justifyContent:'center',
              flexWrap:'wrap',
              gap:'9px',
              marginTop:'22px'
            }}>
              <label className="secondary avatar-upload" style={{
                display:'inline-flex',
                alignItems:'center',
                gap:'7px',
                cursor:'pointer',
                borderColor:'rgba(240,211,155,.5)',
                color:'#fff8ef',
                background:'rgba(255,255,255,.08)'
              }}>
                <Camera size={16}/>
                {avatarLoading?'Enregistrement...':'Modifier ma photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={uploadAvatar}
                  disabled={avatarLoading}
                  style={{display:'none'}}
                />
              </label>
              {user.user_metadata?.avatar_url&&
                <button className="secondary" onClick={removeAvatar} disabled={avatarLoading} style={{
                  borderColor:'rgba(240,211,155,.35)',
                  color:'#fff8ef',
                  background:'rgba(255,255,255,.06)'
                }}>Supprimer la photo</button>}
            </div>
            <small style={{position:'relative',display:'block',marginTop:'9px',color:'#d9ccdc',fontSize:'11px'}}>JPG, PNG ou WebP · 5 Mo maximum.</small>
          </div>

          <div style={{
            display:'grid',
            gridTemplateColumns:'repeat(3,minmax(0,1fr))',
            gap:'10px',
            marginBottom:'22px'
          }}>
            {[
              {number:myBooks.length,label:'Histoires',icon:BookOpen},
              {number:publishedCount,label:'Publiées',icon:BookMarked},
              {number:library.length,label:'Bibliothèque',icon:Library}
            ].map((item,index)=>{
              const Icon=item.icon;
              return <div key={item.label} style={{
                minWidth:0,
                padding:'16px 7px',
                textAlign:'center',
                borderRadius:'15px',
                background:'var(--plum-dark,#1b0d1b)',
                border:'1px solid rgba(209,173,112,.25)'
              }}>
                <Icon size={19} style={{color:'var(--gold,#d1ad70)',marginBottom:'7px'}}/>
                <strong style={{display:'block',fontSize:'22px',color:'var(--cream,#fff8ef)'}}>{item.number}</strong>
                <span style={{fontSize:'11px',color:'var(--cream-muted,#d9ccdc)'}}>{item.label}</span>
              </div>;
            })}
          </div>

          <div style={{
            display:'flex',
            gap:'8px',
            padding:'5px',
            marginBottom:'17px',
            borderRadius:'13px',
            background:'var(--plum-dark,#1b0d1b)',
            border:'1px solid rgba(209,173,112,.2)'
          }}>
            <button onClick={()=>setProfileTab('about')} style={{
              flex:1,
              border:0,
              borderRadius:'9px',
              padding:'12px 8px',
              background:profileTab==='about'?'var(--plum-light,#39213f)':'transparent',
              color:profileTab==='about'?'var(--gold-light,#f0d39b)':'var(--cream-muted,#d9ccdc)',
              fontWeight:600,
              cursor:'pointer'
            }}>À propos</button>
            <button onClick={()=>setProfileTab('messages')} style={{
              flex:1,
              border:0,
              borderRadius:'9px',
              padding:'12px 8px',
              background:profileTab==='messages'?'var(--plum-light,#39213f)':'transparent',
              color:profileTab==='messages'?'var(--gold-light,#f0d39b)':'var(--cream-muted,#d9ccdc)',
              fontWeight:600,
              cursor:'pointer'
            }}>Messages {unreadCount>0?`(${unreadCount})`:''}</button>
          </div>

          {profileTab==='about'&&<>
            <div className="panel" style={{marginBottom:'15px'}}>
              <span className="eyebrow">BIENVENUE CHEZ TOI</span>
              <h2 style={{marginTop:'8px'}}>Ton espace, tes histoires.</h2>
              <p className="muted">Retrouve ici tes créations, tes lectures et les outils pour faire vivre ton univers littéraire.</p>
              <div style={{display:'flex',flexWrap:'wrap',gap:'9px',marginTop:'16px'}}>
                <button className="primary" onClick={()=>go('studio')}><PenLine size={16}/> Mes histoires</button>
                <button className="secondary" onClick={()=>go('library')}><Library size={16}/> Ma bibliothèque</button>
              </div>
            </div>

            <div className="panel" style={{marginBottom:'15px'}}>
              <div className="section-heading" style={{marginBottom:'12px'}}>
                <div><span className="eyebrow">MES CRÉATIONS</span><h3>Mes histoires récentes</h3></div>
                <button className="text-link" onClick={()=>go('studio')}>Tout voir <ChevronRight size={15}/></button>
              </div>
              {myBooks.length>0
                ?<div style={{display:'grid',gap:'12px'}}>
                  {myBooks.slice(0,3).map(book=><div key={book.id} style={{
                    display:'flex',
                    alignItems:'center',
                    gap:'12px',
                    padding:'10px',
                    borderRadius:'12px',
                    background:'rgba(209,173,112,.07)'
                  }}>
                    <div style={{
                      width:'48px',
                      height:'62px',
                      flexShrink:0,
                      borderRadius:'7px',
                      overflow:'hidden',
                      display:'flex',
                      alignItems:'center',
                      justifyContent:'center',
                      background:'var(--plum-light,#39213f)',
                      color:'var(--gold,#d1ad70)'
                    }}>
                      {book.cover_url?<img src={book.cover_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<BookOpen size={22}/>}
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <strong style={{display:'block',color:'var(--cream,#fff8ef)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{book.title}</strong>
                      <small className="muted">{book.published?'Publiée':'Brouillon'} · {book.genre}</small>
                    </div>
                    <button className="text-link" onClick={()=>openWriter(book)} aria-label={`Continuer ${book.title}`}><Edit3 size={17}/></button>
                  </div>)}
                </div>
                :<p className="muted">Tu n’as pas encore écrit d’histoire. Ton premier manuscrit peut commencer aujourd’hui.</p>}
              <button className="secondary full" style={{marginTop:'14px'}} onClick={()=>{setSelected(null);go('newbook');}}><Plus size={16}/> Créer une histoire</button>
            </div>

            <div className="panel" style={{marginBottom:'15px'}}>
              <span className="eyebrow">PARAMÈTRES ET ASSISTANCE</span>
              <div style={{display:'grid',gap:'9px',marginTop:'13px'}}>
                <button className="secondary full" onClick={enablePushNotifications}><Mail size={17}/> Activer les notifications sur cet appareil</button>
                <button className="secondary full" onClick={()=>go('messages')}><Mail size={17}/> Ma messagerie {unreadCount>0&&<span className="message-count">{unreadCount}</span>}</button>
                <button className="secondary full" onClick={()=>go('help')}><HelpCircle size={17}/> Centre d’aide</button>
                <button className="secondary full" onClick={()=>go('policies')}><ShieldCheck size={17}/> Règles et politiques</button>
              </div>
            </div>

            <button className="secondary full" onClick={logout} style={{color:'#d98c91'}}><LogOut size={17}/> Se déconnecter</button>
          </>}

          {profileTab==='messages'&&<div className="panel">
            <span className="eyebrow">TA BOÎTE DE RÉCEPTION</span>
            <h2 style={{marginTop:'8px'}}>Tes échanges</h2>
            <p className="muted">Retrouve les messages des lecteurs, les réponses et les propositions de sponsoring.</p>
            <div style={{
              display:'grid',
              gridTemplateColumns:'repeat(2,minmax(0,1fr))',
              gap:'10px',
              margin:'18px 0'
            }}>
              <div style={{padding:'15px 10px',borderRadius:'12px',background:'rgba(209,173,112,.08)',textAlign:'center'}}>
                <Mail size={20} style={{color:'var(--gold,#d1ad70)'}}/>
                <strong style={{display:'block',fontSize:'23px',marginTop:'5px'}}>{messages.filter(m=>m.recipient_id===user.id).length}</strong>
                <small className="muted">Messages reçus</small>
              </div>
              <div style={{padding:'15px 10px',borderRadius:'12px',background:'rgba(209,173,112,.08)',textAlign:'center'}}>
                <Send size={20} style={{color:'var(--gold,#d1ad70)'}}/>
                <strong style={{display:'block',fontSize:'23px',marginTop:'5px'}}>{sentCount}</strong>
                <small className="muted">Messages envoyés</small>
              </div>
            </div>
            {unreadCount>0&&<p style={{color:'var(--gold,#d1ad70)',fontSize:'13px'}}><Mail size={15} style={{verticalAlign:'middle'}}/> Tu as {unreadCount} message(s) non lu(s).</p>}
            <button className="primary full" onClick={()=>go('messages')}><Mail size={17}/> Ouvrir ma messagerie <ChevronRight size={16}/></button>
          </div>}
        </>}
      </section>}
    </main>

    <footer>
      <div className="brand footer-brand"><span className="brand-mark">Z</span><span className="brand-word">ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span></div>
      <p>Les histoires nous rapprochent.</p>
      <div className="footer-links">
        <button onClick={()=>go('help')}>Centre d’aide</button>
        <button onClick={()=>go('policies')}>Règles et politiques</button>
        {user&&<button onClick={()=>go('messages')}>Messages</button>}
      </div>
      <span className="tiny">© 2026 ZYVORA · Your Story. Your World.</span>
    </footer>

    <nav className="bottom-nav">
      {nav.map(([id,label,Icon])=><button key={id} className={page===id||((page==='newbook'||page==='editor')&&id==='studio')?'bottom-active':''} onClick={()=>go(id)}><Icon size={19}/><span>{label}</span></button>)}
    </nav>
  </div>;
}

function BookCard({book,onOpen}){
  return <button className="book-card" onClick={()=>onOpen(book)}>
    <div className="cover">
      {book.cover_url?<img src={book.cover_url} alt={`Couverture de ${book.title}`}/>:<div className="cover-placeholder small-cover"><BookOpen size={29}/><span>{book.title}</span><small>ZYVORA</small></div>}
    </div>
    <div className="book-meta"><span className="genre-label">{book.genre}</span><b>{book.title}</b><small>{book.author_name||'Ton histoire'}</small></div>
  </button>;
}

function Empty({message,action,onClick}){
  return <div className="empty-state"><BookMarked size={35}/><p>{message}</p><button className="primary" onClick={onClick}>{action}</button></div>;
}
