# Sunu-Idées — Frontend Angular

Sunu-Idées est une boîte à idées collaborative pour la communauté étudiante. Le mur public permet de lire les propositions et de les filtrer par catégorie. Les membres peuvent publier une idée, soutenir celles qui leur plaisent et retrouver leurs contributions dans **Mes idées**.

[API Django](https://github.com/sunu-idees/sunu-idees_backend) · [Installation locale](#installation-locale) · [Architecture](#architecture) · [Vérifications](#vérifications)

## Application en ligne

Sunu-Idées est déployée et accessible en ligne.

- [Accéder à l'application](https://sunu-idees-1l5k.netlify.app/)
- [Consulter la documentation Swagger](https://joj-news.alwaysdata.net/sunu-idees/api/docs/)

Le mur des idées est accessible sans authentification. La création d'un compte permet de publier, modifier et soutenir des idées.

## Parcours utilisateur

| Écran | Route | Actions |
| --- | --- | --- |
| Mur public | `/` | Parcourir quatre idées par page, filtrer par catégorie et ouvrir une fiche complète. |
| Inscription | `/inscription` | Créer un compte et être automatiquement redirigé vers la page de connexion après une inscription réussie. |
| Connexion | `/connexion` | Se connecter avec son adresse e-mail et son mot de passe. |
| Mur connecté | `/` | Publier, ajouter ou retirer un « J’aime », modifier ses idées actives et consulter les archives. |
| Mes idées | `/mes-idees` | Retrouver ses publications avec les compteurs Toutes, Actives et Archivées. |

Le mur adapte son contenu au profil connecté. Sur ce mur, le bouton **Modifier** préremplit le formulaire de publication. L’annulation restaure le brouillon en cours. La suppression demande une confirmation.

Seul l’auteur peut modifier ou supprimer une idée active. Il peut aussi soutenir sa propre publication. Les archives restent en lecture seule. L’administration Django gère l’archivage et la restauration.

## Installation locale

L’environnement de développement utilise Node.js 24.20.0 et npm 11.4.1. Les versions des dépendances sont enregistrées dans [package-lock.json](package-lock.json).

1. Suivre les [instructions du backend](https://github.com/sunu-idees/sunu-idees_backend#installation-locale) pour configurer PostgreSQL et lancer Django.
2. Vérifier que [la liste des catégories](http://127.0.0.1:8000/api/categories/) répond. Si elle est vide, créer les catégories dans l’administration Django.
3. Dans un deuxième terminal, exécuter les commandes suivantes pour une première installation.

```powershell
git clone https://github.com/sunu-idees/sunu-idees_frontend.git
Set-Location sunu-idees_frontend
npm ci
npm start
```

Ouvrir [Sunu-Idées sur le port 4200](http://127.0.0.1:4200/). Pour les démarrages suivants, exécuter `npm start` depuis la racine du frontend. La commande lance `ng serve` avec l’hôte défini dans [angular.json](angular.json).

**Connexion locale.** Utiliser `127.0.0.1` pour les deux serveurs. L’API de développement répond sur `http://127.0.0.1:8000/api` et Django autorise l’origine `http://127.0.0.1:4200` pour les requêtes protégées par CSRF.

## Architecture

Le projet utilise Angular 22, TypeScript, RxJS et Tailwind CSS 4. Les composants standalone partagent les cartes, la pagination et les fenêtres de consultation et de suppression.

| Point d’entrée | Responsabilité |
| --- | --- |
| [app.routes.ts](src/app/app.routes.ts) | Définir les routes et les conditions d’accès. |
| [app.config.ts](src/app/app.config.ts) | Enregistrer l’intercepteur HTTP et restaurer la session au démarrage. |
| [Modèles](src/app/models) | Décrire les données reçues et envoyées à l’API. |
| [Services](src/app/services) | Envoyer les requêtes avec HttpClient et partager l’état entre composants. |
| [Composants](src/app/components) | Afficher le mur, les formulaires, le menu du profil et les cartes. |
| [Pages](src/app/pages) | Regrouper les écrans d’inscription, de connexion et de gestion des idées personnelles. |

### Du filtre à la carte

Quand un membre choisit une catégorie, [CategorieService](src/app/services/categorie.ts) met à jour le signal de sélection. [IdeeList](src/app/components/idee-list/idee-list.ts) revient à la première page et appelle [IdeeService](src/app/services/idee.ts). L’API renvoie le nombre total dans `count` et les cartes de la page dans `results`. La carte et sa fiche de consultation partagent le même compteur de likes.

### Session et confidentialité

[AuthService](src/app/services/auth.ts) conserve le jeton d’accès en mémoire. Django dépose le jeton de renouvellement dans le cookie HttpOnly `sunu_refresh`. Angular demande un jeton CSRF avant la connexion, le renouvellement et la déconnexion. [L’intercepteur](src/app/interceptors/auth-interceptor.ts) ajoute le jeton d’accès aux routes concernées et mutualise les demandes de renouvellement simultanées dans un même onglet.

Le nom de l’auteur reste masqué sur le mur. Le serveur conserve le lien avec son compte pour vérifier ses droits. Le titre et la description restent publics. Avec la classification automatique, le backend peut transmettre ces textes à OpenRouter. Le choix manuel d’une catégorie évite cet envoi.

## Vérifications

- **Visiteur** — Ouvrir le mur sans compte et vérifier que l’accès direct à `/mes-idees` conduit à la connexion.
- **Membre** — Actualiser la page Mes idées après connexion et vérifier que le profil et les publications sont restaurés.
- **Interactions** — Ajouter un « J’aime » depuis une fiche et vérifier que la carte affiche le même compteur.
- **Pagination** — Modifier la catégorie de la dernière idée d’une page filtrée et vérifier le retour à la page précédente si nécessaire.
- **Déconnexion** — Vérifier qu’une panne réseau affiche une possibilité de réessayer. Après une déconnexion confirmée, actualiser la page et vérifier que la session reste fermée.

## Compilation de production

```powershell
npm run build
```

La compilation génère les fichiers destinés au déploiement dans `dist/sunu-idees-angular/browser/`.

## Déploiement

| Composant | Technologie | Hébergement |
| --- | --- | --- |
| Frontend | Angular 22 et Tailwind CSS | Netlify |
| Backend | Django REST Framework | alwaysdata |
| Base de données | PostgreSQL | alwaysdata |
| Classification automatique | Intelligence artificielle | OpenRouter |

### Communication avec le backend

Le frontend utilise une URL relative `/api` pour communiquer avec le backend Django.

Netlify assure le rôle de reverse proxy grâce aux règles définies dans le fichier [public/_redirects](public/_redirects).

Cette configuration permet de préserver le fonctionnement des cookies HttpOnly et de la protection CSRF.

Le fichier [netlify.toml](netlify.toml) définit la commande de compilation, le répertoire de publication et la version de Node.js.

Les clés API et les informations sensibles restent exclusivement côté serveur.

## Développeuse

**Dado Watt** 
