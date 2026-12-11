import { describe, expect, it } from "vitest";
import { atStore, bestOffer, formatBRL, isStale, staleCutoff, totals, type OfferSummary } from ".";

const now = new Date("2026-12-11T12:00:00Z");
const offer = (o: Partial<OfferSummary>): OfferSummary => ({
  id: "o",
  storeSlug: "kabum",
  storeName: "KaBuM!",
  priceCents: 100000,
  pixPriceCents: 90000,
  installments: 10,
  installmentCents: 10000,
  inStock: true,
  checkedAt: now.toISOString(),
  url: "https://x",
  source: "DEMO",
  ...o,
});

describe("preços", () => {
  it("melhor oferta é o menor PIX em estoque", () => {
    const a = offer({ id: "a", pixPriceCents: 95000 });
    const b = offer({ id: "b", pixPriceCents: 85000, inStock: false });
    const c = offer({ id: "c", pixPriceCents: null, priceCents: 92000 });
    expect(bestOffer([a, b, c])!.id).toBe("c");
    expect(bestOffer([b])).toBeNull();
  });

  it("marca como desatualizado após 24 h", () => {
    expect(isStale("2026-12-10T11:59:00Z", now)).toBe(true);
    expect(isStale("2026-12-10T12:01:00Z", now)).toBe(false);
  });

  it("soma normal, PIX e parcelamento comum, contando faltas e desatualizados", () => {
    const t = totals(
      [
        { quantity: 1, offer: offer({}) },
        {
          quantity: 2,
          offer: offer({
            priceCents: 50000,
            pixPriceCents: null,
            installments: 12,
            checkedAt: "2026-12-01T00:00:00Z",
          }),
        },
        { quantity: 1, offer: null },
      ],
      now,
    );
    expect(t.priceCents).toBe(200000);
    expect(t.pixCents).toBe(190000);
    expect(t.installments).toBe(10);
    expect(t.installmentCents).toBe(20000);
    expect(t.missingPrice).toBe(1);
    expect(t.stale).toBe(2);
  });

  it("build vazia não tem parcelamento", () => {
    expect(totals([], now)).toMatchObject({ priceCents: 0, installments: null });
  });

  it("formata em reais", () => {
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
    expect(formatBRL(123456, { short: true })).toBe("R$ 1.235");
  });
});

describe("atStore", () => {
  it("usa o artigo certo", () => {
    expect(atStore("KaBuM!")).toBe("na KaBuM!");
    expect(atStore("Mercado Livre")).toBe("no Mercado Livre");
  });
});

describe("staleCutoff", () => {
  it("é 24h antes de agora", () => {
    expect(staleCutoff(now).toISOString()).toBe("2026-12-10T12:00:00.000Z");
  });
});
