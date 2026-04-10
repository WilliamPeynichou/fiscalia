# Fiscalia

Fiscalia est un agent IA spécialisé en bureaucratie française (comptabilité, fiscalité, notariat, CAC, copropriété), alimenté par les skills [Paperasse](https://github.com/romainsimon/paperasse).

La documentation technique détaillée est centralisée dans [`docs/dev.md`](docs/dev.md).

## Modes d'utilisation

### 1) App web (Next.js)
- Interface conversationnelle via `frontend/`
- Authentification OAuth requise pour l'usage web
- Conversations isolées par utilisateur

### 2) Agent autonome (sans base users)
- Utilisation via [`agent.json`](agent.json), JSON distant, ou Docker local
- Pas de base utilisateurs partagée avec l'app web
- RAG basé sur PostgreSQL + pgvector

## Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Préparer l'environnement
cp .env.example .env

# 3. Lancer PostgreSQL (local)
docker compose up postgres -d

# 4. Indexer les données Paperasse dans pgvector
npm run migrate
npm run ingest

# 5. Démarrer l'app web
npm run dev
```

> Le dossier `paperasse/` doit être présent localement pour l'ingestion.

## Où regarder ensuite

- Guide technique complet : [`docs/dev.md`](docs/dev.md)
- Manifest mode agent : [`agent.json`](agent.json)
- API web : [`frontend/src/app/api`](frontend/src/app/api)
- Scripts RAG : [`scripts`](scripts)

## Licence

MIT
