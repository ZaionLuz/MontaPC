import { z } from "../zod";
import type { PartType } from "./constants";
import { SPECS_SCHEMA_BY_TYPE, type SpecsByType } from "./specs";
import { slugify } from "./slug";

const base = {
  brand: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug deve ter só minúsculas, números e hífens")
    .max(160)
    .optional(),
  imageUrl: z.url().nullish(),
  mpn: z.string().trim().min(1).nullish(),
  ean: z
    .string()
    .regex(/^\d{8,14}$/, "EAN deve ter 8 a 14 dígitos")
    .nullish(),
};

function variant<T extends PartType>(type: T) {
  return z.object({ type: z.literal(type), ...base, specs: SPECS_SCHEMA_BY_TYPE[type] });
}

/** Entrada de peça (seed, CSV, admin). Valida as specs de acordo com o tipo. */
export const partInputSchema = z.discriminatedUnion("type", [
  variant("CPU"),
  variant("MOTHERBOARD"),
  variant("RAM"),
  variant("GPU"),
  variant("STORAGE"),
  variant("PSU"),
  variant("CASE"),
  variant("COOLER"),
  variant("NOTEBOOK"),
]);

export type PartInput = z.input<typeof partInputSchema>;
export type ParsedPart = z.output<typeof partInputSchema>;

/** Peça já validada, com slug garantido. */
export type CatalogPart<T extends PartType = PartType> = {
  [K in T]: {
    type: K;
    brand: string;
    model: string;
    slug: string;
    imageUrl?: string | null;
    mpn?: string | null;
    ean?: string | null;
    specs: SpecsByType[K];
  };
}[T];

export function partSlug(p: { brand: string; model: string; slug?: string | undefined }): string {
  return p.slug ?? slugify(`${p.brand} ${p.model}`);
}

/** Valida e normaliza (gera slug se faltar). */
export function parsePart(input: unknown): CatalogPart {
  const parsed = partInputSchema.parse(input);
  return { ...parsed, slug: partSlug(parsed) } as CatalogPart;
}

export function safeParsePart(
  input: unknown,
): { ok: true; part: CatalogPart } | { ok: false; issues: string[] } {
  const r = partInputSchema.safeParse(input);
  if (!r.success) {
    return {
      ok: false,
      issues: r.error.issues.map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`),
    };
  }
  return { ok: true, part: { ...r.data, slug: partSlug(r.data) } as CatalogPart };
}

/** Lê as specs persistidas (JSON do banco) com validação. */
export function readSpecs<T extends PartType>(type: T, specs: unknown): SpecsByType[T] {
  return SPECS_SCHEMA_BY_TYPE[type].parse(specs) as SpecsByType[T];
}
