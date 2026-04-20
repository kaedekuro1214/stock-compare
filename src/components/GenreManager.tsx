"use client";

import { useState } from "react";
import type { GenreWithStocks, Stock } from "@/lib/types";
import StockSearch from "./StockSearch";

interface Props {
  genres: GenreWithStocks[];
  onUpdate: () => void;
  onSelect: (genre: GenreWithStocks) => void;
  selectedGenreId: number | null;
}

export default function GenreManager({
  genres,
  onUpdate,
  onSelect,
  selectedGenreId,
}: Props) {
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const createGenre = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await fetch("/api/genres", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      setNewName("");
      onUpdate();
    } finally {
      setCreating(false);
    }
  };

  const deleteGenre = async (id: number) => {
    await fetch(`/api/genres?id=${id}`, { method: "DELETE" });
    onUpdate();
  };

  const addStock = async (genreId: number, stock: Stock) => {
    await fetch("/api/genres/stocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ genre_id: genreId, symbol: stock.symbol }),
    });
    onUpdate();
  };

  const removeStock = async (genreId: number, symbol: string) => {
    await fetch(
      `/api/genres/stocks?genre_id=${genreId}&symbol=${symbol}`,
      { method: "DELETE" }
    );
    onUpdate();
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createGenre()}
          placeholder="新しいジャンル名（例: 光通信系）"
          className="flex-1 min-w-0 px-3 py-2.5 bg-card border border-card-border rounded-lg
                     text-foreground placeholder:text-muted text-sm
                     focus:outline-none focus:border-accent transition"
        />
        <button
          type="button"
          onClick={createGenre}
          disabled={creating || !newName.trim()}
          className="px-4 py-2.5 bg-accent hover:bg-accent-hover active:bg-accent-hover
                     text-white rounded-lg font-medium text-sm transition shrink-0
                     disabled:opacity-40 disabled:cursor-not-allowed"
        >
          作成
        </button>
      </div>

      {genres.length === 0 && (
        <p className="text-muted text-sm text-center py-6">
          ジャンルを作成して銘柄を追加しましょう
        </p>
      )}

      <div className="space-y-2">
        {genres.map((genre) => {
          const isSelected = selectedGenreId === genre.id;
          return (
            <div
              key={genre.id}
              className={`border rounded-lg transition ${
                isSelected
                  ? "border-accent bg-accent/5"
                  : "border-card-border bg-card"
              }`}
            >
              <div className="flex items-center justify-between px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSelect(genre)}
                  className="font-medium text-left flex-1 min-w-0
                             hover:text-accent active:text-accent transition text-sm"
                >
                  {genre.name}
                  <span className="text-muted text-xs ml-1.5">
                    ({genre.stocks.length}銘柄)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteGenre(genre.id)}
                  className="text-muted hover:text-negative active:text-negative
                             text-xs transition px-2 py-1 shrink-0"
                >
                  削除
                </button>
              </div>

              <div className="px-3 pb-2.5">
                <StockSearch
                  onSelect={(stock) => addStock(genre.id, stock)}
                  placeholder="銘柄を追加..."
                />

                {genre.stocks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {genre.stocks.map((stock) => (
                      <span
                        key={stock.symbol}
                        className="inline-flex items-center gap-1 px-2.5 py-1
                                   bg-background rounded-full text-xs border border-card-border"
                      >
                        <span className="font-medium">{stock.name}</span>
                        <span className="text-muted">
                          {stock.symbol.replace(".T", "")}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeStock(genre.id, stock.symbol)}
                          className="text-muted hover:text-negative active:text-negative
                                     ml-0.5 transition text-sm leading-none"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
