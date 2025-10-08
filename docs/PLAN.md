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
    - AI fallback for gray-area emails
    - Shows classification reasoning in UI
  - Generates AI draft replies (placeholder template)
  - Send replies via Gmail API with threading support
  - Mark emails as read functionality
  - Edit drafts before sending
- **Backend API**:
  - Express server with session management
  - Gmail service (fetch, send, mark as read)
  - SQLite database for user/token storage
  - OAuth token refresh handling
- **Frontend**:
  - Settings page with Gmail OAuth connect flow
  - EmailQueue page with real-time data
  - API service layer for backend communication
  - Toast notifications and error handling

### 🏗️ Architecture
- **Frontend**: React + TypeScript + Vite (5.4.20)
- **Backend**: Express + TypeScript + PassportJS
- **Database**: SQLite (better-sqlite3)
- **APIs**: Gmail API v1
- **Auth**: OAuth 2.0 with Google

### 📋 Backlog / Next Steps
1. **Upgrade AI Draft Generation** - Integrate real AI (Claude/GPT) instead of placeholder
2. **Priority & Tone Detection** - AI classification of emails
3. **Email Folder Mapping** - Connect Settings to actual filtering logic
4. **Google Calendar Integration** - OAuth + calendar invites queue
5. **Dashboard Real Data** - Wire up stats from Gmail/Calendar APIs
6. **Error Handling** - Add error boundaries, retry logic
7. **Tests** - Unit tests for critical paths

### 🎯 Current Focus
Ready for next feature selection
