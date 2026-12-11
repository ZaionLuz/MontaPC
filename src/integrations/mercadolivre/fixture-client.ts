import type { MlClient, MlItem } from "./client";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Modelo vizinho: "RTX 4060" → "RTX 4160", "i5-12400F" → "i5-12500F". */
function neighbour(query: string): string {
  return query.replace(/\d{3,}/, (n) => String(Number(n) + 100));
}

/**
 * Mock do Mercado Livre para desenvolver sem token: para cada busca devolve
 * o anúncio certo, uma variante parecida (que deve cair na revisão ou ser ignorada)
 * e um combo (que deve ser ignorado). Preços derivam da tabela de referência.
 */
export class FixtureMlClient implements MlClient {
  constructor(private readonly referencePrice: (query: string) => number | null) {}

  async search(query: string): Promise<MlItem[]> {
    const base = this.referencePrice(query);
    if (!base) return [];
    const h = hash(query);
    const price = (factor: number) => Math.round((base / 100) * factor * 100) / 100;
    const item = (suffix: string, title: string, factor: number, qty = 5): MlItem => ({
      id: `MLB${(h % 900000000) + 100000000}${suffix}`,
      title,
      price: price(factor),
      permalink: `https://produto.mercadolivre.com.br/MLB-${h % 1000000000}${suffix}`,
      condition: "new",
      available_quantity: qty,
      installments: { quantity: 12, amount: price(factor) / 12, rate: 0 },
      attributes: [],
    });
    return [
      item("0", `${query} Lacrado Nf`, 0.97 + (h % 9) / 100),
      item("1", `${neighbour(query)} Similar`, 1.2),
      item("2", `Kit Upgrade ${query} + Brinde`, 1.5, 1),
    ];
  }
}
