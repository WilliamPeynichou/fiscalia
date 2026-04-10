# Développement — Fiscalia

## Contexte

Fiscalia est un agent IA conversationnel spécialisé en bureaucratie française.
La base de connaissances est alimentée par les skills du repo [Paperasse](https://github.com/romainsimon/paperasse), indexés via un pipeline RAG.

## Modes d'utilisation

### App web (frontend Next.js)
- Interface chat utilisateur sur `frontend/`
- Authentification OAuth requise
- Conversations isolées par utilisateur
- Cible: usage web hébergé

### Agent autonome (manifest/JSON/Docker)
- Utilisation via `agent.json`, JSON distant ou Docker local
- Aucun compte utilisateur requis
- Aucune base users partagée avec le mode web
- Cible: exécution locale, intégration distante, ou marketplace agent

## Stack technique

| Couche | Technologie | Rôle |
|---|---|---|
| LLM | Claude (`claude-sonnet-4-6`) | Génération des réponses |
| Embeddings | Voyage AI (`voyage-3-large`) | Vectorisation des documents |
| Frontend web | Next.js 15 + React 19 | UI chatbot + API routes |
| UI chat | Vercel AI SDK (`useChat`) | Streaming des réponses |
| Base de données | PostgreSQL 16 + pgvector | Conversations web + embeddings RAG |
| ORM | drizzle-orm | Schéma et requêtes SQL |
| Distribution | Docker Compose | Exécution locale |

## Structure du projet

```text
fiscalia/
├── agent.json              Manifest du mode agent autonome
├── docker-compose.yml      PostgreSQL + application
├── Dockerfile              Build image web/app
├── .env.example            Variables d'environnement
├── paperasse/              Source de connaissance RAG
├── frontend/               App web Next.js
│   └── src/
│       ├── app/                            Pages et API routes
│       ├── components/chat/                UI de chat
│       ├── db/schema.ts                    Schéma Drizzle
│       └── lib/                            DB, embeddings, retrieval, IA
└── scripts/
    ├── migrate.ts          Création des tables + index vectoriel
    ├── ingest.ts           Ingestion/chunking/embeddings
    └── chunk.ts            Découpage markdown/json
```

## Schéma de données

```sql
conversations       -- id, owner_id, title, created_at, updated_at
messages            -- id, conversation_id, role, content, created_at
documents           -- id, source_file, chunk_index, content, metadata(jsonb)
document_embeddings -- id, document_id, embedding vector(1024)
```

Index vectoriel: `ivfflat` avec `vector_cosine_ops` (`lists = 100`) sur `document_embeddings`.

## Pipeline RAG

1. **Ingestion** (`npm run ingest`)
   - Parcourt `paperasse/` (`.md` + `.json`)
   - Chunk markdown par sections (`##`) et JSON par entrées logiques
   - Génère les embeddings Voyage AI par lot
   - Persiste chunks + embeddings dans PostgreSQL
2. **Retrieval** (à chaque message)
   - Embed la question utilisateur
   - Récupère les chunks les plus proches (cosine similarity)
   - Injecte le contexte dans le prompt système Claude

## Démarrage local (dev)

```bash
# 1) Installer les dépendances
npm install

# 2) Configurer l'environnement
cp .env.example .env

# 3) Vérifier la présence de paperasse/
# si absent:
git clone https://github.com/romainsimon/paperasse paperasse

# 4) Démarrer PostgreSQL local
docker compose up postgres -d

# 5) Migrer et ingérer
npm run migrate
npm run ingest

# 6) Démarrer l'app web
npm run dev
```

## Démarrage Docker (local)

```bash
docker compose up -d
# puis, une fois la base disponible:
npm run ingest
```

## Variables d'environnement

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Clé API Claude |
| `VOYAGE_API_KEY` | Clé API Voyage AI |
| `DATABASE_URL` | URL PostgreSQL (`postgresql://...`) |
| `AUTH_SECRET` | Secret de session pour l'app web |
| `AUTH_GITHUB_ID` | OAuth client id GitHub (web uniquement) |
| `AUTH_GITHUB_SECRET` | OAuth client secret GitHub (web uniquement) |
| `NEXTAUTH_URL` | URL publique de l'app web (ex. `http://localhost:3000`) |

Le mode agent autonome ne dépend pas des variables OAuth.

## Décisions techniques

### PostgreSQL + pgvector
Un seul backend persistant pour conversations web et index RAG.

### Next.js API routes
Pas de backend séparé: API et UI sont dans le même projet.

### OAuth limité à l'app web
L'auth protège les routes web et isole les conversations par utilisateur, sans coupler le mode agent autonome.

### Chunking par sections
Le découpage par sections est adapté à la structure des fichiers SKILL.md.
