import type { RawOffer } from "@/domain/pricing";
import type { PriceSource, PriceSourceContext } from "@/integrations/prices/types";
import type { MlClient, MlItem } from "./client";

export const ML_STORE = "mercadolivre";

const attr = (item: MlItem, id: string) =>
  item.attributes?.find((a) => a.id === id)?.value_name ?? null;

export function mlItemToOffer(item: MlItem, type: string): RawOffer | null {
  if (item.condition && item.condition !== "new") return null;
  const cents = Math.round(item.price * 100);
  const inst = item.installments;
  const noInterest = inst && inst.rate === 0 && inst.quantity > 1;
  return {
    storeSlug: ML_STORE,
    externalId: item.id,
    title: item.title,
    priceCents: cents,
    pixPriceCents: null,
    installments: noInterest ? inst.quantity : null,
    installmentCents: noInterest ? Math.round(inst.amount * 100) : null,
    url: item.permalink,
    inStock: (item.available_quantity ?? 1) > 0,
    condition: "NEW",
    ean: attr(item, "GTIN"),
    mpn: attr(item, "PART_NUMBER"),
    type,
  };
}

/** Busca cada peça do catálogo no Mercado Livre (só anúncios novos). */
export class MercadoLivreSource implements PriceSource {
  readonly id = "mercadolivre";
  readonly label: string;
  readonly storeSlugs = [ML_STORE];
  readonly complete = false;

  constructor(
    private readonly client: MlClient,
    readonly kind: "API" | "DEMO" = "API",
    private readonly perQuery = 10,
  ) {
    this.label = kind === "DEMO" ? "Mercado Livre (mock)" : "Mercado Livre";
  }

  async *fetchOffers(ctx: PriceSourceContext): AsyncIterable<RawOffer> {
    const seen = new Set<string>();
    for (const part of ctx.parts) {
      if (ctx.signal?.aborted) return;
      let items: MlItem[];
      try {
        items = await this.client.search(`${part.brand} ${part.model}`, {
          limit: this.perQuery,
          signal: ctx.signal,
        });
      } catch (e) {
        ctx.log(`ML: falha ao buscar ${part.slug}: ${(e as Error).message}`);
        continue;
      }
      for (const item of items) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        const offer = mlItemToOffer(item, part.type);
        if (offer) yield offer;
      }
    }
  }
}
