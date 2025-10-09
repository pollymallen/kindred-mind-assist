# Per-User Authentication Plan

## Current State ✅

### What's Already Implemented
1. **User Management**
   - `users` table with Google OAuth (google_id, email, name, picture)
   - Session-based authentication via Passport.js
   - User serialization/deserialization
   - Per-user data isolation

2. **Gmail OAuth (Per-User)**
   - ✅ `oauth_tokens` table stores per-user tokens
   - ✅ Google OAuth 2.0 flow working
   - ✅ Token refresh handling
   - ✅ Scopes: Gmail read/send/modify
   - ✅ Tokens persist between sessions
   - ✅ All Gmail API calls use user-specific tokens

3. **Database Architecture**
   - ✅ All tables have `user_id` foreign keys
   - ✅ CASCADE deletes on user removal
   - ✅ Proper indexes for performance

### Current Limitation
- **Single OAuth token per user**: The `oauth_tokens` table currently stores one set of tokens per user
- Need to support **multiple OAuth providers** (Gmail, Calendar, Asana) per user

---

## Required Changes

### 1. Database Schema Update (~15 min)

**Problem**: Current `oauth_tokens` table doesn't distinguish between different OAuth providers.

**Solution**: Add `provider` field to support multiple integrations per user.

```sql
-- Update oauth_tokens table
ALTER TABLE oauth_tokens ADD COLUMN provider TEXT DEFAULT 'google_gmail';
ALTER TABLE oauth_tokens ADD COLUMN provider_user_id TEXT; -- Provider's user ID

-- Add unique constraint per user+provider
CREATE UNIQUE INDEX idx_oauth_tokens_user_provider
  ON oauth_tokens(user_id, provider);
```

**Providers**:
- `google_gmail` - Gmail API (already working)
- `google_calendar` - Google Calendar API
- `asana` - Asana API
- Future: `todoist`, `slack`, etc.

**Files to modify**:
- `backend/src/config/database.ts` - Schema migration
- `backend/src/config/database.ts` - Update `tokenDb` methods to accept `provider` param

---

### 2. Google Calendar OAuth (~30 min)

**Status**: Uses same Google account as Gmail, just needs additional scopes.

**Steps**:
1. **Update Google OAuth scopes** in `backend/src/routes/auth.ts`:
   ```typescript
   passport.authenticate('google', {
     scope: [
       'profile',
       'email',
       'https://www.googleapis.com/auth/gmail.readonly',
       'https://www.googleapis.com/auth/gmail.send',
       'https://www.googleapis.com/auth/gmail.modify',
       'https://www.googleapis.com/auth/calendar.events'  // NEW
     ]
   })
   ```

2. **Store Calendar token** separately:
   - When user completes OAuth, store both `google_gmail` and `google_calendar` tokens
   - Same access_token, same refresh_token, different provider entries

3. **Create Calendar service** (`backend/src/services/calendar.ts`):
   - Similar to `gmailService`
   - `setCredentials(userId)` - loads `google_calendar` token
   - `createEvent()`, `listEvents()`, `updateEvent()`, etc.

4. **Update ActionExecutor**:
   - `executeCalendar()` calls `calendarService.createEvent()`

**Files to create/modify**:
- `backend/src/services/calendar.ts` - NEW
- `backend/src/routes/auth.ts` - Add scopes
- `backend/src/config/passport.ts` - Store calendar token
- `backend/src/services/actionExecutor.ts` - Wire up calendar service

---

### 3. Asana OAuth (~45 min)

**Status**: Completely new OAuth integration.

**Asana OAuth Flow**:
1. User clicks "Connect Asana" in Settings
2. Redirect to Asana OAuth: `https://app.asana.com/-/oauth_authorize`
3. User authorizes, Asana redirects back with code
4. Exchange code for tokens
5. Store tokens in `oauth_tokens` with `provider='asana'`

**Steps**:

#### 3a. Setup Asana App
- Create app at https://app.asana.com/0/developer-console
- Get Client ID & Secret
- Set redirect URI: `http://localhost:3001/auth/asana/callback`
- Add to `.env`:
  ```
  ASANA_CLIENT_ID=...
  ASANA_CLIENT_SECRET=...
  ASANA_REDIRECT_URI=http://localhost:3001/auth/asana/callback
  ```

