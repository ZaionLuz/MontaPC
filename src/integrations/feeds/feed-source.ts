import { parseOfferFeed } from "@/domain/pricing";
import type { RawOffer } from "@/domain/pricing";
import type { PoliteFetch } from "@/integrations/http/polite-fetch";
import type { PriceSource, PriceSourceContext } from "@/integrations/prices/types";

/** Feed CSV de uma loja, por URL (afiliado) ou texto (upload no /admin). */
export class CsvFeedSource implements PriceSource {
  readonly id: string;
  readonly label: string;
  readonly kind: "FEED" | "CSV";
  readonly storeSlugs: readonly string[];
  readonly complete = true;

  constructor(
    private readonly storeSlug: string,
    private readonly input: { url: string; fetch: PoliteFetch } | { text: string },
  ) {
    this.kind = "url" in input ? "FEED" : "CSV";
    this.id = `${this.kind === "FEED" ? "feed" : "csv"}:${storeSlug}`;
    this.label = `${this.kind === "FEED" ? "Feed" : "CSV"} ${storeSlug}`;
    this.storeSlugs = [storeSlug];
  }

  private async text(signal?: AbortSignal): Promise<string> {
    if ("text" in this.input) return this.input.text;
    const res = await this.input.fetch(this.input.url, { signal });
    if (!res.ok) throw new Error(`feed respondeu ${res.status}`);
    return res.text();
  }

  async *fetchOffers(ctx: PriceSourceContext): AsyncIterable<RawOffer> {
    const { offers, errors } = parseOfferFeed(await this.text(ctx.signal), this.storeSlug);
    for (const e of errors.slice(0, 20)) ctx.log(`${this.id} linha ${e.line}: ${e.message}`);
    if (errors.length > 20) ctx.log(`${this.id}: mais ${errors.length - 20} linhas com erro`);
    if (offers.length === 0) throw new Error("feed sem nenhuma oferta válida");
    yield* offers;
  }
}
