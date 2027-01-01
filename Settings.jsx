import React from 'react';
import {
  ArrowLeft, User, ShieldCheck, Bell, BookOpen, Moon,
  Palette, Globe, VolumeX, Ban, Crown, Info, HelpCircle,
  FileText, LogOut, ChevronRight
} from 'lucide-react';

export default function Settings({
  onBack,
  onProfile,
  onNotifications,
  onHelp,
  onPolicies,
  onLogout
}) {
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
          description: 'Disponible prochainement',
          soon: true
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
          description: 'Personnaliser ta lecture',
          soon: true
        },
        {
          icon: Moon,
          title: 'Mode sombre',
          description: 'Thème actuellement utilisé',
          value: 'Activé'
        },
        {
          icon: Palette,
          title: 'Personnaliser le thème',
          description: 'Choisir les couleurs',
          soon: true
        },
        {
          icon: Globe,
          title: 'Langue de l’application',
          description: 'Langue actuelle',
          value: 'Français'
        }
      ]
    },
    {
      title: 'CONFIDENTIALITÉ & SÉCURITÉ',
      items: [
        {
          icon: VolumeX,
          title: 'Comptes mis en sourdine',
          description: 'Gérer les comptes masqués',
          soon: true
        },
        {
          icon: Ban,
          title: 'Comptes bloqués',
          description: 'Gérer les comptes bloqués',
          soon: true
        }
      ]
    },
    {
      title: 'ABONNEMENTS',
      items: [
        {
          icon: Crown,
          title: 'Abonnement Premium',
          description: 'Disponible prochainement',
          soon: true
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
          value: 'ZYVORA'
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

      {groups.map(group => (
        <section className="settings-group" key={group.title}>
          <h2>{group.title}</h2>

          <div className="settings-list">
            {group.items.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.title}
                  className={`settings-item ${item.soon ? 'settings-disabled' : ''}`}
                  onClick={item.action || undefined}
                  disabled={item.soon || !item.action}
                >
                  <span className="settings-icon">
                    <Icon size={19} />
                  </span>

                  <span className="settings-item-copy">
                    <strong>{item.title}</strong>
                    <small>{item.description}</small>
                  </span>

                  {item.soon ? (
                    <span className="settings-status">Bientôt</span>
                  ) : item.value ? (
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

      <section className="settings-group settings-session">
        <h2>SESSION</h2>

        <button className="settings-item settings-logout" onClick={onLogout}>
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
    </section>
  );
}
