import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { dailyLowest } from "@/domain/pricing";
import { CATALOG_TAG } from "@/server/catalog/queries";
import { db } from "@/server/db";

const demoAllowed = () =>
  process.env.DEMO_OFFERS === "true" &&
  (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_IN_PRODUCTION === "true");

/** Menor preço por dia nos últimos 90 dias. */
export async function getPriceHistory(partId: string, untilIso: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const to = new Date(untilIso);
  const from = new Date(to.getTime() - 90 * 86_400_000);
  const offers = await db.offer.findMany({
    where: {
      partId,
      matchStatus: { in: ["AUTO", "APPROVED"] },
      ...(demoAllowed() ? {} : { source: { not: "DEMO" } }),
    },
    select: {
      history: {
        orderBy: { capturedAt: "asc" },
        select: { capturedAt: true, priceCents: true, pixPriceCents: true, inStock: true },
      },
    },
  });
  return dailyLowest(
    offers.map((o) => o.history),
    from,
    to,
  );
}

export async function getUsedOffers(partId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return db.manualOffer.findMany({
    where: { partId, active: true, buildId: null },
    orderBy: { priceCents: "asc" },
    select: {
      id: true,
      url: true,
      priceCents: true,
      platform: true,
      note: true,
      city: true,
      createdAt: true,
    },
  });
}
