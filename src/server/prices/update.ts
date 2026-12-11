import type { PrismaClient } from "@/generated/prisma/client";
import { matchOffer, type MatchCandidate } from "@/domain/matching";
import { planOfferUpdate, rawOfferSchema } from "@/domain/pricing";
import { affiliateUrl, type AffiliateTemplates } from "@/integrations/affiliate/links";
import type { PriceSource } from "@/integrations/prices/types";

export interface SourceSummary {
  source: string;
  label: string;
  ok: boolean;
  seen: number;
  saved: number;
  pending: number;
  unmatched: number;
  skipped: number;
  outOfStock: number;
  error?: string;
  logs: string[];
}

export interface UpdateOptions {
  affiliate?: AffiliateTemplates;
  dryRun?: boolean;
  signal?: AbortSignal;
  now?: () => Date;
}

/**
 * Roda as fontes de preço, casa cada anúncio com uma peça e grava ofertas + histórico.
 * Uma fonte com erro não derruba as outras; cada execução fica registrada para o /admin.
 */
export async function runPriceUpdate(
  db: PrismaClient,
  sources: PriceSource[],
  opts: UpdateOptions = {},
): Promise<SourceSummary[]> {
  const now = opts.now ?? (() => new Date());
  const parts = await db.part.findMany({
    where: { active: true },
    select: { id: true, slug: true, type: true, brand: true, model: true, mpn: true, ean: true },
  });
  const candidates: MatchCandidate[] = parts;
  const idBySlug = new Map(parts.map((p) => [p.slug, p.id]));

  const summaries: SourceSummary[] = [];
  for (const source of sources) {
    summaries.push(await runSource(db, source, candidates, idBySlug, opts, now));
  }
  return summaries;
}

async function runSource(
  db: PrismaClient,
  source: PriceSource,
  candidates: MatchCandidate[],
  idBySlug: Map<string, string>,
  opts: UpdateOptions,
  now: () => Date,
): Promise<SourceSummary> {
  const s: SourceSummary = {
    source: source.id,
    label: source.label,
    ok: false,
    seen: 0,
    saved: 0,
    pending: 0,
    unmatched: 0,
    skipped: 0,
    outOfStock: 0,
    logs: [],
  };
  const log = (msg: string) => {
    s.logs.push(msg);
    console.log(`[preços] ${msg}`);
  };

  const stores = await db.store.findMany({ where: { slug: { in: [...source.storeSlugs] } } });
  const storeBySlug = new Map(stores.map((st) => [st.slug, st]));
  const missing = source.storeSlugs.filter((slug) => !storeBySlug.has(slug));
  if (missing.length) {
    s.error = `loja não cadastrada: ${missing.join(", ")}`;
    log(`${source.id}: ${s.error}`);
    return s;
  }

  const startedAt = now();
  const runs = opts.dryRun
    ? []
    : await Promise.all(
        stores.map((st) =>
          db.priceSourceRun.create({ data: { storeId: st.id, source: source.id, startedAt } }),
        ),
      );

  const seenIds = new Set<string>();
  try {
    for await (const candidate of source.fetchOffers({
      parts: candidates,
      log,
      signal: opts.signal,
    })) {
      const parsed = rawOfferSchema.safeParse(candidate);
      if (!parsed.success) {
        s.skipped++;
        continue;
      }
      const raw = parsed.data;
      const store = storeBySlug.get(raw.storeSlug);
      const key = `${raw.storeSlug}|${raw.externalId}`;
      if (!store || seenIds.has(key)) {
        s.skipped++;
        continue;
      }
      seenIds.add(key);
      s.seen++;

      const match = matchOffer(raw, candidates);
      const existing = await db.offer.findUnique({
        where: { storeId_externalId: { storeId: store.id, externalId: raw.externalId } },
        select: {
          id: true,
          partId: true,
          priceCents: true,
          pixPriceCents: true,
          inStock: true,
          matchStatus: true,
          matchConfidence: true,
        },
      });
      const plan = planOfferUpdate(
        raw,
        match
          ? {
              partId: idBySlug.get(match.slug)!,
              confidence: match.confidence,
              status: match.status,
            }
          : null,
        existing,
      );
      if (plan.action === "skip") {
        if (!match && !existing) s.unmatched++;
        else s.skipped++;
        continue;
      }
      if (plan.data.matchStatus === "PENDING_REVIEW") s.pending++;
      s.saved++;
      if (opts.dryRun) continue;

      const checkedAt = now();
      const data = {
        ...plan.data,
        source: source.kind,
        priceCheckedAt: checkedAt,
        affiliateUrl: affiliateUrl(raw.storeSlug, raw.url, opts.affiliate ?? {}),
      };
      const offer = await db.offer.upsert({
        where: { storeId_externalId: { storeId: store.id, externalId: raw.externalId } },
        create: { ...data, storeId: store.id, externalId: raw.externalId },
        update: data,
        select: { id: true },
      });
      if (plan.recordHistory) {
        await db.priceHistory.create({
          data: {
            offerId: offer.id,
            priceCents: data.priceCents,
            pixPriceCents: data.pixPriceCents,
            inStock: data.inStock,
            capturedAt: checkedAt,
          },
        });
      }
    }

    // Feed completo: o que não veio nesta rodada saiu de linha ou acabou.
    if (source.complete && !opts.dryRun && s.seen > 0) {
      const gone = await db.offer.findMany({
        where: {
          storeId: { in: stores.map((st) => st.id) },
          source: source.kind,
          inStock: true,
          priceCheckedAt: { lt: startedAt },
        },
        select: { id: true, priceCents: true, pixPriceCents: true },
      });
      if (gone.length) {
        await db.offer.updateMany({
          where: { id: { in: gone.map((g) => g.id) } },
          data: { inStock: false, priceCheckedAt: now() },
        });
        await db.priceHistory.createMany({
          data: gone.map((g) => ({
            offerId: g.id,
            priceCents: g.priceCents,
            pixPriceCents: g.pixPriceCents,
            inStock: false,
          })),
        });
      }
      s.outOfStock = gone.length;
    }
    s.ok = true;
  } catch (e) {
    s.error = (e as Error).message;
    log(`${source.id}: ${s.error}`);
  }

  if (runs.length) {
    await db.priceSourceRun.updateMany({
      where: { id: { in: runs.map((r) => r.id) } },
      data: {
        finishedAt: now(),
        ok: s.ok,
        offersSeen: s.seen,
        offersSaved: s.saved,
        pendingCount: s.pending,
        error: s.error ?? null,
      },
    });
  }
  log(
    `${source.label}: ${s.seen} anúncios, ${s.saved} gravados (${s.pending} p/ revisão), ` +
      `${s.unmatched} sem peça, ${s.outOfStock} sem estoque${s.ok ? "" : " — FALHOU"}`,
  );
  return s;
}
