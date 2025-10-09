import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create data directory if it doesn't exist
const dataDir = join(__dirname, '../../data');
mkdirSync(dataDir, { recursive: true });

const dbPath = process.env.DATABASE_PATH || join(dataDir, 'kindred.db');
export const db: Database.Database = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_id TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      name TEXT,
      picture TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      access_token TEXT NOT NULL,
      refresh_token TEXT,
      token_type TEXT DEFAULT 'Bearer',
      expiry_date INTEGER,
      scope TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS action_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      email_id TEXT NOT NULL,
      email_thread_id TEXT,
      email_from TEXT NOT NULL,
      email_subject TEXT NOT NULL,
      email_snippet TEXT,

      -- AI recommendation
      ai_action TEXT NOT NULL,
      ai_confidence TEXT CHECK(ai_confidence IN ('high', 'medium', 'low')),
      ai_reason TEXT,
      ai_metadata TEXT, -- JSON: labels, calendar event, task details, etc.

      -- Actual action taken
      actual_action TEXT NOT NULL,
      actual_metadata TEXT, -- JSON: what was actually done

      -- User interaction
      user_overrode BOOLEAN DEFAULT 0,
      user_feedback TEXT,

      -- Execution
      executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      undone_at DATETIME,
      undo_metadata TEXT, -- JSON: what was undone

      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_action_patterns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,

      -- Pattern matching
      pattern_type TEXT CHECK(pattern_type IN ('sender', 'subject', 'combined')) NOT NULL,
      pattern_value TEXT NOT NULL, -- email address or subject pattern

      -- Action to take
      action TEXT NOT NULL,
      action_config TEXT, -- JSON: labels, forward addresses, etc.

      -- Learning data
      auto_execute BOOLEAN DEFAULT 0,
      confirmation_count INTEGER DEFAULT 0,
      last_confirmed_at DATETIME,

      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, pattern_type, pattern_value)
    );

    CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user_id ON oauth_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_action_audit_log_user_id ON action_audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_action_audit_log_email_id ON action_audit_log(email_id);
    CREATE INDEX IF NOT EXISTS idx_user_action_patterns_user_id ON user_action_patterns(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_action_patterns_pattern ON user_action_patterns(pattern_type, pattern_value);
  `);

  console.log('✅ Database initialized');
}

// User operations
export const userDb = {
  findById: (id: number) => {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },

  findByGoogleId: (googleId: string) => {
    return db.prepare('SELECT * FROM users WHERE google_id = ?').get(googleId);
  },

  create: (googleId: string, email: string, name?: string, picture?: string) => {
    const result = db.prepare(`
      INSERT INTO users (google_id, email, name, picture)
      VALUES (?, ?, ?, ?)
    `).run(googleId, email, name, picture);
    return result.lastInsertRowid;
  },

  update: (id: number, data: { email?: string; name?: string; picture?: string }) => {
    const fields = [];
    const values = [];

    if (data.email) { fields.push('email = ?'); values.push(data.email); }
    if (data.name) { fields.push('name = ?'); values.push(data.name); }
    if (data.picture) { fields.push('picture = ?'); values.push(data.picture); }

    if (fields.length === 0) return;

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
};

// OAuth token operations
export const tokenDb = {
  findByUserId: (userId: number) => {
    return db.prepare('SELECT * FROM oauth_tokens WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
  },

  upsert: (userId: number, tokens: {
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expiry_date?: number;
    scope?: string;
  }) => {
    const existing = tokenDb.findByUserId(userId);

    if (existing) {
      db.prepare(`
        UPDATE oauth_tokens
        SET access_token = ?,
            refresh_token = COALESCE(?, refresh_token),
            token_type = ?,
            expiry_date = ?,
            scope = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `).run(
        tokens.access_token,
        tokens.refresh_token,
        tokens.token_type || 'Bearer',
        tokens.expiry_date,
        tokens.scope,
        userId
      );
    } else {
      db.prepare(`
        INSERT INTO oauth_tokens (user_id, access_token, refresh_token, token_type, expiry_date, scope)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        tokens.access_token,
        tokens.refresh_token,
        tokens.token_type || 'Bearer',
        tokens.expiry_date,
        tokens.scope
      );
    }
  },

  delete: (userId: number) => {
    db.prepare('DELETE FROM oauth_tokens WHERE user_id = ?').run(userId);
  }
};

