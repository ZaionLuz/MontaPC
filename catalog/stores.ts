import type { ShippingRule } from "@/domain/shipping";

/**
 * Lojas iniciais. O frete é uma ESTIMATIVA pela política pública de cada loja (conferir em
 * catalog/REVIEW.md); quando houver MELHOR_ENVIO_TOKEN, lojas sem regra usam cotação real.
 */
const days = (se: number, s: number, co: number, ne: number, n: number) => ({
  SE: [se, se + 3] as [number, number],
  S: [s, s + 3] as [number, number],
  CO: [co, co + 4] as [number, number],
  NE: [ne, ne + 5] as [number, number],
  N: [n, n + 6] as [number, number],
});

const rule = (
  base: [number, number, number, number, number],
  d: ReturnType<typeof days>,
  freeAboveCents: ShippingRule["freeAboveCents"] = {},
): ShippingRule => ({
  baseCents: { SE: base[0], S: base[1], CO: base[2], NE: base[3], N: base[4] },
  perExtraItemCents: 400,
  freeAboveCents,
  days: d,
});

export const catalogStores = [
  {
    slug: "kabum",
    name: "KaBuM!",
    website: "https://www.kabum.com.br",
    originZip: "13280000",
    shippingRule: rule([2490, 2990, 3490, 4490, 5990], days(2, 3, 4, 6, 8)),
  },
  {
    slug: "pichau",
    name: "Pichau",
    website: "https://www.pichau.com.br",
    originZip: "89221000",
    shippingRule: rule([2990, 2490, 3990, 4990, 6490], days(3, 2, 5, 7, 9)),
  },
  {
    slug: "terabyte",
    name: "Terabyte",
    website: "https://www.terabyteshop.com.br",
    originZip: "86010000",
    shippingRule: rule([2790, 2290, 3790, 4790, 6290], days(3, 2, 5, 7, 9)),
  },
  {
    slug: "amazon",
    name: "Amazon",
    website: "https://www.amazon.com.br",
    originZip: "07232000",
    shippingRule: rule([1990, 2490, 2990, 3490, 4490], days(1, 3, 4, 5, 7), {
      SE: 9900,
      S: 9900,
      CO: 9900,
      NE: 9900,
      N: 9900,
    }),
  },
  {
    slug: "mercadolivre",
    name: "Mercado Livre",
    website: "https://www.mercadolivre.com.br",
    originZip: "06460040",
    shippingRule: rule([2490, 2490, 2990, 2990, 3490], days(2, 3, 4, 5, 7), {
      SE: 7900,
      S: 7900,
      CO: 7900,
      NE: 7900,
      N: 7900,
    }),
  },
];

export type CatalogStoreSlug = (typeof catalogStores)[number]["slug"];
