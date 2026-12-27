
import React, { useEffect, useMemo, useState } from 'react';
import { supabase, configured } from './supabase';
import {
  BookOpen, Compass, Library, PenLine, Search, User, LogOut,
  Plus, Heart, ArrowLeft, Save, Send, Menu, X, Sparkles,
  BookMarked, ChevronRight, Bookmark
} from 'lucide-react';

const genres = [
  'Romance','Dark Romance','Thriller','Mystère','Action',
  'Fantastique','Science-fiction','BL','LGBTQ+','Aventure',
  'Horreur','Drame','Jeunesse'
];

const demoBooks = [
  {
    id:'demo-1',
    title:'Les promesses de minuit',
    author_name:'Équipe ZYVORA',
    genre:'Romance',
    description:'Une rencontre inattendue bouleverse deux destins.',
    cover_url:'',
    published:true
  },
  {
    id:'demo-2',
    title:'Le royaume des cendres',
    author_name:'Équipe ZYVORA',
    genre:'Fantastique',
    description:'Dans un royaume oublié, une héritière découvre un pouvoir interdit.',
    cover_url:'',
    published:true
  },
  {
    id:'demo-3',
    title:'Derrière les silences',
    author_name:'Équipe ZYVORA',
    genre:'Mystère',
    description:'Chaque secret a un prix. Chaque indice rapproche du danger.',
    cover_url:'',
    published:true
  }
];

