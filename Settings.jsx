
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  ArrowLeft, User, ShieldCheck, Bell, BookOpen, Moon, Sun,
  Palette, Globe, VolumeX, Ban, Crown, Info, HelpCircle,
  FileText, LogOut, ChevronRight, Check, Minus, Plus,
  Lock, X, Search
} from 'lucide-react';

const readSaved = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const languages = [
  { value: 'fr', label: 'Français', native: 'Français' },
  { value: 'en', label: 'Anglais', native: 'English' },
  { value: 'es', label: 'Espagnol', native: 'Español' },
  { value: 'ht', label: 'Créole haïtien', native: 'Kreyòl ayisyen' }
];

const themes = {
  prune: {
    name: 'Prune profond',
    colors: {
      '--plum': '#281326',
      '--plum-dark': '#1b0d1b',
      '--plum-deep': '#140a15',
      '--plum-light': '#493044',
      '--cream': '#f4ecdf',
      '--cream-muted': '#d8cbbb',
      '--gold': '#d4af37'
    }
  },
  bordeaux: {
    name: 'Bordeaux',
    colors: {
      '--plum': '#421522',
      '--plum-dark': '#2b0d17',
      '--plum-deep': '#1b080e',
      '--plum-light': '#64283b',
      '--cream': '#f5eee6',
      '--cream-muted': '#d9c8c1',
      '--gold': '#e5bd69'
    }
  },
  nuit: {
    name: 'Nuit élégante',
    colors: {
      '--plum': '#172033',
      '--plum-dark': '#101725',
      '--plum-deep': '#090f19',
      '--plum-light': '#293c59',
      '--cream': '#edf1f7',
      '--cream-muted': '#c5cedb',
      '--gold': '#d8bd80'
    }
  }
};

