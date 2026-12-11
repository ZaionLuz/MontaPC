import { cacheLife, cacheTag } from "next/cache";
import { readSpecs, type CatalogPart, type PartType } from "@/domain/parts";
import type { OfferSummary } from "@/domain/pricing";
import { db } from "@/server/db";

export type CatalogItem = CatalogPart & {
  id: string;
  imageUrl: string | null;
  offers: OfferSummary[];
};

export const CATALOG_TAG = "catalog";

const BUILDER_TYPES: PartType[] = [
  "CPU",
  "MOTHERBOARD",
  "RAM",
  "GPU",
  "STORAGE",
  "PSU",
  "CASE",
  "COOLER",
];

function demoAllowed() {
  return process.env.DEMO_OFFERS === "true" && process.env.NODE_ENV !== "production"
    ? true
    : process.env.DEMO_OFFERS === "true" && process.env.ALLOW_DEMO_IN_PRODUCTION === "true";
}

/** Peças ativas do montador com as ofertas aprovadas. Cache curto; revalidado pela tag ao atualizar preços. */
export async function getBuilderCatalog(): Promise<CatalogItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return loadCatalog({ type: { in: BUILDER_TYPES } });
}

/** Notebooks ativos com ofertas. */
export async function getNotebooks(): Promise<CatalogItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return loadCatalog({ type: "NOTEBOOK" });
}

/** Uma peça qualquer pelo slug (página da peça). */
export async function getPartBySlug(slug: string): Promise<CatalogItem | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const [item] = await loadCatalog({ slug });
  return item ?? null;
}

async function loadCatalog(where: { type?: PartType | { in: PartType[] }; slug?: string }) {
  const rows = await db.part.findMany({
    where: { active: true, ...where },
    orderBy: [{ type: "asc" }, { brand: "asc" }, { model: "asc" }],
    include: {
      offers: {
        where: {
          matchStatus: { in: ["AUTO", "APPROVED"] },
          store: { active: true },
          ...(demoAllowed() ? {} : { source: { not: "DEMO" } }),
        },
        include: { store: { select: { slug: true, name: true } } },
      },
    },
  });

  const items: CatalogItem[] = [];
  for (const r of rows) {
    let specs;
    try {
      specs = readSpecs(r.type, r.specs);
    } catch (e) {
      console.error(`[catálogo] specs inválidas em ${r.slug}`, e);
      continue;
    }
    items.push({
      id: r.id,
      type: r.type,
      brand: r.brand,
      model: r.model,
      slug: r.slug,
      imageUrl: r.imageUrl,
      mpn: r.mpn,
      ean: r.ean,
      specs,
      offers: r.offers.map((o) => ({
        id: o.id,
        storeSlug: o.store.slug,
        storeName: o.store.name,
        priceCents: o.priceCents,
        pixPriceCents: o.pixPriceCents,
        installments: o.installments,
        installmentCents: o.installmentCents,
        inStock: o.inStock,
        checkedAt: o.priceCheckedAt.toISOString(),
        url: o.url,
        source: o.source,
      })),
    } as CatalogItem);
  }
  return items;
}
