# Per-User Authentication Plan

## Architecture Decision

### Current System (Option A)
- **Google OAuth as primary login** - users sign in with Google
- All data is per-user, already working
- Fast to extend (~2 hours)

### Recommended System (Option B - YOUR REQUEST)
- **Email/Password as primary authentication**
- OAuth (Gmail, Calendar, Asana) as **secondary integrations** in Settings
- Standard SaaS approach
- Takes longer (~4 hours) but more professional

**This plan implements Option B.**

---

## User Flow (Option B)

### New User Experience
1. Visit app → sees **Login / Signup** pages
2. Click **Signup** → enter email/password/name
3. Receive verification email → click link → account verified
4. Login with email/password → authenticated
5. Go to **Settings** → see integration cards:
   - ❌ Gmail (Not connected) → **"Connect Gmail"** button
   - ❌ Calendar (Not connected) → **"Connect Calendar"** button
   - ❌ Asana (Not connected) → **"Connect Asana"** button
6. Click "Connect Gmail" → Google OAuth flow → tokens saved → ✅ Gmail connected
7. Click "Connect Calendar" → reuses Google account → ✅ Calendar connected
8. Click "Connect Asana" → Asana OAuth flow → tokens saved → ✅ Asana connected

### Returning User
1. Visit app → **Login** page
2. Enter email/password → authenticated
3. App loads with all connected integrations working

---

## Implementation Plan (~4 hours)

### Phase 0: Database Redesign (~20 min)

#### Update `users` table
**Current** (Google OAuth primary):
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  google_id TEXT UNIQUE NOT NULL,  -- ❌ REMOVE as required
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT
);
```

**New** (Email/Password primary):
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,              -- Primary identifier
  password_hash TEXT NOT NULL,             -- bcrypt hash
  name TEXT,
  picture TEXT,
  email_verified BOOLEAN DEFAULT 0,
  email_verification_token TEXT,
  password_reset_token TEXT,
  password_reset_expires INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Update `oauth_tokens` table
Add `provider` support for multiple OAuth connections:
```sql
CREATE TABLE oauth_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL,                  -- 'google_gmail', 'google_calendar', 'asana'
  provider_user_id TEXT,                   -- Provider's user ID (google_id, asana_gid)
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type TEXT DEFAULT 'Bearer',
  expiry_date INTEGER,
  scope TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, provider)                -- One connection per provider per user
);
```

**Migration**:
- Drop old tables (okay - in development)
- Create new schema
- Update `initializeDatabase()` in `backend/src/config/database.ts`

---

### Phase 1: Email/Password Auth Backend (~1 hour)

#### 1.1 Install Dependencies
```bash
cd backend
npm install bcrypt @types/bcrypt nodemailer @types/nodemailer
```

#### 1.2 Add User Methods
**File**: `backend/src/config/database.ts`

```typescript
import bcrypt from 'bcrypt';
import crypto from 'crypto';

