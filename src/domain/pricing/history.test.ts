import { describe, expect, it } from "vitest";
import { dailyLowest, type HistoryPoint } from "./history";

const p = (
  iso: string,
  price: number,
  pix: number | null = null,
  inStock = true,
): HistoryPoint => ({
  capturedAt: new Date(iso),
  priceCents: price,
  pixPriceCents: pix,
  inStock,
});

describe("dailyLowest", () => {
  const from = new Date("2026-12-01T15:00:00Z");
  const to = new Date("2026-12-04T15:00:00Z");

  it("carrega o último preço e pega o menor entre lojas", () => {
    const a = [p("2026-12-01T13:00:00Z", 1000, 900), p("2026-12-03T13:00:00Z", 1000, 800)];
    const b = [p("2026-12-02T13:00:00Z", 870)];
    expect(dailyLowest([a, b], from, to)).toEqual([
      { day: "2026-12-01", cents: 900 },
      { day: "2026-12-02", cents: 870 },
      { day: "2026-12-03", cents: 800 },
      { day: "2026-12-04", cents: 800 },
    ]);
  });

  it("sem estoque não conta e dia sem nada fica de fora", () => {
    const a = [p("2026-12-02T13:00:00Z", 1000), p("2026-12-03T13:00:00Z", 1000, null, false)];
    expect(dailyLowest([a], from, to)).toEqual([{ day: "2026-12-02", cents: 1000 }]);
  });
});