#### 3b. Add Asana OAuth Strategy
**File**: `backend/src/config/passport.ts`
```typescript
import { Strategy as AsanaStrategy } from 'passport-asana';

passport.use(
  new AsanaStrategy(
    {
      clientID: process.env.ASANA_CLIENT_ID,
      clientSecret: process.env.ASANA_CLIENT_SECRET,
      callbackURL: process.env.ASANA_REDIRECT_URI
    },
    async (accessToken, refreshToken, profile, done) => {
      // Get user from session (already authenticated via Google)
      // Store Asana tokens
      tokenDb.upsert(userId, {
        provider: 'asana',
        provider_user_id: profile.id,
        access_token: accessToken,
        refresh_token: refreshToken,
        scope: profile._json.scope
      });
      done(null, user);
    }
  )
);
```

#### 3c. Add Asana Routes
**File**: `backend/src/routes/auth.ts`
```typescript
// Initiate Asana OAuth
router.get('/asana', requireAuth, passport.authenticate('asana'));

// Asana callback
router.get('/asana/callback', passport.authenticate('asana', {
  failureRedirect: '/settings?error=asana_auth_failed',
  successRedirect: '/settings?asana=connected'
}));

// Disconnect Asana
router.post('/asana/disconnect', requireAuth, (req, res) => {
  tokenDb.delete(req.user.id, 'asana');
  res.json({ success: true });
});
```

#### 3d. Create Asana Service
**File**: `backend/src/services/asana.ts`
```typescript
import asana from 'asana';
import { tokenDb } from '../config/database.js';

class AsanaService {
  private client: any;

  async setCredentials(userId: number) {
    const tokenRecord = tokenDb.findByUserAndProvider(userId, 'asana');
    if (!tokenRecord) {
      throw new Error('Asana not connected');
    }

    this.client = asana.Client.create({
      defaultHeaders: { 'asana-enable': 'new_user_task_lists' },
      logAsanaChangeWarnings: false
    }).useAccessToken(tokenRecord.access_token);
  }

  async createTask(userId: number, data: {
    name: string;
    notes?: string;
    due_on?: string;
    workspace?: string;
  }) {
    await this.setCredentials(userId);
    const workspaces = await this.client.workspaces.findAll();
    const workspace = data.workspace || workspaces.data[0].gid;

    return await this.client.tasks.create({
      workspace,
      name: data.name,
      notes: data.notes,
      due_on: data.due_on
    });
  }

  async listWorkspaces(userId: number) {
    await this.setCredentials(userId);
    const result = await this.client.workspaces.findAll();
    return result.data;
  }
}

export const asanaService = new AsanaService();
```

#### 3e. Update ActionExecutor
**File**: `backend/src/services/actionExecutor.ts`
```typescript
import { asanaService } from './asana.js';

private async executeTask(userId: number, metadata?: TaskMetadata) {
  if (!metadata) {
    throw new Error('Task action requires metadata');
  }

  const task = await asanaService.createTask(userId, {
    name: metadata.title,
    notes: metadata.description,
    due_on: metadata.dueDate
  });

  return {
    taskId: task.gid,
    taskUrl: task.permalink_url,
    title: metadata.title
  };
}
```

**Files to create/modify**:
- `backend/package.json` - Add `asana` npm package
- `backend/src/config/passport.ts` - Add Asana strategy
- `backend/src/routes/auth.ts` - Add Asana OAuth routes
- `backend/src/services/asana.ts` - NEW
- `backend/src/services/actionExecutor.ts` - Wire up Asana
- `backend/.env.example` - Document Asana env vars

---

### 4. Frontend Settings UI (~30 min)

**File**: `src/pages/Settings.tsx`

Add integration status cards for each service:

