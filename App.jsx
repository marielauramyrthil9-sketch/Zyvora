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
  const [profileTab,setProfileTab]=useState('stories');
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
    window.__zyvoraNotice=setTimeout(()=>setNotice(''),4500);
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
      const sentCount=messages.filter(m=>m.sender_id===user?.id).length;
  const publishedCount=myBooks.filter(b=>b.published).length;

  const nav=[
    ['home','Accueil',BookOpen],
    ['discover','Découvrir',Compass],
    ['library','Bibliothèque',Library],
    ['studio','Écrire',PenLine],
    ['profile','Profil',User]
  ];

  function go(next){
    setPage(next);
    setMobileNav(false);
    window.scrollTo?.({top:0,behavior:'smooth'});
  }

  if(!authReady){
    return <div className="loading-screen"><div className="brand-mark">Z</div><p>Préparation de ZYVORA...</p></div>;
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={()=>go('home')}>
        <span className="brand-mark">Z</span>
        <span className="brand-word">ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span>
      </button>

      <nav className="desktop-nav">
        {nav.map(([id,label,Icon])=><button key={id} className={page===id?'nav-active':''} onClick={()=>go(id)}><Icon size={17}/>{label}</button>)}
      </nav>

      <div className="top-actions">
        <button className="icon-button" onClick={()=>go('discover')} aria-label="Rechercher"><Search size={19}/></button>
        {user
          ?<button className="user-chip" onClick={()=>go('profile')}>
            {user.user_metadata?.avatar_url
              ?<img src={user.user_metadata.avatar_url} alt=""/>
              :<User size={17}/>}
            <span>{user.user_metadata?.display_name||'Profil'}</span>
          </button>
          :<button className="secondary" onClick={()=>go('auth')}>Connexion</button>}
        <button className="mobile-menu-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Menu">{mobileNav?<X/>:<Menu/>}</button>
      </div>
    </header>

    {mobileNav&&<div className="mobile-menu">
      {nav.map(([id,label,Icon])=><button key={id} onClick={()=>go(id)}><Icon size={18}/>{label}</button>)}
      <button onClick={()=>go('help')}><HelpCircle size={18}/>Centre d’aide</button>
      <button onClick={()=>go('policies')}><ShieldCheck size={18}/>Règles et politiques</button>
      {user&&<button onClick={logout}><LogOut size={18}/>Se déconnecter</button>}
    </div>}

    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}

    <main>
      {page==='home'&&<section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">TON UNIVERS LITTÉRAIRE</span>
          <h1>Chaque histoire mérite <em>son monde.</em></h1>
          <p>Lis, découvre et partage des histoires. Écris les tiennes et donne vie à ton imagination.</p>
          <div className="hero-actions">
            <button className="primary" onClick={()=>go('discover')}>Découvrir les histoires <ChevronRight size={17}/></button>
            <button className="secondary" onClick={()=>go(user?'studio':'auth')}>Commencer à écrire <PenLine size={17}/></button>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-orbit orbit-one"/>
          <div className="hero-orbit orbit-two"/>
          <div className="hero-book"><BookOpen size={76}/><Sparkles size={25}/></div>
          <span className="hero-word">IMAGINE</span>
        </div>
      </section>}

      {page==='home'&&<section className="section">
        <div className="section-heading"><div><span className="eyebrow">À LA UNE</span><h2>Histoires à découvrir</h2></div><button className="text-link" onClick={()=>go('discover')}>Tout explorer <ChevronRight size={16}/></button></div>
        <div className="book-grid">
          {books.slice(0,8).map(book=><BookCard key={book.id} book={book} onOpen={openBook}/>)}
        </div>
        {books.length===0&&<Empty message="Aucune histoire publiée pour le moment." action="Actualiser" onClick={loadBooks}/>}
      </section>}

      {page==='home'&&<section className="section home-callout">
        <div><span className="eyebrow">TON PROCHAIN CHAPITRE COMMENCE ICI</span><h2>Une idée ? Fais-en une histoire.</h2><p className="muted">Crée ton livre, ajoute tes chapitres et retrouve ton manuscrit quand tu veux.</p></div>
        <button className="primary" onClick={()=>go(user?'newbook':'auth')}><Plus size={17}/> Créer mon histoire</button>
      </section>}

      {page==='discover'&&<section className="section page-section">
        <span className="eyebrow">EXPLORE TON PROCHAIN COUP DE CŒUR</span>
        <h1>Découvrir</h1>
        <div className="search-box"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un titre, un auteur, un genre..."/></div>
        <div className="genre-row">
          {genres.map(g=><button key={g} className="genre-chip" onClick={()=>setQuery(g)}>{g}</button>)}
          <button className="genre-chip" onClick={()=>setQuery('')}>Tout</button>
        </div>
        <div className="book-grid">
          {visibleBooks.map(book=><BookCard key={book.id} book={book} onOpen={openBook}/>)}
        </div>
        {visibleBooks.length===0&&<Empty message="Aucune histoire ne correspond à ta recherche." action="Effacer la recherche" onClick={()=>setQuery('')}/>}
      </section>}

      {page==='library'&&<section className="section page-section">
        <span className="eyebrow">TES LECTURES CONSERVÉES</span>
        <h1>Ma bibliothèque</h1>
        {!user
          ?<Empty message="Connecte-toi pour retrouver ta bibliothèque." action="Se connecter" onClick={()=>go('auth')}/>
          :libraryBooks.length
            ?<div className="book-grid">{libraryBooks.map(book=><BookCard key={book.id} book={book} onOpen={openBook}/>)}</div>
            :<Empty message="Ta bibliothèque est encore vide. Explore les histoires et ajoute celles que tu aimes." action="Découvrir" onClick={()=>go('discover')}/>}
      </section>}

      {page==='studio'&&<section className="section page-section">
        <div className="section-heading">
          <div><span className="eyebrow">TON ESPACE DE CRÉATION</span><h1>Mes histoires</h1></div>
          <button className="primary" onClick={()=>{setSelected(null);go('newbook');}}><Plus size={17}/> Nouvelle histoire</button>
        </div>
        {!user
          ?<Empty message="Connecte-toi pour gérer tes histoires." action="Se connecter" onClick={()=>go('auth')}/>
          :<>
            <div className="filter-tabs">
              {[['all','Toutes'],['published','Publiées'],['drafts','Brouillons']].map(([id,label])=><button key={id} className={studioTab===id?'filter-active':''} onClick={()=>setStudioTab(id)}>{label}</button>)}
            </div>
            {filteredMine.length
              ?<div className="studio-list">{filteredMine.map(book=><article className="studio-card" key={book.id}>
                <div className="studio-cover">{book.cover_url?<img src={book.cover_url} alt=""/>:<BookOpen size={27}/>}</div>
                <div className="studio-info"><span className="genre-label">{book.genre}</span><h3>{book.title}</h3><small>{book.published?'Publiée':'Brouillon'}</small><p>{book.description}</p></div>
                <div className="studio-actions">
                  <button className="secondary" onClick={()=>openWriter(book)}><Edit3 size={15}/> Continuer à écrire</button>
                  {book.published
                    ?<button className="secondary" onClick={()=>unpublishBook(book)}>Remettre en brouillon</button>
                    :<button className="secondary" onClick={()=>{setSelected(book);setPage('editor');}}>Ouvrir</button>}
                  <button className="danger-button" onClick={()=>deleteBook(book)}><Trash2 size={15}/> Supprimer</button>
                </div>
              </article>)}</div>
              :<Empty message="Aucune histoire dans cette catégorie." action="Créer une histoire" onClick={()=>{setSelected(null);go('newbook');}}/>}
          </>}
      </section>}

      {page==='newbook'&&<section className="section page-section narrow-section">
        <button className="back-link" onClick={()=>go('studio')}><ArrowLeft size={16}/> Mes histoires</button>
        <span className="eyebrow">NOUVEAU PROJET</span>
        <h1>Créer une histoire</h1>
        <form className="panel form-panel" onSubmit={createBook}>
          <label>Titre de l’histoire<input required maxLength="100" value={bookForm.title} onChange={e=>setBookForm({...bookForm,title:e.target.value})} placeholder="Le titre de ton histoire"/></label>
          <label>Genre<select value={bookForm.genre} onChange={e=>setBookForm({...bookForm,genre:e.target.value})}>{genres.map(g=><option key={g}>{g}</option>)}</select></label>
          <label>Résumé<textarea required rows="4" maxLength="1000" value={bookForm.description} onChange={e=>setBookForm({...bookForm,description:e.target.value})} placeholder="Présente ton histoire en quelques lignes."/></label>
          <label>Couverture<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];setCoverFile(file||null);setCoverPreview(file?URL.createObjectURL(file):'');}}/></label>
          {coverPreview&&<img className="cover-preview" src={coverPreview} alt="Aperçu de la couverture"/>}
          <button className="primary full" disabled={loading}>{loading?'Création...':'Créer mon livre'} <ChevronRight size={17}/></button>
        </form>
      </section>}

      {page==='editor'&&<section className="section page-section">
        {!selected
          ?<Empty message="Choisis une histoire dans ton espace d’écriture." action="Mes histoires" onClick={()=>go('studio')}/>
          :<>
            <button className="back-link" onClick={()=>go('studio')}><ArrowLeft size={16}/> Mes histoires</button>
            <div className="section-heading"><div><span className="eyebrow">ATELIER D’ÉCRITURE</span><h1>{selected.title}</h1><p className="muted">Ton manuscrit reste dans ce même livre quand tu ajoutes un nouveau chapitre.</p></div><span className="status-pill">{selected.published?'Publiée':'Brouillon'}</span></div>
            <div className="editor-layout">
              <form className="panel chapter-form" onSubmit={saveChapter}>
                <div className="section-heading"><h2>{chapterForm.id?'Modifier le chapitre':'Nouveau chapitre'}</h2><span className="muted">Chapitre {chapterForm.chapter_number}</span></div>
                <label>Titre du chapitre<input required value={chapterForm.title} onChange={e=>setChapterForm({...chapterForm,title:e.target.value})}/></label>
                <label>Texte<textarea required rows="16" value={chapterForm.content} onChange={e=>setChapterForm({...chapterForm,content:e.target.value})} placeholder="Ton histoire commence ici..."/></label>
                <button className="primary full" disabled={loading}><Save size={17}/> Enregistrer le chapitre</button>
                <button type="button" className="secondary full" onClick={newChapter}><Plus size={17}/> Ajouter le chapitre suivant</button>
                {!selected.published&&<button type="button" className="secondary full" onClick={publishBook}><BookMarked size={17}/> Publier mon histoire</button>}
              </form>
              <div className="panel chapter-list"><span className="eyebrow">TON MANUSCRIT</span><h3>{chapters.length} chapitre(s)</h3>
                {chapters.length
                  ?chapters.map(ch=><div className="chapter-row" key={ch.id}><span><b>{ch.chapter_number}.</b> {ch.title}</span><button className="text-link" onClick={()=>editChapter(ch)}><Edit3 size={16}/> Modifier</button></div>)
                  :<p className="muted">Aucun chapitre enregistré.</p>}
              </div>
            </div>
          </>}
      </section>}

      {page==='reader'&&<section className="section page-section">
        {!selected
          ?<Empty message="Aucune histoire sélectionnée." action="Découvrir" onClick={()=>go('discover')}/>
          :<>
            <button className="back-link" onClick={()=>go('discover')}><ArrowLeft size={16}/> Découvrir</button>
            <div className="reader-header">
              <div className="reader-cover">{selected.cover_url?<img src={selected.cover_url} alt=""/>:<BookOpen size={40}/>}</div>
              <div><span className="genre-label">{selected.genre}</span><h1>{selected.title}</h1><p className="muted">{selected.author_name||'Auteur ZYVORA'}</p><p>{selected.description}</p>
                <div className="reader-actions">
                  <button className="primary" onClick={()=>toggleLibrary(selected)}><Bookmark size={16}/>{library.includes(selected.id)?'Dans ma bibliothèque':'Ajouter à ma bibliothèque'}</button>
                  <button className="secondary" onClick={toggleLike}><Heart size={16}/>{likes.length} J’aime</button>
                  {selected.author_id&&selected.author_id!==user?.id&&<button className="secondary" onClick={()=>openContact(selected)}><Mail size={16}/> Contacter l’auteur</button>}
                  {selected.author_id&&selected.author_id!==user?.id&&<button className="secondary" onClick={()=>openContact(selected,'sponsorship')}><Handshake size={16}/> Sponsoring</button>}
                </div>
              </div>
            </div>
            <div className="reader-layout">
              <div className="panel chapter-list"><span className="eyebrow">LECTURE</span><h2>Chapitres</h2>
                {chapters.length
                  ?chapters.map(ch=><button className={`chapter-select ${activeChapter?.id===ch.id?'chapter-selected':''}`} key={ch.id} onClick={()=>readChapter(ch)}><BookOpen size={16}/><span>{ch.chapter_number}. {ch.title}</span><ChevronRight size={16}/></button>)
                  :<p className="muted">Aucun chapitre disponible pour le moment.</p>}
              </div>
              <div className="panel reader-content">
                {activeChapter
                  ?<><span className="eyebrow">CHAPITRE {activeChapter.chapter_number}</span><h2>{activeChapter.title}</h2><div className="chapter-text">{activeChapter.content}</div></>
                  :<div className="reader-placeholder"><BookOpen size={35}/><p>Choisis un chapitre pour commencer ta lecture.</p></div>}
              </div>
            </div>
            <div className="panel comments-panel">
              <span className="eyebrow">COMMUNAUTÉ</span><h2>Commentaires ({comments.length})</h2>
              <form className="comment-form" onSubmit={postComment}><textarea rows="3" value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Partage ton avis sur cette histoire..."/><button className="primary" disabled={!commentText.trim()}><Send size={16}/> Publier</button></form>
              <div className="comment-list">
                {comments.map(comment=><article className="comment" key={comment.id}>
                  <div className="comment-avatar">{comment.profiles?.avatar_url?<img src={comment.profiles.avatar_url} alt=""/>:<User size={17}/>}</div>
                  <div className="comment-body"><strong>{comment.profiles?.display_name||'Lecteur ZYVORA'}</strong><p>{comment.body}</p><small>{comment.created_at?new Date(comment.created_at).toLocaleString('fr-FR'):''}</small></div>
                  {comment.user_id===user?.id&&<button className="text-link" onClick={()=>deleteComment(comment)} aria-label="Supprimer"><Trash2 size={16}/></button>}
                </article>)}
              </div>
            </div>
          </>}
      </section>}
                  boxShadow:'0 16px 40px rgba(0,0,0,.18)'
          }}>
            <div style={{display:'flex',alignItems:'center',gap:'18px',flexWrap:'wrap'}}>
              <div style={{
                width:'86px',height:'86px',borderRadius:'50%',overflow:'hidden',
                border:'3px solid #d4af37',background:'#1d122c',
                display:'grid',placeItems:'center',flexShrink:0
              }}>
                {user.user_metadata?.avatar_url
                  ?<img src={user.user_metadata.avatar_url} alt="Photo de profil" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  :<User size={38}/>}
              </div>
              <div style={{flex:1,minWidth:'180px'}}>
                <span className="eyebrow" style={{color:'#e5c76b'}}>MON UNIVERS ZYVORA</span>
                <h1 style={{margin:'5px 0',color:'#fff8ef'}}>{user.user_metadata?.display_name||user.email?.split('@')[0]||'Mon profil'}</h1>
                <p style={{margin:0,color:'#e5d9e8'}}>{user.email}</p>
              </div>
              <label className="secondary" style={{cursor:'pointer',display:'inline-flex',alignItems:'center',gap:'8px'}}>
                <Camera size={16}/> Modifier la photo
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={uploadAvatar}/>
              </label>
            </div>
          </div>

          <div className="profile-stats" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:'10px',marginBottom:'22px'}}>
            <div className="panel" style={{textAlign:'center',padding:'16px 8px'}}><strong style={{display:'block',fontSize:'25px'}}>{myBooks.length}</strong><span className="muted">Histoires</span></div>
            <div className="panel" style={{textAlign:'center',padding:'16px 8px'}}><strong style={{display:'block',fontSize:'25px'}}>{publishedCount}</strong><span className="muted">Publiées</span></div>
            <div className="panel" style={{textAlign:'center',padding:'16px 8px'}}><strong style={{display:'block',fontSize:'25px'}}>{libraryBooks.length}</strong><span className="muted">Bibliothèque</span></div>
          </div>

          <div className="studio-tabs profile-tabs" style={{display:'flex',gap:'8px',overflowX:'auto',marginBottom:'20px'}}>
            <button className={profileTab==='stories'?'chosen':''} onClick={()=>setProfileTab('stories')}>Histoires</button>
            <button className={profileTab==='library'?'chosen':''} onClick={()=>setProfileTab('library')}>Bibliothèque</button>
            <button className={profileTab==='about'?'chosen':''} onClick={()=>setProfileTab('about')}>À propos</button>
            <button className={profileTab==='conversations'?'chosen':''} onClick={()=>setProfileTab('conversations')}>Conversations</button>
          </div>

          {profileTab==='stories'&&<div className="profile-content">
            <div className="section-heading"><div><span className="eyebrow">MES CRÉATIONS</span><h2>Mes histoires</h2></div><button className="primary" onClick={()=>go('newbook')}><Plus size={16}/> Écrire</button></div>
            {myBooks.length
              ?<div className="book-grid">{myBooks.map(book=><BookCard key={book.id} book={book} onOpen={()=>openWriter(book)}/>)}</div>
              :<Empty message="Tu n’as pas encore publié ou créé d’histoire." action="Créer ma première histoire" onClick={()=>go('newbook')}/>}
          </div>}

          {profileTab==='library'&&<div className="profile-content">
            <div className="section-heading"><div><span className="eyebrow">MES LECTURES</span><h2>Ma bibliothèque</h2></div><button className="text-link" onClick={()=>go('discover')}>Découvrir</button></div>
            {libraryBooks.length
              ?<div className="book-grid">{libraryBooks.map(book=><BookCard key={book.id} book={book} onOpen={openBook}/>)}</div>
              :<Empty message="Ta bibliothèque est encore vide." action="Découvrir des histoires" onClick={()=>go('discover')}/>}
          </div>}

          {profileTab==='about'&&<div className="profile-content">
            <div className="panel">
              <span className="eyebrow">À PROPOS DE MOI</span>
              <h2>{user.user_metadata?.display_name||'Mon profil'}</h2>
              <p>{user.user_metadata?.bio||'Aucune présentation pour le moment.'}</p>
              <p className="muted">Membre de ZYVORA</p>
            </div>
            <div className="help-grid" style={{marginTop:'16px'}}>
              <button className="panel" onClick={()=>go('help')}><HelpCircle/><h3>Centre d’aide</h3><p>Conseils pour lire, écrire et utiliser ZYVORA.</p></button>
              <button className="panel" onClick={()=>go('policies')}><ShieldCheck/><h3>Règles et politiques</h3><p>Les règles de notre communauté.</p></button>
              <button className="panel" onClick={logout}><LogOut/><h3>Déconnexion</h3><p>Fermer ma session ZYVORA.</p></button>
            </div>
          </div>}

          {profileTab==='conversations'&&<div className="profile-content">
            <div className="section-heading"><div><span className="eyebrow">MES ÉCHANGES</span><h2>Conversations</h2></div><button className="primary" onClick={()=>go('messages')}><Mail size={16}/> Ouvrir</button></div>
            <div className="panel">
              <h3>{messages.length} message{messages.length>1?'s':''}</h3>
              <p className="muted">{unreadCount} message{unreadCount>1?'s':''} non lu{unreadCount>1?'s':''}</p>
              <button className="secondary" onClick={()=>go('messages')}>Accéder à ma messagerie <ChevronRight size={16}/></button>
            </div>
          </div>}
        </>}
      </section>}

      {page==='contact'&&<section className="section page-section">
        <span className="eyebrow">CONTACT</span>
        <h1>Contacter ZYVORA</h1>
        <p className="muted">Pour une question ou un problème, utilise le Centre d’aide.</p>
        <button className="primary" onClick={()=>go('help')}>Centre d’aide <ChevronRight size={17}/></button>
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
