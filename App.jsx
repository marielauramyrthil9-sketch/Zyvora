import React, { useEffect, useMemo, useState } from 'react';
import { supabase, configured } from './supabase';
import {
  BookOpen, Compass, Library, PenLine, Search, User, LogOut,
  Plus, Heart, ArrowLeft, Save, Send, Menu, X, Sparkles,
  BookMarked, ChevronRight, Bookmark, Trash2, Edit3, Play,
  CheckCircle2, Clock, BookPlus
} from 'lucide-react';

const genres = ['Romance','Dark Romance','Thriller','Mystère','Action','Fantastique','Science-fiction','BL','LGBTQ+','Aventure','Horreur','Drame','Jeunesse'];
const demoBooks = [
  { id:'demo-1', title:'Les promesses de minuit', author_name:'Équipe ZYVORA', genre:'Romance', description:'Une rencontre inattendue bouleverse deux destins.', cover_url:'', published:true },
  { id:'demo-2', title:'Le royaume des cendres', author_name:'Équipe ZYVORA', genre:'Fantastique', description:'Dans un royaume oublié, une héritière découvre un pouvoir interdit.', cover_url:'', published:true },
  { id:'demo-3', title:'Derrière les silences', author_name:'Équipe ZYVORA', genre:'Mystère', description:'Chaque secret a un prix. Chaque indice rapproche du danger.', cover_url:'', published:true }
];

