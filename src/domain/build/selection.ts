import type { BuildParts } from "../compat";
import type { CatalogPart } from "../parts";
import { z } from "../zod";

const slug = z.string().regex(/^[a-z0-9-]{1,160}$/);
const qty = z.object({ slug, quantity: z.int().min(1).max(8) });

/** Seleção de peças da build por slug (o que é salvo, compartilhado e guardado no navegador). */
export const buildSelectionSchema = z.object({
  cpu: slug.optional(),
  motherboard: slug.optional(),
  gpu: slug.optional(),
  psu: slug.optional(),
  case: slug.optional(),
  cooler: slug.optional(),
  ram: z.array(qty).max(4).default([]),
  storage: z.array(qty).max(8).default([]),
});

export type BuildSelection = z.infer<typeof buildSelectionSchema>;
export const emptySelection = (): BuildSelection => ({ ram: [], storage: [] });

export const SINGLE_SLOTS = ["cpu", "motherboard", "gpu", "psu", "case", "cooler"] as const;
export type SingleSlot = (typeof SINGLE_SLOTS)[number];

const TYPE_OF_SLOT = {
  cpu: "CPU",
  motherboard: "MOTHERBOARD",
  gpu: "GPU",
  psu: "PSU",
  case: "CASE",
  cooler: "COOLER",
} as const;

/** Converte a seleção em peças para o motor de compatibilidade. Slugs desconhecidos são ignorados. */
export function toBuildParts(sel: BuildSelection, bySlug: Map<string, CatalogPart>): BuildParts {
  const build: BuildParts = {};
  for (const s of SINGLE_SLOTS) {
    const slugValue = sel[s];
    const part = slugValue ? bySlug.get(slugValue) : undefined;
    if (part && part.type === TYPE_OF_SLOT[s]) (build as Record<string, unknown>)[s] = part;
  }
  const many = <T extends "RAM" | "STORAGE">(
    items: { slug: string; quantity: number }[],
    type: T,
  ) =>
    items.flatMap(({ slug: s, quantity }) => {
      const part = bySlug.get(s);
      return part && part.type === type
        ? [{ part: part as Extract<CatalogPart, { type: T }>, quantity }]
        : [];
    });
  build.ram = many(sel.ram, "RAM");
  build.storage = many(sel.storage, "STORAGE");
  return build;
}

/** Lista plana de (slug, quantidade) da seleção. */
export function selectionItems(sel: BuildSelection): { slug: string; quantity: number }[] {
  return [
    ...SINGLE_SLOTS.flatMap((s) => (sel[s] ? [{ slug: sel[s]!, quantity: 1 }] : [])),
    ...sel.ram,
    ...sel.storage,
  ];
}

export function isEmptySelection(sel: BuildSelection): boolean {
  return selectionItems(sel).length === 0;
}
