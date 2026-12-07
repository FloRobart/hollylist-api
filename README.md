# HollyList — API

# Table des matières

<details>
<summary>Expand contents</summary>

- [HollyList — API](#hollylist--api)
- [Table des matières](#table-des-matières)
- [Présentation](#présentation)
- [Fonctionnalités](#fonctionnalités)
- [Sécurité](#sécurité)
- [Technologies utilisées](#technologies-utilisées)
- [Développement](#développement)
- [Tests](#tests)
- [Production](#production)
- [Auteur](#auteur)
- [Report de bug et suggestions](#report-de-bug-et-suggestions)
- [License](#license)

</details>

# Présentation

HollyList est une application qui réunit tout ce qui concerne ses proches : ce qu'ils aiment, les événements à ne pas oublier, les idées et les cadeaux. Elle prévient 1 mois et 1 semaine avant chaque événement, pour avoir le temps de trouver un cadeau.

Ce dépôt est son API REST. Elle ne contient rien sur la base de données, qui vit dans `hollylist-database` (migrations, image de migrations, rôle de l'API), ni sur l'authentification, assurée par [Floraccess](https://github.com/FloRobart/FlorAccess_server).

# Fonctionnalités

| Route | Rôle |
|---|---|
| `GET /peoples` | Les proches de l'utilisateur |
| `POST /peoples` | Ajouter un proche |
| `PUT /peoples/:id` | Modifier un proche |
| `DELETE /peoples/:id` | Supprimer un proche, avec tous ses cadeaux |
| `GET /gifts` | Les cadeaux de l'utilisateur, pour tous ses proches |
| `POST /gifts` | Ajouter un cadeau, ou une simple idée, à un proche |
| `PUT /gifts/:id` | Modifier un cadeau, ou le passer à un autre proche |
| `DELETE /gifts/:id` | Supprimer un cadeau |
| `GET /events` | Les événements de l'utilisateur, avec leur prochaine date pour chaque proche |
| `POST /events` | Ajouter un événement |
| `PUT /events/:id` | Modifier un événement, et les proches qu'il concerne |
| `DELETE /events/:id` | Supprimer un événement (ses cadeaux sont gardés) |
| `GET /reminders` | Les rappels à venir, pour un appareil qui programme lui-même ses notifications |
| `GET /push_subscriptions/public_key` | La clé dont un navigateur a besoin pour s'abonner aux rappels |
| `POST /push_subscriptions` | Abonner un navigateur aux rappels |
| `DELETE /push_subscriptions` | Désabonner un navigateur |
| `GET /app_lock` | Savoir si l'utilisateur a choisi son code, s'il a choisi de s'en passer, ou s'il n'a pas encore choisi |
| `POST /app_lock` | Choisir le code, la première fois ou après avoir choisi de s'en passer |
| `POST /app_lock/without_code` | Choisir d'ouvrir l'application sans code, quand aucun code n'existe |
| `POST /app_lock/verify` | Vérifier le code saisi |
| `PUT /app_lock` | Changer le code (le code actuel est demandé) |
| `PUT /app_lock/without_code` | Supprimer le code (le code actuel est demandé) : l'application s'ouvre ensuite sans code |
| `DELETE /app_lock` | Oublier le code, juste après une connexion par email |
| `GET /wishlists` | Les listes d'envies de l'utilisateur, avec la date de leur événement et leur lien secret |
| `POST /wishlists` | Créer une liste d'envies, pour un événement d'une année ou pour toute l'année |
| `PUT /wishlists/:id` | Modifier une liste. Changer d'année efface les réservations des proches |
| `DELETE /wishlists/:id` | Supprimer une liste, avec ses envies, son lien et leurs réservations |
| `GET /wishes` | Les envies de toutes les listes de l'utilisateur, sans les réservations de ses proches |
| `POST /wishes` | Ajouter une envie à une liste |
| `PUT /wishes/:id` | Modifier une envie, sans changer de liste |
| `DELETE /wishes/:id` | Supprimer une envie, avec sa réservation |
| `POST /wishlist_share/:id` | Créer un nouveau lien pour la liste, avec une date d'expiration facultative : l'ancien ne fonctionne plus |
| `PUT /wishlist_share/:id` | Changer la date d'expiration du lien, qui reste le même |
| `DELETE /wishlist_share/:id` | Arrêter le partage de la liste |
| `GET /shared_wishlists/:token` | **Sans connexion** : la liste partagée, avec ses réservations |
| `POST /shared_wishlists/:token/wishes/:id/reservation` | **Sans connexion** : réserver une envie |
| `DELETE /shared_wishlists/:token/wishes/:id/reservation` | **Sans connexion** : annuler sa réservation, avec sa clé |

Une liste vide est renvoyée en `200` avec `[]`. En développement, toute la documentation est sur `/api-docs` (Swagger).

## Événements

- **L'API calcule toutes les dates**, pour que l'application web et l'application Android disent la même chose. Le fuseau horaire est dans `TIME_ZONE`.
- **Types de l'agenda** (Noël, Saint-Valentin, Pâques, fêtes des mères, des pères, des grands-mères et des grands-pères) : la date est celle du calendrier français, chaque année.
- **Anniversaire** : un seul événement par utilisateur, dont la date est celle de chaque proche. Sans date de naissance, l'anniversaire est sans date.
- **Autres types** (mariage, naissance, crémaillère, départ à la retraite...) : la date est choisie, ou laissée vide tant que personne ne la connaît. Ils ont lieu une fois, ou chaque année.
- Un nouvel utilisateur commence avec « Anniversaire » et « Noël ». « Anniversaire » ne se supprime pas.

## Cadeaux

Un cadeau **sans année et sans achat** est une **idée**. Avec un événement et une année, c'est un cadeau prévu. La date d'achat peut être dans le futur : l'achat est alors seulement prévu, et `is_purchased` dit s'il est fait.

## Rappels

Chaque événement daté est annoncé **1 mois et 1 semaine avant**, sans jamais nommer un cadeau : l'écran peut être vu par la personne à qui il est destiné.

- **Navigateurs** : la tâche `src/core/cron/send_reminders.job.ts` cherche les rappels à envoyer toutes les heures, entre 9 h et 21 h, et les envoie avec [Web Push](https://developer.mozilla.org/fr/docs/Web/API/Push_API). La table `sent_reminders` évite tout doublon. Un rappel manqué, parce que l'API était arrêtée, est rattrapé pendant 3 jours.
- **Android** : l'application lit `GET /reminders` et programme elle-même ses notifications, sans aucun service de Google.

Sans `WEB_PUSH_PRIVATE_KEY`, l'API fonctionne mais n'envoie aucun rappel aux navigateurs.

## Code de l'application

Le code à 4 chiffres est le même sur tous les appareils de l'utilisateur. Seule son empreinte (scrypt, avec un sel) est dans la base.

- **Il est facultatif.** L'utilisateur peut choisir de s'en passer : sa ligne de `app_locks` garde alors un `code_hash` vide, pour que la question ne lui soit plus posée. Sans aucune ligne, il n'a pas encore choisi. Supprimer un code existant demande de le taper, comme pour le changer.

- Après **5 codes faux** de suite, tous les codes sont refusés pendant **5 minutes**. Chaque essai est compté avant d'être vérifié : envoyer beaucoup d'essais en même temps ne sert à rien.
- **Code oublié** : il ne peut être effacé que dans les 15 minutes après une connexion par email. L'API lit cette date dans le JWT (`session_started_at`), que Floraccess vient de vérifier.

## Liste d'envies

Chaque utilisateur a ses listes d'envies : ce qu'il aimerait recevoir. Il peut partager chacune avec ses proches par un **lien secret**, qu'ils ouvrent **sans compte**.

- **Une liste par événement** : « Noël 2026 », « Crémaillère 2026 »... ou une liste « Toute l'année », sans événement. L'événement d'une liste reprend les types des événements (`christmas`, `birthday`, `housewarming`...), mais ce n'est pas un événement de la table `events`, qui contient ceux des proches. L'API calcule la date des fêtes du calendrier (Noël, Pâques...) à partir de l'année ; pour les autres, l'utilisateur la choisit s'il la connaît.
- **Passer à l'année suivante** (Noël 2026 devient Noël 2027) efface les réservations des proches, faites pour l'année d'avant, dans la même requête. L'application prévient l'utilisateur, qui ne les voit jamais.
- **Le lien** contient un jeton aléatoire de 256 bits (`share_token`), impossible à deviner. Un nouveau lien remplace l'ancien, qui ne fonctionne plus : c'est ainsi qu'on reprend un lien envoyé à la mauvaise personne. Les routes `/shared_wishlists` sont montées **avant** le middleware d'authentification.
- **Date d'expiration facultative** (`expires_on`) : le lien fonctionne jusqu'à la fin de ce jour, dans le fuseau `TIME_ZONE`. Ensuite, il ne montre plus rien et ne permet plus de réserver. L'utilisateur peut le prolonger sans en changer.
- **Les proches voient** le pseudo de l'utilisateur, copié depuis Floraccess à la création du lien, le nom et l'événement de la liste, et ses envies. Jamais son identifiant, ni celui de la liste.
- **Réservation** : un proche peut réserver une envie, avec son prénom s'il le souhaite, pour que deux proches n'offrent pas le même cadeau. Les autres proches le voient. **L'utilisateur ne le voit jamais** : les réservations sont dans une table à part (`wish_reservations`), qu'aucune de ses requêtes ne lit.
- **Annuler une réservation** demande la clé donnée au moment de réserver. L'appareil du proche la garde, et la base n'en garde que l'empreinte (SHA-256) : seul celui qui a réservé peut annuler.

# Sécurité

- **L'utilisateur vient toujours de Floraccess.** Chaque requête envoie le JWT à Floraccess (`GET /users`, 5 secondes au plus), et l'API ne lit jamais d'utilisateur dans le corps de la requête.
- **Seules les listes d'envies partagées s'ouvrent sans connexion**, avec leur jeton de 256 bits. Ces requêtes cherchent toujours une envie à travers le jeton : le lien d'une liste n'atteint jamais les envies d'une autre. Un lien expiré n'atteint plus rien. Elles ne renvoient ni identifiant d'utilisateur, ni empreinte de clé de réservation.
- **Un utilisateur n'atteint que ses propres données.** Chaque requête SQL filtre sur son `user_id`. Un cadeau ne peut être rattaché qu'à un proche et à un événement du même utilisateur : la requête le vérifie, et la base le garantit une seconde fois par des clés étrangères sur `(people_id, user_id)` et `(event_id, user_id)`.
- **Le rôle de base de données de l'API ne peut que lire et écrire des lignes.** Une injection SQL ne pourrait ni modifier le schéma ni toucher aux migrations. Toutes les requêtes sont paramétrées.
- **Les entrées sont validées par zod**, et les sorties aussi, avant d'être envoyées. Les messages d'erreur inattendus ne sont jamais renvoyés au client.
- **Les navigateurs abonnés ne peuvent pas faire appeler n'importe quel serveur par l'API.** Seules les adresses des services push de Chrome, Firefox, Safari et Edge sont acceptées.
- **Une ancienne version de l'application ne peut pas effacer ce qu'elle ne connaît pas.** Les champs récents sont obligatoires dans les `PUT` : elle reçoit une erreur `400`, au lieu de vider ces champs sans le savoir.
- **Limites** : un nombre de requêtes par IP, 500 proches, 1 000 événements, 10 000 cadeaux, 100 listes d'envies, 500 envies et 50 navigateurs par utilisateur, pour qu'un seul compte ne puisse pas remplir la base.
- **En production** : image sans shell ni npm, système de fichiers en lecture seule, utilisateur non-root, aucun port publié (Traefik seul l'atteint), mot de passe de la base et clé des notifications lus depuis des secrets Docker, Swagger désactivé, en-têtes de sécurité (Helmet).

Pour signaler une faille : voir [SECURITY.md](SECURITY.md).

# Technologies utilisées

- Langage : [TypeScript](https://www.typescriptlang.org/), sur [Node.js](https://nodejs.org/) 24
- Framework : [ExpressJS](https://www.npmjs.com/package/express) 5
- Validation : [zod](https://zod.dev/)
- Base de données : [PostgreSQL](https://www.postgresql.org/) 18, avec [node postgres](https://www.npmjs.com/package/pg)
- Notifications : [web-push](https://www.npmjs.com/package/web-push)
- Tests : [Jest](https://jestjs.io/)
- Déploiement : [Docker](https://www.docker.com/), images [Docker Hardened Images](https://www.docker.com/products/hardened-images/)

# Développement

1. Démarrer la base de développement, depuis le dossier de `hollylist-database` (voir son README) :

    ```bash
    docker compose -f docker-compose.dev.yml up -d
    ```

2. Dans ce dépôt, créer le fichier d'environnement :

    ```bash
    cp .env.example .env
    ```

3. Installer les dépendances :

    ```bash
    npm install
    ```

4. Démarrer l'API, qui se recharge à chaque modification de `src/` :

    ```bash
    npm run dev-docker
    ```

- API : <http://localhost:26005>
- Documentation Swagger : <http://localhost:26005/api-docs>

L'API joint la base par le réseau `hollylist-net`, et Floraccess sur le port `26001` de la machine (`host.docker.internal`). L'application web de développement doit être sur <http://localhost:26006>, sinon ajouter son adresse à `CORS_ALLOWED_ORIGINS`.

# Tests

```bash
npm test
```

```bash
npm run typecheck
```

La CI ([Github-ci](https://github.com/FloRobart/github-ci)) lance `lint`, `format:check`, `typecheck` et `test` sur chaque pull request, puis construit l'image Docker. À chaque merge sur `main`, elle publie l'image `florobart/hollylist-api` (`<version>` et `latest`) sur Docker Hub et GHCR.

# Production

L'API est déployée par `hollylist-wrapper`, avec la base, les migrations, l'application web et Traefik : voir son README. Elle se connecte avec le rôle `hollylist_api`, jamais avec le propriétaire de la base.

Le [docker-compose.yml](docker-compose.yml) de ce dépôt est celui de production : il ne publie aucun port, et lit deux secrets :

- `secrets/db_password` : le mot de passe de la base ;
- `secrets/web_push_private_key` : la clé privée qui signe les rappels envoyés aux navigateurs. `hollylist-wrapper` la crée. ⚠️ Changer cette clé désabonne tous les navigateurs.

# Auteur

HollyList est un projet open-source développé uniquement par [Floris Robart](https://florobart.github.io/)

# Report de bug et suggestions

Si vous découvrez une erreur, quelle qu'elle soit, cela peut être une faute de frappe ou d'orthographe, une erreur de calcul, une erreur de conception, un bug qui empêche le bon fonctionnement de l'application, ou tout autre problème, merci de me la signaler par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les erreurs, quelle que soit leur nature ou leur importance, seront traitées le plus rapidement possible.

Si vous avez une **suggestion**, une **idée**, une **amélioration**, ou une **demande de fonctionnalité**, merci de me la communiquer par mail à l'adresse [florobart.github@gmail.com](mailto:florobart.github@gmail.com). Toutes les suggestions, quelle que soit leur nature ou leur importance, seront étudiées et prises en compte dans la mesure du possible.

# License

HollyList est un projet open-source sous licence [GNU General Public License v3.0](https://opensource.org/licenses/GPL-3.0).
