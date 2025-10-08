# Kindred Mind Assist - Backend API

Express.js backend with Google OAuth and Gmail API integration.

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Enable **Gmail API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure OAuth consent screen (add your email as test user)
6. Create OAuth Client:
   - Application type: **Web application**
   - Authorized redirect URIs: `http://localhost:3001/auth/google/callback`
7. Copy **Client ID** and **Client Secret**

### 3. Create `.env` File

```bash
cp .env.example .env
```

Edit `.env` and add your Google credentials:

```env
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:8080

GOOGLE_CLIENT_ID=your_actual_client_id
GOOGLE_CLIENT_SECRET=your_actual_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback

SESSION_SECRET=generate_a_random_string_here
DATABASE_PATH=./data/kindred.db
```

### 4. Run Development Server

```bash
npm run dev
```

Server will start on `http://localhost:3001`

## API Endpoints

### Authentication

- `GET /auth/google` - Initiate Google OAuth flow
- `GET /auth/google/callback` - OAuth callback (handled automatically)
- `GET /auth/session` - Check current session
- `POST /auth/logout` - Logout user

### Gmail

- `GET /api/gmail/emails/unread` - Fetch unread emails (requires auth)
- `POST /api/gmail/emails/send` - Send an email (requires auth)
- `POST /api/gmail/emails/:messageId/read` - Mark email as read (requires auth)

## Database

Uses SQLite (`better-sqlite3`) with tables:
- `users` - User profiles
- `oauth_tokens` - Encrypted OAuth tokens

Database file: `backend/data/kindred.db`

## Development

```bash
npm run dev     # Start dev server with auto-reload
npm run build   # Build TypeScript to JavaScript
npm start       # Run production build
```

## Debugging

Check console logs - all requests and errors are logged.

Database location: `backend/data/kindred.db` (can inspect with SQLite browser)