export default function App(){
  const [session,setSession]=useState(null);
  const [page,setPage]=useState('home');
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
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [coverFile,setCoverFile]=useState(null);
  const [coverPreview,setCoverPreview]=useState('');
  const [bookForm,setBookForm]=useState({title:'',description:'',genre:'Romance',cover_url:''});
  const [chapterForm,setChapterForm]=useState({id:null,title:'',content:'',chapter_number:1});
  const [activeChapter,setActiveChapter]=useState(null);
  const configuredBackend=configured;
  const user=session?.user;

  const say=(message)=>{ setNotice(message); window.clearTimeout(window.__zyvoraNotice); window.__zyvoraNotice=window.setTimeout(()=>setNotice(''),4500); };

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
    const map={};(reads||[]).forEach(x=>map[x.book_id]=x.last_chapter_number||1);setProgress(map);
  }

  useEffect(()=>{
    if(!configuredBackend)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,current)=>setSession(current));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{loadBooks();},[session]);
  useEffect(()=>{if(user){loadMyBooks();loadLibrary();}else{setMyBooks([]);setLibrary([]);setProgress({});}},[user]);

  async function authenticate(event){
    event.preventDefault();
    if(!configuredBackend){say('Connecte Supabase pour activer les comptes.');return;}
    setLoading(true);
    const result=authMode==='signup'
      ?await supabase.auth.signUp({email,password,options:{data:{display_name:displayName}}})
      :await supabase.auth.signInWithPassword({email,password});
    setLoading(false);
    if(result.error)say(result.error.message);
    else say(authMode==='signup'?'Compte créé. Vérifie ton e-mail si la confirmation est activée.':'Connexion réussie.');
  }
  async function logout(){await supabase.auth.signOut();setSession(null);setPage('home');}

  async function openBook(book){
    setSelected(book);setPage('reader');setActiveChapter(null);setChapters([]);
    if(configuredBackend&&!String(book.id).startsWith('demo-')){
      const {data,error}=await supabase.from('chapters').select('*').eq('book_id',book.id).order('chapter_number');
      if(error)say(error.message);else setChapters(data||[]);
    }
  }
  async function saveProgress(bookId,chapterNumber){
    if(!user||!configuredBackend||String(bookId).startsWith('demo-'))return;
    const {error}=await supabase.from('reading_progress').upsert(
      {user_id:user.id,book_id:bookId,last_chapter_number:chapterNumber},
      {onConflict:'user_id,book_id'}
    );
    if(error)say(error.message);else setProgress(old=>({...old,[bookId]:chapterNumber}));
  }
  async function readChapter(chapter){
    setActiveChapter(chapter);
    if(selected)await saveProgress(selected.id,chapter.chapter_number);
  }
  async function toggleLibrary(book){
    if(!user){say('Connecte-toi pour gérer ta bibliothèque.');setPage('auth');return;}
    if(!configuredBackend||String(book.id).startsWith('demo-')){say('Cette fonction sera disponible pour les histoires publiées sur ZYVORA.');return;}
    const exists=library.includes(book.id);
    const result=exists
      ?await supabase.from('library').delete().eq('book_id',book.id).eq('user_id',user.id)
      :await supabase.from('library').insert({book_id:book.id,user_id:user.id});
    if(result.error)say(result.error.message);
    else{setLibrary(old=>exists?old.filter(id=>id!==book.id):[...old,book.id]);say(exists?'Histoire retirée de ta bibliothèque.':'Histoire ajoutée à ta bibliothèque.');}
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
    setSelected(data);setChapters([]);
    setChapterForm({id:null,title:'Chapitre 1',content:'',chapter_number:1});
    setBookForm({title:'',description:'',genre:'Romance',cover_url:''});setCoverFile(null);setCoverPreview('');
    setPage('editor');say('Brouillon créé. Tu peux commencer ton chapitre 1.');
  }
  async function openWriter(book){
    setSelected(book);setActiveChapter(null);setPage('editor');
    const {data,error}=await supabase.from('chapters').select('*').eq('book_id',book.id).order('chapter_number');
    if(error){say(error.message);return;}
    setChapters(data||[]);
    const firstUnwritten=(data||[]).length+1;
    if((data||[]).length){
      const last=data[data.length-1];
      setChapterForm({id:null,title:`Chapitre ${firstUnwritten}`,content:'',chapter_number:firstUnwritten});
      say(`Ton manuscrit est retrouvé. ${data.length} chapitre(s) enregistré(s).`);
    }else setChapterForm({id:null,title:'Chapitre 1',content:'',chapter_number:1});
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
    else{setMyBooks(old=>old.map(b=>b.id===selected.id?{...b,published:true}:b));say('Histoire publiée !');await loadBooks();}
  }
  async function unpublishBook(book){
    const ok=window.confirm('Remettre cette histoire en brouillon ? Elle ne sera plus visible dans Découvrir.');
    if(!ok)return;
    const {error}=await supabase.from('books').update({published:false}).eq('id',book.id).eq('author_id',user.id);
    if(error)say(error.message);else{setMyBooks(old=>old.map(b=>b.id===book.id?{...b,published:false}:b));await loadBooks();say('Histoire remise en brouillon.');}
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
    setMyBooks(old=>old.filter(b=>b.id!==id));setBooks(old=>old.filter(b=>b.id!==id));
    if(selected?.id===id){setSelected(null);setPage('studio');}
    say('Histoire supprimée.');
  }

  const visibleBooks=useMemo(()=>books.filter(b=>`${b.title} ${b.author_name||''} ${b.genre}`.toLowerCase().includes(query.toLowerCase())),[books,query]);
  const libraryBooks=books.filter(b=>library.includes(b.id));
  const filteredMine=myBooks.filter(b=>studioTab==='all'?true:studioTab==='drafts'?!b.published:b.published);
  const featured=books[0]||demoBooks[0];
  const nav=[['home','Accueil',BookOpen],['discover','Découvrir',Compass],['library','Bibliothèque',Library],['studio','Écrire',PenLine],['profile','Profil',User]];
  function go(next){setPage(next);setMobileNav(false);window.scrollTo?.({top:0,behavior:'smooth'});}

  return <div className="app">
    <header className="topbar">
      <button className="brand" onClick={()=>go('home')} aria-label="Accueil ZYVORA"><span className="brand-mark">Z</span><span className="brand-word">ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span></button>
      <div className="desktop-nav">{nav.map(([id,label,Icon])=><button key={id} className={page===id?'nav active':'nav'} onClick={()=>go(id)}><Icon size={17}/>{label}</button>)}</div>
      <div className="top-actions">{user?<button className="icon-btn" onClick={logout} title="Déconnexion"><LogOut size={18}/></button>:<button className="login-btn" onClick={()=>go('auth')}>Connexion</button>}<button className="icon-btn mobile-menu" onClick={()=>setMobileNav(!mobileNav)} aria-label="Ouvrir le menu">{mobileNav?<X/>:<Menu/>}</button></div>
    </header>
    {mobileNav&&<div className="mobile-panel">{nav.map(([id,label,Icon])=><button key={id} onClick={()=>go(id)}><Icon size={18}/>{label}</button>)}</div>}
    <main>
      {notice&&<div className="toast">{notice}</div>}
      {!configuredBackend&&<div className="setup-banner"><Sparkles size={17}/> Mode aperçu : connecte Supabase pour sauvegarder tes histoires.</div>}
      {page==='home'&&<>
        <section className="welcome-line"><span className="eyebrow">UN ESPACE POUR LES HISTOIRES QUI RESTENT</span><h1>Entre dans ton prochain <em>univers.</em></h1><p>Lis, découvre et écris des histoires qui te ressemblent.</p></section>
        <section className="featured-panel"><div className="featured-copy"><span className="eyebrow"><Sparkles size={13}/> SÉLECTION ZYVORA</span><span className="featured-kicker">À LA UNE</span><h2>{featured.title}</h2><p className="featured-description">{featured.description}</p><div className="featured-meta"><span>{featured.genre}</span><span>Par {featured.author_name||'Auteur'}</span></div><div className="featured-actions"><button className="primary" onClick={()=>openBook(featured)}>Lire l'histoire <ChevronRight size={17}/></button><button className="round-action" onClick={()=>toggleLibrary(featured)} aria-label="Ajouter à la bibliothèque"><Bookmark size={18}/></button></div></div><button className="featured-cover" onClick={()=>openBook(featured)}>{featured.cover_url?<img src={featured.cover_url} alt="Couverture"/>:<div className="cover-placeholder"><span>✦</span><BookOpen size={48}/><b>{featured.title}</b><small>ZYVORA EDITIONS</small></div>}</button></section>
        <section className="home-section"><div className="section-heading"><div><span className="eyebrow">À DÉCOUVRIR</span><h2>Des histoires pour toi</h2></div><button className="text-link" onClick={()=>go('discover')}>Tout voir <ChevronRight size={16}/></button></div><div className="book-row">{visibleBooks.slice(0,8).map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div></section>
        {user&&myBooks.length>0&&<section className="home-section"><div className="section-heading"><div><span className="eyebrow">REPRENDRE TON TRAVAIL</span><h2>Mes histoires</h2></div><button className="text-link" onClick={()=>go('studio')}>Voir tout</button></div><div className="book-row">{myBooks.slice(0,5).map(b=><BookCard key={b.id} book={b} onOpen={()=>openWriter(b)}/>)}</div></section>}
        <section className="home-section category-section"><div className="section-heading"><div><span className="eyebrow">CHOISIS TON AMBIANCE</span><h2>Explorer les genres</h2></div></div><div className="genre-chips">{genres.map(g=><button key={g} onClick={()=>{setQuery(g);go('discover');}}>{g}<ChevronRight size={14}/></button>)}</div></section>
        <section className="author-callout"><div><span className="eyebrow">TON HISTOIRE A SA PLACE ICI</span><h2>Le prochain univers pourrait être le tien.</h2><p>Crée ton histoire, façonne tes personnages et partage ton imagination.</p></div><button className="secondary" onClick={()=>go('studio')}>Ouvrir mon espace d'écriture <PenLine size={17}/></button></section>
      </>}
      {page==='discover'&&<section className="section page-section"><span className="eyebrow">TROUVE TON PROCHAIN COUP DE CŒUR</span><h1>Découvrir</h1><div className="searchbar"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un livre, un auteur, un genre..."/>{query&&<button onClick={()=>setQuery('')}><X/></button>}</div><div className="genres compact">{genres.map(g=><button key={g} className={query===g?'chosen':''} onClick={()=>setQuery(query===g?'':g)}>{g}</button>)}</div><div className="book-grid">{visibleBooks.map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>{!visibleBooks.length&&<p className="empty">Aucun livre ne correspond à cette recherche.</p>}</section>}
      {page==='library'&&<section className="section page-section"><span className="eyebrow">TES LECTURES</span><h1>Ma bibliothèque</h1><p className="muted">Tes histoires enregistrées et tes lectures en cours.</p>{!user?<Empty message="Connecte-toi pour retrouver tes livres favoris." action="Se connecter" onClick={()=>go('auth')}/>:<>{libraryBooks.length?<div className="book-grid">{libraryBooks.map(b=><div className="library-card" key={b.id}><BookCard book={b} onOpen={openBook}/><div className="library-actions"><button className="secondary" onClick={()=>openBook(b)}><BookOpen size={15}/> Lire</button><button className="text-link" onClick={()=>toggleLibrary(b)}>Retirer</button></div></div>)}</div>:<Empty message="Ta bibliothèque est vide. Découvre une histoire et ajoute-la ici." action="Découvrir" onClick={()=>go('discover')}/>}</>}</section>}
      {page==='studio'&&<section className="section page-section"><span className="eyebrow">TON ESPACE CRÉATIF</span><h1>Mes histoires</h1><p className="muted">Retrouve tes brouillons, continue tes chapitres ou publie ton manuscrit.</p>{!user?<Empty message="Connecte-toi pour écrire et retrouver tes histoires." action="Se connecter" onClick={()=>go('auth')}/>:<>
        <div className="studio-toolbar"><div className="studio-tabs"><button className={studioTab==='all'?'chosen':''} onClick={()=>setStudioTab('all')}>Toutes ({myBooks.length})</button><button className={studioTab==='drafts'?'chosen':''} onClick={()=>setStudioTab('drafts')}>Brouillons ({myBooks.filter(b=>!b.published).length})</button><button className={studioTab==='published'?'chosen':''} onClick={()=>setStudioTab('published')}>Publiées ({myBooks.filter(b=>b.published).length})</button></div><button className="primary" onClick={()=>{setSelected(null);setPage('newbook');}}><Plus size={17}/> Nouvelle histoire</button></div>
        {filteredMine.length?<div className="my-stories">{filteredMine.map(b=><article className="my-story" key={b.id}><div className="my-story-cover">{b.cover_url?<img src={b.cover_url} alt=""/>:<BookOpen size={28}/>}</div><div className="my-story-info"><span className="eyebrow">{b.published?'PUBLIÉE':'BROUILLON'} · {b.genre}</span><h3>{b.title}</h3><p>{b.description}</p><div className="my-story-actions"><button className="primary" onClick={()=>openWriter(b)}><Edit3 size={15}/> Continuer à écrire</button>{b.published?<button className="secondary" onClick={()=>unpublishBook(b)}>Remettre en brouillon</button>:null}<button className="danger-link" onClick={()=>deleteBook(b)}><Trash2 size={15}/> Supprimer</button></div></div></article>)}</div>:<Empty message="Tu n'as pas encore créé d'histoire dans cet espace." action="Créer ma première histoire" onClick={()=>setPage('newbook')}/>}
      </>}</section>}
      {page==='newbook'&&<section className="section page-section"><button className="back" onClick={()=>go('studio')}><ArrowLeft size={17}/> Mes histoires</button><span className="eyebrow">NOUVEAU MANUSCRIT</span><h1>Créer une histoire</h1><form className="panel form-grid" onSubmit={createBook}><h3><Plus size={19}/> Les informations du livre</h3><label>Titre<input required maxLength="120" value={bookForm.title} onChange={e=>setBookForm({...bookForm,title:e.target.value})} placeholder="Le titre de ton histoire"/></label><label>Genre<select value={bookForm.genre} onChange={e=>setBookForm({...bookForm,genre:e.target.value})}>{genres.map(g=><option key={g}>{g}</option>)}</select></label><label className="full">Description<textarea required rows="3" value={bookForm.description} onChange={e=>setBookForm({...bookForm,description:e.target.value})} placeholder="Présente ton histoire en quelques lignes."/></label><label className="full">Couverture du livre<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0]||null;if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)){say('Choisis une image JPG, PNG ou WebP.');return;}if(f.size>5*1024*1024){say('La couverture doit faire 5 Mo maximum.');return;}setCoverFile(f);setCoverPreview(URL.createObjectURL(f));}}/><small className="tiny">JPG, PNG ou WebP · 5 Mo maximum.</small></label>{coverPreview&&<img className="cover-preview" src={coverPreview} alt="Aperçu couverture"/>}<button className="primary full" disabled={loading}>{loading?'Création...':'Créer le brouillon et écrire'} <PenLine size={17}/></button></form></section>}
      {page==='editor'&&selected&&<section className="section page-section"><button className="back" onClick={()=>go('studio')}><ArrowLeft size={17}/> Mes histoires</button><span className="eyebrow">MON MANUSCRIT</span><h1>{selected.title}</h1><div className="editor-layout"><aside className="chapter-sidebar"><h3>Chapitres ({chapters.length})</h3>{chapters.map(c=><button key={c.id} className={chapterForm.id===c.id?'chapter-selected':''} onClick={()=>editChapter(c)}>Chapitre {c.chapter_number}<small>{c.title}</small></button>)}<button className="secondary full" onClick={newChapter}><BookPlus size={16}/> Ajouter un chapitre</button></aside><form className="panel form-grid editor-form" onSubmit={saveChapter}><div className="editor-heading"><div><span className="eyebrow">ÉDITION DU MANUSCRIT</span><h3>{chapterForm.id?'Modifier le chapitre':'Nouveau chapitre'}</h3></div><span className="save-hint"><Clock size={14}/> Enregistre régulièrement</span></div><label>Titre du chapitre<input required value={chapterForm.title} onChange={e=>setChapterForm({...chapterForm,title:e.target.value})}/></label><label>Numéro<input type="number" min="1" value={chapterForm.chapter_number} onChange={e=>setChapterForm({...chapterForm,chapter_number:e.target.value})}/></label><label className="full">Ton texte<textarea className="writing-area" required rows="20" value={chapterForm.content} onChange={e=>setChapterForm({...chapterForm,content:e.target.value})} placeholder="Écris ici. Ton chapitre sera conservé quand tu appuieras sur Enregistrer."/></label><div className="editor-buttons"><button className="primary" type="submit"><Save size={17}/> Enregistrer le chapitre</button><button className="secondary" type="button" onClick={newChapter}><Plus size={17}/> Nouveau chapitre</button>{selected.published?<button className="secondary" type="button" onClick={()=>unpublishBook(selected)}>Remettre en brouillon</button>:<button className="secondary" type="button" onClick={publishBook}><Send size={17}/> Publier l'histoire</button>}</div></form></div></section>}
      {page==='reader'&&selected&&<section className="section page-section"><button className="back" onClick={()=>go('discover')}><ArrowLeft size={17}/> Retour</button><div className="reader-head"><div className="cover large">{selected.cover_url?<img src={selected.cover_url} alt="Couverture"/>:<BookOpen size={55}/>}</div><div><span className="eyebrow">{selected.genre}</span><h1>{selected.title}</h1><p className="muted">Par {selected.author_name||'Auteur'}</p><p>{selected.description}</p><button className="secondary" onClick={()=>toggleLibrary(selected)}><Heart size={17}/>{library.includes(selected.id)?'Dans ma bibliothèque':'Ajouter à ma bibliothèque'}</button></div></div><div className="reader-content">{activeChapter?<><button className="back" onClick={()=>setActiveChapter(null)}><ArrowLeft size={17}/> Tous les chapitres</button><span className="eyebrow">CHAPITRE {activeChapter.chapter_number}</span><h2>{activeChapter.title}</h2><article className="chapter-text">{activeChapter.content}</article><button className="primary" onClick={()=>{const next=chapters.find(c=>c.chapter_number>activeChapter.chapter_number);if(next)readChapter(next);else say('Tu es à jour : aucun autre chapitre pour le moment.');}}>Chapitre suivant <ChevronRight size={17}/></button></>:<><h2>Chapitres</h2>{chapters.length?chapters.map(c=><button className="chapter-row" key={c.id} onClick={()=>readChapter(c)}><span>Chapitre {c.chapter_number} · {c.title}</span>{progress[selected.id]===c.chapter_number?<CheckCircle2 size={17}/>:<BookOpen size={17}/>}</button>):<p className="empty">Aucun chapitre disponible pour le moment.</p>}</>}</div></section>}
      {page==='auth'&&<section className="auth-wrap"><div className="auth-card"><span className="eyebrow">BIENVENUE DANS TON UNIVERS</span><h1>{authMode==='login'?'Ravi de te revoir.':'Rejoins ZYVORA.'}</h1><p className="muted">{authMode==='login'?'Connecte-toi pour retrouver tes histoires.':'Crée ton compte lecteur et auteur.'}</p><form onSubmit={authenticate}>{authMode==='signup'&&<label>Nom affiché<input required value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Ton nom ou pseudo"/></label>}<label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.com"/></label><label>Mot de passe<input type="password" required minLength="8" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label><button className="primary full" disabled={loading}>{loading?'Patiente...':authMode==='login'?'Se connecter':'Créer mon compte'}</button></form><button className="text-link switch-auth" onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'Pas encore de compte ? Inscris-toi':'Déjà membre ? Connecte-toi'}</button></div></section>}
      {page==='profile'&&<section className="section page-section"><span className="eyebrow">TON ESPACE</span><h1>Profil</h1>{user?<div className="panel"><div className="avatar"><User/></div><h2>{user.user_metadata?.display_name||'Membre ZYVORA'}</h2><p className="muted">{user.email}</p><button className="secondary" onClick={logout}>Se déconnecter <LogOut size={17}/></button></div>:<Empty message="Connecte-toi pour accéder à ton profil." action="Se connecter" onClick={()=>go('auth')}/>}</section>}
    </main>
    <footer><div className="brand footer-brand"><span className="brand-mark">Z</span><span className="brand-word">ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span></div><p>Les histoires nous rapprochent.</p><span className="tiny">© 2026 ZYVORA · Your Story. Your World.</span></footer>
    <nav className="bottom-nav">{nav.map(([id,label,Icon])=><button key={id} className={page===id||((page==='newbook'||page==='editor')&&id==='studio')?'bottom-active':''} onClick={()=>go(id)}><Icon size={19}/><span>{label}</span></button>)}</nav>
  </div>;
}

function BookCard({book,onOpen}){
  return <button className="book-card" onClick={()=>onOpen(book)}><div className="cover">{book.cover_url?<img src={book.cover_url} alt={`Couverture de ${book.title}`}/>:<div className="cover-placeholder small-cover"><BookOpen size={29}/><span>{book.title}</span><small>ZYVORA</small></div>}</div><div className="book-meta"><span className="genre-label">{book.genre}</span><b>{book.title}</b><small>{book.author_name||'Ton histoire'}</small></div></button>;
}
function Empty({message,action,onClick}){return <div className="empty-state"><BookMarked size={35}/><p>{message}</p><button className="primary" onClick={onClick}>{action}</button></div>;}
