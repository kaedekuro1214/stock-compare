import { NextRequest, NextResponse } from "next/server";
import { getDb, initDb } from "@/lib/db";
import type { Stock, StockMetrics, Genre, ComparisonRow } from "@/lib/types";

const METRIC_LABELS: Array<{ key: keyof StockMetrics; label: string }> = [
  { key: "market_cap", label: "時価総額" },
  { key: "price", label: "株価" },
  { key: "per", label: "PER" },
  { key: "pbr", label: "PBR" },
  { key: "roe", label: "ROE" },
  { key: "eps", label: "EPS" },
  { key: "bps", label: "BPS" },
  { key: "dividend_yield", label: "配当利回り" },
];

export async function GET(req: NextRequest) {
  const genreId = req.nextUrl.searchParams.get("genre_id");
  if (!genreId) {
    return NextResponse.json({ error: "genre_id required" }, { status: 400 });
  }

  initDb();
  const db = getDb();

  const genre = db
    .prepare("SELECT * FROM genres WHERE id = ?")
    .get(genreId) as Genre | undefined;

  if (!genre) {
    return NextResponse.json({ error: "Genre not found" }, { status: 404 });
  }

  const stocks = db
    .prepare(
      `SELECT s.* FROM stocks s
       JOIN genre_stocks gs ON s.symbol = gs.symbol
       WHERE gs.genre_id = ?
       ORDER BY s.symbol`
    )
    .all(genreId) as Stock[];

  if (stocks.length === 0) {
    return NextResponse.json({
      genre,
      stocks: [],
      metrics: {},
      rows: [],
    });
  }

  const symbols = stocks.map((s) => s.symbol);
  const placeholders = symbols.map(() => "?").join(",");

  const metricsRows = db
    .prepare(
      `SELECT * FROM stock_metrics
       WHERE symbol IN (${placeholders})
       AND date = (SELECT MAX(date) FROM stock_metrics WHERE symbol = stock_metrics.symbol)`
    )
    .all(...symbols) as StockMetrics[];

  const metricsMap: Record<string, StockMetrics> = {};
  for (const m of metricsRows) {
    metricsMap[m.symbol] = m;
  }

  const rows: ComparisonRow[] = METRIC_LABELS.map(({ key, label }) => {
    const values: Record<string, number | string | null> = {};
    const nums: number[] = [];

    for (const s of stocks) {
      const m = metricsMap[s.symbol];
      const val = m ? (m[key] as number | null) : null;
      values[s.symbol] = val;
      if (val !== null && val !== undefined && isFinite(val)) {
        nums.push(val);
      }
    }

    const average =
      nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : null;

    return { label, key, values, average };
  });

  return NextResponse.json({ genre, stocks, metrics: metricsMap, rows });
}
