import { parseRobots, type Robots } from "./robots";

export const USER_AGENT = "MontaPCBot/1.0 (comparador de preços; respeita robots.txt)";

export class RobotsDisallowedError extends Error {
  constructor(url: string) {
    super(`robots.txt não permite acessar ${url}`);
    this.name = "RobotsDisallowedError";
  }
}

export interface PoliteFetchOptions {
  fetch?: typeof fetch;
  /** Intervalo mínimo entre requisições ao mesmo host. */
  minIntervalMs?: number;
  timeoutMs?: number;
  /** Desliga a checagem de robots.txt (só para APIs oficiais, que têm termos próprios). */
  skipRobots?: boolean;
}

export type PoliteFetch = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * fetch educado: identifica o robô, respeita robots.txt e crawl-delay,
 * espaça requisições por host e corta as que demoram demais.
 */
export function createPoliteFetch(opts: PoliteFetchOptions = {}): PoliteFetch {
  const doFetch = opts.fetch ?? fetch;
  const robotsByOrigin = new Map<string, Promise<Robots>>();
  const lastHit = new Map<string, number>();

  async function robotsFor(origin: string): Promise<Robots> {
    let p = robotsByOrigin.get(origin);
    if (!p) {
      p = doFetch(`${origin}/robots.txt`, {
        headers: { "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
      })
        .then(async (res) => {
          // 4xx: sem robots.txt, tudo liberado. 5xx: na dúvida, não acessa.
          if (res.status >= 500) return parseRobots("User-agent: *\nDisallow: /", USER_AGENT);
          return parseRobots(res.ok ? await res.text() : "", USER_AGENT);
        })
        .catch(() => parseRobots("User-agent: *\nDisallow: /", USER_AGENT));
      robotsByOrigin.set(origin, p);
    }
    return p;
  }

  return async (url, init = {}) => {
    const u = new URL(url);
    let interval = opts.minIntervalMs ?? 1000;
    if (!opts.skipRobots) {
      const robots = await robotsFor(u.origin);
      if (!robots.isAllowed(u.pathname + u.search)) throw new RobotsDisallowedError(url);
      interval = Math.max(interval, robots.crawlDelayMs ?? 0);
    }
    const wait = (lastHit.get(u.host) ?? 0) + interval - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastHit.set(u.host, Date.now());

    const headers = new Headers(init.headers);
    headers.set("user-agent", USER_AGENT);
    return doFetch(url, {
      ...init,
      headers,
      signal: init.signal ?? AbortSignal.timeout(opts.timeoutMs ?? 30_000),
    });
  };
}
