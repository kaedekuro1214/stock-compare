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
      if (data.length > 0 && selectedGenreId === null) {
        setSelectedGenreId(data[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedGenreId]);

  useEffect(() => {
    fetchGenres();
  }, [fetchGenres]);

  const selectedGenre = genres.find((g) => g.id === selectedGenreId);

  return (
    <main className="max-w-5xl mx-auto px-3 py-4 sm:px-6 sm:py-8">
      <header className="mb-4 sm:mb-8">
        <h1 className="text-xl sm:text-3xl font-bold tracking-tight">
          Stock Compare
        </h1>
        <p className="text-muted text-xs sm:text-sm mt-0.5">
          銘柄をジャンルで括って指標を横並び比較
        </p>
      </header>

      {selectedGenre && (
        <section className="mb-4 sm:mb-6">
          <h2 className="text-base sm:text-lg font-semibold mb-2">
            {selectedGenre.name}
            <span className="text-muted text-xs sm:text-sm font-normal ml-1.5">
              の比較
            </span>
          </h2>
          <ComparisonTable
            key={`${selectedGenreId}-${selectedGenre.stocks.length}`}
            genreId={selectedGenre.id}
          />
        </section>
      )}

      <section>
        <h2 className="text-base sm:text-lg font-semibold mb-2">ジャンル管理</h2>
        {loading ? (
          <div className="text-muted text-sm py-6 text-center">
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
    </main>
  );
}