```typescript
const [integrations, setIntegrations] = useState({
  gmail: false,
  calendar: false,
  asana: false
});

useEffect(() => {
  // Check integration status
  fetch('/api/integrations/status')
    .then(res => res.json())
    .then(data => setIntegrations(data));
}, []);

// UI sections:
// 1. Gmail: Show connected status, disconnect button
// 2. Calendar: "Connect Google Calendar" button (or "Connected")
// 3. Asana: "Connect Asana" button (or "Connected")
```

**Files to modify**:
- `src/pages/Settings.tsx` - Add integration cards
- `backend/src/routes/auth.ts` - Add `/api/integrations/status` endpoint

---

## Implementation Order

### Phase 1: Database Foundation (~15 min)
1. ✅ Add `provider` column to `oauth_tokens`
2. ✅ Update `tokenDb` methods (findByUserAndProvider, upsert, delete)
3. ✅ Migrate existing tokens to `provider='google_gmail'`

### Phase 2: Google Calendar (~30 min)
1. ✅ Add Calendar scopes to Google OAuth
2. ✅ Create `calendarService`
3. ✅ Wire into `actionExecutor.executeCalendar()`
4. ✅ Update Settings UI to show Calendar connection status

### Phase 3: Asana Integration (~45 min)
1. ✅ Setup Asana OAuth app
2. ✅ Add Asana strategy to Passport
3. ✅ Add Asana routes (`/auth/asana`, `/auth/asana/callback`)
4. ✅ Create `asanaService`
5. ✅ Wire into `actionExecutor.executeTask()`
6. ✅ Update Settings UI with "Connect Asana" button

### Phase 4: Testing & Polish (~30 min)
1. ✅ Test multi-user isolation (User A can't see User B's data)
2. ✅ Test token refresh for all providers
3. ✅ Test disconnect flows
4. ✅ Add error handling for expired/invalid tokens
5. ✅ Update docs

**Total Time**: ~2 hours

---

## Security Considerations

### ✅ Already Handled
- Session-based auth with httpOnly cookies
- Per-user data isolation via `user_id` foreign keys
- OAuth tokens encrypted at rest (SQLite file permissions)
- CSRF protection via session

### Additional Safeguards
- **Token encryption**: Consider encrypting tokens in database (optional, adds complexity)
- **Scope validation**: Only request minimal required scopes
- **Token rotation**: Implement automatic refresh token rotation
- **Rate limiting**: Add rate limits to OAuth endpoints

---

## Migration Strategy

### Backward Compatibility
Since `oauth_tokens` already exists with data, we need a migration:

```sql
-- Step 1: Add new columns (allows NULLs initially)
ALTER TABLE oauth_tokens ADD COLUMN provider TEXT;
ALTER TABLE oauth_tokens ADD COLUMN provider_user_id TEXT;

-- Step 2: Migrate existing data
UPDATE oauth_tokens SET provider = 'google_gmail' WHERE provider IS NULL;

-- Step 3: Make provider NOT NULL
-- (SQLite doesn't support ALTER COLUMN, so we'd need to recreate table)
-- For now, enforce in code
```

**Files to modify**:
- `backend/src/config/database.ts` - Add migration function

---

## Testing Checklist

### Multi-User Testing
- [ ] User A connects Gmail → sees their emails only
- [ ] User B connects Gmail → sees their emails only
- [ ] User A connects Asana → can create tasks
- [ ] User B doesn't have Asana → sees "Connect Asana" message
- [ ] User A disconnects Asana → tokens deleted
- [ ] User A reconnects Asana → new tokens stored

### Token Refresh Testing
- [ ] Gmail token expires → auto-refreshes
- [ ] Calendar token expires → auto-refreshes
- [ ] Asana token expires → user re-authenticates

### Error Handling
- [ ] User tries to use Calendar without connecting → clear error
- [ ] User tries to use Asana without connecting → clear error
- [ ] OAuth fails → user sees error message, can retry

---

## Future Enhancements

### Additional Integrations
- **Todoist**: Alternative to Asana for task management
- **Slack**: Send summaries, notifications
- **Microsoft 365**: Outlook, Teams, OneDrive
- **Linear**: Engineering task management

### Advanced Features
- **Multi-account support**: Multiple Gmail accounts per user
- **Team features**: Shared patterns, team inbox
- **Workspace isolation**: Separate data per workspace/org
