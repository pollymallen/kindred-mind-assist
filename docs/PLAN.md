# Project Plan

## Overview
Kindred Mind Assist - Email and task management application with AI-powered email draft generation

## Current State (2025-10-08)

### ✅ Completed Features
- **Gmail OAuth Integration**: End-to-end authentication working
- **Email Draft Queue**:
  - Fetches real unread emails from Gmail API
  - **Hybrid email classification** - filters emails that don't need replies
    - Rule-based filter for obvious non-replies (no-reply addresses, newsletters, notifications)
    - **Real OpenAI GPT-4o-mini integration** for gray-area classification
    - Shows classification reasoning in UI
  - **AI-powered action suggestions**: reply, forward, label, calendar, task, skip
  - **Real AI draft generation** using GPT-4o-mini with tone support
  - **Multi-action workflow** - UI supports all 6 action types:
    - **Reply**: Draft editing, tone selection, send with threading
    - **Forward**: Recipient picker, optional note, forward with context
    - **Label**: Auto-apply suggested labels, archive from inbox
    - **Calendar**: Event preview (integration coming soon)
    - **Task**: Task details preview (integration coming soon)
    - **Skip**: Mark as read, no action
  - Edit drafts before sending
  - **Audit trail logging** - all actions logged with AI vs user decisions
- **Backend API**:
  - Express server with session management
  - Gmail service (fetch, send, mark as read, forward, label, skip)
  - SQLite database for user/token/audit storage
  - OAuth token refresh handling
  - **OpenAI integration** (classification, draft generation, action suggestions)
  - **Action execution service** with audit logging
  - **Pattern learning system** (database schema ready)
- **Frontend**:
  - Settings page with Gmail OAuth connect flow
  - EmailQueue page with real-time data
  - API service layer for backend communication
  - Toast notifications and error handling
  - Dynamic action buttons based on AI recommendations

### 🏗️ Architecture
- **Frontend**: React + TypeScript + Vite (5.4.20)
- **Backend**: Express + TypeScript + PassportJS
- **Database**: SQLite (better-sqlite3)
- **APIs**: Gmail API v1
- **Auth**: OAuth 2.0 with Google

### 📋 Backlog / Next Steps

#### Immediate Priority: Multi-Service OAuth (See docs/AUTHENTICATION_PLAN.md)
**Goal**: Each user can connect their own Gmail, Calendar, and Asana accounts

**Current State**:
- ✅ Per-user architecture already in place
- ✅ Gmail OAuth working per-user
- ⚠️  Need to support multiple OAuth providers per user

**Implementation Phases** (~2 hours total):
1. **Phase 1: Database Foundation** (~15 min)
   - Add `provider` field to `oauth_tokens` table
   - Support providers: `google_gmail`, `google_calendar`, `asana`
   - Update `tokenDb` methods to handle provider param

2. **Phase 2: Google Calendar** (~30 min)
   - Add Calendar scopes to existing Google OAuth
   - Create `calendarService` (similar to `gmailService`)
   - Wire into `actionExecutor.executeCalendar()`
   - Update Settings UI to show connection status

3. **Phase 3: Asana Integration** (~45 min)
   - Setup Asana OAuth app (get client ID/secret)
   - Add Asana Passport strategy
   - Create Asana OAuth routes (`/auth/asana`, `/auth/asana/callback`)
   - Create `asanaService`
   - Wire into `actionExecutor.executeTask()`
   - Add "Connect Asana" button to Settings

4. **Phase 4: Testing & Polish** (~30 min)
   - Multi-user isolation testing
   - Token refresh testing
   - Disconnect flows
   - Error handling for missing integrations

**See `docs/AUTHENTICATION_PLAN.md` for detailed implementation steps**

#### Other High Priority
1. **Settings Integration** - Pass user preferences (Business Context, Communication Preferences) to AI
2. **Pattern Learning UI** - Surface learned patterns to user, allow manual pattern creation
3. **Dashboard Real Data** - Wire up stats from Gmail/Calendar/Audit APIs
4. **Error Handling** - Add error boundaries, retry logic
5. **Tests** - Unit tests for critical paths

### 🎯 Current Focus
Multi-action UI complete. **Next**: Multi-service OAuth architecture (Gmail + Calendar + Asana per-user). See `docs/AUTHENTICATION_PLAN.md` for implementation roadmap.
