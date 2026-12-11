import { describe, expect, it } from "vitest";
import { affiliateUrl, parseAffiliateTemplates } from "./links";

describe("affiliateUrl", () => {
  const t = parseAffiliateTemplates(
    JSON.stringify({ kabum: "https://rede.example/c?u={url}", mercadolivre: "{raw}?matt_tool=42" }),
  );

  it("aplica o modelo da loja", () => {
    expect(affiliateUrl("kabum", "https://www.kabum.com.br/p/1?a=b", t)).toBe(
      "https://rede.example/c?u=https%3A%2F%2Fwww.kabum.com.br%2Fp%2F1%3Fa%3Db",
    );
    expect(affiliateUrl("mercadolivre", "https://produto.mercadolivre.com.br/MLB-1", t)).toBe(
      "https://produto.mercadolivre.com.br/MLB-1?matt_tool=42",
    );
  });

  it("loja sem programa devolve null", () => {
    expect(affiliateUrl("pichau", "https://www.pichau.com.br/x", t)).toBeNull();
  });

  it("rejeita modelo sem placeholder e env vazia", () => {
    expect(() => parseAffiliateTemplates('{"kabum":"https://x.example"}')).toThrow(
      /AFFILIATE_LINKS/,
    );
    expect(parseAffiliateTemplates(undefined)).toEqual({});
  });
});
