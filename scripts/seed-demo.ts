/**
 * デモ用データをシード: 「光通信系」ジャンルに3銘柄を追加
 * 実行: npx tsx scripts/seed-demo.ts
 */
import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "stocks.db");

function main() {
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  const genre = db
    .prepare("INSERT OR IGNORE INTO genres (name) VALUES (?)")
    .run("光通信系");

  const genreId =
    genre.changes > 0
      ? genre.lastInsertRowid
      : (
          db.prepare("SELECT id FROM genres WHERE name = ?").get("光通信系") as {
            id: number;
          }
        ).id;

  const symbols = ["5802.T", "5803.T", "5801.T"];
  for (const symbol of symbols) {
    db.prepare(
      "INSERT OR IGNORE INTO genre_stocks (genre_id, symbol) VALUES (?, ?)"
    ).run(genreId, symbol);
  }

  console.log(`ジャンル「光通信系」(id: ${genreId}) に ${symbols.length} 銘柄を追加`);

  const stocks = db
    .prepare(
      `SELECT s.name, s.symbol, sm.per, sm.roe, sm.market_cap
       FROM genre_stocks gs
       JOIN stocks s ON gs.symbol = s.symbol
       LEFT JOIN stock_metrics sm ON s.symbol = sm.symbol
       WHERE gs.genre_id = ?`
    )
    .all(genreId);

  console.table(stocks);
  db.close();
}

main();
