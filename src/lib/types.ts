export interface Stock {
  symbol: string;
  name: string;
  sector: string | null;
  industry: string | null;
  market: string | null;
}

export interface StockMetrics {
  symbol: string;
  date: string;
  market_cap: number | null;
  per: number | null;
  pbr: number | null;
  roe: number | null;
  dividend_yield: number | null;
  price: number | null;
  eps: number | null;
  bps: number | null;
}

export interface Genre {
  id: number;
  name: string;
  created_at: string;
}

export interface GenreWithStocks extends Genre {
  stocks: Stock[];
}

export interface ComparisonRow {
  label: string;
  key: string;
  values: Record<string, number | string | null>;
  average: number | null;
}

export interface ComparisonData {
  genre: Genre;
  stocks: Stock[];
  metrics: Record<string, StockMetrics>;
  rows: ComparisonRow[];
}
