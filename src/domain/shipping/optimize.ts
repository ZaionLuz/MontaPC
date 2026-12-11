import type { ShippingQuote } from "./rules";

export interface CartOffer {
  offerId: string;
  storeSlug: string;
  storeName: string;
  /** Preço unitário à vista (PIX quando houver). */
  unitCents: number;
  /** Preço unitário no cartão. */
  unitCardCents: number;
  url: string;
}

export interface CartItem {
  key: string;
  label: string;
  quantity: number;
  offers: CartOffer[];
}

export type QuoteFn = (
  storeSlug: string,
  subtotalCents: number,
  itemCount: number,
) => ShippingQuote | null;

export interface StoreGroup {
  storeSlug: string;
  storeName: string;
  lines: { item: CartItem; offer: CartOffer }[];
  subtotalCents: number;
  cardSubtotalCents: number;
  shipping: ShippingQuote;
}

export interface Scenario {
  id: "menor-preco" | "uma-loja" | "ate-duas-lojas";
  title: string;
  description: string;
  groups: StoreGroup[];
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  cardTotalCents: number;
  maxDays: number;
}

const META: Record<Scenario["id"], { title: string; description: string }> = {
  "menor-preco": { title: "Menor preço", description: "O total mais barato, frete incluído." },
  "uma-loja": { title: "Tudo numa loja", description: "Um pedido só, uma entrega." },
  "ate-duas-lojas": {
    title: "Até duas lojas",
    description: "Quase o menor preço, com no máximo duas entregas.",
  },
};

/** Monta os pedidos para um conjunto de lojas; null se faltar peça ou entrega. */
function plan(
  items: CartItem[],
  stores: string[],
  quote: QuoteFn,
): Omit<Scenario, "id" | "title" | "description"> | null {
  const groups = new Map<string, StoreGroup>();
  for (const item of items) {
    const best = item.offers
      .filter((o) => stores.includes(o.storeSlug))
      .sort((a, b) => a.unitCents - b.unitCents)[0];
    if (!best) return null;
    let g = groups.get(best.storeSlug);
    if (!g) {
      g = {
        storeSlug: best.storeSlug,
        storeName: best.storeName,
        lines: [],
        subtotalCents: 0,
        cardSubtotalCents: 0,
        shipping: { cents: 0, days: [0, 0], kind: "regra" },
      };
      groups.set(best.storeSlug, g);
    }
    g.lines.push({ item, offer: best });
    g.subtotalCents += best.unitCents * item.quantity;
    g.cardSubtotalCents += best.unitCardCents * item.quantity;
  }
  for (const g of groups.values()) {
    const count = g.lines.reduce((n, l) => n + l.item.quantity, 0);
    const q = quote(g.storeSlug, g.subtotalCents, count);
    if (!q) return null;
    g.shipping = q;
  }
  const list = [...groups.values()].sort((a, b) => b.subtotalCents - a.subtotalCents);
  const itemsCents = list.reduce((s, g) => s + g.subtotalCents, 0);
  const shippingCents = list.reduce((s, g) => s + g.shipping.cents, 0);
  return {
    groups: list,
    itemsCents,
    shippingCents,
    totalCents: itemsCents + shippingCents,
    cardTotalCents: list.reduce((s, g) => s + g.cardSubtotalCents + g.shipping.cents, 0),
    maxDays: Math.max(0, ...list.map((g) => g.shipping.days[1])),
  };
}

function subsets<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let mask = 1; mask < 1 << list.length; mask++) {
    out.push(list.filter((_, i) => mask & (1 << i)));
  }
  return out;
}

/**
 * Três cenários de compra: menor total, uma loja só e até duas lojas.
 * Testa todas as combinações de lojas (são poucas), cada peça na loja mais barata da combinação.
 */
export function optimizePurchase(items: CartItem[], quote: QuoteFn): Scenario[] {
  if (!items.length) return [];
  const stores = [...new Set(items.flatMap((i) => i.offers.map((o) => o.storeSlug)))].slice(0, 12);
  const plans = subsets(stores)
    .map((s) => ({ size: s.length, p: plan(items, s, quote) }))
    .filter((x): x is { size: number; p: NonNullable<ReturnType<typeof plan>> } => x.p !== null);

  const best = (max: number) =>
    plans
      .filter((x) => x.size <= max && x.p.groups.length <= max)
      .sort((a, b) => a.p.totalCents - b.p.totalCents || a.p.groups.length - b.p.groups.length)[0]
      ?.p;

  const picks: [Scenario["id"], ReturnType<typeof best>][] = [
    ["menor-preco", best(Infinity)],
    ["uma-loja", best(1)],
    ["ate-duas-lojas", best(2)],
  ];
  const out: Scenario[] = [];
  const seen = new Set<string>();
  for (const [id, p] of picks) {
    if (!p) continue;
    const sig = p.groups
      .map((g) => `${g.storeSlug}:${g.lines.map((l) => l.offer.offerId).join(",")}`)
      .join("|");
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push({ id, ...META[id], ...p });
  }
  return out;
}

/** Lista em texto para copiar ou mandar no WhatsApp. */
export function purchaseText(s: Scenario, format: (cents: number) => string): string {
  const lines = [`MontaPC: ${s.title} (${format(s.totalCents)} com frete)`];
  for (const g of s.groups) {
    lines.push(
      "",
      `${g.storeName}: ${format(g.subtotalCents)} + frete ${g.shipping.cents ? format(g.shipping.cents) : "grátis"}`,
    );
    for (const l of g.lines) {
      lines.push(
        `- ${l.item.quantity > 1 ? `${l.item.quantity}x ` : ""}${l.item.label}: ${l.offer.url}`,
      );
    }
  }
  return lines.join("\n");
}
