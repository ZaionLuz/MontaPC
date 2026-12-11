import type { PrismaClient } from "@/generated/prisma/client";
import { z } from "zod";
import { parsePart } from "@/domain/parts";
import { createPoliteFetch } from "@/integrations/http/polite-fetch";
import { CsvFeedSource } from "@/integrations/feeds/feed-source";
import { HttpMlClient } from "@/integrations/mercadolivre/client";
import { FixtureMlClient } from "@/integrations/mercadolivre/fixture-client";
import { MercadoLivreSource } from "@/integrations/mercadolivre/source";
import type { PriceSource } from "@/integrations/prices/types";
import { catalogParts } from "../../../catalog/parts";
import { demoReferencePrices } from "../../../catalog/demo-prices";
import { mlTokenProvider } from "./ml-token";

const feedsSchema = z.array(z.object({ store: z.string().min(1), url: z.url() }));

/** Feeds de afiliado/loja configurados em PRICE_FEEDS (JSON). */
export function parseFeeds(json: string | undefined) {
  if (!json?.trim()) return [];
  const r = feedsSchema.safeParse(JSON.parse(json));
  if (!r.success) throw new Error(`PRICE_FEEDS inválido: ${r.error.message}`);
  return r.data;
}

function demoAllowed(env: NodeJS.ProcessEnv) {
  return (
    env.DEMO_OFFERS === "true" &&
    (env.NODE_ENV !== "production" || env.ALLOW_DEMO_IN_PRODUCTION === "true")
  );
}

/** Preço de referência (centavos) pelo nome buscado, para o mock do ML. */
function demoPriceByQuery(): (q: string) => number | null {
  const map = new Map(
    catalogParts.map((input) => {
      const p = parsePart(input);
      return [`${p.brand} ${p.model}`, (demoReferencePrices[p.slug] ?? 0) * 100];
    }),
  );
  return (q) => map.get(q) || null;
}

/**
 * Monta as fontes a partir do ambiente. Sem credenciais do ML, usa o mock
 * (ofertas DEMO, escondidas em produção) quando DEMO_OFFERS=true.
 */
export function sourcesFromEnv(
  db: PrismaClient,
  env: NodeJS.ProcessEnv = process.env,
): PriceSource[] {
  const sources: PriceSource[] = [];
  const politeFetch = createPoliteFetch({ minIntervalMs: 1500 });

  const token = mlTokenProvider(db, env);
  if (token) {
    // API oficial: termos próprios, sem robots.txt; ainda assim, uma busca por vez.
    const apiFetch = createPoliteFetch({ skipRobots: true, minIntervalMs: 400 });
    sources.push(new MercadoLivreSource(new HttpMlClient(token, apiFetch)));
  } else if (demoAllowed(env)) {
    sources.push(new MercadoLivreSource(new FixtureMlClient(demoPriceByQuery()), "DEMO"));
  }

  for (const feed of parseFeeds(env.PRICE_FEEDS)) {
    sources.push(new CsvFeedSource(feed.store, { url: feed.url, fetch: politeFetch }));
  }
  return sources;
}