export const userDb = {
  // ... existing methods ...

  // Create user with email/password
  createWithPassword: async (email: string, password: string, name?: string) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, name, email_verification_token)
      VALUES (?, ?, ?, ?)
    `).run(email, passwordHash, name, verificationToken);

    return { id: result.lastInsertRowid, verificationToken };
  },

  findByEmail: (email: string) => {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  verifyPassword: async (email: string, password: string) => {
    const user: any = userDb.findByEmail(email);
    if (!user) return null;

    const valid = await bcrypt.compare(password, user.password_hash);
    return valid ? user : null;
  },

  verifyEmail: (token: string) => {
    db.prepare(`
      UPDATE users
      SET email_verified = 1, email_verification_token = NULL
      WHERE email_verification_token = ?
    `).run(token);
  },

  createPasswordResetToken: (email: string) => {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + 3600000; // 1 hour

    db.prepare(`
      UPDATE users
      SET password_reset_token = ?, password_reset_expires = ?
      WHERE email = ?
    `).run(token, expires, email);

    return token;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const user: any = db.prepare(`
      SELECT * FROM users
      WHERE password_reset_token = ?
      AND password_reset_expires > ?
    `).get(token, Date.now());

    if (!user) return false;

    const passwordHash = await bcrypt.hash(newPassword, 10);
    db.prepare(`
      UPDATE users
      SET password_hash = ?,
          password_reset_token = NULL,
          password_reset_expires = NULL
      WHERE id = ?
    `).run(passwordHash, user.id);

    return true;
  }
};

// Update tokenDb for provider support
export const tokenDb = {
  findByUserAndProvider: (userId: number, provider: string) => {
    return db.prepare(`
      SELECT * FROM oauth_tokens
      WHERE user_id = ? AND provider = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(userId, provider);
  },

  upsert: (userId: number, provider: string, data: {
    provider_user_id?: string;
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expiry_date?: number;
    scope?: string;
  }) => {
    const existing = tokenDb.findByUserAndProvider(userId, provider);

    if (existing) {
      db.prepare(`
        UPDATE oauth_tokens
        SET access_token = ?,
            refresh_token = COALESCE(?, refresh_token),
            token_type = ?,
            expiry_date = ?,
            scope = ?,
            provider_user_id = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND provider = ?
      `).run(
        data.access_token,
        data.refresh_token,
        data.token_type || 'Bearer',
        data.expiry_date,
        data.scope,
        data.provider_user_id,
        userId,
        provider
      );
    } else {
      db.prepare(`
        INSERT INTO oauth_tokens (user_id, provider, provider_user_id, access_token, refresh_token, token_type, expiry_date, scope)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        provider,
        data.provider_user_id,
        data.access_token,
        data.refresh_token,
        data.token_type || 'Bearer',
        data.expiry_date,
        data.scope
      );
    }
  },

  delete: (userId: number, provider?: string) => {
    if (provider) {
      db.prepare('DELETE FROM oauth_tokens WHERE user_id = ? AND provider = ?').run(userId, provider);
    } else {
      db.prepare('DELETE FROM oauth_tokens WHERE user_id = ?').run(userId);
    }
  }
};
```

#### 1.3 Create Auth Routes
**File**: `backend/src/routes/auth.ts`

Add email/password endpoints:
```typescript
// Signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const existing = userDb.findByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const { id, verificationToken } = await userDb.createWithPassword(email, password, name);

    // TODO: Send verification email
    console.log('Verification token:', verificationToken);

    // Auto-login
    const user = userDb.findById(id);
    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Login failed' });
      }
      res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Signup failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await userDb.verifyPassword(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Login failed' });
      }
      res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Verify email
router.get('/verify-email/:token', (req, res) => {
  try {
    userDb.verifyEmail(req.params.token);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/login?verified=true`);
  } catch (error) {
    res.status(400).json({ error: 'Invalid or expired token' });
  }
});

// Request password reset
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = userDb.findByEmail(email);

    if (!user) {
      return res.json({ message: 'If that email exists, a reset link has been sent' });
    }

    const token = userDb.createPasswordResetToken(email);
    console.log('Password reset token:', token);

    // TODO: Send reset email

    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// Reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const success = await userDb.resetPassword(token, password);
    if (!success) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset password' });
  }
});
```

#### 1.4 Update OAuth Routes (Gmail, Calendar, Asana)
**File**: `backend/src/routes/auth.ts`

Modify Google OAuth to be a Settings integration (not primary login):
```typescript
// Gmail Integration - triggered from Settings page
router.get('/connect/gmail', requireAuth, passport.authenticate('google', {
  scope: [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.modify'
  ],
  accessType: 'offline',
  prompt: 'consent'
}));

