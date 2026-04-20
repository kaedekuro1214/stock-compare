import { NextRequest, NextResponse } from "next/server";
import { getDb, initDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  if (q.length < 1) {
    return NextResponse.json([]);
  }

  initDb();
  const db = getDb();

  const query = `%${q}%`;
  const stocks = db
    .prepare(
      `SELECT symbol, name, sector, industry, market
       FROM stocks
       WHERE name LIKE ? OR symbol LIKE ? OR sector LIKE ?
       ORDER BY symbol ASC
       LIMIT 50`
    )
    .all(query, query, query);

  return NextResponse.json(stocks);
}
