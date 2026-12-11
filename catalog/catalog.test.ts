import { describe, expect, it } from "vitest";
import { CHIPSETS_BY_SOCKET, SOCKETS, safeParsePart, type CatalogPart } from "@/domain/parts";
import { buildDemoOffers } from "./demo-offers";
import { demoReferencePrices } from "./demo-prices";
import { catalogParts } from "./parts";

const parsed = catalogParts.map((p) => {
  const r = safeParsePart(p);
  if (!r.ok) throw new Error(`${p.brand} ${p.model}: ${r.issues.join("; ")}`);
  return r.part;
});
const ofType = <T extends CatalogPart["type"]>(t: T) =>
  parsed.filter((p): p is Extract<CatalogPart, { type: T }> => p.type === t);

describe("catálogo inicial", () => {
  it("tem ~80 peças, todas válidas", () => {
    expect(parsed.length).toBeGreaterThanOrEqual(80);
  });

  it("slugs únicos", () => {
    const slugs = parsed.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("cobre todos os tipos de peça do montador", () => {
    for (const t of ["CPU", "MOTHERBOARD", "RAM", "GPU", "STORAGE", "PSU", "CASE", "COOLER"]) {
      expect(
        parsed.some((p) => p.type === t),
        t,
      ).toBe(true);
    }
  });

  it("cada soquete tem CPU e placa-mãe", () => {
    for (const s of SOCKETS) {
      expect(
        ofType("CPU").some((c) => c.specs.socket === s),
        `CPU ${s}`,
      ).toBe(true);
      expect(
        ofType("MOTHERBOARD").some((m) => m.specs.socket === s),
        `placa ${s}`,
      ).toBe(true);
    }
  });

  it("chipset de cada placa pertence ao soquete dela", () => {
    for (const m of ofType("MOTHERBOARD")) {
      expect(
        (CHIPSETS_BY_SOCKET[m.specs.socket] as readonly string[]).includes(m.specs.chipset),
        m.slug,
      ).toBe(true);
    }
  });

  it("nomes de slots M.2 são únicos dentro de cada placa", () => {
    for (const m of ofType("MOTHERBOARD")) {
      const names = m.specs.m2Slots.map((s) => s.name);
      expect(new Set(names).size, m.slug).toBe(names.length);
    }
  });

  it("CPUs Intel com sufixo F não têm vídeo integrado", () => {
    for (const c of ofType("CPU").filter((c) => /\d+K?F$/.test(c.model))) {
      expect(c.specs.integratedGraphics, c.slug).toBeNull();
    }
  });

  it("preços de demonstração cobrem exatamente o catálogo", () => {
    const slugs = new Set(parsed.map((p) => p.slug));
    expect(Object.keys(demoReferencePrices).filter((s) => !slugs.has(s))).toEqual([]);
    expect([...slugs].filter((s) => !(s in demoReferencePrices))).toEqual([]);
  });
});

describe("ofertas de demonstração", () => {
  const offers = buildDemoOffers(parsed, demoReferencePrices);

  it("são determinísticas", () => {
    expect(buildDemoOffers(parsed, demoReferencePrices)).toEqual(offers);
  });

  it("cada peça tem de 2 a 4 lojas, sem repetir loja", () => {
    for (const p of parsed) {
      const stores = offers.filter((o) => o.partSlug === p.slug).map((o) => o.storeSlug);
      expect(stores.length).toBeGreaterThanOrEqual(2);
      expect(stores.length).toBeLessThanOrEqual(4);
      expect(new Set(stores).size).toBe(stores.length);
    }
  });

  it("PIX sempre menor que o preço normal", () => {
    for (const o of offers) expect(o.pixPriceCents).toBeLessThan(o.priceCents);
  });
});
