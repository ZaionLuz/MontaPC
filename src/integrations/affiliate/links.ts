import { z } from "zod";

/**
 * Modelos de link de afiliado por loja, vindos de AFFILIATE_LINKS (JSON).
 * Placeholders: {url} = link da oferta codificado; {raw} = link sem codificar.
 * Ex.: {"kabum":"https://rede.example/click?u={url}","mercadolivre":"{raw}?matt_tool=123"}
 */
const templatesSchema = z.record(
  z.string().min(1),
  z.string().refine((t) => t.includes("{url}") || t.includes("{raw}"), "use {url} ou {raw}"),
);
export type AffiliateTemplates = z.infer<typeof templatesSchema>;

export function parseAffiliateTemplates(json: string | undefined): AffiliateTemplates {
  if (!json?.trim()) return {};
  const parsed = templatesSchema.safeParse(JSON.parse(json));
  if (!parsed.success) throw new Error(`AFFILIATE_LINKS inválido: ${parsed.error.message}`);
  return parsed.data;
}

/** Link de afiliado da oferta, ou null se a loja não tem programa configurado. */
export function affiliateUrl(
  storeSlug: string,
  url: string,
  templates: AffiliateTemplates,
): string | null {
  const t = templates[storeSlug];
  if (!t) return null;
  const out = t.replaceAll("{url}", encodeURIComponent(url)).replaceAll("{raw}", url);
  try {
    const u = new URL(out);
    return u.protocol === "https:" ? out : null;
  } catch {
    return null;
  }
}
