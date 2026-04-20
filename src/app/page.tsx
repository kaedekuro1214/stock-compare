"use client";

import { useState, useEffect, useCallback } from "react";
import type { GenreWithStocks } from "@/lib/types";
import GenreManager from "@/components/GenreManager";
import ComparisonTable from "@/components/ComparisonTable";

export default function Home() {
  const [genres, setGenres] = useState<GenreWithStocks[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGenres = useCallback(async () => {
    try {
      const res = await fetch("/api/genres");
      const data = await res.json();
      setGenres(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGenres();
  }, [fetchGenres]);

  const selectedGenre = genres.find((g) => g.id === selectedGenreId);

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
      <header className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Stock Compare
        </h1>
        <p className="text-muted text-sm mt-1">
          銘柄をジャンルで括って指標を横並び比較
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
        <section>
          <h2 className="text-lg font-semibold mb-3">ジャンル管理</h2>
          {loading ? (
            <div className="text-muted text-sm py-8 text-center">
              読み込み中...
            </div>
          ) : (
            <GenreManager
              genres={genres}
              onUpdate={fetchGenres}
              onSelect={(genre) => setSelectedGenreId(genre.id)}
              selectedGenreId={selectedGenreId}
            />
          )}
        </section>

        <section>
          {selectedGenre ? (
            <>
              <h2 className="text-lg font-semibold mb-3">
                {selectedGenre.name}
                <span className="text-muted text-sm font-normal ml-2">
                  の比較
                </span>
              </h2>
              <ComparisonTable
                key={`${selectedGenreId}-${selectedGenre.stocks.length}`}
                genreId={selectedGenre.id}
              />
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-muted text-sm py-20">
              ← ジャンルを選択して比較を表示
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
