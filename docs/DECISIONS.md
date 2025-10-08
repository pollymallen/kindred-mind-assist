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

### 2025-10-08: Placeholder AI Draft Generation
- **Context**: Need draft replies for emails but no AI service integrated yet
- **Decision**: Create simple template-based draft generator as placeholder
- **Rationale**: Allows testing full flow end-to-end; easy to replace with real AI later
- **Next Step**: Integrate Claude or GPT API for real draft generation
- **Status**: Temporary (to be replaced)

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
