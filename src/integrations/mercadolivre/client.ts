import { z } from "zod";
import type { PoliteFetch } from "@/integrations/http/polite-fetch";

const API = "https://api.mercadolibre.com";

export const mlItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  price: z.number().positive(),
  permalink: z.url(),
  condition: z.string().nullish(),
  available_quantity: z.number().nullish(),
  installments: z
    .object({ quantity: z.number().int(), amount: z.number(), rate: z.number() })
    .nullish(),
  attributes: z.array(z.object({ id: z.string(), value_name: z.string().nullish() })).nullish(),
});
export type MlItem = z.infer<typeof mlItemSchema>;

const searchSchema = z.object({ results: z.array(z.unknown()) });

export interface MlClient {
  search(query: string, opts?: { limit?: number; signal?: AbortSignal }): Promise<MlItem[]>;
}

/** Fornece um access token válido (renovando quando preciso). */
export type MlTokenProvider = () => Promise<string>;

/** Cliente da API pública de busca do Mercado Livre (site MLB). */
export class HttpMlClient implements MlClient {
  constructor(
    private readonly token: MlTokenProvider,
    private readonly fetch: PoliteFetch,
  ) {}

  async search(query: string, opts: { limit?: number; signal?: AbortSignal } = {}) {
    const url = new URL(`${API}/sites/MLB/search`);
    url.searchParams.set("q", query);
    url.searchParams.set("condition", "new");
    url.searchParams.set("limit", String(opts.limit ?? 10));
    const res = await this.fetch(url.toString(), {
      headers: { authorization: `Bearer ${await this.token()}`, accept: "application/json" },
      signal: opts.signal,
    });
    if (!res.ok) throw new Error(`Mercado Livre respondeu ${res.status} na busca "${query}"`);
    const body = searchSchema.parse(await res.json());
    // Itens fora do formato esperado são ignorados, não derrubam a rodada.
    return body.results.flatMap((r) => {
      const p = mlItemSchema.safeParse(r);
      return p.success ? [p.data] : [];
    });
  }
}

const tokenResponse = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number(),
});
export type MlTokens = { accessToken: string; refreshToken: string; expiresAt: Date };

/** Troca o refresh token por um novo par (o ML rotaciona o refresh token a cada uso). */
export async function refreshMlTokens(
  creds: { clientId: string; clientSecret: string; refreshToken: string },
  fetchImpl: typeof fetch = fetch,
): Promise<MlTokens> {
  const res = await fetchImpl(`${API}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
    }),
  });
  if (!res.ok) throw new Error(`Mercado Livre recusou a renovação do token (${res.status})`);
  const t = tokenResponse.parse(await res.json());
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: new Date(Date.now() + (t.expires_in - 300) * 1000),
  };
}
