import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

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
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT,
      picture TEXT,
      email_verified BOOLEAN DEFAULT 0,
      email_verification_token TEXT,
      password_reset_token TEXT,
      password_reset_expires INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      provider_user_id TEXT,
      access_token TEXT NOT NULL,
      refresh_token TEXT,
      token_type TEXT DEFAULT 'Bearer',
      expiry_date INTEGER,
      scope TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, provider)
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

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user_id ON oauth_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user_provider ON oauth_tokens(user_id, provider);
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

  findByEmail: (email: string) => {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  createWithPassword: async (email: string, password: string, name?: string) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, name, email_verification_token)
      VALUES (?, ?, ?, ?)
    `).run(email, passwordHash, name, verificationToken);

    return { id: result.lastInsertRowid as number, verificationToken };
  },

  verifyPassword: async (email: string, password: string) => {
    const user: any = userDb.findByEmail(email);
    if (!user) return null;

    const valid = await bcrypt.compare(password, user.password_hash);
    return valid ? user : null;
  },

  verifyEmail: (token: string) => {
    db.prepare(`
      UPDATE users
      SET email_verified = 1, email_verification_token = NULL
      WHERE email_verification_token = ?
    `).run(token);
  },

  createPasswordResetToken: (email: string) => {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + 3600000; // 1 hour

    db.prepare(`
      UPDATE users
      SET password_reset_token = ?, password_reset_expires = ?
      WHERE email = ?
    `).run(token, expires, email);

    return token;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const user: any = db.prepare(`
      SELECT * FROM users
      WHERE password_reset_token = ?
      AND password_reset_expires > ?
    `).get(token, Date.now());

    if (!user) return false;

    const passwordHash = await bcrypt.hash(newPassword, 10);
    db.prepare(`
      UPDATE users
      SET password_hash = ?,
          password_reset_token = NULL,
          password_reset_expires = NULL
      WHERE id = ?
    `).run(passwordHash, user.id);

    return true;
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
  // Find by user and provider
  findByUserAndProvider: (userId: number, provider: string) => {
    return db.prepare(`
      SELECT * FROM oauth_tokens
      WHERE user_id = ? AND provider = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(userId, provider);
  },

  // Legacy method for backward compatibility (finds google_gmail by default)
  findByUserId: (userId: number) => {
    return tokenDb.findByUserAndProvider(userId, 'google_gmail');
  },

  // Upsert token for specific provider
  upsert: (userId: number, provider: string, data: {
    provider_user_id?: string;
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expiry_date?: number;
    scope?: string;
  }) => {
    const existing = tokenDb.findByUserAndProvider(userId, provider);

    if (existing) {
      db.prepare(`
        UPDATE oauth_tokens
        SET access_token = ?,
            refresh_token = COALESCE(?, refresh_token),
            token_type = ?,
            expiry_date = ?,
            scope = ?,
            provider_user_id = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND provider = ?
      `).run(
        data.access_token,
        data.refresh_token,
        data.token_type || 'Bearer',
        data.expiry_date,
        data.scope,
        data.provider_user_id,
        userId,
        provider
      );
    } else {
      db.prepare(`
        INSERT INTO oauth_tokens (user_id, provider, provider_user_id, access_token, refresh_token, token_type, expiry_date, scope)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        provider,
        data.provider_user_id,
        data.access_token,
        data.refresh_token,
        data.token_type || 'Bearer',
        data.expiry_date,
        data.scope
      );
    }
  },

  // Delete tokens - can specify provider or delete all for user
  delete: (userId: number, provider?: string) => {
    if (provider) {
      db.prepare('DELETE FROM oauth_tokens WHERE user_id = ? AND provider = ?').run(userId, provider);
    } else {
      db.prepare('DELETE FROM oauth_tokens WHERE user_id = ?').run(userId);
    }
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
