import "dotenv/config";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const configuredPath = process.env.DATABASE_PATH ?? "./data/ryadom.sqlite";
const dbPath = path.resolve(configuredPath);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export function initializeRequestsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_age INTEGER NOT NULL,
      district TEXT NOT NULL,
      convenient_time TEXT NOT NULL,
      contact_method TEXT NOT NULL,
      contact TEXT NOT NULL,
      direction TEXT,
      budget TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