export default function App(){
  const [session,setSession]=useState(null);
  const [page,setPage]=useState('home');
  const [books,setBooks]=useState(demoBooks);
  const [selected,setSelected]=useState(null);
  const [chapters,setChapters]=useState([]);
  const [library,setLibrary]=useState([]);
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [loading,setLoading]=useState(false);
  const [authMode,setAuthMode]=useState('login');
  const [mobileNav,setMobileNav]=useState(false);

  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [coverFile,setCoverFile]=useState(null);
const [coverPreview,setCoverPreview]=useState('');
  const [coverFile,setCoverFile]=useState(null);
  const [coverPreview,setCoverPreview]=useState('');

  const [bookForm,setBookForm]=useState({
    title:'',
    description:'',
    genre:'Romance',
    cover_url:''
  });

  const [chapterForm,setChapterForm]=useState({
    id:null,
    title:'',
    content:'',
    chapter_number:1
  });

  const [activeChapter,setActiveChapter]=useState(null);
  const configuredBackend=configured;
  const user=session?.user;

  useEffect(()=>{
    if(!configuredBackend)return;

    supabase.auth.getSession().then(({data})=>{
      setSession(data.session);
    });

    const {data:{subscription}}=supabase.auth.onAuthStateChange(
      (_event,currentSession)=>setSession(currentSession)
    );

    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    loadBooks();
  },[session]);

  const say=(message)=>{
    setNotice(message);
    setTimeout(()=>setNotice(''),4200);
  };

  async function loadBooks(){
    if(!configuredBackend){
      setBooks(demoBooks);
      return;
    }

    const {data,error}=await supabase
      .from('books')
      .select('*, profiles(display_name)')
      .eq('published',true)
      .order('updated_at',{ascending:false});

    if(error){
      say(error.message);
      return;
    }

    setBooks((data||[]).map(book=>({
      ...book,
      author_name:book.profiles?.display_name||'Auteur'
    })));
  }

  async function authenticate(event){
    event.preventDefault();

    if(!configuredBackend){
      say('Connecte Supabase pour activer les comptes.');
      return;
    }

    setLoading(true);
    let result;

    if(authMode==='signup'){
      result=await supabase.auth.signUp({
        email,
        password,
        options:{data:{display_name:displayName}}
      });
    }else{
      result=await supabase.auth.signInWithPassword({
        email,
        password
      });
    }

    setLoading(false);

    if(result.error){
      say(result.error.message);
    }else{
      say(authMode==='signup'
        ?'Compte créé. Vérifie ton e-mail si la confirmation est activée.'
        :'Connexion réussie.'
      );
    }
  }

  async function logout(){
    await supabase.auth.signOut();
    setSession(null);
    setPage('home');
  }

  async function openBook(book){
    setSelected(book);
    setPage('reader');
    setActiveChapter(null);

    if(configuredBackend && !String(book.id).startsWith('demo-')){
      const {data,error}=await supabase
        .from('chapters')
        .select('*')
        .eq('book_id',book.id)
        .order('chapter_number');

      if(error)say(error.message);
      setChapters(data||[]);
    }else{
      setChapters([]);
    }

    if(user && configuredBackend && !String(book.id).startsWith('demo-')){
      await supabase.from('reading_progress').upsert({
        user_id:user.id,
        book_id:book.id,
        last_chapter_number:1
      },{onConflict:'user_id,book_id'});
    }
  }

  async function toggleLibrary(book){
    if(!user){
      say('Connecte-toi pour créer ta bibliothèque.');
      setPage('auth');
      return;
    }

    if(!configuredBackend || String(book.id).startsWith('demo-')){
      say('La bibliothèque nécessite Supabase et un livre publié.');
      return;
    }

    const exists=library.includes(book.id);

    const result=exists
      ?await supabase.from('library').delete()
        .eq('book_id',book.id).eq('user_id',user.id)
      :await supabase.from('library').insert({
        book_id:book.id,
        user_id:user.id
      });

    if(result.error){
      say(result.error.message);
    }else{
      setLibrary(old=>exists
        ?old.filter(id=>id!==book.id)
        :[...old,book.id]
      );
      say(exists
        ?'Retiré de ta bibliothèque.'
        :'Ajouté à ta bibliothèque.'
      );
    }
  }

  useEffect(()=>{
    async function getLibrary(){
      if(!user||!configuredBackend)return;

      const {data}=await supabase
        .from('library')
        .select('book_id')
        .eq('user_id',user.id);

      setLibrary((data||[]).map(item=>item.book_id));
    }

    getLibrary();
  },[user]);

  async function createBook(event){
    event.preventDefault();

    if(!user){
      say('Connecte-toi pour écrire.');
      setPage('auth');
      return;
    }

    if(!configuredBackend){
      say('Configure Supabase pour sauvegarder un livre.');
      return;
    }
        let coverUrl=bookForm.cover_url||null;

    if(coverFile){
      const extension=coverFile.name.split('.').pop()?.toLowerCase()||'jpg';
      const filePath=`${user.id}/${crypto.randomUUID()}.${extension}`;

      const {error:uploadError}=await supabase.storage
        .from('book-covers')
        .upload(filePath,coverFile,{
          upsert:false,
          contentType:coverFile.type
        });

      if(uploadError){
        say(`Couverture non envoyée : ${uploadError.message}`);
        return;
      }

      const {data:publicData}=supabase.storage
        .from('book-covers')
        .getPublicUrl(filePath);

      coverUrl=publicData.publicUrl;
    }

    const {data,error}=await supabase
      .from('books')
      .insert({
        author_id:user.id,
        title:bookForm.title,
        description:bookForm.description,
        genre:bookForm.genre,
         cover_url:coverUrl,
        published:false
      })
      .select()
      .single();

    if(error){
      say(error.message);
      return;
    }

    setSelected(data);
    setChapterForm({
      id:null,
      title:'Chapitre 1',
      content:'',
      chapter_number:1
    });
    setPage('editor');
    say('Livre créé en brouillon.');
  }

  async function saveChapter(event){
    event.preventDefault();

    if(!selected||!user||!configuredBackend){
      say('Connexion et configuration Supabase nécessaires.');
      return;
    }

    const payload={
      book_id:selected.id,
      title:chapterForm.title,
      content:chapterForm.content,
      chapter_number:Number(chapterForm.chapter_number)
    };

    const result=chapterForm.id
      ?await supabase.from('chapters')
        .update(payload).eq('id',chapterForm.id).select().single()
      :await supabase.from('chapters')
        .insert(payload).select().single();

    if(result.error){
      say(result.error.message);
      return;
    }

    setChapterForm({...chapterForm,id:result.data.id});
    say('Chapitre sauvegardé.');
  }

  async function publishBook(){
    if(!selected||!configuredBackend)return;

    const {error}=await supabase
      .from('books')
      .update({published:true})
      .eq('id',selected.id)
      .eq('author_id',user.id);

    if(error){
      say(error.message);
    }else{
      say('Histoire publiée !');
      setPage('home');
      loadBooks();
    }
  }

  const visibleBooks=useMemo(()=>{
    return books.filter(book=>
      `${book.title} ${book.author_name} ${book.genre}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  },[books,query]);

  const featured=books[0]||demoBooks[0];

  const nav=[
    ['home','Accueil',BookOpen],
    ['discover','Découvrir',Compass],
    ['library','Bibliothèque',Library],
    ['studio','Studio',PenLine],
    ['profile','Profil',User]
  ];

  function go(nextPage){
    setPage(nextPage);
    setMobileNav(false);
    window.scrollTo?.({top:0,behavior:'smooth'});
  }

  return (
    <div className="app">
      <header className="topbar">
        <button
          className="brand"
          onClick={()=>go('home')}
          aria-label="Accueil ZYVORA"
        >
          <span className="brand-mark">Z</span>
          <span className="brand-word">
            ZYVORA
            <small>YOUR STORY. YOUR WORLD.</small>
          </span>
        </button>

        <div className="desktop-nav">
          {nav.map(([id,label,Icon])=>(
            <button
              key={id}
              className={page===id?'nav active':'nav'}
              onClick={()=>go(id)}
            >
              <Icon size={17}/>
              {label}
            </button>
          ))}
        </div>

        <div className="top-actions">
          {user
            ?<button className="icon-btn" onClick={logout} title="Déconnexion">
              <LogOut size={18}/>
            </button>
            :<button className="login-btn" onClick={()=>go('auth')}>
              Connexion
            </button>
          }

          <button
            className="icon-btn mobile-menu"
            onClick={()=>setMobileNav(!mobileNav)}
            aria-label="Ouvrir le menu"
          >
            {mobileNav?<X/>:<Menu/>}
          </button>
        </div>
      </header>

      {mobileNav&&(
        <div className="mobile-panel">
          {nav.map(([id,label,Icon])=>(
            <button key={id} onClick={()=>go(id)}>
              <Icon size={18}/>
              {label}
            </button>
          ))}
        </div>
      )}

      <main>
        {!configuredBackend&&(
          <div className="setup-banner">
            <Sparkles size={17}/>
            <span>
              <b>Mode aperçu</b> · Les histoires présentées sont des exemples.
              La connexion Supabase activera les comptes, les sauvegardes
              et les publications.
            </span>
          </div>
        )}

        {notice&&<div className="toast">{notice}</div>}

        {page==='home'&&(
          <>
            <section className="welcome-line">
              <span className="eyebrow">
                UN ESPACE POUR LES HISTOIRES QUI RESTENT
              </span>
              <h1>Entre dans ton prochain <em>univers.</em></h1>
              <p>Lis, découvre et écris des histoires qui te ressemblent.</p>
            </section>

            <section className="featured-panel">
              <div className="featured-copy">
                <span className="eyebrow">
                  <Sparkles size={13}/> SÉLECTION ZYVORA
                </span>
                <span className="featured-kicker">À LA UNE</span>
                <h2>{featured.title}</h2>
                <p className="featured-description">
                  {featured.description}
                </p>
                <div className="featured-meta">
                  <span>{featured.genre}</span>
                  <span>Par {featured.author_name}</span>
                </div>
                <div className="featured-actions">
                  <button
                    className="primary"
                    onClick={()=>openBook(featured)}
                  >
                    Lire l'histoire <ChevronRight size={17}/>
                  </button>
                  <button
                    className="round-action"
                    aria-label="Ajouter à la bibliothèque"
                    onClick={()=>toggleLibrary(featured)}
                  >
                    <Bookmark size={18}/>
                  </button>
                </div>
              </div>

              <button
                className="featured-cover"
                onClick={()=>openBook(featured)}
                aria-label={`Lire ${featured.title}`}
              >
                {featured.cover_url
                  ?<img src={featured.cover_url} alt={`Couverture de ${featured.title}`}/>
                  :<div className="cover-placeholder">
                    <span className="cover-ornament">✦</span>
                    <BookOpen size={48}/>
                    <b>{featured.title}</b>
                    <small>ZYVORA EDITIONS</small>
                  </div>
                }
              </button>
            </section>

            <section className="home-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">À DÉCOUVRIR</span>
                  <h2>Des histoires pour toi</h2>
                </div>
                <button className="text-link" onClick={()=>go('discover')}>
                  Tout voir <ChevronRight size={16}/>
                </button>
              </div>

              <div className="book-row">
                {visibleBooks.slice(0,8).map(book=>(
                  <BookCard
                    key={book.id}
                    book={book}
                    onOpen={openBook}
                  />
                ))}
              </div>
            </section>

            <section className="home-section category-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">CHOISIS TON AMBIANCE</span>
                  <h2>Explorer les genres</h2>
                </div>
              </div>

              <div className="genre-chips">
                {genres.map(genre=>(
                  <button
                    key={genre}
                    onClick={()=>{
                      setQuery(genre);
                      go('discover');
                    }}
                  >
                    {genre}<ChevronRight size={14}/>
                  </button>
                ))}
              </div>
            </section>

            <section className="author-callout">
              <div>
                <span className="eyebrow">TON HISTOIRE A SA PLACE ICI</span>
                <h2>Le prochain univers pourrait être le tien.</h2>
                <p>
                  Crée ton histoire, façonne tes personnages
                  et partage ton imagination.
                </p>
              </div>
              <button className="secondary" onClick={()=>go('studio')}>
                Ouvrir le studio <PenLine size={17}/>
              </button>
            </section>
          </>
        )}

        {page==='discover'&&(
          <section className="section page-section">
            <span className="eyebrow">TROUVE TON PROCHAIN COUP DE CŒUR</span>
            <h1>Découvrir</h1>

            <div className="searchbar">
              <Search/>
              <input
                value={query}
                onChange={event=>setQuery(event.target.value)}
                placeholder="Rechercher un livre, un auteur, un genre..."
              />
              {query&&(
                <button onClick={()=>setQuery('')}>
                  <X/>
                </button>
              )}
            </div>

            <div className="genres compact">
              {genres.map(genre=>(
                <button
                  key={genre}
                  className={query===genre?'chosen':''}
                  onClick={()=>setQuery(query===genre?'':genre)}
                >
                  {genre}
                </button>
              ))}
            </div>

            <div className="book-grid">
              {visibleBooks.map(book=>(
                <BookCard key={book.id} book={book} onOpen={openBook}/>
              ))}
            </div>

            {!visibleBooks.length&&(
              <p className="empty">
                Aucun livre ne correspond à cette recherche.
              </p>
            )}
          </section>
        )}

        {page==='library'&&(
          <section className="section page-section">
            <span className="eyebrow">TES LECTURES</span>
            <h1>Ma bibliothèque</h1>

            {!user
              ?<Empty
                message="Connecte-toi pour retrouver tes livres favoris."
                action="Se connecter"
                onClick={()=>go('auth')}
              />
              :<div className="book-grid">
                {books.filter(book=>library.includes(book.id)).map(book=>(
                  <BookCard key={book.id} book={book} onOpen={openBook}/>
                ))}
              </div>
            }
          </section>
        )}

        {page==='studio'&&(
          <section className="section page-section">
            <span className="eyebrow">TON ESPACE CRÉATIF</span>
            <h1>Studio d'écriture</h1>
            <p className="muted">
              Crée ton univers, organise tes chapitres et publie quand tu es prêt.
            </p>

            {!user
              ?<Empty
                message="Connecte-toi pour commencer à écrire et sauvegarder tes histoires."
                action="Se connecter"
                onClick={()=>go('auth')}
              />
              :(
                <form className="panel form-grid" onSubmit={createBook}>
                  <h3><Plus size={19}/> Nouveau livre</h3>

                  <label>
                    Titre
                    <input
                      required
                      maxLength="120"
                      value={bookForm.title}
                      onChange={event=>setBookForm({...bookForm,title:event.target.value})}
                      placeholder="Le titre de ton histoire"
                    />
                  </label>

                  <label>
                    Genre
                    <select
                      value={bookForm.genre}
                      onChange={event=>setBookForm({...bookForm,genre:event.target.value})}
                    >
                      {genres.map(genre=><option key={genre}>{genre}</option>)}
                    </select>
                  </label>

                  <label className="full">
                    Description
                    <textarea
                      required
                      rows="3"
                      value={bookForm.description}
                      onChange={event=>setBookForm({...bookForm,description:event.target.value})}
                      placeholder="Présente ton histoire en quelques lignes."
                    />
                  </label>

                  <label className="full">
  Couverture du livre
  <input
    type="file"
    accept="image/png,image/jpeg,image/webp"
    onChange={event=>{
      const file=event.target.files?.[0]||null;

      if(!file){
        setCoverFile(null);
        setCoverPreview('');
        return;
      }

      if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
        say('Choisis une image JPG, PNG ou WebP.');
        event.target.value='';
        return;
      }

      if(file.size>5*1024*1024){
        say('La couverture doit faire 5 Mo maximum.');
        event.target.value='';
        return;
      }

      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
      setBookForm({...bookForm,cover_url:''});
    }}
  />
  <small className="tiny">
    Choisis une image depuis ton téléphone (JPG, PNG ou WebP, 5 Mo maximum).
  </small>
</label>

{coverPreview&&(
  <div className="full" style={{display:'flex',alignItems:'center',gap:16,flexWrap:'wrap'}}>
    <img
      src={coverPreview}
      alt="Aperçu de la couverture"
      style={{width:112,height:160,objectFit:'cover',borderRadius:10,border:'1px solid #c6a36a'}}
    />
    <button
      className="secondary"
      type="button"
      onClick={()=>{
        setCoverFile(null);
        setCoverPreview('');
      }}
    >
      Retirer l'image
    </button>
  </div>
)}

<label className="full">
  Ou coller un lien d'image (facultatif)
  <input
    type="url"
    value={bookForm.cover_url}
    onChange={event=>{
      setBookForm({...bookForm,cover_url:event.target.value});
      setCoverFile(null);
      setCoverPreview('');
    }}
    placeholder="https://..."
  />
</label>
                    />
                  </label>

                  <button className="primary full" type="submit">
                    Créer le brouillon <PenLine size={17}/>
                  </button>
                </form>
              )
            }
          </section>
        )}

        {page==='editor'&&selected&&(
          <section className="section page-section">
            <button className="back" onClick={()=>go('studio')}>
              <ArrowLeft size={17}/> Retour au studio
            </button>
            <span className="eyebrow">MANUSCRIT</span>
            <h1>{selected.title}</h1>

            <form className="panel form-grid" onSubmit={saveChapter}>
              <label>
                Titre du chapitre
                <input
                  required
                  value={chapterForm.title}
                  onChange={event=>setChapterForm({...chapterForm,title:event.target.value})}
                />
              </label>

              <label>
                Numéro
                <input
                  type="number"
                  min="1"
                  value={chapterForm.chapter_number}
                  onChange={event=>setChapterForm({...chapterForm,chapter_number:event.target.value})}
                />
              </label>

              <label className="full">
                Texte du chapitre
                <textarea
                  className="writing-area"
                  required
                  rows="18"
                  value={chapterForm.content}
                  onChange={event=>setChapterForm({...chapterForm,content:event.target.value})}
                  placeholder="Ton histoire commence ici..."
                />
              </label>

              <button className="primary" type="submit">
                <Save size={17}/> Sauvegarder le chapitre
              </button>

              <button className="secondary" type="button" onClick={publishBook}>
                <Send size={17}/> Publier le livre
              </button>
            </form>
          </section>
        )}

        {page==='reader'&&selected&&(
          <section className="section page-section">
            <button className="back" onClick={()=>go('discover')}>
              <ArrowLeft size={17}/> Retour
            </button>

            <div className="reader-head">
              <div className="cover large">
                {selected.cover_url
                  ?<img src={selected.cover_url} alt="Couverture"/>
                  :<BookOpen size={55}/>
                }
              </div>

              <div>
                <span className="eyebrow">{selected.genre}</span>
                <h1>{selected.title}</h1>
                <p className="muted">Par {selected.author_name}</p>
                <p>{selected.description}</p>
                <button className="secondary" onClick={()=>toggleLibrary(selected)}>
                  <Heart size={17}/> Ajouter à ma bibliothèque
                </button>
              </div>
            </div>

            <div className="reader-content">
              {activeChapter
                ?<>
                  <button className="back" onClick={()=>setActiveChapter(null)}>
                    <ArrowLeft size={17}/> Tous les chapitres
                  </button>
                  <h2>{activeChapter.title}</h2>
                  <article className="chapter-text">
                    {activeChapter.content}
                  </article>
                </>
                :<>
                  <h2>Chapitres</h2>
                  {chapters.length
                    ?chapters.map(chapter=>(
                      <button
                        className="chapter-row"
                        key={chapter.id}
                        onClick={()=>setActiveChapter(chapter)}
                      >
                        <span>
                          Chapitre {chapter.chapter_number} · {chapter.title}
                        </span>
                        <BookOpen size={17}/>
                      </button>
                    ))
                    :<p className="empty">
                      Aucun chapitre publié pour le moment.
                      Les histoires de démonstration servent uniquement
                      à prévisualiser l'interface.
                    </p>
                  }
                </>
              }
            </div>
          </section>
        )}

        {page==='auth'&&(
          <section className="auth-wrap">
            <div className="auth-card">
              <span className="eyebrow">BIENVENUE DANS TON UNIVERS</span>
              <h1>
                {authMode==='login'?'Ravi de te revoir.':'Rejoins ZYVORA.'}
              </h1>
              <p className="muted">
                {authMode==='login'
                  ?'Connecte-toi pour retrouver tes histoires.'
                  :'Crée ton compte lecteur et auteur.'
                }
              </p>

              <form onSubmit={authenticate}>
                {authMode==='signup'&&(
                  <label>
                    Nom affiché
                    <input
                      required
                      value={displayName}
                      onChange={event=>setDisplayName(event.target.value)}
                      placeholder="Ton nom ou pseudo"
                    />
                  </label>
                )}

                <label>
                  E-mail
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={event=>setEmail(event.target.value)}
                    placeholder="toi@exemple.com"
                  />
                </label>

                <label>
                  Mot de passe
                  <input
                    type="password"
                    required
                    minLength="8"
                    value={password}
                    onChange={event=>setPassword(event.target.value)}
                    placeholder="8 caractères minimum"
                  />
                </label>

                <button className="primary full" disabled={loading}>
                  {loading
                    ?'Patiente...'
                    :authMode==='login'
                      ?'Se connecter'
                      :'Créer mon compte'
                  }
                </button>
              </form>

              <button
                className="text-link switch-auth"
                onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}
              >
                {authMode==='login'
                  ?'Pas encore de compte ? Inscris-toi'
                  :'Déjà membre ? Connecte-toi'
                }
              </button>

              <p className="tiny">
                La récupération du mot de passe et la connexion Google
                seront activées dans une prochaine étape de configuration.
              </p>
            </div>
          </section>
        )}

        {page==='profile'&&(
          <section className="section page-section">
            <span className="eyebrow">TON ESPACE</span>
            <h1>Profil</h1>

            {user
              ?<div className="panel">
                <div className="avatar"><User/></div>
                <h2>{user.user_metadata?.display_name||'Membre ZYVORA'}</h2>
                <p className="muted">{user.email}</p>
                <button className="secondary" onClick={logout}>
                  Se déconnecter <LogOut size={17}/>
                </button>
              </div>
              :<Empty
                message="Connecte-toi pour accéder à ton profil."
                action="Se connecter"
                onClick={()=>go('auth')}
              />
            }
          </section>
        )}
      </main>

      <footer>
        <div className="brand footer-brand">
          <span className="brand-mark">Z</span>
          <span className="brand-word">
            ZYVORA
            <small>YOUR STORY. YOUR WORLD.</small>
          </span>
        </div>
        <p>Les histoires nous rapprochent.</p>
        <span className="tiny">© 2026 ZYVORA · Your Story. Your World.</span>
      </footer>

      <nav className="bottom-nav">
        {nav.map(([id,label,Icon])=>(
          <button
            key={id}
            className={page===id?'bottom-active':''}
            onClick={()=>go(id)}
          >
            <Icon size={19}/>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function BookCard({book,onOpen}){
  return (
    <button className="book-card" onClick={()=>onOpen(book)}>
      <div className="cover">
        {book.cover_url
          ?<img src={book.cover_url} alt={`Couverture de ${book.title}`}/>
          :<div className="cover-placeholder small-cover">
            <BookOpen size={29}/>
            <span>{book.title}</span>
            <small>ZYVORA</small>
          </div>
        }
      </div>
      <div className="book-meta">
        <span className="genre-label">{book.genre}</span>
        <b>{book.title}</b>
        <small>{book.author_name}</small>
      </div>
    </button>
  );
}

function Empty({message,action,onClick}){
  return (
    <div className="empty-state">
      <BookMarked size={35}/>
      <p>{message}</p>
      <button className="primary" onClick={onClick}>{action}</button>
    </div>
  );
}
