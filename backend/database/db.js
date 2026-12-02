import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store the SQLite database file inside backend/database/panna.db
const DB_PATH = path.join(__dirname, 'panna.db');

const db = new Database(DB_PATH);

// Enable foreign key constraints and Write-Ahead Logging for reliability
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export default db;
export { DB_PATH };
