import React, { useEffect, useMemo, useState } from 'react';
import { supabase, configured } from './supabase';
import { BookOpen, Compass, Library, PenLine, Search, User, LogOut, Plus, Heart, ArrowLeft, Save, Send, Menu, X, Sparkles, BookMarked } from 'lucide-react';

const genres = ['Romance','Dark Romance','Thriller','Mystère','Action','Fantastique','Science-fiction','BL','LGBTQ+','Aventure','Horreur','Drame','Jeunesse'];
const demoBooks = [
 {id:'demo-1',title:'Les promesses de minuit',author_name:'Équipe ZYVORA',genre:'Romance',description:'Une rencontre inattendue bouleverse deux destins.',cover_url:'',published:true},
 {id:'demo-2',title:'Le royaume des cendres',author_name:'Équipe ZYVORA',genre:'Fantastique',description:'Dans un royaume oublié, une héritière découvre un pouvoir interdit.',cover_url:'',published:true},
 {id:'demo-3',title:'Derrière les silences',author_name:'Équipe ZYVORA',genre:'Mystère',description:'Chaque secret a un prix. Chaque indice rapproche du danger.',cover_url:'',published:true}
];

export default function App(){
 const [session,setSession]=useState(null), [page,setPage]=useState('home'), [books,setBooks]=useState(demoBooks), [selected,setSelected]=useState(null), [chapters,setChapters]=useState([]), [library,setLibrary]=useState([]), [query,setQuery]=useState(''), [notice,setNotice]=useState(''), [loading,setLoading]=useState(false), [authMode,setAuthMode]=useState('login'), [mobileNav,setMobileNav]=useState(false);
 const [email,setEmail]=useState(''), [password,setPassword]=useState(''), [displayName,setDisplayName]=useState('');
 const [bookForm,setBookForm]=useState({title:'',description:'',genre:'Romance',cover_url:''}), [chapterForm,setChapterForm]=useState({id:null,title:'',content:'',chapter_number:1});
 const [activeChapter,setActiveChapter]=useState(null);
 const configuredBackend=configured;
 useEffect(()=>{ if(!configuredBackend)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
 useEffect(()=>{loadBooks();},[session]);
 const user=session?.user;
 const say=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),4200)};
 async function loadBooks(){
   if(!configuredBackend){setBooks(demoBooks);return;}
   const {data,error}=await supabase.from('books').select('*, profiles(display_name)').eq('published',true).order('updated_at',{ascending:false});
   if(error){say(error.message);return;}
   setBooks((data||[]).map(b=>({...b,author_name:b.profiles?.display_name||'Auteur'})));
 }
 async function authenticate(e){
   e.preventDefault(); if(!configuredBackend){say('Connecte Supabase pour activer les comptes.');return;} setLoading(true);
   let result;
   if(authMode==='signup') result=await supabase.auth.signUp({email,password,options:{data:{display_name:displayName}}});
   else result=await supabase.auth.signInWithPassword({email,password});
   setLoading(false); if(result.error)say(result.error.message);else say(authMode==='signup'?'Compte créé. Vérifie ton e-mail si la confirmation est activée.':'Connexion réussie.');
 }
 async function logout(){await supabase.auth.signOut();setSession(null);setPage('home');}
 async function openBook(book){
   setSelected(book);setPage('reader');setActiveChapter(null);
   if(configuredBackend && !String(book.id).startsWith('demo-')){
     const {data,error}=await supabase.from('chapters').select('*').eq('book_id',book.id).order('chapter_number');
     if(error)say(error.message);setChapters(data||[]);
   } else setChapters([]);
   if(user && configuredBackend && !String(book.id).startsWith('demo-')) await supabase.from('reading_progress').upsert({user_id:user.id,book_id:book.id,last_chapter_number:1},{onConflict:'user_id,book_id'});
 }
 async function toggleLibrary(book){
   if(!user){say('Connecte-toi pour créer ta bibliothèque.');setPage('auth');return;}
   if(!configuredBackend || String(book.id).startsWith('demo-')){say('La bibliothèque nécessite une connexion Supabase et un livre publié.');return;}
   const exists=library.includes(book.id);
   const res=exists?await supabase.from('library').delete().eq('book_id',book.id).eq('user_id',user.id):await supabase.from('library').insert({book_id:book.id,user_id:user.id});
   if(res.error)say(res.error.message);else {setLibrary(old=>exists?old.filter(x=>x!==book.id):[...old,book.id]);say(exists?'Retiré de ta bibliothèque.':'Ajouté à ta bibliothèque.');}
 }
 useEffect(()=>{async function getLib(){if(!user||!configuredBackend)return;const {data}=await supabase.from('library').select('book_id').eq('user_id',user.id);setLibrary((data||[]).map(x=>x.book_id));}getLib();},[user]);
 async function createBook(e){
   e.preventDefault();if(!user){say('Connecte-toi pour écrire.');setPage('auth');return;}
   if(!configuredBackend){say('Configure Supabase pour sauvegarder un livre.');return;}
   const {data,error}=await supabase.from('books').insert({author_id:user.id,title:bookForm.title,description:bookForm.description,genre:bookForm.genre,cover_url:bookForm.cover_url||null,published:false}).select().single();
   if(error){say(error.message);return;}setSelected(data);setChapterForm({id:null,title:'Chapitre 1',content:'',chapter_number:1});setPage('editor');say('Livre créé en brouillon.');
 }
 async function saveChapter(e){
   e.preventDefault();if(!selected||!user||!configuredBackend){say('Connexion et configuration Supabase nécessaires.');return;}
   const payload={book_id:selected.id,title:chapterForm.title,content:chapterForm.content,chapter_number:Number(chapterForm.chapter_number)};
   const res=chapterForm.id?await supabase.from('chapters').update(payload).eq('id',chapterForm.id).select().single():await supabase.from('chapters').insert(payload).select().single();
   if(res.error){say(res.error.message);return;}setChapterForm({...chapterForm,id:res.data.id});say('Chapitre sauvegardé.');
 }
 async function publishBook(){
   if(!selected||!configuredBackend)return;
   const {error}=await supabase.from('books').update({published:true}).eq('id',selected.id).eq('author_id',user.id);
   if(error)say(error.message);else{say('Histoire publiée !');setPage('home');loadBooks();}
 }
 const visibleBooks=useMemo(()=>books.filter(b=>(`${b.title} ${b.author_name} ${b.genre}`).toLowerCase().includes(query.toLowerCase())),[books,query]);
 const nav=[['home','Accueil',BookOpen],['discover','Découvrir',Compass],['library','Bibliothèque',Library],['studio','Studio',PenLine],['profile','Profil',User]];
 function go(p){setPage(p);setMobileNav(false);}
 return <div className="app">
  <header className="topbar"><button className="brand" onClick={()=>go('home')}><span className="brand-mark">Z</span><span>ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span></button><div className="desktop-nav">{nav.map(([id,label,Icon])=><button key={id} className={page===id?'nav active':'nav'} onClick={()=>go(id)}><Icon size={17}/>{label}</button>)}</div><div className="top-actions">{user?<button className="icon-btn" onClick={logout} title="Déconnexion"><LogOut size={18}/></button>:<button className="login-btn" onClick={()=>go('auth')}>Connexion</button>}<button className="icon-btn mobile-menu" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button></div></header>
  {mobileNav&&<div className="mobile-panel">{nav.map(([id,label,Icon])=><button key={id} onClick={()=>go(id)}><Icon size={18}/>{label}</button>)}</div>}
  <main>
   {!configuredBackend&&<div className="setup-banner"><Sparkles size={17}/><span><b>Mode aperçu :</b> les livres affichés sont des exemples. Connecte Supabase pour activer les comptes, sauvegardes et publications.</span></div>}
   {notice&&<div className="toast">{notice}</div>}
   {page==='home'&&<><section className="hero"><div><span className="eyebrow">UN MONDE SANS LIMITES</span><h1>Chaque histoire<br/><em>mérite d'exister.</em></h1><p>Découvre des univers inoubliables ou donne vie à celui qui sommeille en toi.</p><div className="hero-actions"><button className="primary" onClick={()=>go('discover')}>Explorer les histoires <Compass size={17}/></button><button className="secondary" onClick={()=>go('studio')}>Écrire un livre <PenLine size={17}/></button></div></div><div className="hero-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="book-glow"><BookOpen size={90}/></div><span className="floating f1">✦</span><span className="floating f2">✧</span></div></section><section className="section"><div className="section-head"><div><span className="eyebrow">À LIRE MAINTENANT</span><h2>Histoires populaires</h2></div><button className="text-link" onClick={()=>go('discover')}>Tout explorer →</button></div><div className="book-grid">{visibleBooks.slice(0,6).map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div></section><section className="genre-strip"><div><span className="eyebrow">TON PROCHAIN UNIVERS</span><h2>Explore par catégorie</h2></div><div className="genres">{genres.map(g=><button key={g} onClick={()=>{setQuery(g);go('discover')}}>{g}</button>)}</div></section></>}
   {page==='discover'&&<section className="section page-section"><span className="eyebrow">TROUVE TON PROCHAIN COUP DE CŒUR</span><h1>Découvrir</h1><div className="searchbar"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un livre, un auteur, un genre..."/>{query&&<button onClick={()=>setQuery('')}><X/></button>}</div><div className="genres compact">{genres.map(g=><button key={g} className={query===g?'chosen':''} onClick={()=>setQuery(query===g?'':g)}>{g}</button>)}</div><div className="book-grid">{visibleBooks.map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>{!visibleBooks.length&&<p className="empty">Aucun livre ne correspond à cette recherche.</p>}</section>}
   {page==='library'&&<section className="section page-section"><span className="eyebrow">TES LECTURES</span><h1>Ma bibliothèque</h1>{!user?<Empty message="Connecte-toi pour retrouver tes livres favoris." action="Se connecter" onClick={()=>go('auth')}/>:<div className="book-grid">{books.filter(b=>library.includes(b.id)).map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>}</section>}
   {page==='studio'&&<section className="section page-section"><span className="eyebrow">TON ESPACE CRÉATIF</span><h1>Studio d'écriture</h1><p className="muted">Crée ton univers, organise tes chapitres et publie quand tu es prêt.</p>{!user?<Empty message="Connecte-toi pour commencer à écrire et sauvegarder tes histoires." action="Se connecter" onClick={()=>go('auth')}/>:<><form className="panel form-grid" onSubmit={createBook}><h3><Plus size={19}/> Nouveau livre</h3><label>Titre<input required maxLength="120" value={bookForm.title} onChange={e=>setBookForm({...bookForm,title:e.target.value})} placeholder="Le titre de ton histoire"/></label><label>Genre<select value={bookForm.genre} onChange={e=>setBookForm({...bookForm,genre:e.target.value})}>{genres.map(g=><option key={g}>{g}</option>)}</select></label><label className="full">Description<textarea required rows="3" value={bookForm.description} onChange={e=>setBookForm({...bookForm,description:e.target.value})} placeholder="Présente ton histoire en quelques lignes."/></label><label className="full">URL de couverture (facultatif)<input type="url" value={bookForm.cover_url} onChange={e=>setBookForm({...bookForm,cover_url:e.target.value})} placeholder="https://..."/></label><button className="primary full" type="submit">Créer le brouillon <PenLine size={17}/></button></form></>}</section>}
   {page==='editor'&&selected&&<section className="section page-section"><button className="back" onClick={()=>go('studio')}><ArrowLeft size={17}/> Retour au studio</button><span className="eyebrow">MANUSCRIT</span><h1>{selected.title}</h1><form className="panel form-grid" onSubmit={saveChapter}><label>Titre du chapitre<input required value={chapterForm.title} onChange={e=>setChapterForm({...chapterForm,title:e.target.value})}/></label><label>Numéro<input type="number" min="1" value={chapterForm.chapter_number} onChange={e=>setChapterForm({...chapterForm,chapter_number:e.target.value})}/></label><label className="full">Texte du chapitre<textarea className="writing-area" required rows="18" value={chapterForm.content} onChange={e=>setChapterForm({...chapterForm,content:e.target.value})} placeholder="Ton histoire commence ici..."/></label><button className="primary" type="submit"><Save size={17}/> Sauvegarder le chapitre</button><button className="secondary" type="button" onClick={publishBook}><Send size={17}/> Publier le livre</button></form></section>}
   {page==='reader'&&selected&&<section className="section page-section"><button className="back" onClick={()=>go('discover')}><ArrowLeft size={17}/> Retour</button><div className="reader-head"><div className="cover large">{selected.cover_url?<img src={selected.cover_url} alt="Couverture"/>:<BookOpen size={55}/>}</div><div><span className="eyebrow">{selected.genre}</span><h1>{selected.title}</h1><p className="muted">Par {selected.author_name}</p><p>{selected.description}</p><button className="secondary" onClick={()=>toggleLibrary(selected)}><Heart size={17}/> Ajouter à ma bibliothèque</button></div></div><div className="reader-content">{activeChapter?<><button className="back" onClick={()=>setActiveChapter(null)}><ArrowLeft size={17}/> Tous les chapitres</button><h2>{activeChapter.title}</h2><article className="chapter-text">{activeChapter.content}</article></>:<><h2>Chapitres</h2>{chapters.length?chapters.map(c=><button className="chapter-row" key={c.id} onClick={()=>setActiveChapter(c)}><span>Chapitre {c.chapter_number} · {c.title}</span><BookOpen size={17}/></button>):<p className="empty">Aucun chapitre publié pour le moment. Les histoires de démonstration servent uniquement à prévisualiser l'interface.</p>}</>}</div></section>}
   {page==='auth'&&<section className="auth-wrap"><div className="auth-card"><span className="eyebrow">BIENVENUE DANS TON UNIVERS</span><h1>{authMode==='login'?'Ravi de te revoir.':'Rejoins ZYVORA.'}</h1><p className="muted">{authMode==='login'?'Connecte-toi pour retrouver tes histoires.':'Crée ton compte lecteur et auteur.'}</p><form onSubmit={authenticate}>{authMode==='signup'&&<label>Nom affiché<input required value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Ton nom ou pseudo"/></label>}<label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.com"/></label><label>Mot de passe<input type="password" required minLength="8" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label><button className="primary full" disabled={loading}>{loading?'Patiente...':authMode==='login'?'Se connecter':'Créer mon compte'}</button></form><button className="text-link switch-auth" onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'Pas encore de compte ? Inscris-toi':'Déjà membre ? Connecte-toi'}</button><p className="tiny">La récupération du mot de passe et la connexion Google seront activées dans une prochaine étape de configuration.</p></div></section>}
   {page==='profile'&&<section className="section page-section"><span className="eyebrow">TON ESPACE</span><h1>Profil</h1>{user?<div className="panel"><div className="avatar"><User/></div><h2>{user.user_metadata?.display_name||'Membre ZYVORA'}</h2><p className="muted">{user.email}</p><button className="secondary" onClick={logout}>Se déconnecter <LogOut size={17}/></button></div>:<Empty message="Connecte-toi pour accéder à ton profil." action="Se connecter" onClick={()=>go('auth')}/>}</section>}
  </main>
  <footer><div className="brand footer-brand"><span className="brand-mark">Z</span><span>ZYVORA<small>YOUR STORY. YOUR WORLD.</small></span></div><p>Les histoires nous rapprochent.</p><span className="tiny">© 2026 ZYVORA · Version de démarrage</span></footer>
 </div>
}
function BookCard({book,onOpen}){return <button className="book-card" onClick={()=>onOpen(book)}><div className="cover">{book.cover_url?<img src={book.cover_url} alt="Couverture de livre"/>:<><BookOpen size={34}/><span>ZYVORA</span></>}</div><div className="book-meta"><span className="genre-label">{book.genre}</span><b>{book.title}</b><small>{book.author_name}</small></div></button>}
function Empty({message,action,onClick}){return <div className="empty-state"><BookMarked size={35}/><p>{message}</p><button className="primary" onClick={onClick}>{action}</button></div>}