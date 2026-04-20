/**
 * JPXの上場銘柄一覧(.xls)を取得し、SQLiteに保存するスクリプト
 * 実行: npx tsx scripts/fetch-stock-list.ts
 */
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import * as XLSX from "xlsx";

const DB_PATH = path.join(process.cwd(), "data", "stocks.db");

const JPX_XLS_URL =
  "https://www.jpx.co.jp/markets/statistics-equities/misc/tvdivq0000001vg2-att/data_j.xls";

async function fetchJpxStockList() {
  console.log("JPX上場銘柄一覧を取得中...");
  const res = await fetch(JPX_XLS_URL);
  if (!res.ok) throw new Error(`JPX fetch failed: ${res.status}`);

  const buffer = await res.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

  console.log(`Excelから${rows.length}行を読み込み`);
  if (rows.length > 0) {
    console.log("ヘッダー列:", Object.keys(rows[0]).join(", "));
    console.log("サンプル行:", JSON.stringify(rows[0]));
  }

  const stocks: Array<{
    symbol: string;
    name: string;
    market: string;
    sector: string;
    industry: string;
  }> = [];

  for (const row of rows) {
    const code = row["コード"];
    const name = row["銘柄名"];
    const market = row["市場・商品区分"] || "";
    const sector = row["33業種区分"] || "";
    const industry = row["17業種区分"] || "";

    const codeStr = String(code).trim();
    if (!codeStr || !name) continue;
    if (!/^\d{4,5}$/.test(codeStr)) continue;

    stocks.push({
      symbol: `${codeStr}.T`,
      name: String(name).trim(),
      market: String(market).trim(),
      sector: String(sector).trim(),
      industry: String(industry).trim(),
    });
  }

  console.log(`${stocks.length}銘柄をパース`);
  return stocks;
}

async function main() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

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

  const stocks = await fetchJpxStockList();

  const insert = db.prepare(`
    INSERT OR REPLACE INTO stocks (symbol, name, sector, industry, market)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction(
    (
      items: Array<{
        symbol: string;
        name: string;
        sector: string;
        industry: string;
        market: string;
      }>
    ) => {
      for (const s of items) {
        insert.run(s.symbol, s.name, s.sector, s.industry, s.market);
      }
    }
  );

  insertMany(stocks);
  console.log(`DB保存完了: ${DB_PATH}`);

  const count = db.prepare("SELECT COUNT(*) as cnt FROM stocks").get() as {
    cnt: number;
  };
  console.log(`DB内の銘柄数: ${count.cnt}`);

  db.close();
}

main().catch(console.error);
