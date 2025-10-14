# TODO

## Active Tasks
- [ ] **Multi-Service OAuth** - See `docs/AUTHENTICATION_PLAN.md`
  - [ ] Phase 1: Database - Add provider field to oauth_tokens
  - [ ] Phase 2: Google Calendar OAuth + service
  - [ ] Phase 3: Asana OAuth + service
  - [ ] Phase 4: Testing & polish

## Completed (2025-10-13)
- [x] Create EmailGridRow component with compact layout
- [x] Create EmailPreviewModal for draft viewing/editing
- [x] Add date formatting utility (formatRelativeDate)
- [x] Add email sender parsing utility (formatEmailSender)
- [x] Replace card layout with grid in EmailQueue
- [x] Add selection state management for bulk operations
- [x] Add "Select All" checkbox functionality
- [x] Increase EmailQueue max-width to 7xl for grid display
- [x] Add expandable row details with full email preview
- [x] Create CLAUDE.md documentation for future Claude instances

## Completed (2025-10-08)
- [x] Fix Gmail OAuth malformed request error
- [x] Add `findById` to userDb for session deserialization
- [x] Create API service layer (src/services/api.ts)
- [x] Update EmailQueue to fetch real Gmail data
- [x] Implement AI draft generation with OpenAI GPT-4o-mini
- [x] Wire up send email functionality
- [x] Add mark as read for skip action
- [x] Update docs structure
- [x] Implement hybrid email classification (rule-based + OpenAI)
- [x] Filter emails by "needs reply" classification
- [x] Add classification reasoning to UI
- [x] Integrate audit trail logging into EmailQueue
- [x] Wire actionApi.executeAction for reply/skip actions
- [x] Fix TypeScript build errors in backend
- [x] Complete multi-action UI (forward, label, calendar, task)
- [x] Wire all action types through executeAction with audit trail

## Backlog (Priority Order)

### High Priority
- [ ] Connect Settings preferences to AI (pass Business Context & Communication Preferences)
- [ ] Add pattern learning UI (show learned patterns, allow manual creation)
- [ ] Improve error handling with retry logic

### Medium Priority
- [ ] Google Calendar OAuth integration
- [ ] Calendar invites queue page
- [ ] Dashboard real data integration
- [ ] Email folder mapping functionality

### Low Priority
- [ ] Add unit tests for Gmail service
- [ ] Add error boundaries to React components
- [ ] Optimize draft generation (caching, batching)
- [ ] Add email templates for common responses

---
**Note**: Each task should be ≤ 30 minutes. Break larger tasks into smaller chunks.
