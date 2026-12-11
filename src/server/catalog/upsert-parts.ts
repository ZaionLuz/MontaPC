import type { PrismaClient } from "@/generated/prisma/client";
import type { CatalogPart } from "@/domain/parts";

export type UpsertResult = { created: number; updated: number };

/** Insere ou atualiza peças pelo slug. As peças já devem estar validadas (parsePart). */
export async function upsertParts(db: PrismaClient, parts: CatalogPart[]): Promise<UpsertResult> {
  const existing = new Set(
    (
      await db.part.findMany({
        where: { slug: { in: parts.map((p) => p.slug) } },
        select: { slug: true },
      })
    ).map((p) => p.slug),
  );
  let created = 0;
  let updated = 0;
  for (const p of parts) {
    const data = {
      type: p.type,
      brand: p.brand,
      model: p.model,
      specs: p.specs,
      imageUrl: p.imageUrl ?? null,
      mpn: p.mpn ?? null,
      ean: p.ean ?? null,
    };
    await db.part.upsert({
      where: { slug: p.slug },
      create: { slug: p.slug, ...data },
      update: data,
    });
    if (existing.has(p.slug)) updated++;
    else created++;
  }
  return { created, updated };
}
