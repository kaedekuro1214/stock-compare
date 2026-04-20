import { NextRequest, NextResponse } from "next/server";
import { getDb, initDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { genre_id, symbol } = body;

  if (!genre_id || !symbol) {
    return NextResponse.json(
      { error: "genre_id and symbol required" },
      { status: 400 }
    );
  }

  initDb();
  const db = getDb();

  try {
    db.prepare(
      "INSERT OR IGNORE INTO genre_stocks (genre_id, symbol) VALUES (?, ?)"
    ).run(genre_id, symbol);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const genreId = req.nextUrl.searchParams.get("genre_id");
  const symbol = req.nextUrl.searchParams.get("symbol");

  if (!genreId || !symbol) {
    return NextResponse.json(
      { error: "genre_id and symbol required" },
      { status: 400 }
    );
  }

  initDb();
  const db = getDb();
  db.prepare(
    "DELETE FROM genre_stocks WHERE genre_id = ? AND symbol = ?"
  ).run(genreId, symbol);

  return NextResponse.json({ ok: true });
}
