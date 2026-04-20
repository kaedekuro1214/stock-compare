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
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createGenre()}
          placeholder="新しいジャンル名（例: 光通信系）"
          className="flex-1 px-4 py-2.5 bg-card border border-card-border rounded-lg
                     text-foreground placeholder:text-muted
                     focus:outline-none focus:border-accent transition text-sm"
        />
        <button
          onClick={createGenre}
          disabled={creating || !newName.trim()}
          className="px-5 py-2.5 bg-accent hover:bg-accent-hover text-white
                     rounded-lg font-medium text-sm transition
                     disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          作成
        </button>
      </div>

      {genres.length === 0 && (
        <p className="text-muted text-sm text-center py-8">
          ジャンルを作成して銘柄を追加しましょう
        </p>
      )}

      <div className="space-y-3">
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
              <div className="flex items-center justify-between px-4 py-3">
                <button
                  onClick={() => onSelect(genre)}
                  className="font-medium text-left flex-1 hover:text-accent transition"
                >
                  {genre.name}
                  <span className="text-muted text-xs ml-2">
                    ({genre.stocks.length}銘柄)
                  </span>
                </button>
                <button
                  onClick={() => deleteGenre(genre.id)}
                  className="text-muted hover:text-negative text-sm transition px-2"
                >
                  削除
                </button>
              </div>

              <div className="px-4 pb-3">
                <StockSearch
                  onSelect={(stock) => addStock(genre.id, stock)}
                  placeholder="銘柄を追加..."
                />

                {genre.stocks.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {genre.stocks.map((stock) => (
                      <span
                        key={stock.symbol}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5
                                   bg-background rounded-full text-sm border border-card-border"
                      >
                        <span className="font-medium">{stock.name}</span>
                        <span className="text-muted text-xs">
                          {stock.symbol.replace(".T", "")}
                        </span>
                        <button
                          onClick={() => removeStock(genre.id, stock.symbol)}
                          className="text-muted hover:text-negative ml-1 transition"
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
