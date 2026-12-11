import type { MatchCandidate } from "@/domain/matching";
import type { RawOffer } from "@/domain/pricing";

export interface PriceSourceContext {
  /** Peças ativas do catálogo (para buscar por nome e casar anúncios). */
  parts: MatchCandidate[];
  log: (msg: string) => void;
  signal?: AbortSignal;
}

/** Qualquer origem de preços: API oficial, feed de afiliado, CSV enviado no admin, mock. */
export interface PriceSource {
  /** Ex.: "mercadolivre", "feed:kabum". */
  readonly id: string;
  readonly label: string;
  /** Vira Offer.source. DEMO fica escondido em produção. */
  readonly kind: "API" | "FEED" | "CSV" | "DEMO";
  readonly storeSlugs: readonly string[];
  /**
   * true quando a fonte lista tudo o que a loja vende (feed completo):
   * ofertas que não vierem na rodada ficam sem estoque.
   */
  readonly complete: boolean;
  fetchOffers(ctx: PriceSourceContext): AsyncIterable<RawOffer>;
}
