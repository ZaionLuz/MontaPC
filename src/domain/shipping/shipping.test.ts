import { describe, expect, it } from "vitest";
import { formatCep, normalizeCep, regionOfCep } from "./cep";
import { optimizePurchase, purchaseText, type CartItem, type QuoteFn } from "./optimize";
import { quoteByRule, shippingRuleSchema } from "./rules";

describe("CEP", () => {
  it("normaliza e valida", () => {
    expect(normalizeCep("01310-100")).toBe("01310100");
    expect(normalizeCep("0131010")).toBeNull();
    expect(normalizeCep("00000-000")).toBeNull();
    expect(formatCep("01310100")).toBe("01310-100");
  });
  it.each([
    ["01310100", "SE"],
    ["30140071", "SE"],
    ["40020000", "NE"],
    ["60060000", "NE"],
    ["69005000", "N"],
    ["70040000", "CO"],
    ["77001000", "N"],
    ["80010000", "S"],
    ["90010000", "S"],
  ])("%s → %s", (cep, region) => expect(regionOfCep(cep)).toBe(region));
});

describe("quoteByRule", () => {
  const rule = shippingRuleSchema.parse({
    baseCents: { SE: 2000, NE: 4000 },
    perExtraItemCents: 500,
    freeAboveCents: { SE: 100000 },
    days: { SE: [2, 4], NE: [5, 9] },
  });
  it("cobra base + itens extras", () => {
    expect(quoteByRule(rule, "NE", 200000, 3)).toEqual({
      cents: 5000,
      days: [5, 9],
      kind: "regra",
    });
  });
  it("frete grátis acima do mínimo da região", () => {
    expect(quoteByRule(rule, "SE", 100000, 3)?.cents).toBe(0);
    expect(quoteByRule(rule, "SE", 99999, 1)?.cents).toBe(2000);
  });
  it("região sem entrega", () => {
    expect(quoteByRule(rule, "N", 1000, 1)).toBeNull();
  });
});

const offer = (store: string, cents: number) => ({
  offerId: `${store}-${cents}`,
  storeSlug: store,
  storeName: store.toUpperCase(),
  unitCents: cents,
  unitCardCents: Math.round(cents * 1.1),
  url: `https://${store}.test/${cents}`,
});

describe("optimizePurchase", () => {
  const items: CartItem[] = [
    {
      key: "cpu",
      label: "CPU",
      quantity: 1,
      offers: [offer("a", 1000), offer("b", 900), offer("c", 1200)],
    },
    {
      key: "gpu",
      label: "GPU",
      quantity: 1,
      offers: [offer("a", 2100), offer("b", 2300), offer("c", 1900)],
    },
    { key: "ram", label: "RAM", quantity: 2, offers: [offer("a", 300), offer("c", 250)] },
  ];
  const flat: QuoteFn = () => ({ cents: 100, days: [2, 5], kind: "regra" });

  it("menor preço junta lojas quando compensa", () => {
    const [cheapest] = optimizePurchase(items, flat);
    expect(cheapest?.id).toBe("menor-preco");
    // b: CPU 900; c: GPU 1900 + RAM 2x250 → 900+1900+500+200 de frete
    expect(cheapest?.totalCents).toBe(3500);
    expect(cheapest?.groups.map((g) => g.storeSlug).sort()).toEqual(["b", "c"]);
  });

  it("uma loja só usa só quem tem tudo", () => {
    const one = optimizePurchase(items, flat).find((s) => s.id === "uma-loja");
    expect(one?.groups).toHaveLength(1);
    expect(one?.groups[0]?.storeSlug).toBe("c"); // 1200+1900+500+100
    expect(one?.totalCents).toBe(3700);
  });

  it("frete caro faz uma loja vencer e cenários iguais não repetem", () => {
    const pricey: QuoteFn = () => ({ cents: 1000, days: [2, 5], kind: "regra" });
    const out = optimizePurchase(items, pricey);
    expect(out).toHaveLength(1);
    expect(out[0]?.groups).toHaveLength(1);
  });

  it("frete grátis por loja entra na conta", () => {
    const quote: QuoteFn = (s, sub) => ({
      cents: s === "a" && sub >= 3000 ? 0 : 800,
      days: [1, 2],
      kind: "regra",
    });
    const [best] = optimizePurchase(items, quote);
    expect(best?.groups.map((g) => g.storeSlug)).toEqual(["a"]);
    expect(best?.shippingCents).toBe(0);
  });

  it("loja que não entrega fica de fora; sem peças, sem cenário", () => {
    const quote: QuoteFn = (s) => (s === "c" ? null : { cents: 100, days: [1, 2], kind: "regra" });
    for (const s of optimizePurchase(items, quote)) {
      expect(s.groups.some((g) => g.storeSlug === "c")).toBe(false);
    }
    expect(optimizePurchase([], flat)).toEqual([]);
  });

  it("gera texto para copiar", () => {
    const [s] = optimizePurchase(items, flat);
    const text = purchaseText(s!, (c) => `R$${c}`);
    expect(text).toContain("2x RAM: https://c.test/250");
    expect(text.split("\n")[0]).toBe("MontaPC: Menor preço (R$3500 com frete)");
  });
});
