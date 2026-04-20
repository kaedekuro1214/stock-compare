/**
 * Yahoo Financeから全銘柄の指標を取得しDBに保存するスクリプト
 * 実行: npx tsx scripts/fetch-metrics.ts
 * オプション: --limit 100 (テスト用に件数制限)
 */
import Database from "better-sqlite3";
import path from "path";
import YahooFinance from "yahoo-finance2";

const DB_PATH = path.join(process.cwd(), "data", "stocks.db");
const BATCH_SIZE = 20;
const DELAY_MS = 1500;

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchQuote(symbol: string) {
  try {
    const quote = await yf.quote(symbol);
    if (!quote) return null;

    const today = new Date().toISOString().split("T")[0];

    const marketCap = quote.marketCap ?? null;
    const price = quote.regularMarketPrice ?? null;
    const eps = quote.epsTrailingTwelveMonths ?? null;
    const per =
      quote.trailingPE ?? (price && eps && eps > 0 ? price / eps : null);
    const pbr = quote.priceToBook ?? null;
    const bookValue = quote.bookValue ?? null;
    const roe =
      eps && bookValue && bookValue > 0 ? (eps / bookValue) * 100 : null;
    const dividendYield = quote.dividendYield ?? null;
    const bps = bookValue ?? null;

    return {
      symbol,
      date: today,
      market_cap: marketCap,
      per,
      pbr,
      roe,
      dividend_yield: dividendYield,
      price,
      eps,
      bps,
    };
  } catch {
    return null;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const limitIdx = args.indexOf("--limit");
  const limit = limitIdx >= 0 ? parseInt(args[limitIdx + 1], 10) : Infinity;

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  const stocks = db
    .prepare("SELECT symbol FROM stocks")
    .all() as Array<{ symbol: string }>;

  const total = Math.min(stocks.length, limit);
  console.log(`${total}銘柄の指標を取得開始...`);

  const upsert = db.prepare(`
    INSERT INTO stock_metrics (symbol, date, market_cap, per, pbr, roe, dividend_yield, price, eps, bps)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(symbol, date) DO UPDATE SET
      market_cap = excluded.market_cap,
      per = excluded.per,
      pbr = excluded.pbr,
      roe = excluded.roe,
      dividend_yield = excluded.dividend_yield,
      price = excluded.price,
      eps = excluded.eps,
      bps = excluded.bps
  `);

  let success = 0;
  let fail = 0;

  for (let i = 0; i < total; i += BATCH_SIZE) {
    const batch = stocks.slice(i, Math.min(i + BATCH_SIZE, total));
    const results = await Promise.all(batch.map((s) => fetchQuote(s.symbol)));

    const insertBatch = db.transaction(() => {
      for (const r of results) {
        if (!r) {
          fail++;
          continue;
        }
        upsert.run(
          r.symbol,
          r.date,
          r.market_cap,
          r.per,
          r.pbr,
          r.roe,
          r.dividend_yield,
          r.price,
          r.eps,
          r.bps
        );
        success++;
      }
    });
    insertBatch();

    const progress = Math.min(i + BATCH_SIZE, total);
    console.log(
      `進捗: ${progress}/${total} (成功: ${success}, 失敗: ${fail})`
    );

    if (i + BATCH_SIZE < total) {
      await sleep(DELAY_MS);
    }
  }

  console.log(`\n完了! 成功: ${success}, 失敗: ${fail}`);
  db.close();
}

main().catch(console.error);
