# Kindred Mind Assist

AI-powered email assistant that manages Gmail inboxes with intelligent action suggestions, draft generation, and workflow automation. Uses a hybrid email classification approach combining rule-based filtering with GPT-4o-mini for gray-area decisions.

## Development Commands

### Frontend (Vite + React)
```bash
npm install        # Install dependencies
npm run dev        # Dev server on http://localhost:8080
npm run build      # Production build
npm run build:dev  # Dev build (preserves debug info)
npm lint           # Lint code
```

### Backend (Express + TypeScript)
```bash
cd backend
npm install        # Install dependencies
npm run dev        # Dev server with auto-reload on http://localhost:3001
npm run build      # Build TypeScript
npm start          # Production server
```

## Architecture Overview

- **Frontend**: Vite + React + TypeScript + shadcn-ui (port 8080)
  - Path alias: `@/` maps to `src/`
  - TanStack Query for data fetching/caching
- **Backend**: Express + TypeScript + PassportJS (port 3001)
  - Email/password as primary auth, Gmail OAuth as secondary integration
  - SQLite database with better-sqlite3
- **AI**: OpenAI GPT-4o-mini for classification, action suggestions, draft generation

For detailed architecture (auth flow, database schema, AI integration, action system, env config, technical decisions, common pitfalls): read `REFERENCE.md`.

## Project Structure

```
/
├── backend/              # Express API server
│   ├── src/
│   │   ├── config/      # Database, Passport strategies
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # Business logic (AI, Gmail, actions)
│   │   └── types/       # TypeScript type definitions
│   └── data/            # SQLite database (gitignored)
├── src/                 # React frontend
│   ├── components/      # React components (mostly shadcn-ui)
│   ├── pages/          # Route pages
│   ├── lib/            # Utilities and API client
│   ├── services/       # Frontend service layer
│   └── data/           # Mock data
├── docs/               # Project documentation
│   ├── PLAN.md         # Current state and roadmap
│   ├── TODO.md         # Granular task list
│   ├── CONSTRAINTS.md  # Project constraints
│   └── DECISIONS.md    # Technical decision log
└── SETUP.md           # Developer setup guide
```

## Development Workflow

- **Git discipline**: Commit after each significant task (every 1-3 todos). Push after every commit or set. See `docs/CONSTRAINTS.md`.
- **Task sizing**: All tasks must be ≤ 30 minutes.
- **Doc updates**: After each task, update TODO.md, PLAN.md, DECISIONS.md.
- **Loop**: plan → diff → tests → doc updates → commit & push

## Current State & Roadmap

**Phase 0 COMPLETED** (October 2025): Full AI-powered email workflow (auth, OAuth, classify, suggest, draft, execute, audit logging).

**Phase 1 NEXT UP** - Email Flow Optimization (~3 hours). See `docs/PHASE_1_EMAIL_OPTIMIZATION.md`.

**Phase 2** - Google Calendar Integration (~30 min)
**Phase 3** - Asana Integration (~45 min)
**Phase 4** - Testing & Polish (~30 min)

See `docs/PLAN.md` for full roadmap.

## Testing

**Currently**: Manual testing only. Future: unit tests for AI classification, action executor, token refresh, pattern matching.

## Setup

See `SETUP.md` for complete walkthrough.
