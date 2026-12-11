import { describe, expect, it } from "vitest";
import { cpu, gpu, ssd } from "../compat/test/factories";
import { specSummary } from "../parts";
import { facetOptions, matchesQuery } from "./facets";

describe("facetas e busca", () => {
  const a = cpu({ socket: "AM4", cores: 6, integratedGraphics: null }, "Ryzen 5 5600");
  const b = cpu({ socket: "AM5", cores: 8 }, "Ryzen 7 9700X");

  it("gera opções ordenadas sem repetição", () => {
    const opts = facetOptions("CPU", [a, b, a]);
    expect(opts.find((o) => o.facet.key === "socket")!.options).toEqual(["AM4", "AM5"]);
    expect(opts.find((o) => o.facet.key === "cores")!.options).toEqual(["6+", "8+"]);
  });

  it("filtra por texto sem acento, marca, preço e faceta", () => {
    const text = specSummary(a).join(" ");
    expect(matchesQuery(a, 50000, { text: "ryzen 5600" }, text)).toBe(true);
    expect(matchesQuery(a, 50000, { text: "nucleos" }, text)).toBe(true);
    expect(matchesQuery(a, 50000, { brands: ["Intel"] }, text)).toBe(false);
    expect(matchesQuery(a, 50000, { maxPriceCents: 40000 }, text)).toBe(false);
    expect(matchesQuery(a, null, { maxPriceCents: 40000 }, text)).toBe(false);
    expect(matchesQuery(a, 50000, { facets: { socket: "AM5" } }, text)).toBe(false);
    expect(matchesQuery(a, 50000, { facets: { socket: "AM4", igpu: "Sem" } }, text)).toBe(true);
  });

  it("resumo de specs legível", () => {
    expect(specSummary(gpu())).toContain("8 GB GDDR6");
    expect(specSummary(ssd())).toEqual(["1 TB", "NVMe PCIe 4.0", "6.000 MB/s"]);
  });
});
