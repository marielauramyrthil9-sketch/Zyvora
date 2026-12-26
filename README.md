# ZYVORA — MVP de lecture et d'écriture

Slogan : **YOUR STORY. YOUR WORLD.**

Ce dépôt contient une première base de travail responsive : accueil, découverte/recherche, inscription/connexion par e-mail, création de livres, édition et sauvegarde des chapitres, publication, lecture et bibliothèque.

## Ce qui fonctionne déjà / ce qui n'est pas encore activé

- Interface mobile sombre, navigation et pages principales : présentes.
- Recherche locale des livres chargés : présente.
- Démo visuelle : 3 livres d'exemple, clairement identifiés comme données de démonstration.
- Comptes, livres, chapitres, bibliothèque et progression : nécessitent la configuration de ton propre projet Supabase.
- Google OAuth, récupération du mot de passe, upload direct de couverture, commentaires, notes, abonnements, notifications, statistiques et modération : prochaines étapes, non implémentées dans cette version.
- Les brouillons ne doivent pas être considérés comme sauvegardés tant que Supabase n'est pas configuré.

## 1. Pré-requis

Installer Node.js (version LTS) et npm sur un ordinateur ou utiliser un environnement de développement compatible.

## 2. Installation

```bash
npm install
cp .env.example .env
```

Crée un projet sur https://supabase.com, puis copie l'URL du projet et sa clé `anon` dans `.env` :

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=ta_cle_anon
```

La clé `anon` est destinée au client. **Ne mets jamais la clé `service_role` dans le navigateur ou dans le dépôt.**

## 3. Base de données

Dans Supabase > SQL Editor, exécute le contenu de `supabase/schema.sql`.

Dans Authentication > URL Configuration, ajoute les URL locales et celles de ton futur hébergement aux URL autorisées. Pour commencer, laisse l'inscription par e-mail activée. Si la confirmation d'e-mail est activée, l'utilisateur devra confirmer son adresse.

## 4. Démarrer

```bash
npm run dev
```

Pour produire le site :

```bash
npm run build
```

Le résultat prêt à héberger sera dans `dist/`.

## 5. WebToApp

WebToApp.app convertit une URL de site en application mobile. Il faut donc d'abord héberger le dossier `dist/` sur un hébergeur HTTPS compatible (par exemple un hébergement statique gratuit), puis fournir l'URL publique à WebToApp. La démo WebToApp est gratuite ; la production et la publication peuvent être payantes. Vérifie le tarif courant avant de t'engager.

## 6. Sécurité et prochaines étapes

- Les politiques RLS du schéma limitent les modifications de livres et chapitres à leur auteur.
- La validation serveur, limites anti-spam, modération et journalisation devront être ajoutées avant une ouverture publique.
- Ajouter ensuite : édition de chapitres existants depuis une liste de chapitres, upload de couverture Storage, récupération de mot de passe, OAuth Google, progression exacte, commentaires, notes, suivis, notifications et tableaux de bord auteur.
- Ajouter des tests automatisés et une politique de confidentialité avant publication.

Ne publie pas de livres dont tu ne détiens pas les droits. Prévois des règles d'âge et de contenu pour les catégories adultes.