router.get('/connect/gmail/callback',
  requireAuth,
  passport.authenticate('google', { failureRedirect: '/settings?error=gmail_failed' }),
  (req, res) => {
    // Store Gmail token
    const user = req.user as any;
    const { accessToken, refreshToken, profile } = req.authInfo;

    tokenDb.upsert(user.id, 'google_gmail', {
      provider_user_id: profile.id,
      access_token: accessToken,
      refresh_token: refreshToken,
      expiry_date: Date.now() + 3600000,
      scope: 'gmail'
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/settings?gmail=connected`);
  }
);

// Calendar Integration
router.get('/connect/calendar', requireAuth, passport.authenticate('google', {
  scope: ['https://www.googleapis.com/auth/calendar.events'],
  accessType: 'offline',
  prompt: 'consent'
}));

router.get('/connect/calendar/callback',
  requireAuth,
  passport.authenticate('google', { failureRedirect: '/settings?error=calendar_failed' }),
  (req, res) => {
    const user = req.user as any;
    const { accessToken, refreshToken, profile } = req.authInfo;

    tokenDb.upsert(user.id, 'google_calendar', {
      provider_user_id: profile.id,
      access_token: accessToken,
      refresh_token: refreshToken,
      expiry_date: Date.now() + 3600000,
      scope: 'calendar'
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/settings?calendar=connected`);
  }
);

// Disconnect integration
router.post('/disconnect/:provider', requireAuth, (req, res) => {
  const user = req.user as any;
  const provider = req.params.provider;

  tokenDb.delete(user.id, provider);
  res.json({ success: true });
});

// Get integration status
router.get('/integrations/status', requireAuth, (req, res) => {
  const user = req.user as any;

  const gmail = tokenDb.findByUserAndProvider(user.id, 'google_gmail');
  const calendar = tokenDb.findByUserAndProvider(user.id, 'google_calendar');
  const asana = tokenDb.findByUserAndProvider(user.id, 'asana');

  res.json({
    gmail: !!gmail,
    calendar: !!calendar,
    asana: !!asana
  });
});
```

---

### Phase 2: Frontend Login/Signup Pages (~1.5 hours)

#### 2.1 Create Login Page
**File**: `src/pages/Login.tsx`

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('http://localhost:3001/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      toast({ title: 'Welcome back!', description: 'Logged in successfully' });
      navigate('/dashboard');
    } catch (error: any) {
      toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-3xl font-bold mb-6">Login</h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>
        <div className="mt-4 text-center text-sm">
          Don't have an account?{' '}
          <a href="/signup" className="text-primary hover:underline">
            Sign up
          </a>
        </div>
      </Card>
    </div>
  );
}
```

#### 2.2 Create Signup Page
**File**: `src/pages/Signup.tsx`

Similar to Login, with name field and POST to `/auth/signup`.

#### 2.3 Update Settings Page
**File**: `src/pages/Settings.tsx`

Add integration cards:
```typescript
const [integrations, setIntegrations] = useState({
  gmail: false,
  calendar: false,
  asana: false
});

useEffect(() => {
  fetch('http://localhost:3001/auth/integrations/status', {
    credentials: 'include'
  })
    .then(res => res.json())
    .then(data => setIntegrations(data));
}, []);

// UI:
<Card>
  <h3>Gmail</h3>
  {integrations.gmail ? (
    <Button onClick={() => disconnect('google_gmail')}>Disconnect</Button>
  ) : (
    <Button onClick={() => window.location.href = 'http://localhost:3001/auth/connect/gmail'}>
      Connect Gmail
    </Button>
  )}
</Card>

<Card>
  <h3>Google Calendar</h3>
  {integrations.calendar ? (
    <Button onClick={() => disconnect('google_calendar')}>Disconnect</Button>
  ) : (
    <Button onClick={() => window.location.href = 'http://localhost:3001/auth/connect/calendar'}>
      Connect Calendar
    </Button>
  )}
</Card>
```

---

### Phase 3: Asana Integration (~1 hour)

Same as before - add Asana OAuth strategy, routes, service.

---

### Phase 4: Testing (~30 min)

- Test signup → verification → login
- Test password reset
- Test connecting/disconnecting integrations
- Test multi-user isolation

---

## Total Time: ~4 hours

**Files to Create/Modify**:
- `backend/src/config/database.ts` - Schema + user/token methods
- `backend/src/routes/auth.ts` - Signup, login, OAuth integration routes
- `src/pages/Login.tsx` - NEW
- `src/pages/Signup.tsx` - NEW
- `src/pages/Settings.tsx` - Add integration cards
- `src/App.tsx` - Add Login/Signup routes

---

## Next Steps

Once you confirm this is the approach you want, we can implement it phase by phase!
