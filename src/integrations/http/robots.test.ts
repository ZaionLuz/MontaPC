import { describe, expect, it } from "vitest";
import { parseRobots } from "./robots";

const TXT = `
# comentário
User-agent: *
Disallow: /checkout
Disallow: /busca?
Allow: /busca?q=ok
Disallow: /*.pdf$
Crawl-delay: 2

User-agent: MontaPCBot
User-agent: OutroBot
Disallow: /privado/
`;

describe("parseRobots", () => {
  it("usa o grupo * quando o robô não é citado", () => {
    const r = parseRobots(TXT, "QualquerBot/1.0");
    expect(r.isAllowed("/produto/1")).toBe(true);
    expect(r.isAllowed("/checkout/pagar")).toBe(false);
    expect(r.isAllowed("/busca?q=x")).toBe(false);
    expect(r.isAllowed("/busca?q=ok")).toBe(true);
    expect(r.isAllowed("/manual.pdf")).toBe(false);
    expect(r.isAllowed("/manual.pdf?x")).toBe(true);
    expect(r.crawlDelayMs).toBe(2000);
  });

  it("usa só o grupo específico quando o robô é citado", () => {
    const r = parseRobots(TXT, "MontaPCBot/1.0 (+https://montapc)");
    expect(r.isAllowed("/checkout")).toBe(true);
    expect(r.isAllowed("/privado/a")).toBe(false);
    expect(r.crawlDelayMs).toBeUndefined();
  });

  it("robots vazio libera tudo", () => {
    expect(parseRobots("", "x").isAllowed("/qualquer")).toBe(true);
  });

  it("Disallow: / bloqueia tudo", () => {
    expect(parseRobots("User-agent: *\nDisallow: /", "x").isAllowed("/feed.csv")).toBe(false);
  });
});
