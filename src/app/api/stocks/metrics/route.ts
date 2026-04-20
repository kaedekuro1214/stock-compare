import { NextRequest, NextResponse } from "next/server";
import { getDb, initDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const symbols = req.nextUrl.searchParams.get("symbols");
  if (!symbols) {
    return NextResponse.json({ error: "symbols required" }, { status: 400 });
  }

  initDb();
  const db = getDb();

  const symbolList = symbols.split(",").map((s) => s.trim());
  const placeholders = symbolList.map(() => "?").join(",");

  const metrics = db
    .prepare(
      `SELECT sm.*, s.name
       FROM stock_metrics sm
       JOIN stocks s ON sm.symbol = s.symbol
       WHERE sm.symbol IN (${placeholders})
       AND sm.date = (SELECT MAX(date) FROM stock_metrics WHERE symbol = sm.symbol)
       ORDER BY sm.symbol`
    )
    .all(...symbolList);

  return NextResponse.json(metrics);
}
