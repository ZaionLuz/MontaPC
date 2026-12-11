import "dotenv/config";
import { parsePart } from "@/domain/parts";
import { createPrismaClient } from "@/server/prisma";
import { upsertParts } from "@/server/catalog/upsert-parts";
import { catalogParts } from "../catalog/parts";
import { catalogStores } from "../catalog/stores";
import { buildDemoOffers } from "../catalog/demo-offers";
import { demoReferencePrices } from "../catalog/demo-prices";

async function main() {
  const db = createPrismaClient();
  try {
    const parts = catalogParts.map((p) => parsePart(p));
    const r = await upsertParts(db, parts);
    console.log(`Peças: ${r.created} criadas, ${r.updated} atualizadas`);

    for (const s of catalogStores) {
      await db.store.upsert({ where: { slug: s.slug }, create: { ...s }, update: { ...s } });
    }
    console.log(`Lojas: ${catalogStores.length}`);

    if (process.env.DEMO_OFFERS !== "true") {
      console.log("DEMO_OFFERS != true: ofertas de demonstração não criadas.");
      return;
    }
    if (process.env.NODE_ENV === "production") {
      throw new Error("Ofertas de demonstração são proibidas em produção.");
    }

    const partIds = new Map(
      (await db.part.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]),
    );
    const storeIds = new Map(
      (await db.store.findMany({ select: { id: true, slug: true } })).map((s) => [s.slug, s.id]),
    );
    const offers = buildDemoOffers(parts, demoReferencePrices);
    for (const o of offers) {
      const partId = partIds.get(o.partSlug)!;
      const storeId = storeIds.get(o.storeSlug)!;
      const data = {
        partId,
        title: o.title,
        priceCents: o.priceCents,
        pixPriceCents: o.pixPriceCents,
        installments: o.installments,
        installmentCents: o.installmentCents,
        url: o.url,
        inStock: o.inStock,
        source: "DEMO" as const,
        priceCheckedAt: new Date(),
      };
      const offer = await db.offer.upsert({
        where: { storeId_externalId: { storeId, externalId: o.externalId } },
        create: { storeId, externalId: o.externalId, ...data },
        update: data,
      });
      const hasHistory = await db.priceHistory.count({ where: { offerId: offer.id } });
      if (!hasHistory) {
        await db.priceHistory.create({
          data: {
            offerId: offer.id,
            priceCents: o.priceCents,
            pixPriceCents: o.pixPriceCents,
            inStock: o.inStock,
          },
        });
      }
    }
    console.log(`Ofertas de demonstração: ${offers.length}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
