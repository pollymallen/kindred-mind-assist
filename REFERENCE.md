# Kindred Mind Assist — Technical Reference
<!-- Extracted from CLAUDE.md on 2026-04-04. Load on demand for detailed architecture or implementation work. -->

## Authentication Flow

**CRITICAL**: This app uses **email/password as primary authentication** with **Gmail OAuth as a secondary integration**.

1. Users sign up/login with email+password → creates session
2. After login, users connect Gmail via OAuth in Settings
3. OAuth tokens stored in `oauth_tokens` table (keyed by `user_id` + `provider`)
4. Sessions persist in memory; OAuth tokens persist in SQLite
5. **Backend restart clears sessions but NOT OAuth tokens**
6. After re-login, Gmail integration automatically works if tokens exist

**Key files**:
- `backend/src/config/passport.ts` - Passport strategies (local + google)
- `backend/src/routes/auth.ts` - Auth endpoints (login, logout, OAuth flow)
- `backend/src/config/database.ts` - Database schema and operations
- `src/components/ProtectedRoute.tsx` - Frontend route protection
- `src/pages/Settings.tsx` - Gmail OAuth connection UI

## Database Schema

**SQLite database** at `backend/data/kindred.db`:

1. **users** - User accounts (email, password_hash, name, picture)
2. **oauth_tokens** - OAuth credentials per user+provider
   - Supports multiple providers: `google_gmail`, `google_calendar`, `asana`
   - Stores access_token, refresh_token, expiry_date, scope
3. **action_audit_log** - Tracks every action taken (AI vs user decisions)
   - Enables pattern learning and undo functionality
4. **user_action_patterns** - Learned automation rules
   - Pattern matching by sender/subject
   - Auto-execute flags with confirmation counts

**Key operations**:
- `userDb.*` - User CRUD operations
- `tokenDb.*` - OAuth token storage/retrieval
- `auditLogDb.*` - Action history logging
- `patternDb.*` - Pattern learning/retrieval

## AI Integration

**OpenAI GPT-4o-mini** powers three key features:

1. **Email Classification** (`backend/src/services/ai.ts:classifyEmail`)
   - Determines if email needs reply
   - Returns confidence, reason, priority, suggested tone
   - Hybrid approach: rule-based filter first, AI for gray areas

2. **Action Suggestions** (`backend/src/services/ai.ts:suggestAction`)
   - Recommends one of: reply, forward, label, calendar, task, skip
   - Returns metadata specific to action type
   - Considers user labels and preferences

3. **Draft Generation** (`backend/src/services/ai.ts:generateDraft`)
   - Creates email reply drafts
   - Supports professional/friendly tone
   - Uses conversation context

**Configuration**: Set `OPENAI_API_KEY` in `backend/.env`

## Gmail Service

**Gmail API integration** (`backend/src/services/gmail.ts`):

- Fetch unread emails with full metadata
- Send emails with threading support
- Mark as read, apply labels, forward
- Automatic OAuth token refresh
- Requires scopes: `gmail.readonly`, `gmail.send`, `gmail.modify`

**Token refresh**: Handled automatically in `gmailService.getClient()` - refreshes and saves to database when expired.

## Frontend State Management

**React Router** handles routing with protected routes that redirect to `/login` if not authenticated.

**TanStack Query** manages server state:
- Query keys namespace by resource (e.g., `['session']`, `['gmail', 'unread']`)
- Automatic refetching, caching, and error handling
- Frontend API layer: `src/lib/api.ts`

**Key pages**:
- `/` - SessionStarter (landing page)
- `/login`, `/signup` - Authentication
- `/dashboard` - Overview stats (protected)
- `/emails` - Email queue with AI actions (protected)
- `/calendar` - Calendar invites (protected)
- `/settings` - User preferences and integrations (protected)

## Action Execution System

**Multi-action workflow** (`backend/src/services/actionExecutor.ts`):

Supports 6 action types with full audit trail:
1. **reply** - Generate draft, allow editing, send with threading
2. **forward** - Forward to recipients with optional note
3. **label** - Apply labels, optionally remove from inbox
4. **calendar** - Create calendar event (requires Calendar OAuth)
5. **task** - Create task in Asana (requires Asana OAuth)
6. **skip** - Mark as read, no further action

Each action:
- Logs to `action_audit_log` with AI recommendation vs actual action
- Records user override if different from AI suggestion
- Stores metadata (labels applied, recipients, etc.)
- Enables future pattern learning

## Environment Configuration

### Backend `.env` (required)
```env
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:8080

# Google OAuth (get from Google Cloud Console)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback

# Session secret (generate with: openssl rand -base64 32)
SESSION_SECRET=your_random_secret

# OpenAI API key
OPENAI_API_KEY=your_openai_key

# Database path (defaults to backend/data/kindred.db)
DATABASE_PATH=./data/kindred.db
```

### Frontend `.env` (required)
```env
VITE_API_URL=http://localhost:3001
```

## Key Technical Decisions

### Why email/password as primary auth?
OAuth alone doesn't give us persistent user accounts. Email/password creates stable user identity, Gmail OAuth is just an integration.

### Why SQLite?
Simple, local, zero-config database perfect for single-user or small-team deployments. Can migrate to PostgreSQL later if needed.

### Why hybrid email classification?
Pure AI is slow and expensive. Rule-based filtering catches 80% of cases instantly. AI handles the nuanced 20%.

### Why better-sqlite3 over sqlite3?
Synchronous API is simpler and faster. No callback hell. Better TypeScript support.

### Why Express sessions in memory?
Simplest setup for development. Production would use Redis or database-backed sessions.

## Common Pitfalls

1. **OAuth token lifecycle**: Tokens can expire. Always use `gmailService.getClient()` which handles refresh automatically.
2. **Session vs OAuth**: Backend restart logs out users (session lost) but Gmail connection persists (tokens in DB). Users just need to log back in.
3. **CORS credentials**: All frontend API calls must include `credentials: 'include'` for cookies to work.
4. **Path alias**: Frontend uses `@/` alias for `src/`. Vite config handles resolution.
5. **Database operations**: Use prepared statements (already done in `database.ts`). Never interpolate user input into SQL.
6. **Action audit trail**: Always log actions through `actionExecutor` to maintain audit trail for pattern learning.
7. **Environment variables**: Frontend vars must start with `VITE_` to be exposed. Backend loads from `dotenv`.

## Integration Points

### Gmail API
- OAuth scope: readonly, send, modify
- Token refresh: Automatic
- Rate limits: Monitor usage in Google Cloud Console

### OpenAI API
- Model: gpt-4o-mini
- Cost: ~$0.15/1M input tokens, ~$0.60/1M output tokens
- JSON mode: Used for structured responses
- Fallback: Conservative defaults if API fails

### Future Integrations
- **Google Calendar**: Event creation from emails
- **Asana**: Task creation from emails
- Both follow same OAuth pattern as Gmail
