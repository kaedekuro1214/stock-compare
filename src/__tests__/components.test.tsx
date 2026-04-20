import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, cleanup } from "@testing-library/react";
import StockSearch from "@/components/StockSearch";
import GenreManager from "@/components/GenreManager";
import ComparisonTable from "@/components/ComparisonTable";

const mockStocks = [
  { symbol: "5802.T", name: "住友電気工業", sector: "非鉄金属", industry: "", market: "プライム" },
  { symbol: "5803.T", name: "フジクラ", sector: "非鉄金属", industry: "", market: "プライム" },
];

const mockGenres = [
  { id: 1, name: "光通信系", created_at: "2026-01-01", stocks: mockStocks },
];

const mockComparisonData = {
  genre: { id: 1, name: "光通信系", created_at: "2026-01-01" },
  stocks: mockStocks,
  metrics: {
    "5802.T": { symbol: "5802.T", date: "2026-04-20", market_cap: 7780465901568, per: 35.97, pbr: 3.13, roe: 8.7, dividend_yield: 1.18, price: 9976, eps: 277.33, bps: 3189.23 },
    "5803.T": { symbol: "5803.T", date: "2026-04-20", market_cap: 9153708818432, per: 70.56, pbr: 18.05, roe: 25.59, dividend_yield: 0.69, price: 5529, eps: 78.36, bps: 306.24 },
  },
  rows: [
    { label: "時価総額", key: "market_cap", values: { "5802.T": 7780465901568, "5803.T": 9153708818432 }, average: 8467087360000 },
    { label: "PER", key: "per", values: { "5802.T": 35.97, "5803.T": 70.56 }, average: 53.27 },
    { label: "ROE", key: "roe", values: { "5802.T": 8.7, "5803.T": 25.59 }, average: 17.15 },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("StockSearch", () => {
  it("renders input", () => {
    render(<StockSearch onSelect={() => {}} placeholder="テスト入力" />);
    expect(screen.getByPlaceholderText("テスト入力")).toBeInTheDocument();
  });

  it("calls onSelect when result is tapped", async () => {
    const onSelect = vi.fn();
    vi.spyOn(global, "fetch").mockResolvedValue({
      json: () => Promise.resolve(mockStocks),
    } as Response);

    render(<StockSearch onSelect={onSelect} placeholder="検索A" />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("検索A"), {
        target: { value: "住友" },
      });
      await new Promise((r) => setTimeout(r, 400));
    });

    await waitFor(() => expect(screen.getByText("住友電気工業")).toBeInTheDocument());
    fireEvent.click(screen.getByText("住友電気工業"));
    expect(onSelect).toHaveBeenCalledWith(mockStocks[0]);
  });

  it("uses pointerdown for outside click detection", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      json: () => Promise.resolve(mockStocks),
    } as Response);

    render(
      <div>
        <div data-testid="outside">外</div>
        <StockSearch onSelect={() => {}} placeholder="検索B" />
      </div>
    );

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("検索B"), {
        target: { value: "住" },
      });
      await new Promise((r) => setTimeout(r, 400));
    });

    await waitFor(() => expect(screen.getByText("住友電気工業")).toBeInTheDocument());
    fireEvent.pointerDown(screen.getByTestId("outside"));
    await waitFor(() => expect(screen.queryByText("住友電気工業")).not.toBeInTheDocument());
  });
});

describe("GenreManager", () => {
  it("renders genre name and stock count", () => {
    render(
      <GenreManager genres={mockGenres} onUpdate={() => {}} onSelect={() => {}} selectedGenreId={null} />
    );
    expect(screen.getByText("光通信系")).toBeInTheDocument();
    expect(screen.getByText("(2銘柄)")).toBeInTheDocument();
  });

  it("calls onSelect on genre tap", () => {
    const onSelect = vi.fn();
    render(
      <GenreManager genres={mockGenres} onUpdate={() => {}} onSelect={onSelect} selectedGenreId={null} />
    );
    fireEvent.click(screen.getByText("光通信系"));
    expect(onSelect).toHaveBeenCalledWith(mockGenres[0]);
  });

  it("creates genre", async () => {
    const onUpdate = vi.fn();
    vi.spyOn(global, "fetch").mockResolvedValue({ json: () => Promise.resolve({}) } as Response);

    render(
      <GenreManager genres={[]} onUpdate={onUpdate} onSelect={() => {}} selectedGenreId={null} />
    );

    fireEvent.change(screen.getByPlaceholderText("新しいジャンル名（例: 光通信系）"), {
      target: { value: "半導体" },
    });
    fireEvent.click(screen.getByText("作成"));

    await waitFor(() => expect(onUpdate).toHaveBeenCalled());
  });

  it("removes stock via × button", async () => {
    const onUpdate = vi.fn();
    vi.spyOn(global, "fetch").mockResolvedValue({ json: () => Promise.resolve({}) } as Response);

    render(
      <GenreManager genres={mockGenres} onUpdate={onUpdate} onSelect={() => {}} selectedGenreId={null} />
    );

    const removeBtns = screen.getAllByRole("button", { name: "×" });
    fireEvent.click(removeBtns[0]);

    await waitFor(() => expect(onUpdate).toHaveBeenCalled());
  });
});

describe("ComparisonTable", () => {
  it("renders stock data", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      json: () => Promise.resolve(mockComparisonData),
    } as Response);

    render(<ComparisonTable genreId={1} />);
    await waitFor(() => {
      expect(screen.getAllByText("住友電気工業").length).toBeGreaterThan(0);
      expect(screen.getAllByText("フジクラ").length).toBeGreaterThan(0);
    });
  });

  it("shows loading then content", async () => {
    let resolvePromise: (v: unknown) => void;
    vi.spyOn(global, "fetch").mockReturnValue(
      new Promise((r) => { resolvePromise = r; }) as Promise<Response>
    );

    render(<ComparisonTable genreId={1} />);
    expect(screen.getByText("読み込み中...")).toBeInTheDocument();

    await act(async () => {
      resolvePromise!({ json: () => Promise.resolve(mockComparisonData) });
    });

    await waitFor(() => expect(screen.getAllByText(/兆/).length).toBeGreaterThan(0));
  });

  it("shows empty state", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      json: () => Promise.resolve({ genre: { id: 1 }, stocks: [], metrics: {}, rows: [] }),
    } as Response);

    render(<ComparisonTable genreId={1} />);
    await waitFor(() => expect(screen.getByText("銘柄が追加されていません")).toBeInTheDocument());
  });
});
