import { z } from "@/domain/zod";
import type { Region } from "./cep";

const regionMap = <T extends z.ZodType>(v: T) =>
  z.object({ SE: v, S: v, CO: v, NE: v, N: v }).partial();

/** Política de frete de uma loja (Store.shippingRule). Valores em centavos. */
export const shippingRuleSchema = z.object({
  /** Frete do primeiro item por região. */
  baseCents: regionMap(z.number().int().nonnegative()),
  /** Acréscimo por item extra. */
  perExtraItemCents: z.number().int().nonnegative().default(0),
  /** Frete grátis a partir deste subtotal (por região, ou todas). */
  freeAboveCents: regionMap(z.number().int().positive()).default({}),
  /** Prazo em dias úteis por região. */
  days: regionMap(z.tuple([z.number().int().positive(), z.number().int().positive()])),
});
export type ShippingRule = z.infer<typeof shippingRuleSchema>;

export interface ShippingQuote {
  cents: number;
  days: [number, number];
  /** "regra" = estimativa pela política da loja; "cotacao" = transportadora. */
  kind: "regra" | "cotacao";
}

/** Frete estimado pela política da loja; null se a loja não entrega na região. */
export function quoteByRule(
  rule: ShippingRule,
  region: Region,
  subtotalCents: number,
  itemCount: number,
): ShippingQuote | null {
  const base = rule.baseCents[region];
  const days = rule.days[region];
  if (base === undefined || !days) return null;
  const free = rule.freeAboveCents[region];
  const cents =
    free !== undefined && subtotalCents >= free
      ? 0
      : base + Math.max(0, itemCount - 1) * rule.perExtraItemCents;
  return { cents, days, kind: "regra" };
}

/** Peso aproximado da caixa por tipo de peça (kg), para cotar com transportadora. */
const WEIGHT_KG: Record<string, number> = {
  CPU: 0.4,
  MOTHERBOARD: 1.5,
  RAM: 0.2,
  GPU: 2,
  STORAGE: 0.3,
  PSU: 2.5,
  CASE: 9,
  COOLER: 1.2,
  NOTEBOOK: 3,
};

export function estimatePackage(items: { type: string; quantity: number; priceCents: number }[]) {
  const weightKg = Math.max(
    0.3,
    items.reduce((s, i) => s + (WEIGHT_KG[i.type] ?? 1) * i.quantity, 0),
  );
  const side = Math.min(100, Math.round(20 + weightKg * 4)); // caixa cresce com o peso
  return {
    weightKg: Math.round(weightKg * 10) / 10,
    widthCm: side,
    heightCm: Math.round(side * 0.6),
    lengthCm: side,
    insuranceCents: items.reduce((s, i) => s + i.priceCents * i.quantity, 0),
  };
}
