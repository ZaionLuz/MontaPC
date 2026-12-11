import { describe, expect, it } from "vitest";
import { airCooler, board, codes, cpu, gpu } from "../test/factories";
import { coolerRule } from "./cooler";
import { pcieRule } from "./pcie";
import { videoRule } from "./video";

describe("cooler", () => {
  it("CPU sem cooler na caixa e sem cooler escolhido gera aviso", () => {
    expect(codes(coolerRule({ cpu: cpu({ includesCooler: false }) }))).toEqual(["cooler.missing"]);
    expect(coolerRule({ cpu: cpu() })).toEqual([]);
  });

  it("soquete não suportado é erro", () => {
    const r = coolerRule({
      cpu: cpu({ includesCooler: false }),
      cooler: airCooler({ sockets: ["AM4"] }),
    });
    expect(codes(r)).toEqual(["cooler.socket"]);
  });

  it("TDP do cooler abaixo da CPU é aviso; abaixo do pico é informativo", () => {
    const c = cpu({ tdpW: 125, maxPowerW: 253, includesCooler: false });
    expect(codes(coolerRule({ cpu: c, cooler: airCooler({ tdpW: 100 }) }))).toEqual(["cooler.tdp"]);
    expect(codes(coolerRule({ cpu: c, cooler: airCooler({ tdpW: 220 }) }))).toEqual([
      "cooler.tdp-boost",
    ]);
    expect(coolerRule({ cpu: c, cooler: airCooler({ tdpW: null }) })).toEqual([]);
  });

  it("avisa que a CPU já tem cooler box", () => {
    expect(codes(coolerRule({ cpu: cpu(), cooler: airCooler() }))).toEqual(["cooler.box-included"]);
  });
});

describe("vídeo", () => {
  it("CPU sem vídeo integrado e sem GPU é erro", () => {
    expect(codes(videoRule({ cpu: cpu({ integratedGraphics: null }) }))).toEqual(["video.none"]);
  });

  it("com GPU não avalia", () => {
    expect(videoRule({ cpu: cpu({ integratedGraphics: null }), gpu: gpu() })).toEqual([]);
  });

  it("placa sem saída de vídeo é aviso", () => {
    expect(codes(videoRule({ cpu: cpu(), motherboard: board({ videoOutputs: [] }) }))).toEqual([
      "video.board-outputs",
    ]);
  });

  it("vídeo integrado informa limitação para jogos", () => {
    const r = videoRule({ cpu: cpu(), motherboard: board() });
    expect(codes(r)).toEqual(["video.igpu"]);
    expect(r[0]!.message).toContain("jogos");
  });
});

describe("PCIe da placa de vídeo", () => {
  it("GPU x8 PCIe 4 em CPU PCIe 3 é aviso", () => {
    const r = pcieRule({ cpu: cpu({ pcieGen: 3 }), gpu: gpu({ pcieLanes: 8 }) });
    expect(codes(r)).toEqual(["pcie.gpu-x8-gen3"]);
  });

  it("chipset B450 limita a PCIe 3 mesmo com CPU PCIe 4", () => {
    const r = pcieRule({
      cpu: cpu({ socket: "AM4", pcieGen: 4 }),
      motherboard: board({ socket: "AM4", chipset: "B450" }),
      gpu: gpu({ pcieLanes: 8 }),
    });
    expect(codes(r)).toEqual(["pcie.gpu-x8-gen3"]);
  });

  it("GPU x16 em PCIe 3 é só informativo; plataforma PCIe 4 não gera nada", () => {
    expect(codes(pcieRule({ cpu: cpu({ pcieGen: 3 }), gpu: gpu() }))).toEqual(["pcie.gpu-gen3"]);
    expect(pcieRule({ cpu: cpu(), motherboard: board(), gpu: gpu({ pcieLanes: 8 }) })).toEqual([]);
  });
});
