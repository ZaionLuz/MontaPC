import { describe, expect, it } from "vitest";
import { siteUrl } from "./site-url";

describe("siteUrl", () => {
  it("prefere SITE_URL", () => {
    expect(
      siteUrl({ SITE_URL: "https://a.com/", VERCEL_PROJECT_PRODUCTION_URL: "b.vercel.app" }),
    ).toBe("https://a.com");
  });
  it("usa o domínio da Vercel", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "montapc.vercel.app" })).toBe(
      "https://montapc.vercel.app",
    );
  });
  it("cai para localhost", () => {
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});
