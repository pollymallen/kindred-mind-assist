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
export const db = new Database(dbPath);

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

    CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user_id ON oauth_tokens(user_id);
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
