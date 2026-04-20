import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const IS_VERCEL = !!process.env.VERCEL;
const SOURCE_DB = path.join(process.cwd(), "data", "stocks.db");
const RUNTIME_DB = IS_VERCEL ? "/tmp/stocks.db" : SOURCE_DB;

let _db: Database.Database | null = null;

function ensureDb(): void {
  if (IS_VERCEL && !fs.existsSync(RUNTIME_DB)) {
    fs.copyFileSync(SOURCE_DB, RUNTIME_DB);
  }
}

export function getDb(): Database.Database {
  if (!_db) {
    ensureDb();
    _db = new Database(RUNTIME_DB);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
  }
  return _db;
}

export function initDb(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS stocks (
      symbol TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sector TEXT,
      industry TEXT,
      market TEXT
    );

    CREATE TABLE IF NOT EXISTS stock_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symbol TEXT NOT NULL,
      date TEXT NOT NULL,
      market_cap REAL,
      per REAL,
      pbr REAL,
      roe REAL,
      dividend_yield REAL,
      price REAL,
      eps REAL,
      bps REAL,
      FOREIGN KEY (symbol) REFERENCES stocks(symbol),
      UNIQUE(symbol, date)
    );

    CREATE TABLE IF NOT EXISTS genres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS genre_stocks (
      genre_id INTEGER NOT NULL,
      symbol TEXT NOT NULL,
      added_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (genre_id, symbol),
      FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE,
      FOREIGN KEY (symbol) REFERENCES stocks(symbol)
    );

    CREATE INDEX IF NOT EXISTS idx_stock_metrics_symbol ON stock_metrics(symbol);
    CREATE INDEX IF NOT EXISTS idx_stock_metrics_date ON stock_metrics(date);
    CREATE INDEX IF NOT EXISTS idx_stocks_name ON stocks(name);
  `);
}
