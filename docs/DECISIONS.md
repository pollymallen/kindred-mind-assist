# Technical Decisions

## Decision Log

### 2025-10-08: Documentation Structure Established
- **Context**: Setting up pair-programming workflow
- **Decision**: Created docs/ folder with PLAN.md, TODO.md, DECISIONS.md, CONSTRAINTS.md
- **Rationale**: Centralized documentation helps track progress, decisions, and constraints
- **Status**: Active

### 2025-10-08: OAuth Scope Configuration Fix
- **Context**: Google OAuth was returning "malformed request" 400 error
- **Decision**: Move scope array from GoogleStrategy config to passport.authenticate() call
- **Rationale**: passport-google-oauth20 requires scopes at authentication time, not strategy initialization
- **Alternatives Considered**: Using different OAuth library (rejected - passport is standard)
- **Status**: Active

### 2025-10-08: Session Serialization Fix
- **Context**: Passport session deserialization was failing
- **Decision**: Add userDb.findById() method and use it in deserializeUser
- **Rationale**: serializeUser stores numeric ID, but deserializeUser was trying to look up by googleId string
- **Status**: Active

### 2025-10-08: OpenAI GPT-4o-mini Integration
- **Context**: Need real AI for classification and draft generation
- **Decision**: Integrate OpenAI GPT-4o-mini for all AI features
- **Rationale**:
  - Fast and cheap ($0.150/1M input, $0.600/1M output tokens)
  - JSON mode for structured outputs
  - Reliable for email classification and drafting
- **Implementation**:
  - backend/src/services/ai.ts: classifyEmail, generateDraft, suggestAction
  - All three functions use GPT-4o-mini with temperature tuning
  - Fallback handling if API fails
- **Status**: Active

### 2025-10-08: Hybrid Email Classification System
- **Context**: User insight - not all emails need replies (newsletters, notifications, etc.)
- **Decision**: Implement hybrid classification approach:
  1. Rule-based filter catches obvious non-replies (no-reply addresses, newsletters, automated notifications)
  2. AI classifier handles gray areas using OpenAI GPT-4o-mini
  3. Only emails classified as "needs reply" appear in queue
- **Rationale**:
  - Rule-based is fast and free for obvious cases
  - AI handles nuanced cases that need context understanding
  - Reduces queue noise significantly
- **Future Enhancement**: Integrate user's Settings preferences (Business Context & Communication Preferences) into classification
- **Status**: Active

### 2025-10-08: Audit Trail System
- **Context**: Need to track AI recommendations vs actual user actions for learning
- **Decision**: Implement comprehensive audit logging system
- **Implementation**:
  - Database schema: action_audit_log table with AI recommendation + actual action
  - backend/src/services/actionExecutor.ts: Centralized action execution with automatic logging
  - Tracks: emailId, AI action/confidence/reason, actual action, user override flag, timestamps
  - Logs both successful and failed actions
- **Rationale**:
  - Enables pattern learning from user behavior
  - Provides data for improving AI suggestions
  - Audit trail for debugging and analytics
  - Foundation for auto-execution of trusted patterns
- **Status**: Active

### 2025-10-08: Multi-Action Email Workflow
- **Context**: Not all emails need replies - some need forwarding, labeling, calendar events, tasks
- **Decision**: AI suggests 6 action types: reply, forward, label, calendar, task, skip
- **Implementation**:
  - backend/src/types/audit.ts: Type definitions for all action types and metadata
  - backend/src/services/ai.ts: suggestAction returns structured recommendations
  - backend/src/services/actionExecutor.ts: Handles execution of all action types
  - Frontend: Dynamic action buttons based on AI recommendation
- **Current State**:
  - reply, forward, label, skip: Fully functional end-to-end with UI
  - calendar, task: UI shows AI-suggested details with placeholder messages (awaiting Calendar/Task Manager OAuth)
- **Status**: Active

### 2025-10-13: Compact Grid UI Architecture
- **Context**: Card-based email layout was consuming too much vertical space, showing only ~5 emails per screen
- **Decision**: Implement Gmail-style compact grid layout with table-like rows
- **Implementation**:
  - EmailGridRow component: Single-row layout with Date | From | Subject | AI Action columns
  - EmailPreviewModal: Separate modal for detailed draft viewing/editing
  - Expandable row details: Click chevron to view full email + AI analysis inline
  - Selection checkboxes: Built-in support for bulk operations
  - Relative date formatting: "10:30 AM", "Yesterday", "Mar 15"
  - Email sender parsing: Extract name from "Name <email@example.com>" format
- **Rationale**:
  - Shows 2x more emails per screen (10-12 vs 5-6)
  - Faster scanning with compact, table-like layout
  - Better information density without sacrificing functionality
  - Gmail-familiar UX for users
  - Enables efficient keyboard navigation (future)
- **Alternatives Considered**:
  - Keep card layout: Rejected - too much wasted space
  - Virtual scrolling for cards: Rejected - added complexity without solving density issue
  - List view without expansion: Rejected - loses ability to see details without modal
- **Status**: Active

---
_Format for future entries:_
```
### YYYY-MM-DD: [Decision Title]
- **Context**: Why this decision was needed
- **Decision**: What was decided
- **Rationale**: Why this approach was chosen
- **Alternatives Considered**: Other options (if applicable)
- **Status**: Active | Superseded | Deprecated
```
