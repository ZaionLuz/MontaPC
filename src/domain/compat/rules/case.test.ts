import { describe, expect, it } from "vitest";
import { aio, airCooler, board, codes, gpu, pcCase, psu } from "../test/factories";
import { caseRule } from "./case";

describe("gabinete", () => {
  it("peças que cabem não geram nada", () => {
    expect(
      caseRule({
        case: pcCase(),
        motherboard: board(),
        gpu: gpu(),
        cooler: airCooler(),
        psu: psu(),
      }),
    ).toEqual([]);
  });

  it("placa ATX em gabinete Micro-ATX é erro", () => {
    const r = caseRule({
      case: pcCase({ supportedMotherboards: ["Micro-ATX", "Mini-ITX"] }),
      motherboard: board(),
    });
    expect(codes(r)).toEqual(["case.board"]);
  });

  it("GPU mais longa que o gabinete é erro; justa é informativo", () => {
    expect(
      codes(caseRule({ case: pcCase({ maxGpuLengthMm: 300 }), gpu: gpu({ lengthMm: 310 }) })),
    ).toEqual(["case.gpu-length"]);
    expect(
      codes(caseRule({ case: pcCase({ maxGpuLengthMm: 300 }), gpu: gpu({ lengthMm: 290 }) })),
    ).toEqual(["case.gpu-tight"]);
  });

  it("GPU mais larga que os slots é erro", () => {
    const r = caseRule({ case: pcCase({ expansionSlots: 2 }), gpu: gpu({ slotWidth: 2.5 }) });
    expect(codes(r)).toEqual(["case.gpu-slots"]);
  });

  it("cooler alto demais é erro", () => {
    const r = caseRule({
      case: pcCase({ maxCoolerHeightMm: 150 }),
      cooler: airCooler({ heightMm: 155 }),
    });
    expect(codes(r)).toEqual(["case.cooler-height"]);
  });

  it("radiador sem posição é erro; com posição informa onde cabe", () => {
    const c = pcCase({ radiators: [{ position: "top", sizes: [120, 240] }] });
    expect(codes(caseRule({ case: c, cooler: aio(360) }))).toEqual(["case.radiator"]);
    const ok = caseRule({ case: c, cooler: aio(240) });
    expect(ok[0]!.message).toContain("no topo");
  });

  it("radiador só na frente + GPU longa gera aviso", () => {
    const c = pcCase({ maxGpuLengthMm: 360, radiators: [{ position: "front", sizes: [360] }] });
    const r = caseRule({ case: c, cooler: aio(360), gpu: gpu({ lengthMm: 330 }) });
    expect(codes(r)).toContain("case.gpu-radiator");
  });

  it("fonte ATX em gabinete SFX é erro; SFX em ATX pede adaptador", () => {
    expect(codes(caseRule({ case: pcCase({ psuFormFactors: ["SFX"] }), psu: psu() }))).toEqual([
      "case.psu-form",
    ]);
    expect(codes(caseRule({ case: pcCase(), psu: psu({ formFactor: "SFX" }) }))).toEqual([
      "case.psu-adapter",
    ]);
  });

  it("fonte comprida demais gera aviso", () => {
    const r = caseRule({ case: pcCase({ maxPsuLengthMm: 140 }), psu: psu({ lengthMm: 160 }) });
    expect(codes(r)).toEqual(["case.psu-length"]);
  });
});
