"use client";

import { useState, useEffect } from "react";
import type { ComparisonData } from "@/lib/types";

interface Props {
  genreId: number;
}

function formatValue(key: string, val: number | string | null): string {
  if (val === null || val === undefined) return "-";
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return "-";

  switch (key) {
    case "market_cap": {
      if (n >= 1e12) return `${(n / 1e12).toFixed(2)}兆`;
      if (n >= 1e8) return `${(n / 1e8).toFixed(0)}億`;
      return `${(n / 1e4).toFixed(0)}万`;
    }
    case "price":
      return `¥${n.toLocaleString("ja-JP", { maximumFractionDigits: 0 })}`;
    case "per":
    case "pbr":
      return `${n.toFixed(1)}倍`;
    case "roe":
    case "dividend_yield":
      return `${n.toFixed(2)}%`;
    case "eps":
    case "bps":
      return `¥${n.toFixed(1)}`;
    default:
      return n.toLocaleString();
  }
}

export default function ComparisonTable({ genreId }: Props) {
  const [data, setData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/genres/compare?genre_id=${genreId}`);
        const json = await res.json();
        setData(json);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [genreId]);

  if (loading) {
    return (
      <div className="text-center py-8 text-muted text-sm">読み込み中...</div>
    );
  }

  if (!data || data.stocks.length === 0) {
    return (
      <div className="text-center py-8 text-muted text-sm">
        銘柄が追加されていません
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TableView data={data} />
      <CardView data={data} />
    </div>
  );
}

function TableView({ data }: { data: ComparisonData }) {
  return (
    <div className="hidden sm:block overflow-x-auto -mx-4 px-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-card-border">
            <th className="text-left py-2.5 px-2 text-muted font-medium sticky left-0 bg-background text-xs">
              指標
            </th>
            {data.stocks.map((s) => (
              <th key={s.symbol} className="text-right py-2.5 px-2 font-medium text-xs">
                <div>{s.name}</div>
                <div className="text-xs text-muted font-normal">
                  {s.symbol.replace(".T", "")}
                </div>
              </th>
            ))}
            <th className="text-right py-2.5 px-2 font-medium text-accent text-xs">
              平均
            </th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr
              key={row.key}
              className={`border-b border-card-border/50 ${
                i % 2 === 0 ? "bg-card/30" : ""
              }`}
            >
              <td className="py-2.5 px-2 font-medium text-muted text-xs sticky left-0 bg-inherit">
                {row.label}
              </td>
              {data.stocks.map((s) => (
                <td key={s.symbol} className="text-right py-2.5 px-2 font-mono text-xs">
                  {formatValue(row.key, row.values[s.symbol])}
                </td>
              ))}
              <td className="text-right py-2.5 px-2 font-mono text-accent font-medium text-xs">
                {formatValue(row.key, row.average)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CardView({ data }: { data: ComparisonData }) {
  return (
    <div className="sm:hidden space-y-2.5">
      {data.stocks.map((stock) => {
        const metrics = data.metrics[stock.symbol];
        return (
          <div
            key={stock.symbol}
            className="bg-card border border-card-border rounded-lg p-3"
          >
            <div className="flex justify-between items-baseline mb-2">
              <h3 className="font-medium">{stock.name}</h3>
              <span className="text-muted text-xs">
                {stock.symbol.replace(".T", "")}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
              {data.rows.map((row) => (
                <div key={row.key} className="flex justify-between">
                  <span className="text-muted text-xs">{row.label}</span>
                  <span className="font-mono text-xs">
                    {formatValue(
                      row.key,
                      metrics
                        ? (metrics[row.key as keyof typeof metrics] as number | null)
                        : null
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <div className="bg-accent/10 border border-accent/30 rounded-lg p-3">
        <h3 className="font-medium text-accent text-sm mb-2">
          平均（{data.stocks.length}銘柄）
        </h3>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
          {data.rows.map((row) => (
            <div key={row.key} className="flex justify-between">
              <span className="text-muted text-xs">{row.label}</span>
              <span className="font-mono text-accent font-medium text-xs">
                {formatValue(row.key, row.average)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
