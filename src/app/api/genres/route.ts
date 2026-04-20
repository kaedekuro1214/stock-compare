import { NextRequest, NextResponse } from "next/server";
import { getDb, initDb } from "@/lib/db";
import type { Genre, Stock } from "@/lib/types";

export async function GET() {
  initDb();
  const db = getDb();

  const genres = db
    .prepare("SELECT * FROM genres ORDER BY created_at DESC")
    .all() as Genre[];

  const result = genres.map((g) => {
    const stocks = db
      .prepare(
        `SELECT s.* FROM stocks s
         JOIN genre_stocks gs ON s.symbol = gs.symbol
         WHERE gs.genre_id = ?
         ORDER BY s.symbol`
      )
      .all(g.id) as Stock[];
    return { ...g, stocks };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name } = body;

  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "name required" }, { status: 400 });
  }

  initDb();
  const db = getDb();

  try {
    const result = db
      .prepare("INSERT INTO genres (name) VALUES (?)")
      .run(name);
    const genre = db
      .prepare("SELECT * FROM genres WHERE id = ?")
      .get(result.lastInsertRowid) as Genre;
    return NextResponse.json(genre, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Genre already exists" },
      { status: 409 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  initDb();
  const db = getDb();
  db.prepare("DELETE FROM genres WHERE id = ?").run(id);

  return NextResponse.json({ ok: true });
}
