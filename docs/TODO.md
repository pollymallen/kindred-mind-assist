# TODO

## Active Tasks
_Awaiting next feature selection_

## Completed (2025-10-08)
- [x] Fix Gmail OAuth malformed request error
- [x] Add `findById` to userDb for session deserialization
- [x] Create API service layer (src/services/api.ts)
- [x] Update EmailQueue to fetch real Gmail data
- [x] Implement AI draft generation (placeholder)
- [x] Wire up send email functionality
- [x] Add mark as read for skip action
- [x] Update docs structure

## Backlog (Priority Order)

### High Priority
- [ ] Integrate real AI for draft generation (Claude API recommended)
- [ ] Add email priority detection (high/medium/low)
- [ ] Add tone suggestion (professional/friendly)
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
