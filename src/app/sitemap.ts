import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { catalogParts } from "../../catalog/parts";

const base = siteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/montar", "/simples", "/notebooks", "/transparencia", "/privacidade"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const })),
    ...catalogParts.map((p) => ({
      url: `${base}/peca/${p.slug}`,
      changeFrequency: "daily" as const,
    })),
  ];
}
