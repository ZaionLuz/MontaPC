import { describe, expect, it } from "vitest";
import { checkBuild, filterCandidates, type BuildParts, type BuildPart } from "@/domain/compat";
import { parsePart, type CatalogPart } from "@/domain/parts";
import { catalogParts } from "./parts";

const parts = catalogParts.map((p) => parsePart(p)) as CatalogPart[];
const bySlug = (slug: string) => {
  const p = parts.find((x) => x.slug === slug);
  if (!p) throw new Error(`peça não encontrada: ${slug}`);
  return p as never;
};
const ofType = (t: CatalogPart["type"]) => parts.filter((p) => p.type === t) as BuildPart[];

describe("motor x catálogo real", () => {
  it("build de entrada AM4 (5600 + B550 + RX 6600) não tem erro", () => {
    const b: BuildParts = {
      cpu: bySlug("amd-ryzen-5-5600"),
      motherboard: bySlug("gigabyte-b550m-aorus-elite"),
      ram: [{ part: bySlug("kingston-fury-beast-16gb-2x8gb-ddr4-3200mhz-cl16"), quantity: 1 }],
      gpu: bySlug("xfx-speedster-swft-210-radeon-rx-6600-8gb"),
      storage: [{ part: bySlug("kingston-nv3-1tb-m-2-nvme"), quantity: 1 }],
      psu: bySlug("msi-mag-a650bn"),
      case: bySlug("montech-air-903-max"),
    };
    const r = checkBuild(b);
    expect(r.issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("build AM5 forte (9800X3D + B650 + 5070 Ti + AIO 360) só pede BIOS e adaptador", () => {
    const b: BuildParts = {
      cpu: bySlug("amd-ryzen-7-9800x3d"),
      motherboard: bySlug("asus-tuf-gaming-b650m-plus-wifi"),
      ram: [{ part: bySlug("g-skill-flare-x5-32gb-2x16gb-ddr5-6000mhz-cl30"), quantity: 1 }],
      gpu: bySlug("msi-geforce-rtx-5070-ti-16g-ventus-3x-oc"),
      storage: [{ part: bySlug("wd-black-sn850x-1tb-m-2-nvme"), quantity: 1 }],
      psu: bySlug("corsair-rm850e-atx-3-1"),
      case: bySlug("lian-li-lancool-216"),
      cooler: bySlug("arctic-liquid-freezer-iii-360"),
    };
    const r = checkBuild(b);
    expect(r.counts.error).toBe(0);
    expect(r.issues.map((i) => i.code)).toContain("cpu.bios");
  });

  it("todo processador tem pelo menos uma placa-mãe compatível no catálogo", () => {
    for (const cpu of ofType("CPU")) {
      const ok = filterCandidates({ cpu: cpu as never }, ofType("MOTHERBOARD")).filter(
        (c) => c.compatible,
      );
      expect(ok.length, cpu.slug).toBeGreaterThan(0);
    }
  });

  it("todo gabinete aceita pelo menos uma placa-mãe e uma placa de vídeo do catálogo", () => {
    for (const c of ofType("CASE")) {
      const b = { case: c as never };
      expect(
        filterCandidates(b, ofType("MOTHERBOARD")).some((x) => x.compatible),
        c.slug,
      ).toBe(true);
      expect(
        filterCandidates(b, ofType("GPU")).some((x) => x.compatible),
        c.slug,
      ).toBe(true);
    }
  });
});
