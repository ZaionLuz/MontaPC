import "server-only";
import { customAlphabet } from "nanoid";
import { cacheLife, cacheTag } from "next/cache";
import { buildSelectionSchema, selectionItems, type BuildSelection } from "@/domain/build";
import { db } from "@/server/db";

/** Sem caracteres ambíguos (0/o, 1/l/i). */
const newCode = customAlphabet("23456789abcdefghjkmnpqrstuvwxyz", 8);
export const SHORT_CODE_RE = /^[23456789abcdefghjkmnpqrstuvwxyz]{8}$/;

export type SavedBuild = {
  code: string;
  name: string;
  createdAt: string;
  forkedFrom: string | null;
  selection: BuildSelection;
};

export async function createBuild(
  input: unknown,
  meta: { name?: string; forkedFrom?: string | null } = {},
): Promise<{ code: string }> {
  const selection = buildSelectionSchema.parse(input);
  const items = selectionItems(selection);
  if (items.length === 0) throw new Error("A build está vazia.");

  const parts = await db.part.findMany({
    where: { slug: { in: items.map((i) => i.slug) }, active: true },
    select: { id: true, slug: true, type: true },
  });
  const bySlug = new Map(parts.map((p) => [p.slug, p]));
  const missing = items.filter((i) => !bySlug.has(i.slug));
  if (missing.length)
    throw new Error(`Peça não encontrada: ${missing.map((m) => m.slug).join(", ")}`);

  const name = meta.name?.trim().slice(0, 80) || "Minha build";
  const forkedFrom =
    meta.forkedFrom && SHORT_CODE_RE.test(meta.forkedFrom) ? meta.forkedFrom : null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode();
    try {
      await db.build.create({
        data: {
          shortCode: code,
          name,
          forkedFrom,
          items: {
            create: items.map((i) => ({ partId: bySlug.get(i.slug)!.id, quantity: i.quantity })),
          },
        },
      });
      return { code };
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e; // colisão de código: tenta outro
    }
  }
  throw new Error("Não foi possível gerar o link da build.");
}

/** Builds salvas são imutáveis (editar gera uma cópia), então o cache pode ser longo. */
export async function getSavedBuild(code: string): Promise<SavedBuild | null> {
  "use cache";
  cacheLife("days");
  cacheTag(`build-${code}`);
  if (!SHORT_CODE_RE.test(code)) return null;
  const b = await db.build.findUnique({
    where: { shortCode: code },
    include: { items: { include: { part: { select: { slug: true, type: true } } } } },
  });
  if (!b) return null;

  const raw: Record<string, unknown> = { ram: [], storage: [] };
  const slotOf = {
    CPU: "cpu",
    MOTHERBOARD: "motherboard",
    GPU: "gpu",
    PSU: "psu",
    CASE: "case",
    COOLER: "cooler",
  } as const;
  for (const it of b.items) {
    const t = it.part.type;
    if (t === "RAM" || t === "STORAGE") {
      (raw[t === "RAM" ? "ram" : "storage"] as unknown[]).push({
        slug: it.part.slug,
        quantity: it.quantity,
      });
    } else if (t in slotOf) {
      raw[slotOf[t as keyof typeof slotOf]] = it.part.slug;
    }
  }
  const selection = buildSelectionSchema.parse(raw);
  return {
    code: b.shortCode,
    name: b.name,
    createdAt: b.createdAt.toISOString(),
    forkedFrom: b.forkedFrom,
    selection,
  };
}
