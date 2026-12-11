import type { MetadataRoute } from "next";
import { catalogParts } from "../../catalog/parts";

const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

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
