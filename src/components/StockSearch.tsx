"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { Stock } from "@/lib/types";

interface Props {
  onSelect: (stock: Stock) => void;
  placeholder?: string;
}

export default function StockSearch({
  onSelect,
  placeholder = "銘柄を検索（名前・コード・業種）",
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Stock[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/stocks/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(val), 300);
  };

  useEffect(() => {
    const handleOutside = (e: PointerEvent | MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-full">
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-card border border-card-border rounded-lg
                   text-foreground placeholder:text-muted text-sm
                   focus:outline-none focus:border-accent transition"
      />
      {loading && (
        <div className="absolute right-3 top-2.5 text-muted text-sm">...</div>
      )}
      {open && results.length > 0 && (
        <ul
          className="absolute z-50 w-full mt-1 bg-card border border-card-border
                     rounded-lg shadow-xl max-h-64 overflow-y-auto"
        >
          {results.map((stock) => (
            <li key={stock.symbol}>
              <button
                type="button"
                onClick={() => {
                  onSelect(stock);
                  setQuery("");
                  setResults([]);
                  setOpen(false);
                }}
                className="w-full px-3 py-2.5 text-left hover:bg-accent/10
                           active:bg-accent/20 transition
                           flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-medium text-sm">{stock.name}</span>
                  <span className="text-muted text-xs ml-1.5">
                    {stock.symbol.replace(".T", "")}
                  </span>
                </div>
                <span className="text-xs text-muted shrink-0">
                  {stock.sector}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
