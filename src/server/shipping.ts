import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  estimatePackage,
  quoteByRule,
  regionOfCep,
  shippingRuleSchema,
  type QuoteFn,
  type ShippingQuote,
} from "@/domain/shipping";
import { MelhorEnvioQuoter } from "@/integrations/shipping/melhor-envio";
import { CATALOG_TAG } from "@/server/catalog/queries";
import { db } from "@/server/db";

export async function getStoresShipping() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const stores = await db.store.findMany({
    where: { active: true },
    select: { slug: true, name: true, originZip: true, shippingRule: true },
  });
  return stores.map((s) => {
    const rule = shippingRuleSchema.safeParse(s.shippingRule);
    return {
      slug: s.slug,
      name: s.name,
      originZip: s.originZip,
      rule: rule.success ? rule.data : null,
    };
  });
}

/**
 * Frete por loja para um CEP: regra da loja quando houver; senão cotação no Melhor Envio
 * (se MELHOR_ENVIO_TOKEN existir) para o pacote todo. Loja sem nenhum dos dois fica de fora.
 */
export async function shippingFor(
  cep: string,
  items: { type: string; quantity: number; priceCents: number }[],
): Promise<{ quote: QuoteFn; notes: string[] }> {
  const region = regionOfCep(cep);
  const stores = await getStoresShipping();
  const notes: string[] = [];
  const carrier = new Map<string, ShippingQuote | null>();
  const token = process.env.MELHOR_ENVIO_TOKEN;
  const pkg = estimatePackage(items);

  await Promise.all(
    stores
      .filter((s) => !s.rule)
      .map(async (s) => {
        if (!token || !s.originZip) {
          carrier.set(s.slug, null);
          return;
        }
        try {
          const q = await new MelhorEnvioQuoter(token).quote({
            fromCep: s.originZip,
            toCep: cep,
            pkg,
          });
          carrier.set(s.slug, q ? { cents: q.cents, days: q.days, kind: "cotacao" } : null);
        } catch {
          carrier.set(s.slug, null);
          notes.push(`Não deu para cotar o frete da ${s.name} agora.`);
        }
      }),
  );

  const bySlug = new Map(stores.map((s) => [s.slug, s]));
  const quote: QuoteFn = (slug, subtotal, count) => {
    const s = bySlug.get(slug);
    if (!s) return null;
    if (s.rule) return quoteByRule(s.rule, region, subtotal, count);
    return carrier.get(slug) ?? null;
  };
  return { quote, notes };
}
