# Récapitulatif des changements — Fiscalia

## Objectif du chantier

Ce chantier avait trois objectifs principaux :

1. aligner `README.md` avec `docs/dev.md`,
2. séparer clairement le mode `app web` du mode `agent autonome`,
3. ajouter une authentification OAuth pour l'application web uniquement, sans introduire de base utilisateurs partagée avec le mode agent.
4. Refonte UI/UX complète dans un style "minimalist write machine" (typewriter) basée sur la direction artistique.

## Ce qui a été modifié

### 1. Documentation

Les fichiers de documentation ont été revus pour clarifier l'architecture du projet :

- `README.md`
  - simplifié pour devenir une porte d'entrée rapide,
  - relié explicitement à `docs/dev.md`,
  - distingue maintenant les deux modes d'usage :
    - app web avec auth,
    - agent autonome sans base users.

- `docs/dev.md`
  - restructuré comme document technique principal,
  - précise les modes d'utilisation,
  - documente la stack réelle,
  - décrit la structure du projet,
  - documente les variables d'environnement web et agent.

### 2. Authentification web OAuth

Une authentification web a ete ajoutee pour proteger l'interface Next.js :

- `frontend/src/auth.ts`
  - configuration `next-auth`,
  - provider GitHub OAuth,
  - sessions JWT,
  - ajout d'un `id` utilisateur dans la session.

- `frontend/src/app/api/auth/[...nextauth]/route.ts`
  - route d'authentification pour NextAuth.

- `frontend/src/app/login/page.tsx`
  - page de connexion pour l'application web.

Le mode agent autonome via `agent.json`, JSON distant ou Docker local n'utilise pas cette auth.

### 3. Protection des pages et des conversations

Les pages et routes web ont ete securisees pour imposer une session utilisateur :

- `frontend/src/app/page.tsx`
  - redirection vers `/login` si l'utilisateur n'est pas connecte.

- `frontend/src/app/chat/[id]/page.tsx`
  - acces restreint aux conversations appartenant a l'utilisateur connecte.

- `frontend/src/app/api/conversations/route.ts`
  - ne renvoie que les conversations du user courant.

- `frontend/src/app/api/conversations/[id]/messages/route.ts`
  - verifie que la conversation appartient bien a l'utilisateur.

- `frontend/src/app/api/chat/route.ts`
  - exige une session,
  - cree les conversations avec un `ownerId`,
  - verifie l'appartenance de la conversation,
  - recharge l'historique depuis la base avant d'appeler le LLM.

### 4. Refonte UI/UX (Minimalist Write Machine)

L'interface a été entièrement repensée pour correspondre à la direction artistique (logo) :

- **Style global (`globals.css`)**
  - Typographie : `Courier Prime` (monospace) pour un effet machine à écrire authentique.
  - Fond : "Blanc nacré" (`#fcfbf9`) avec un subtil bruit (noise) SVG et des gradients radiaux très légers pour la texture.
  - Couleurs : Contraste fort avec un texte charbon (`#1a1a1a`) et des bordures brutes.
  - Scrollbar personnalisée et minimaliste.

- **Composants repensés**
  - **Login (`login/page.tsx`)** : Boîte minimaliste avec des accents aux coins, rappelant un document classifié.
  - **Sidebar (`sidebar.tsx`)** : Bordures en pointillés, style terminal/dossier, boutons avec brackets `[ ]`.
  - **Chat (`chat.tsx`)** : Disparition des bulles de discussion. L'interface ressemble à un terminal ou une feuille de papier. Curseur clignotant `_` pendant le chargement.
  - **Messages (`message.tsx`)** : Texte brut préfixé par `[ REQUÊTE UTILISATEUR ]` et `[ RÉPONSE SYSTÈME ]`. Le markdown est stylisé de manière très brute (bordures simples, pas d'arrondis excessifs).

## Evolution du schema de donnees

Le schema des conversations a ete etendu pour supporter l'isolation par utilisateur :

- `frontend/src/db/schema.ts`
  - ajout du champ `ownerId` sur `conversations`,
  - ajout d'un index `conversations_owner_id_idx`.

- `scripts/migrate.ts`
  - migration adaptee pour :
    - creer `owner_id`,
    - backfiller les anciennes conversations avec `legacy-local`,
    - imposer `NOT NULL`,
    - creer l'index associe.

## Renforcement securite minimal

Un premier niveau de durcissement a ete ajoute :

- validation de payload dans `frontend/src/app/api/chat/route.ts`
  - presence de `messages`,
  - verification du dernier message utilisateur,
  - limite de taille,
  - validation UUID de `conversationId`.

- validation UUID dans `frontend/src/app/api/conversations/[id]/messages/route.ts`

- rate limiting minimal
  - `frontend/src/lib/rate-limit.ts`
  - integre dans l'endpoint `/api/chat`
  - renvoie `429` en cas d'abus.

## Configuration et deploiement

Les fichiers de config ont ete adaptes au nouveau perimetre :

- `.env.example`
  - ajout de :
    - `AUTH_SECRET`
    - `AUTH_GITHUB_ID`
    - `AUTH_GITHUB_SECRET`
    - `NEXTAUTH_URL`

- `frontend/next.config.ts`
  - activation de `output: "standalone"` pour la build.

- `Dockerfile`
  - correction du point d'entree serveur vers `server.js`.

- `docker-compose.yml`
  - passage des variables d'environnement OAuth au conteneur app,
  - lancement du bon serveur Node.

- `.dockerignore`
  - ajout pour eviter d'envoyer des fichiers inutiles dans le contexte Docker.

## Manifest agent

- `agent.json`
  - description clarifiee pour indiquer que ce fichier concerne le mode agent autonome,
  - URL de repository corrigee.

## Verification effectuee

Les verifications suivantes ont ete effectuees :

- build production du frontend : OK
- verification des erreurs de lint signalees par l'IDE : OK

## Points importants a retenir

- l'auth concerne uniquement l'application web,
- le mode agent autonome reste sans base users,
- les conversations web sont maintenant isolees par utilisateur,
- l'endpoint chat fait moins confiance au client qu'avant,
- le projet est mieux prepare pour un usage web heberge.

## Ce qu'il reste a configurer pour utiliser l'auth

Avant de faire fonctionner OAuth en vrai, il faut renseigner dans `.env` :

- `AUTH_SECRET`
- `AUTH_GITHUB_ID`
- `AUTH_GITHUB_SECRET`
- `NEXTAUTH_URL`

## Suite recommandee

Les prochains chantiers logiques seraient :

1. durcir davantage `docker-compose.yml` pour ne pas exposer Postgres inutilement,
2. ajouter un vrai stockage persistant ou distribue pour le rate limiting,
3. ajouter une page de profil/session web,
4. ajouter des tests automatises pour les routes protegees,
5. afficher les sources RAG dans l'UI.
