import { describe, expect, it, vi } from "vitest";
import { createPoliteFetch, RobotsDisallowedError, USER_AGENT } from "./polite-fetch";

function fakeFetch(robots: string | number) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) {
      return typeof robots === "number"
        ? new Response("", { status: robots })
        : new Response(robots, { status: 200 });
    }
    return new Response(`ok ${new Headers(init?.headers).get("user-agent")}`);
  });
}

describe("createPoliteFetch", () => {
  it("bloqueia caminhos proibidos e identifica o robô", async () => {
    const f = fakeFetch("User-agent: *\nDisallow: /privado");
    const pf = createPoliteFetch({ fetch: f as unknown as typeof fetch, minIntervalMs: 0 });
    await expect(pf("https://loja.test/privado/feed.csv")).rejects.toBeInstanceOf(
      RobotsDisallowedError,
    );
    const res = await pf("https://loja.test/feed.csv");
    expect(await res.text()).toBe(`ok ${USER_AGENT}`);
    // robots.txt buscado uma vez só por origem
    expect(f.mock.calls.filter(([u]) => String(u).endsWith("robots.txt"))).toHaveLength(1);
  });

  it("sem robots.txt (404) libera; erro 5xx bloqueia", async () => {
    const ok = createPoliteFetch({
      fetch: fakeFetch(404) as unknown as typeof fetch,
      minIntervalMs: 0,
    });
    await expect(ok("https://a.test/feed.csv")).resolves.toBeInstanceOf(Response);
    const no = createPoliteFetch({
      fetch: fakeFetch(503) as unknown as typeof fetch,
      minIntervalMs: 0,
    });
    await expect(no("https://b.test/feed.csv")).rejects.toBeInstanceOf(RobotsDisallowedError);
  });

  it("skipRobots não consulta robots.txt", async () => {
    const f = fakeFetch("User-agent: *\nDisallow: /");
    const pf = createPoliteFetch({
      fetch: f as unknown as typeof fetch,
      skipRobots: true,
      minIntervalMs: 0,
    });
    await pf("https://api.test/x");
    expect(f).toHaveBeenCalledTimes(1);
  });
});
