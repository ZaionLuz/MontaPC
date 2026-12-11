import { catalogStores, type CatalogStoreSlug } from "./stores";

export type DemoOffer = {
  partSlug: string;
  storeSlug: CatalogStoreSlug;
  externalId: string;
  title: string;
  priceCents: number;
  pixPriceCents: number;
  installments: number;
  installmentCents: number;
  url: string;
  inStock: boolean;
};

/** Hash determinístico (FNV-1a) para gerar variações estáveis entre execuções. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Gera ofertas FICTÍCIAS: cada peça aparece em 2 a 4 lojas, com preço variando de -6% a +10%
 * sobre a referência, desconto PIX de 8% a 15% e parcelamento em 10x.
 */
export function buildDemoOffers(
  parts: { slug: string; brand: string; model: string }[],
  refPrices: Record<string, number>,
): DemoOffer[] {
  const offers: DemoOffer[] = [];
  for (const part of parts) {
    const ref = refPrices[part.slug];
    if (!ref) continue;
    const h = hash(part.slug);
    const storeCount = 2 + (h % 3);
    for (let i = 0; i < storeCount; i++) {
      const store = catalogStores[(h + i * 2) % catalogStores.length]!;
      const hs = hash(`${part.slug}:${store.slug}`);
      const factor = 0.94 + (hs % 17) / 100;
      const priceCents = Math.round(ref * factor * 100) - 1; // termina em ,99
      const pixFactor = 1 - (8 + (hs % 8)) / 100;
      const title = `${part.brand} ${part.model}`;
      offers.push({
        partSlug: part.slug,
        storeSlug: store.slug,
        externalId: `demo-${part.slug}`,
        title,
        priceCents,
        pixPriceCents: Math.round(priceCents * pixFactor),
        installments: 10,
        installmentCents: Math.ceil(priceCents / 10),
        url: `${store.website}/busca?q=${encodeURIComponent(title)}`,
        inStock: hs % 11 !== 0,
      });
    }
  }
  return offers;
}