export default function Settings({
  onBack,
  onProfile,
  onNotifications,
  onHelp,
  onPolicies,
  onLogout
}) {
  const [activePanel, setActivePanel] = useState('');
  const [darkMode, setDarkMode] = useState(() =>
    readSaved('zyvora-dark-mode', true)
  );
  const [theme, setTheme] = useState(() =>
    readSaved('zyvora-theme', 'prune')
  );
  const [fontSize, setFontSize] = useState(() =>
    readSaved('zyvora-font-size', 18)
  );
  const [lineSpacing, setLineSpacing] = useState(() =>
    readSaved('zyvora-line-spacing', 1.8)
  );
  const [readingBackground, setReadingBackground] = useState(() =>
    readSaved('zyvora-reading-background', 'cream')
  );
  const [hidePreviews, setHidePreviews] = useState(() =>
    readSaved('zyvora-hide-previews', false)
  );
  const [language, setLanguage] = useState(() =>
    localStorage.getItem('zyvora-language') || 'fr'
  );

  const [currentUserId, setCurrentUserId] = useState(null);
  const [relationships, setRelationships] = useState([]);
  const [accountSearch, setAccountSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [relationshipLoading, setRelationshipLoading] = useState(false);
  const [relationshipBusy, setRelationshipBusy] = useState('');

  const selectedLanguage =
    languages.find(item => item.value === language) || languages[0];

  const changeLanguage = value => {
    setLanguage(value);
    localStorage.setItem('zyvora-language', value);
    window.dispatchEvent(
      new CustomEvent('zyvora-language-change', { detail: value })
    );
  };

  useEffect(() => {
    localStorage.setItem('zyvora-dark-mode', JSON.stringify(darkMode));
    localStorage.setItem('zyvora-theme', JSON.stringify(theme));
    localStorage.setItem('zyvora-font-size', JSON.stringify(fontSize));
    localStorage.setItem('zyvora-line-spacing', JSON.stringify(lineSpacing));
    localStorage.setItem(
      'zyvora-reading-background',
      JSON.stringify(readingBackground)
    );
    localStorage.setItem('zyvora-hide-previews', JSON.stringify(hidePreviews));

    const root = document.documentElement;
    const selectedTheme = themes[theme] || themes.prune;

    Object.entries(selectedTheme.colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    root.dataset.zyvoraTheme = darkMode ? 'dark' : 'light';
    root.style.setProperty('--zyvora-reader-size', `${fontSize}px`);
    root.style.setProperty('--zyvora-reader-line', String(lineSpacing));

    const readerColors = {
      cream: '#f4ecdf',
      white: '#ffffff',
      dark: '#211a24'
    };

    root.style.setProperty(
      '--zyvora-reader-background',
      readerColors[readingBackground]
    );
    root.style.setProperty(
      '--zyvora-reader-text',
      readingBackground === 'dark' ? '#f4ecdf' : '#281326'
    );
  }, [
    darkMode,
    theme,
    fontSize,
    lineSpacing,
    readingBackground,
    hidePreviews
  ]);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        console.error('Lecture du compte impossible:', error.message);
        return;
      }

      setCurrentUserId(data.user?.id || null);
    });

    return () => {
      active = false;
    };
  }, []);

  const loadRelationships = async () => {
    if (!currentUserId) return;

    setRelationshipLoading(true);

    const { data, error } = await supabase
      .from('account_relationships')
      .select(`
        id,
        target_id,
        kind,
        created_at,
        target:profiles!account_relationships_target_id_fkey(
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('owner_id', currentUserId)
      .eq('kind', activePanel === 'muted' ? 'muted' : 'blocked')
      .order('created_at', { ascending: false });

    setRelationshipLoading(false);

    if (error) {
      console.error('Chargement de la liste impossible:', error.message);
      return;
    }

    setRelationships(data || []);
  };

  useEffect(() => {
    if (activePanel === 'muted' || activePanel === 'blocked') {
      setAccountSearch('');
      setSearchResults([]);
      loadRelationships();
    }
  }, [activePanel, currentUserId]);

  const searchAccounts = async value => {
    setAccountSearch(value);

    if (!value.trim() || !currentUserId) {
      setSearchResults([]);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .neq('id', currentUserId)
      .ilike('display_name', `%${value.trim()}%`)
      .order('display_name', { ascending: true })
      .limit(12);

    if (error) {
      console.error('Recherche de comptes impossible:', error.message);
      setSearchResults([]);
      return;
    }

    const alreadyListed = new Set(
      relationships.map(item => item.target_id)
    );

    setSearchResults(
      (data || []).filter(item => !alreadyListed.has(item.id))
    );
  };

  const saveRelationship = async (targetId, kind) => {
    if (!currentUserId || !targetId) return;

    const key = `${targetId}-${kind}`;
    setRelationshipBusy(key);

    const { error } = await supabase
      .from('account_relationships')
      .insert({
        owner_id: currentUserId,
        target_id: targetId,
        kind
      });

    setRelationshipBusy('');

    if (error) {
      console.error('Enregistrement impossible:', error.message);
      window.alert(error.message);
      return;
    }

    setAccountSearch('');
    setSearchResults([]);
    await loadRelationships();
  };

  const removeRelationship = async item => {
    setRelationshipBusy(item.id);

    const { error } = await supabase
      .from('account_relationships')
      .delete()
      .eq('id', item.id)
      .eq('owner_id', currentUserId);

    setRelationshipBusy('');

    if (error) {
      console.error('Suppression impossible:', error.message);
      window.alert(error.message);
      return;
    }

    await loadRelationships();
  };

  const openPanel = panel => setActivePanel(panel);

  const groups = [
    {
      title: 'PROFIL & COMPTE',
      items: [
        {
          icon: User,
          title: 'Profil et informations personnelles',
          description: 'Retrouver ton profil ZYVORA',
          action: onProfile
        },
        {
          icon: ShieldCheck,
          title: 'Sécurité du compte',
          description: 'Informations sur la sécurité',
          action: () => openPanel('security')
        }
      ]
    },
    {
      title: 'PRÉFÉRENCES',
      items: [
        {
          icon: Bell,
          title: 'Notifications',
          description: 'Activer les notifications',
          action: onNotifications
        },
        {
          icon: BookOpen,
          title: 'Préférences de lecture',
          description: 'Taille du texte, espacement et fond',
          action: () => openPanel('reading')
        },
        {
          icon: darkMode ? Moon : Sun,
          title: 'Mode sombre',
          description: darkMode
            ? 'Le mode sombre est activé'
            : 'Le mode clair est activé',
          value: darkMode ? 'Activé' : 'Désactivé',
          action: () => setDarkMode(value => !value)
        },
        {
          icon: Palette,
          title: 'Personnaliser le thème',
          description: 'Choisir les couleurs de ZYVORA',
          action: () => openPanel('theme')
        },
        {
          icon: Globe,
          title: 'Langue de l’application',
          description: 'Langue actuelle',
          value: selectedLanguage.native,
          action: () => openPanel('language')
        }
      ]
    },
    {
      title: 'CONFIDENTIALITÉ & SÉCURITÉ',
      items: [
        {
          icon: Lock,
          title: 'Confidentialité',
          description: 'Gérer les préférences de confidentialité',
          action: () => openPanel('privacy')
        },
        {
          icon: VolumeX,
          title: 'Comptes mis en sourdine',
          description: 'Informations sur les comptes masqués',
          action: () => openPanel('muted')
        },
        {
          icon: Ban,
          title: 'Comptes bloqués',
          description: 'Informations sur les comptes bloqués',
          action: () => openPanel('blocked')
        }
      ]
    },
    {
      title: 'ABONNEMENTS',
      items: [
        {
          icon: Crown,
          title: 'Abonnement Premium',
          description: 'Découvrir les avantages Premium',
          action: () => openPanel('premium')
        }
      ]
    },
    {
      title: 'ZYVORA',
      items: [
        {
          icon: Info,
          title: 'À propos de ZYVORA',
          description: 'YOUR STORY. YOUR WORLD.',
          value: 'ZYVORA',
          action: () => openPanel('about')
        },
        {
          icon: HelpCircle,
          title: 'Centre d’aide',
          description: 'Obtenir de l’aide',
          action: onHelp
        },
        {
          icon: FileText,
          title: 'Règles et politiques',
          description: 'Consulter les règles',
          action: onPolicies
        }
      ]
    }
  ];

  const panelTitle = {
    reading: 'Préférences de lecture',
    theme: 'Personnaliser le thème',
    privacy: 'Confidentialité',
    muted: 'Comptes mis en sourdine',
    blocked: 'Comptes bloqués',
    premium: 'ZYVORA Premium',
    security: 'Sécurité du compte',
    language: 'Langue de l’application',
    about: 'À propos de ZYVORA'
  };

  const changeFontSize = amount => {
    setFontSize(current => Math.min(26, Math.max(14, current + amount)));
  };

  const renderPanel = () => {
    if (!activePanel) return null;

    return (
      <div className="settings-panel">
        <div className="settings-panel-heading">
          <button
            type="button"
            className="settings-panel-back"
            onClick={() => setActivePanel('')}
          >
            <ArrowLeft size={18} />
            Retour aux paramètres
          </button>

          <button
            type="button"
            className="settings-panel-close"
            onClick={() => setActivePanel('')}
            aria-label="Fermer"
          >
            <X size={19} />
          </button>
        </div>

        <h2>{panelTitle[activePanel]}</h2>

        {activePanel === 'reading' && (
          <div className="settings-panel-content">
            <div className="settings-option">
              <strong>Taille du texte</strong>
              <p className="muted">Ajuste le confort de lecture.</p>

              <div className="settings-adjust">
                <button
                  type="button"
                  onClick={() => changeFontSize(-1)}
                  disabled={fontSize <= 14}
                  aria-label="Diminuer la taille du texte"
                >
                  <Minus size={17} />
                </button>

                <strong>{fontSize}px</strong>

                <button
                  type="button"
                  onClick={() => changeFontSize(1)}
                  disabled={fontSize >= 26}
                  aria-label="Augmenter la taille du texte"
                >
                  <Plus size={17} />
                </button>
              </div>
            </div>

            <div className="settings-option">
              <strong>Espacement des lignes</strong>
              <div className="settings-choice-list">
                {[1.5, 1.8, 2].map(value => (
                  <button
                    type="button"
                    key={value}
                    className={lineSpacing === value ? 'selected' : ''}
                    onClick={() => setLineSpacing(value)}
                  >
                    {value === 1.5 ? 'Serré' : value === 1.8 ? 'Normal' : 'Aéré'}
                    {lineSpacing === value && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-option">
              <strong>Fond de lecture</strong>
              <div className="settings-choice-list">
                {[
                  { value: 'cream', label: 'Crème papier' },
                  { value: 'white', label: 'Blanc' },
                  { value: 'dark', label: 'Sombre' }
                ].map(option => (
                  <button
                    type="button"
                    key={option.value}
                    className={readingBackground === option.value ? 'selected' : ''}
                    onClick={() => setReadingBackground(option.value)}
                  >
                    {option.label}
                    {readingBackground === option.value && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="settings-reading-preview"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: lineSpacing,
                background: readingBackground === 'cream'
                  ? '#f4ecdf'
                  : readingBackground === 'white'
                    ? '#ffffff'
                    : '#211a24',
                color: readingBackground === 'dark' ? '#f4ecdf' : '#281326'
              }}
            >
              <strong>Aperçu de lecture</strong>
              <p>
                Chaque histoire commence par une page blanche.
                À toi d’y écrire ton propre univers.
              </p>
            </div>
          </div>
        )}

        {activePanel === 'theme' && (
          <div className="settings-panel-content">
            <p className="muted">
              Choisis l’ambiance visuelle de ton espace ZYVORA.
            </p>

            <div className="settings-theme-list">
              {Object.entries(themes).map(([key, item]) => (
                <button
                  type="button"
                  key={key}
                  className={`settings-theme-option ${theme === key ? 'selected' : ''}`}
                  onClick={() => setTheme(key)}
                >
                  <span
                    className="settings-theme-preview"
                    style={{
                      background: item.colors['--plum-deep'],
                      borderColor: item.colors['--gold']
                    }}
                  >
                    <span style={{ background: item.colors['--plum-light'] }} />
                    <span style={{ background: item.colors['--gold'] }} />
                    <span style={{ background: item.colors['--cream'] }} />
                  </span>

                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {key === 'prune'
                        ? 'Prune profond, crème papier et or doux'
                        : key === 'bordeaux'
                          ? 'Bordeaux chaleureux et or'
                          : 'Bleu nuit et tons doux'}
                    </small>
                  </span>

                  {theme === key && <Check size={18} />}
                </button>
              ))}
            </div>

            <div className="settings-option">
              <strong>Apparence</strong>
              <div className="settings-choice-list">
                <button
                  type="button"
                  className={darkMode ? 'selected' : ''}
                  onClick={() => setDarkMode(true)}
                >
                  <Moon size={16} /> Mode sombre
                  {darkMode && <Check size={16} />}
                </button>
                <button
                  type="button"
                  className={!darkMode ? 'selected' : ''}
                  onClick={() => setDarkMode(false)}
                >
                  <Sun size={16} /> Mode clair
                  {!darkMode && <Check size={16} />}
                </button>
              </div>
            </div>
          </div>
        )}

        {activePanel === 'privacy' && (
          <div className="settings-panel-content">
            <div className="settings-info-card">
              <ShieldCheck size={23} />
              <div>
                <strong>Ta confidentialité compte.</strong>
                <p>
                  Les préférences ci-dessous sont enregistrées sur cet appareil.
                  Elles ne modifient pas encore les autorisations de ton compte
                  sur le serveur.
                </p>
              </div>
            </div>

            <div className="settings-option settings-switch-row">
              <span>
                <strong>Masquer les aperçus de lecture</strong>
                <small>
                  Masquer les aperçus dans cette interface lorsqu’ils seront pris en charge.
                </small>
              </span>
              <input
                type="checkbox"
                checked={hidePreviews}
                onChange={event => setHidePreviews(event.target.checked)}
              />
            </div>

            <p className="settings-note">
              Pour rendre un profil privé ou gérer les autorisations de messages,
              il faudra relier ces réglages aux profils et aux règles de sécurité
              de Supabase.
            </p>
          </div>
        )}

        {(activePanel === 'muted' || activePanel === 'blocked') && (
          <div className="settings-panel-content">
            <div className="settings-info-card">
              {activePanel === 'muted' ? <VolumeX size={23} /> : <Ban size={23} />}
              <div>
                <strong>
                  {activePanel === 'muted'
                    ? 'Masquer les publications'
                    : 'Bloquer un compte'}
                </strong>
                <p>
                  {activePanel === 'muted'
                    ? 'Les comptes mis en sourdine sont enregistrés dans ta liste. Tu peux retirer cette sourdine à tout moment.'
                    : 'Les comptes bloqués sont enregistrés dans ta liste. Les règles de sécurité empêchent les messages et commentaires entre les comptes concernés.'}
                </p>
              </div>
            </div>

            {!currentUserId ? (
              <p className="settings-note">
                Connecte-toi pour gérer cette liste.
              </p>
            ) : (
              <>
                <div className="settings-account-search">
                  <Search size={18} />
                  <input
                    type="search"
                    value={accountSearch}
                    onChange={event => searchAccounts(event.target.value)}
                    placeholder="Rechercher un nom de compte..."
                    aria-label="Rechercher un compte"
                  />
                </div>

                {searchResults.length > 0 && (
                  <div className="settings-account-list">
                    <strong>Résultats de recherche</strong>

                    {searchResults.map(account => (
                      <div className="settings-account-row" key={account.id}>
                        <span className="settings-account-avatar">
                          {account.avatar_url
                            ? <img src={account.avatar_url} alt="" />
                            : <User size={19} />}
                        </span>

                        <span className="settings-account-name">
                          {account.display_name || 'Membre ZYVORA'}
                        </span>

                        <button
                          type="button"
                          className="settings-account-action"
                          disabled={
                            relationshipBusy ===
                            `${account.id}-${activePanel === 'muted' ? 'muted' : 'blocked'}`
                          }
                          onClick={() => saveRelationship(
                            account.id,
                            activePanel === 'muted' ? 'muted' : 'blocked'
                          )}
                        >
                          {activePanel === 'muted'
                            ? 'Mettre en sourdine'
                            : 'Bloquer'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {accountSearch.trim() && searchResults.length === 0 && (
                  <p className="settings-note">
                    Aucun compte trouvé ou déjà présent dans cette liste.
                  </p>
                )}

                <div className="settings-account-list">
                  <strong>
                    {activePanel === 'muted'
                      ? 'Comptes mis en sourdine'
                      : 'Comptes bloqués'}
                    {' '}({relationships.length})
                  </strong>

                  {relationshipLoading ? (
                    <p className="settings-note">Chargement de la liste...</p>
                  ) : relationships.length === 0 ? (
                    <p className="settings-note">
                      Aucun compte dans cette liste pour le moment.
                    </p>
                  ) : (
                    relationships.map(item => (
                      <div className="settings-account-row" key={item.id}>
                        <span className="settings-account-avatar">
                          {item.target?.avatar_url
                            ? <img src={item.target.avatar_url} alt="" />
                            : <User size={19} />}
                        </span>

                        <span className="settings-account-name">
                          {item.target?.display_name || 'Membre ZYVORA'}
                        </span>

                        <button
                          type="button"
                          className="settings-account-remove"
                          disabled={relationshipBusy === item.id}
                          onClick={() => removeRelationship(item)}
                        >
                          {activePanel === 'muted'
                            ? 'Réactiver'
                            : 'Débloquer'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {activePanel === 'premium' && (
          <div className="settings-panel-content">
            <div className="settings-premium-card">
              <Crown size={34} />
              <h3>ZYVORA Premium</h3>
              <p>
                Une expérience enrichie pour les lecteurs et les auteurs.
              </p>
            </div>

            <div className="settings-option">
              <strong>Les avantages prévus</strong>
              <ul>
                <li>Personnalisation avancée de l’expérience.</li>
                <li>Options supplémentaires pour les auteurs.</li>
                <li>Fonctionnalités exclusives de lecture.</li>
              </ul>
            </div>

            <p className="settings-note">
              Les abonnements et les paiements ne sont pas encore activés.
              Aucun paiement ne sera effectué depuis cette page.
            </p>
          </div>
        )}

        {activePanel === 'security' && (
          <div className="settings-panel-content">
            <div className="settings-info-card">
              <ShieldCheck size={23} />
              <div>
                <strong>Protection de ton compte</strong>
                <p>
                  Ton compte utilise l’authentification Supabase. Pour modifier
                  ton mot de passe ou ton adresse e-mail, utilise les fonctions
                  de gestion de compte disponibles dans ton profil.
                </p>
              </div>
            </div>
          </div>
        )}

        {activePanel === 'language' && (
          <div className="settings-panel-content">
            <p className="muted">
              Choisis la langue que tu souhaites utiliser sur ZYVORA.
            </p>

            <div className="settings-choice-list">
              {languages.map(option => (
                <button
                  type="button"
                  key={option.value}
                  className={language === option.value ? 'selected' : ''}
                  onClick={() => changeLanguage(option.value)}
                >
                  <span>
                    <strong>{option.native}</strong>
                    {option.value !== 'fr' && (
                      <small className="settings-language-label">
                        {option.label}
                      </small>
                    )}
                  </span>
                  {language === option.value && <Check size={18} />}
                </button>
              ))}
            </div>

            <p className="settings-note">
              Ton choix est enregistré sur cet appareil. La traduction complète
              des pages de ZYVORA sera activée dans une prochaine étape.
            </p>
          </div>
        )}

        {activePanel === 'about' && (
          <div className="settings-panel-content">
            <div className="settings-premium-card">
              <BookOpen size={34} />
              <h3>ZYVORA</h3>
              <p>YOUR STORY. YOUR WORLD.</p>
            </div>
            <p className="settings-note">
              Un espace pour découvrir des histoires, lire, écrire et partager
              ton imagination.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="section page-section settings-page">
      <button className="back" onClick={onBack}>
        <ArrowLeft size={17} /> Retour au profil
      </button>

      <div className="settings-heading">
        <span className="eyebrow">TON ESPACE PERSONNEL</span>
        <h1>Paramètres</h1>
        <p className="muted">
          Gère ton compte et personnalise ton expérience ZYVORA.
        </p>
      </div>

      {renderPanel()}

      {!activePanel && groups.map(group => (
        <section className="settings-group" key={group.title}>
          <h2>{group.title}</h2>

          <div className="settings-list">
            {group.items.map(item => {
              const Icon = item.icon;

              return (
                <button
                  type="button"
                  key={item.title}
                  className="settings-item"
                  onClick={item.action}
                  disabled={!item.action}
                >
                  <span className="settings-icon">
                    <Icon size={19} />
                  </span>

                  <span className="settings-item-copy">
                    <strong>{item.title}</strong>
                    <small>{item.description}</small>
                  </span>

                  {item.value ? (
                    <span className="settings-value">{item.value}</span>
                  ) : (
                    <ChevronRight size={18} className="settings-chevron" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {!activePanel && (
        <section className="settings-group settings-session">
          <h2>SESSION</h2>

          <button
            type="button"
            className="settings-item settings-logout"
            onClick={onLogout}
          >
            <span className="settings-icon">
              <LogOut size={19} />
            </span>

            <span className="settings-item-copy">
              <strong>Se déconnecter</strong>
              <small>Fermer ta session ZYVORA</small>
            </span>

            <ChevronRight size={18} className="settings-chevron" />
          </button>
        </section>
      )}

      <style>{`
        .settings-panel {
          margin: 18px 0 24px;
          padding: 18px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 16px;
          background: var(--plum-dark, #1b0d1b);
          color: var(--cream, #f4ecdf);
        }

        .settings-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .settings-panel-back,
        .settings-panel-close {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 0;
          background: transparent;
          color: var(--cream, #f4ecdf);
          cursor: pointer;
          font: inherit;
        }

        .settings-panel-close {
          padding: 7px;
        }

        .settings-panel h2 {
          margin: 0 0 18px;
          color: var(--cream, #f4ecdf);
        }

        .settings-panel-content {
          display: grid;
          gap: 18px;
        }

        .settings-account-search {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 12px;
          background: rgba(255,255,255,.045);
        }

        .settings-account-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--cream, #f4ecdf);
          font: inherit;
        }

        .settings-account-list {
          display: grid;
          gap: 10px;
        }

        .settings-account-list > strong {
          font-size: .92rem;
        }

        .settings-account-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 12px;
          background: rgba(255,255,255,.035);
        }

        .settings-account-avatar {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          overflow: hidden;
          border-radius: 50%;
          background: var(--plum-light, #493044);
          color: var(--cream, #f4ecdf);
        }

        .settings-account-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .settings-account-name {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
          font-size: .9rem;
        }

        .settings-account-action,
        .settings-account-remove {
          border: 1px solid var(--gold, #d4af37);
          border-radius: 9px;
          padding: 8px 10px;
          background: rgba(212,175,55,.08);
          color: var(--cream, #f4ecdf);
          font: inherit;
          font-size: .78rem;
          cursor: pointer;
        }

        .settings-account-remove {
          border-color: var(--plum-light, #493044);
          background: transparent;
        }

        .settings-account-action:disabled,
        .settings-account-remove:disabled {
          opacity: .5;
          cursor: wait;
        }

        .settings-option {
          display: grid;
          gap: 10px;
          padding: 14px;
          border-radius: 12px;
          background: rgba(255,255,255,.045);
        }

        .settings-option p,
        .settings-note {
          margin: 0;
          font-size: .88rem;
          line-height: 1.6;
          opacity: .78;
        }

        .settings-adjust {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 24px;
        }

        .settings-adjust button {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 50%;
          background: var(--plum, #281326);
          color: var(--cream, #f4ecdf);
          cursor: pointer;
        }

        .settings-adjust button:disabled {
          opacity: .35;
          cursor: not-allowed;
        }

        .settings-choice-list {
          display: grid;
          gap: 8px;
        }

        .settings-choice-list button {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          width: 100%;
          padding: 12px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 10px;
          background: transparent;
          color: var(--cream, #f4ecdf);
          text-align: left;
          cursor: pointer;
          font: inherit;
        }

        .settings-choice-list button.selected {
          border-color: var(--gold, #d4af37);
          background: rgba(212,175,55,.09);
        }

        .settings-choice-list button:disabled {
          opacity: 1;
          cursor: default;
        }

        .settings-choice-list button > span:first-child {
          display: grid;
          gap: 4px;
        }

        .settings-language-label {
          font-size: .8rem;
          opacity: .7;
        }

        .settings-reading-preview {
          padding: 18px;
          border-radius: 12px;
        }

        .settings-reading-preview p {
          margin-bottom: 0;
        }

        .settings-theme-list {
          display: grid;
          gap: 10px;
        }

        .settings-theme-option {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 12px;
          background: transparent;
          color: var(--cream, #f4ecdf);
          text-align: left;
          cursor: pointer;
        }

        .settings-theme-option.selected {
          border-color: var(--gold, #d4af37);
          background: rgba(212,175,55,.08);
        }

        .settings-theme-option > span:nth-child(2) {
          display: grid;
          flex: 1;
          gap: 4px;
        }

        .settings-theme-option small {
          opacity: .7;
          line-height: 1.4;
        }

        .settings-theme-preview {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          width: 58px;
          height: 48px;
          border: 1px solid;
          border-radius: 9px;
          flex-shrink: 0;
        }

        .settings-theme-preview span {
          width: 9px;
          height: 24px;
          border-radius: 4px;
        }

        .settings-info-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 15px;
          border: 1px solid var(--plum-light, #493044);
          border-radius: 12px;
          background: rgba(255,255,255,.045);
        }

        .settings-info-card > svg {
          flex-shrink: 0;
          color: var(--gold, #d4af37);
        }

        .settings-info-card p {
          margin: 7px 0 0;
          font-size: .88rem;
          line-height: 1.6;
          opacity: .78;
        }

        .settings-switch-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .settings-switch-row span {
          display: grid;
          gap: 5px;
        }

        .settings-switch-row small {
          font-size: .82rem;
          line-height: 1.5;
          opacity: .7;
        }

        .settings-switch-row input {
          width: 20px;
          height: 20px;
          accent-color: var(--gold, #d4af37);
          flex-shrink: 0;
        }

        .settings-premium-card {
          display: grid;
          justify-items: center;
          gap: 10px;
          padding: 25px 16px;
          border: 1px solid var(--gold, #d4af37);
          border-radius: 14px;
          background: rgba(212,175,55,.08);
          text-align: center;
        }

        .settings-premium-card svg {
          color: var(--gold, #d4af37);
        }

        .settings-premium-card h3,
        .settings-premium-card p {
          margin: 0;
        }

        .settings-premium-card p {
          font-size: .9rem;
          opacity: .75;
        }

        .settings-option ul {
          margin: 0;
          padding-left: 20px;
          line-height: 1.8;
          font-size: .9rem;
        }

        .settings-page [data-zyvora-theme="light"] {
          color-scheme: light;
        }

        html[data-zyvora-theme="light"] body {
          background: #f4ecdf;
          color: #281326;
        }

        html[data-zyvora-theme="light"] .settings-panel {
          background: #fffaf3;
          color: #281326;
        }

        html[data-zyvora-theme="light"] .settings-panel h2,
        html[data-zyvora-theme="light"] .settings-panel-back,
        html[data-zyvora-theme="light"] .settings-panel-close,
        html[data-zyvora-theme="light"] .settings-choice-list button,
        html[data-zyvora-theme="light"] .settings-theme-option {
          color: #281326;
        }

        html[data-zyvora-theme="light"] .settings-option,
        html[data-zyvora-theme="light"] .settings-info-card {
          background: rgba(40,19,38,.045);
        }

        html[data-zyvora-theme="light"] .settings-adjust button {
          color: #281326;
        }

        .reader-content {
          font-size: var(--zyvora-reader-size, 18px) !important;
          line-height: var(--zyvora-reader-line, 1.8) !important;
        }
      `}</style>
    </section>
  );
}
