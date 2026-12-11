/** Preços e totais. Valores sempre em centavos. */

export type OfferSummary = {
  id: string;
  storeSlug: string;
  storeName: string;
  priceCents: number;
  pixPriceCents: number | null;
  installments: number | null;
  installmentCents: number | null;
  inStock: boolean;
  /** ISO 8601 */
  checkedAt: string;
  url: string;
  source: "API" | "FEED" | "CSV" | "DEMO";
};

export const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

export const pixOf = (o: Pick<OfferSummary, "priceCents" | "pixPriceCents">) =>
  o.pixPriceCents ?? o.priceCents;

/** Menor preço PIX entre as ofertas em estoque (ou null se nenhuma tem estoque). */
export function bestOffer<T extends OfferSummary>(offers: T[]): T | null {
  let best: T | null = null;
  for (const o of offers) {
    if (!o.inStock) continue;
    if (
      !best ||
      pixOf(o) < pixOf(best) ||
      (pixOf(o) === pixOf(best) && o.priceCents < best.priceCents)
    )
      best = o;
  }
  return best;
}

/** Ofertas checadas antes disso estão desatualizadas. */
export function staleCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - STALE_AFTER_MS);
}

export function isStale(checkedAt: string | Date, now: Date = new Date()): boolean {
  return now.getTime() - new Date(checkedAt).getTime() > STALE_AFTER_MS;
}

export type PricedItem = { quantity: number; offer: OfferSummary | null };

export type Totals = {
  /** Preço normal (parcelado/cartão). */
  priceCents: number;
  /** Preço à vista no PIX. */
  pixCents: number;
  /** Parcelas sem juros possíveis para a build inteira (o menor parcelamento entre os itens). */
  installments: number | null;
  installmentCents: number | null;
  /** Itens sem oferta em estoque. */
  missingPrice: number;
  /** Itens com preço verificado há mais de 24 h. */
  stale: number;
};

export function totals(items: PricedItem[], now: Date = new Date()): Totals {
  let priceCents = 0;
  let pixCents = 0;
  let missingPrice = 0;
  let stale = 0;
  let installments: number | null = null;
  for (const { quantity, offer } of items) {
    if (quantity <= 0) continue;
    if (!offer) {
      missingPrice += quantity;
      continue;
    }
    priceCents += offer.priceCents * quantity;
    pixCents += pixOf(offer) * quantity;
    if (isStale(offer.checkedAt, now)) stale += quantity;
    const n = offer.installments ?? 1;
    installments = installments === null ? n : Math.min(installments, n);
  }
  return {
    priceCents,
    pixCents,
    installments: priceCents > 0 ? installments : null,
    installmentCents: priceCents > 0 && installments ? Math.ceil(priceCents / installments) : null,
    missingPrice,
    stale,
  };
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlShort = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatBRL(cents: number, opts: { short?: boolean } = {}): string {
  return (opts.short ? brlShort : brl).format(cents / 100).replace(/ /g, " ");
}
export * from "./offer-update";
export * from "./feed";

/** "na KaBuM!", "no Mercado Livre". */
export function atStore(name: string): string {
  return /^(mercado|magazine)/i.test(name) ? `no ${name}` : `na ${name}`;
}
export * from "./history";
