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
1. **Settings Integration** - Pass user preferences (Business Context, Communication Preferences) to AI
2. **Pattern Learning UI** - Surface learned patterns to user, allow manual pattern creation
3. **Google Calendar Integration** - OAuth + calendar invites queue + actually create calendar events
4. **Task Manager Integration** - Asana/Todoist integration to actually create tasks
5. **Dashboard Real Data** - Wire up stats from Gmail/Calendar/Audit APIs
6. **Error Handling** - Add error boundaries, retry logic
7. **Tests** - Unit tests for critical paths

### 🎯 Current Focus
Multi-action UI complete (reply/forward/label work end-to-end, calendar/task show placeholders). Next: Settings integration to improve AI quality.
