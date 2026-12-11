import { describe, expect, it } from "vitest";
import { matchOffer, titleScore, type MatchCandidate } from "./match";
import { tokenize } from "./tokens";

const c = (type: string, brand: string, model: string, extra: Partial<MatchCandidate> = {}) => ({
  slug: `${brand} ${model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  type,
  brand,
  model,
  ...extra,
});

const CANDIDATES: MatchCandidate[] = [
  c("CPU", "AMD", "Ryzen 5 7600", { mpn: "100-100001015BOX" }),
  c("CPU", "AMD", "Ryzen 5 7600X"),
  c("CPU", "Intel", "Core i5-12400F", { ean: "5032037238441" }),
  c("CPU", "Intel", "Core i5-12400"),
  c("GPU", "Gigabyte", "GeForce RTX 4060 EAGLE OC 8G"),
  c("GPU", "Gigabyte", "GeForce RTX 5060 Ti WINDFORCE OC 16G"),
  c("RAM", "Kingston", "Fury Beast 16GB (2x8GB) DDR4 3200MHz CL16"),
  c("RAM", "Kingston", "Fury Beast 16GB DDR4 3200MHz CL16"),
  c("RAM", "Kingston", "Fury Beast 8GB DDR4 3200MHz CL16"),
];

describe("tokenize", () => {
  it("normaliza acentos, unidades e separadores", () => {
    expect(tokenize("Memória 16 GB DDR4 3200 MHz")).toEqual(["memoria", "16gb", "ddr4", "3200mhz"]);
    expect(tokenize("i5-12400F")).toEqual(["i5", "12400f"]);
    expect(tokenize("RTX 4060 8G")).toEqual(["rtx", "4060", "8gb"]);
    expect(tokenize("6000 MT/s")).toEqual(["6000mhz"]);
  });
});

describe("matchOffer", () => {
  it("EAN igual casa com confiança total, mesmo com título ruim", () => {
    const r = matchOffer({ title: "Processador", ean: "5032037238441" }, CANDIDATES);
    expect(r).toMatchObject({ slug: "intel-core-i5-12400f", confidence: 1, status: "AUTO" });
  });

  it("MPN igual ignora hífens e caixa", () => {
    const r = matchOffer({ title: "x", mpn: "100-100001015box" }, CANDIDATES);
    expect(r).toMatchObject({ slug: "amd-ryzen-5-7600", status: "AUTO" });
  });

  it("título completo casa automaticamente e não confunde 7600 com 7600X", () => {
    const t = "Processador AMD Ryzen 5 7600, 3.8GHz (5.1GHz Max Turbo), Cache 38MB, AM5, Com Vídeo";
    expect(matchOffer({ title: t }, CANDIDATES)).toMatchObject({
      slug: "amd-ryzen-5-7600",
      status: "AUTO",
    });
    const tx = "Processador AMD Ryzen 5 7600X 4.7GHz AM5 Sem Cooler";
    expect(matchOffer({ title: tx }, CANDIDATES)?.slug).toBe("amd-ryzen-5-7600x");
  });

  it("não confunde i5-12400F com i5-12400", () => {
    const r = matchOffer({ title: "Processador Intel Core i5-12400 2.5GHz LGA1700" }, CANDIDATES);
    expect(r?.slug).toBe("intel-core-i5-12400");
  });

  it("Ti no anúncio derruba a versão sem Ti", () => {
    const base = CANDIDATES[4]!;
    const full = titleScore(base, "Placa de Vídeo Gigabyte GeForce RTX 4060 EAGLE OC 8G");
    const ti = titleScore(base, "Placa de Vídeo Gigabyte GeForce RTX 4060 Ti EAGLE OC 8G");
    expect(full).toBe(1);
    expect(ti).toBeLessThan(0.75);
  });

  it("revisão do produto (II, V2) conta como modelo diferente", () => {
    const board = c("MOTHERBOARD", "ASUS", "TUF Gaming B650M-PLUS WIFI");
    expect(titleScore(board, "Placa Mãe ASUS TUF Gaming B650M-PLUS WIFI II")).toBeLessThan(0.75);
  });

  it("capacidade ou kit diferente não casa direto", () => {
    const kit = "Memória Kingston Fury Beast 16GB (2x8GB) DDR4 3200MHz CL16";
    expect(matchOffer({ title: kit }, CANDIDATES)?.slug).toBe(
      "kingston-fury-beast-16gb-2x8gb-ddr4-3200mhz-cl16",
    );
    const single = "Memória Kingston Fury Beast 16GB DDR4 3200MHz CL16 Preto";
    expect(matchOffer({ title: single }, CANDIDATES)?.slug).toBe(
      "kingston-fury-beast-16gb-ddr4-3200mhz-cl16",
    );
    const r32 = matchOffer(
      { title: "Memória Kingston Fury Beast 32GB DDR4 3200MHz CL16" },
      CANDIDATES,
    );
    expect(r32?.status ?? null).not.toBe("AUTO");
  });

  it("título incompleto vai para revisão", () => {
    const r = matchOffer({ title: "Gigabyte RTX 4060 8G" }, CANDIDATES);
    expect(r).toMatchObject({
      slug: "gigabyte-geforce-rtx-4060-eagle-oc-8g",
      status: "PENDING_REVIEW",
    });
  });

  it("ignora combos, notebooks e títulos sem relação", () => {
    expect(
      matchOffer({ title: "PC Gamer Completo Computador Ryzen 5 7600 RTX 4060" }, CANDIDATES),
    ).toBeNull();
    expect(matchOffer({ title: "Notebook Gamer Ryzen 5 7600" }, CANDIDATES)).toBeNull();
    expect(matchOffer({ title: "Mouse Gamer RGB 7200 DPI" }, CANDIDATES)).toBeNull();
  });

  it("respeita o tipo informado pela fonte", () => {
    const r = matchOffer({ title: "AMD Ryzen 5 7600", type: "GPU" }, CANDIDATES);
    expect(r).toBeNull();
  });
});
