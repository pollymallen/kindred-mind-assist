# Kindred Mind Assist - Setup Guide

Complete setup instructions for Gmail OAuth integration.

## Prerequisites

- Node.js 18+ installed
- Google account
- Git

## Step 1: Google Cloud Setup (10 minutes)

### 1.1 Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Name it "Kindred Mind Assist" → Create

### 1.2 Enable Gmail API

1. In your project, go to **APIs & Services** → **Library**
2. Search for "Gmail API"
3. Click **Enable**

### 1.3 Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose **External** → Create
3. Fill in:
   - App name: `Kindred Mind Assist`
   - User support email: Your email
   - Developer contact: Your email
4. Click **Save and Continue**
5. **Scopes**: Click "Add or Remove Scopes"
   - Add: `https://www.googleapis.com/auth/gmail.readonly`
   - Add: `https://www.googleapis.com/auth/gmail.send`
   - Add: `https://www.googleapis.com/auth/gmail.modify`
6. **Save and Continue**
7. **Test users**: Add your Gmail address
8. **Save and Continue** → **Back to Dashboard**

### 1.4 Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **Web application**
4. Name: `Kindred Mind Assist Local`
5. **Authorized redirect URIs**: Add `http://localhost:3001/auth/google/callback`
6. Click **Create**
7. **Copy** your Client ID and Client Secret (you'll need these)

## Step 2: Backend Setup

### 2.1 Install Dependencies

```bash
cd backend
npm install
```

### 2.2 Configure Environment

```bash
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:8080

# Paste your credentials from Google Cloud Console
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback

# Generate a random string (run: openssl rand -base64 32)
SESSION_SECRET=your_random_session_secret_here

DATABASE_PATH=./data/kindred.db
```

### 2.3 Start Backend Server

```bash
npm run dev
```

You should see:
```
✅ Database initialized
🚀 Server running on http://localhost:3001
📧 Gmail OAuth: http://localhost:3001/auth/google
🌐 Frontend: http://localhost:8080
```

## Step 3: Frontend Setup

### 3.1 Configure Environment

In the **root directory** (not backend):

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:3001
```

### 3.2 Start Frontend

```bash
npm run dev
```

Frontend runs on `http://localhost:8080`

## Step 4: Test OAuth Flow

1. Open `http://localhost:8080`
2. Navigate to **Settings**
3. Click **Connect** on the Email integration card
4. You'll be redirected to Google login
5. Sign in with your Gmail account
6. Grant permissions
7. You'll be redirected back to Settings with "Connected" status

## Troubleshooting

### "Redirect URI mismatch" error
- Check that `http://localhost:3001/auth/google/callback` is added in Google Cloud Console
- Make sure backend is running on port 3001

### "Access blocked: This app's request is invalid"
- Make sure you added your email as a test user in OAuth consent screen
- Gmail API must be enabled

### Backend won't start
- Check that `.env` file exists in `backend/` directory
- Verify `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are correct

### CORS errors
- Ensure frontend URL in backend `.env` matches: `FRONTEND_URL=http://localhost:8080`
- Check backend console for CORS logs

## Next Steps

Once OAuth is working:
- Backend will fetch real Gmail emails at `/api/gmail/emails/unread`
- You can test sending emails via `/api/gmail/emails/send`
- Session persists across page refreshes

## Architecture

```
Frontend (Vite) :8080
    ↓
Backend (Express) :3001
    ↓
Google Gmail API
```

Sessions stored in memory (backend restart = logout).
OAuth tokens stored in SQLite database.
