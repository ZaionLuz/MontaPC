import { describe, expect, it } from "vitest";
import { toBuildParts } from "@/domain/build";
import { checkBuild } from "@/domain/compat";
import { parsePart, type CatalogPart } from "@/domain/parts";
import type { OfferSummary } from "@/domain/pricing";
import { gpuScore, suggestBuilds, type SuggestItem } from "@/domain/suggest";
import { buildDemoOffers } from "./demo-offers";
import { demoReferencePrices } from "./demo-prices";
import { catalogParts } from "./parts";

const parts = catalogParts.map((p) => parsePart(p));
const offers = buildDemoOffers(parts, demoReferencePrices);
const items: SuggestItem[] = parts.map((p) => ({
  ...p,
  offers: offers
    .filter((o) => o.partSlug === p.slug)
    .map((o, i): OfferSummary => ({
      id: `${p.slug}-${i}`,
      storeSlug: o.storeSlug,
      storeName: o.storeSlug,
      priceCents: o.priceCents,
      pixPriceCents: o.pixPriceCents,
      installments: o.installments,
      installmentCents: o.installmentCents,
      inStock: o.inStock,
      checkedAt: new Date().toISOString(),
      url: o.url,
      source: "DEMO",
    })),
}));
const bySlug = new Map<string, CatalogPart>(parts.map((p) => [p.slug, p]));

describe("sugestões por orçamento (catálogo real, preços demo)", () => {
  it("R$ 4.000 para jogos em 1080p: até 3 builds compatíveis dentro do orçamento", () => {
    const r = suggestBuilds({ budgetCents: 400000, use: "jogos-1080p" }, items);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.suggestions.length).toBeGreaterThanOrEqual(2);
    expect(r.suggestions.length).toBeLessThanOrEqual(3);
    for (const s of r.suggestions) {
      expect(s.totalPixCents).toBeLessThanOrEqual(400000);
      const b = toBuildParts(s.selection, bySlug);
      expect(checkBuild(b).counts.error, s.id).toBe(0);
      expect(b.gpu && gpuScore(b.gpu.specs)).toBeGreaterThanOrEqual(80);
      expect(s.parts.reduce((t, p) => t + p.pixCents, 0)).toBe(s.totalPixCents);
    }
    const ids = r.suggestions.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("estudo pode dispensar placa de vídeo", () => {
    const r = suggestBuilds({ budgetCents: 250000, use: "estudo" }, items);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.suggestions.some((s) => !s.selection.gpu)).toBe(true);
  });

  it("edição usa 32 GB de RAM", () => {
    const r = suggestBuilds({ budgetCents: 800000, use: "edicao" }, items);
    expect(r.ok).toBe(true);
    if (r.ok) {
      for (const s of r.suggestions) {
        const b = toBuildParts(s.selection, bySlug);
        const gb = b.ram!.reduce((t, x) => t + x.part.specs.modules * x.part.specs.moduleSizeGB, 0);
        expect(gb).toBeGreaterThanOrEqual(32);
      }
    }
  });

  it("orçamento curto explica e informa o mínimo", () => {
    const r = suggestBuilds({ budgetCents: 150000, use: "jogos-1440p" }, items);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.cheapestCents).toBeGreaterThan(150000);
  });
});
