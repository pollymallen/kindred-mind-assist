# Project Plan

## Overview
Kindred Mind Assist - Email and task management application with AI-powered email draft generation

## Current State (2025-10-13)

### ✅ Completed Features
- **Email/Password Authentication**: Full user account system with signup, login, logout
- **Protected Routes**: All authenticated pages redirect to login when not authenticated
- **Gmail OAuth Integration**: OAuth as secondary integration (not primary login)
- **Persistent OAuth Tokens**: Tokens stored in database, survive logout/login cycles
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
  - **Compact Grid UI** - Dense Gmail-style layout (Date | From | Subject | AI Action)
    - EmailGridRow component with expandable details
    - EmailPreviewModal for viewing/editing drafts
    - Selection state management for bulk operations
    - 2x more emails visible per screen vs card layout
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

#### ✅ Phase 0: Authentication Foundation **COMPLETED 2025-10-09**
- ✅ Email/password authentication as primary login
- ✅ Gmail OAuth as secondary integration
- ✅ Database schema with multi-provider OAuth support
- ✅ Protected routes with authentication middleware
- ✅ Persistent OAuth tokens (survive logout/login)
- ✅ Logout functionality in Settings

#### Phase 1: Email Flow Optimization **IN PROGRESS** (~3 hours)
**Goal**: Transform email experience into fast, compact, action-oriented workflow

**See `docs/PHASE_1_EMAIL_OPTIMIZATION.md` for detailed implementation plan**

**Progress**:
- ✅ Session 2: Compact Grid UI (60 min) - **COMPLETED 2025-10-13**
  - Created EmailGridRow component with dense table layout
  - Created EmailPreviewModal for draft viewing/editing
  - Added date/sender formatting utilities
  - Replaced card layout with grid (Date | From | Subject | AI Action)
  - Added selection checkboxes and "Select All" functionality
  - Shows 2x more emails per screen

**Remaining Sessions**:
- Session 1: Enhanced Classification (45 min) - Improve AI detection for newsletters, notifications
- Session 3: Bulk Operations (45 min) - Implement bulk action execution
- Session 4: Polish & Filters (20 min) - Add filters and search

#### Phase 2: Google Calendar Integration (~30 min)
**Goal**: Enable calendar event creation from emails

- Add Calendar OAuth flow (separate from Gmail)
- Create `calendarService` for event creation
- Wire into `actionExecutor.executeCalendar()`
- Update Settings UI to show Calendar connection status
- Handle calendar action suggestions from emails

#### Phase 3: Asana Integration (~45 min)
**Goal**: Enable task creation from emails

- Setup Asana OAuth app (get client ID/secret)
- Add Asana Passport strategy
- Create Asana OAuth routes (`/auth/asana`, `/auth/asana/callback`)
- Create `asanaService` for task creation
- Wire into `actionExecutor.executeTask()`
- Add "Connect Asana" button to Settings
- Handle task action suggestions from emails

#### Phase 4: Testing & Polish (~30 min)
- Multi-user isolation testing
- Token refresh testing
- Disconnect flows for all integrations
- Error handling for missing integrations
- End-to-end workflow testing

#### Other High Priority
1. **Settings Integration** - Pass user preferences (Business Context, Communication Preferences) to AI
2. **Pattern Learning UI** - Surface learned patterns to user, allow manual pattern creation
3. **Dashboard Real Data** - Wire up stats from Gmail/Calendar/Audit APIs
4. **Error Handling** - Add error boundaries, retry logic
5. **Tests** - Unit tests for critical paths

### 🎯 Current Focus
✅ **Phase 0 Complete**: Email/password authentication with persistent OAuth tokens!
✅ **Phase 1 Session 2 Complete**: Compact grid UI with 2x more emails per screen!

**Next Session: Phase 1 Session 1** - Enhanced Classification (45 min)
Improve AI classification to better detect:
- Calendar acceptances/declines
- Receipts and order confirmations
- Automated notifications
- Information-only updates

**Then**:
- Session 3: Bulk Operations (45 min)
- Session 4: Polish & Filters (20 min)
- Phase 2: Calendar Integration
- Phase 3: Asana Integration
- Phase 4: Testing & Polish