// Action audit log operations
export const auditLogDb = {
  create: (data: {
    userId: number;
    emailId: string;
    emailThreadId?: string;
    emailFrom: string;
    emailSubject: string;
    emailSnippet?: string;
    aiAction: string;
    aiConfidence: 'high' | 'medium' | 'low';
    aiReason?: string;
    aiMetadata?: object | null;
    actualAction: string;
    actualMetadata?: object | null;
    userOverrode: boolean;
    userFeedback?: string;
  }) => {
    const result = db.prepare(`
      INSERT INTO action_audit_log (
        user_id, email_id, email_thread_id, email_from, email_subject, email_snippet,
        ai_action, ai_confidence, ai_reason, ai_metadata,
        actual_action, actual_metadata,
        user_overrode, user_feedback
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.userId,
      data.emailId,
      data.emailThreadId,
      data.emailFrom,
      data.emailSubject,
      data.emailSnippet,
      data.aiAction,
      data.aiConfidence,
      data.aiReason,
      data.aiMetadata ? JSON.stringify(data.aiMetadata) : null,
      data.actualAction,
      data.actualMetadata ? JSON.stringify(data.actualMetadata) : null,
      data.userOverrode ? 1 : 0,
      data.userFeedback
    );
    return result.lastInsertRowid;
  },

  findByUserId: (userId: number, limit = 100) => {
    return db.prepare(`
      SELECT * FROM action_audit_log
      WHERE user_id = ?
      ORDER BY executed_at DESC
      LIMIT ?
    `).all(userId, limit);
  },

  findByEmailId: (emailId: string) => {
    return db.prepare('SELECT * FROM action_audit_log WHERE email_id = ?').get(emailId);
  },

  markUndone: (id: number, undoMetadata?: object) => {
    db.prepare(`
      UPDATE action_audit_log
      SET undone_at = CURRENT_TIMESTAMP,
          undo_metadata = ?
      WHERE id = ?
    `).run(
      undoMetadata ? JSON.stringify(undoMetadata) : null,
      id
    );
  }
};

// User action patterns operations
export const patternDb = {
  create: (data: {
    userId: number;
    patternType: 'sender' | 'subject' | 'combined';
    patternValue: string;
    action: string;
    actionConfig?: object;
    autoExecute?: boolean;
  }) => {
    const result = db.prepare(`
      INSERT INTO user_action_patterns (
        user_id, pattern_type, pattern_value, action, action_config, auto_execute
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      data.userId,
      data.patternType,
      data.patternValue,
      data.action,
      data.actionConfig ? JSON.stringify(data.actionConfig) : null,
      data.autoExecute ? 1 : 0
    );
    return result.lastInsertRowid;
  },

  findByUserId: (userId: number) => {
    return db.prepare('SELECT * FROM user_action_patterns WHERE user_id = ?').all(userId);
  },

  findPattern: (userId: number, patternType: string, patternValue: string) => {
    return db.prepare(`
      SELECT * FROM user_action_patterns
      WHERE user_id = ? AND pattern_type = ? AND pattern_value = ?
    `).get(userId, patternType, patternValue);
  },

  incrementConfirmation: (id: number) => {
    db.prepare(`
      UPDATE user_action_patterns
      SET confirmation_count = confirmation_count + 1,
          last_confirmed_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);
  },

  setAutoExecute: (id: number, autoExecute: boolean) => {
    db.prepare(`
      UPDATE user_action_patterns
      SET auto_execute = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(autoExecute ? 1 : 0, id);
  },

  delete: (id: number) => {
    db.prepare('DELETE FROM user_action_patterns WHERE id = ?').run(id);
  }
};
