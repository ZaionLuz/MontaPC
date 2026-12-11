import { isCapacity, isKit, MODIFIERS, normalizeCode, tokenize, tokenWeight } from "./tokens";

export type MatchStatusOut = "AUTO" | "PENDING_REVIEW";

export interface MatchCandidate {
  slug: string;
  type: string;
  brand: string;
  model: string;
  mpn?: string | null;
  ean?: string | null;
}

export interface OfferForMatch {
  title: string;
  ean?: string | null;
  mpn?: string | null;
  /** Tipo de peça já conhecido (ex.: busca feita por categoria). */
  type?: string | null;
}

export interface MatchResult {
  slug: string;
  confidence: number;
  status: MatchStatusOut;
  reason: string;
}

/** Acima disso o anúncio entra sozinho; entre REVIEW e AUTO vai para a fila do /admin. */
export const AUTO_THRESHOLD = 0.9;
export const REVIEW_THRESHOLD = 0.6;
/** Dois candidatos tão próximos assim viram revisão manual. */
const AMBIGUITY_GAP = 0.05;

/** Combos e máquinas montadas nunca casam com uma peça avulsa. */
const BUNDLE_WORDS = [
  /\bnotebook\b/,
  /\bcomputador\b/,
  /\bpc completo\b/,
  /\bkit upgrade\b/,
  /\bcombo\b/,
  /\bcpu gamer\b/,
];

export function isBundle(title: string): boolean {
  const t = title.toLowerCase();
  return BUNDLE_WORDS.some((re) => re.test(t));
}

/** Pontua o quanto o título cobre o nome da peça (0..1), com penalidades. */
export function titleScore(candidate: MatchCandidate, title: string): number {
  const partTokens = [...new Set(tokenize(`${candidate.brand} ${candidate.model}`))];
  const titleTokens = new Set(tokenize(title));

  let total = 0;
  let found = 0;
  for (const t of partTokens) {
    const w = tokenWeight(t);
    total += w;
    if (titleTokens.has(t)) found += w;
  }
  if (total === 0) return 0;
  let score = found / total;

  const partSet = new Set(partTokens);
  // Modificador no anúncio que a peça não tem (ou o contrário): produto diferente.
  for (const m of MODIFIERS) {
    if (titleTokens.has(m) !== partSet.has(m)) score -= 0.3;
  }
  // Capacidade diferente: "16GB" na peça e só "32GB" no anúncio.
  const partCaps = partTokens.filter(isCapacity);
  const titleCaps = [...titleTokens].filter(isCapacity);
  if (partCaps.length && titleCaps.length && !titleCaps.some((c) => partSet.has(c))) score -= 0.4;

  // Kit no anúncio que não é o da peça: "16GB (2x8GB)" ≠ módulo único de 16GB.
  const titleKits = [...titleTokens].filter(isKit);
  if (titleKits.length && !titleKits.some((k) => partSet.has(k))) score -= 0.4;

  return Math.max(0, Math.min(1, score));
}

/** Escolhe a peça do catálogo que o anúncio vende, ou null se nenhuma servir. */
export function matchOffer(offer: OfferForMatch, candidates: MatchCandidate[]): MatchResult | null {
  const pool = offer.type ? candidates.filter((c) => c.type === offer.type) : candidates;

  const ean = normalizeCode(offer.ean);
  if (ean) {
    const hit = pool.find((c) => normalizeCode(c.ean) === ean);
    if (hit) return { slug: hit.slug, confidence: 1, status: "AUTO", reason: "EAN igual" };
  }
  const mpn = normalizeCode(offer.mpn);
  if (mpn.length >= 5) {
    const hit = pool.find((c) => normalizeCode(c.mpn) === mpn);
    if (hit)
      return {
        slug: hit.slug,
        confidence: 0.97,
        status: "AUTO",
        reason: "código do fabricante igual",
      };
  }

  if (isBundle(offer.title)) return null;

  const scored = pool
    .map((c) => ({ c, score: titleScore(c, offer.title) }))
    .sort((a, b) => b.score - a.score);
  const [best, second] = scored;
  if (!best || best.score < REVIEW_THRESHOLD) return null;

  const confidence = Math.round(best.score * 100) / 100;
  const ambiguous = second !== undefined && best.score - second.score < AMBIGUITY_GAP;
  if (best.score >= AUTO_THRESHOLD && !ambiguous) {
    return { slug: best.c.slug, confidence, status: "AUTO", reason: "título bate com o modelo" };
  }
  return {
    slug: best.c.slug,
    confidence,
    status: "PENDING_REVIEW",
    reason: ambiguous
      ? `parecido com ${best.c.model} e ${second!.c.model}`
      : "título parecido, mas incompleto",
  };
}
