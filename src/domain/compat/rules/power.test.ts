import { describe, expect, it } from "vitest";
import { estimatePower } from "../power";
import { codes, cpu, gpu, okBuild, one, psu, sataSsd } from "../test/factories";
import { adapterPlugs, powerRule } from "./power";

describe("estimativa de consumo", () => {
  it("soma CPU (máx.), GPU e o resto, e recomenda com folga", () => {
    const e = estimatePower(okBuild());
    // 88 CPU + 115 GPU + 50 placa + 12 RAM + 7 SSD + 6 ventoinhas + 2 cooler + 15 USB
    expect(e.loadW).toBe(295);
    expect(e.recommendedPsuW).toBe(450);
    expect(e.breakdown.map((x) => x.label)).toContain("Placa de vídeo");
  });

  it("build vazia consome zero", () => {
    expect(estimatePower({}).loadW).toBe(0);
  });
});

describe("energia", () => {
  it("fonte adequada não gera nada", () => {
    expect(powerRule({ ...okBuild(), psu: psu({ wattage: 650 }) })).toEqual([]);
  });

  it("fonte menor que o consumo é erro", () => {
    const b = {
      ...okBuild(),
      cpu: cpu({ maxPowerW: 253 }),
      gpu: gpu({ boardPowerW: 300 }),
      psu: psu({ wattage: 550 }),
    };
    expect(codes(powerRule(b))).toContain("power.insufficient");
  });

  it("fonte sem folga é aviso; abaixo do recomendado é informativo", () => {
    expect(codes(powerRule({ ...okBuild(), psu: psu({ wattage: 320 }) }))).toContain(
      "power.low-headroom",
    );
    expect(codes(powerRule({ ...okBuild(), psu: psu({ wattage: 400 }) }))).toEqual(
      expect.arrayContaining(["power.below-recommended", "power.gpu-vendor"]),
    );
  });

  it("faltam cabos PCIe 8 pinos", () => {
    const b = {
      ...okBuild(),
      gpu: gpu({ powerConnectors: { pcie6pin: 0, pcie8pin: 3, hpwr16pin: 0 } }),
    };
    expect(codes(powerRule(b))).toContain("power.pcie-connectors");
  });

  it("GPU 16 pinos em fonte sem cabo nativo: adaptador (aviso) ou erro", () => {
    const g = gpu({
      boardPowerW: 250,
      powerConnectors: { pcie6pin: 0, pcie8pin: 0, hpwr16pin: 1 },
    });
    expect(adapterPlugs(250)).toBe(2);
    expect(adapterPlugs(300)).toBe(2);
    expect(adapterPlugs(450)).toBe(3);
    expect(codes(powerRule({ ...okBuild(), gpu: g, psu: psu({ wattage: 850 }) }))).toEqual(
      expect.arrayContaining(["power.16pin-adapter", "power.atx3"]),
    );
    const weak = psu({ wattage: 850, connectors: { pcie8pin: 1, hpwr16pin: 0, sata: 4 } });
    expect(codes(powerRule({ ...okBuild(), gpu: g, psu: weak }))).toContain("power.16pin-missing");
    const native = psu({
      wattage: 850,
      atxVersion: "3.1",
      connectors: { pcie8pin: 2, hpwr16pin: 1, sata: 4 },
    });
    expect(powerRule({ ...okBuild(), gpu: g, psu: native })).toEqual([]);
  });

  it("fonte sem 80 Plus e poucos conectores SATA geram aviso", () => {
    const p = psu({ efficiency: "none", connectors: { pcie8pin: 2, hpwr16pin: 0, sata: 1 } });
    const r = powerRule({ ...okBuild(), psu: p, storage: [one(sataSsd(), 2)] });
    expect(codes(r)).toEqual(expect.arrayContaining(["power.no-certification", "power.sata"]));
  });
});
