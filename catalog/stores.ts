/** Lojas iniciais. A integração real de cada uma entra na Fase 4. */
export const catalogStores = [
  { slug: "kabum", name: "KaBuM!", website: "https://www.kabum.com.br" },
  { slug: "pichau", name: "Pichau", website: "https://www.pichau.com.br" },
  { slug: "terabyte", name: "Terabyte", website: "https://www.terabyteshop.com.br" },
  { slug: "amazon", name: "Amazon", website: "https://www.amazon.com.br" },
  { slug: "mercadolivre", name: "Mercado Livre", website: "https://www.mercadolivre.com.br" },
] as const;

export type CatalogStoreSlug = (typeof catalogStores)[number]["slug"];
