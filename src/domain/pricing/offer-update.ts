import { z } from "@/domain/zod";

/** Anúncio como chega de qualquer fonte de preço (API, feed, CSV). */
export const rawOfferSchema = z.object({
  storeSlug: z.string().min(1),
  externalId: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  priceCents: z.number().int().positive(),
  pixPriceCents: z.number().int().positive().nullish(),
  installments: z.number().int().min(1).max(24).nullish(),
  installmentCents: z.number().int().positive().nullish(),
  url: z.url(),
  inStock: z.boolean(),
  condition: z.enum(["NEW", "REFURBISHED"]).default("NEW"),
  ean: z.string().nullish(),
  mpn: z.string().nullish(),
  /** Tipo de peça, quando a fonte já sabe (ex.: busca por categoria). */
  type: z.string().nullish(),
});
export type RawOffer = z.infer<typeof rawOfferSchema>;

export type MatchStatus = "AUTO" | "APPROVED" | "PENDING_REVIEW" | "REJECTED";

export interface ExistingOffer {
  partId: string;
  priceCents: number;
  pixPriceCents: number | null;
  inStock: boolean;
  matchStatus: MatchStatus;
  matchConfidence: number;
}

export interface MatchedPart {
  partId: string;
  confidence: number;
  status: "AUTO" | "PENDING_REVIEW";
}

export interface OfferWrite {
  partId: string;
  title: string;
  priceCents: number;
  pixPriceCents: number | null;
  installments: number | null;
  installmentCents: number | null;
  url: string;
  inStock: boolean;
  condition: "NEW" | "REFURBISHED";
  matchStatus: MatchStatus;
  matchConfidence: number;
}

export type OfferPlan =
  | { action: "skip"; reason: string }
  | { action: "upsert"; data: OfferWrite; recordHistory: boolean };

/** Preço que despenca muito de uma vez costuma ser erro de anúncio: segura para revisão. */
export const SUSPICIOUS_DROP = 0.5;

/**
 * Decide o que gravar para um anúncio. Decisões manuais do /admin vencem:
 * APPROVED mantém a peça escolhida, REJECTED nunca volta sozinho.
 */
export function planOfferUpdate(
  raw: RawOffer,
  match: MatchedPart | null,
  existing: ExistingOffer | null,
): OfferPlan {
  if (existing?.matchStatus === "REJECTED") return { action: "skip", reason: "rejeitado no admin" };

  let partId: string;
  let matchStatus: MatchStatus;
  let matchConfidence: number;
  if (existing?.matchStatus === "APPROVED") {
    ({ partId, matchStatus, matchConfidence } = existing);
  } else if (match) {
    ({ partId } = match);
    matchStatus = match.status;
    matchConfidence = match.confidence;
  } else if (existing) {
    // A fonte mudou o título e o casamento caiu: mantém, mas pede revisão.
    partId = existing.partId;
    matchStatus = "PENDING_REVIEW";
    matchConfidence = 0;
  } else {
    return { action: "skip", reason: "nenhuma peça do catálogo" };
  }

  const pixPriceCents =
    raw.pixPriceCents != null && raw.pixPriceCents <= raw.priceCents ? raw.pixPriceCents : null;

  if (
    matchStatus === "AUTO" &&
    existing &&
    existing.inStock &&
    raw.priceCents < existing.priceCents * (1 - SUSPICIOUS_DROP)
  ) {
    matchStatus = "PENDING_REVIEW";
  }

  const data: OfferWrite = {
    partId,
    title: raw.title,
    priceCents: raw.priceCents,
    pixPriceCents,
    installments: raw.installments ?? null,
    installmentCents: raw.installments ? (raw.installmentCents ?? null) : null,
    url: raw.url,
    inStock: raw.inStock,
    condition: raw.condition,
    matchStatus,
    matchConfidence,
  };

  const recordHistory =
    !existing ||
    existing.priceCents !== data.priceCents ||
    existing.pixPriceCents !== data.pixPriceCents ||
    existing.inStock !== data.inStock;

  return { action: "upsert", data, recordHistory };
}
