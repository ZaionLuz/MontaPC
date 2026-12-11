import { expandDrives, isM2 } from "../m2-assignment";
import { estimatePower } from "../power";
import { partName, type Issue, type Rule } from "../types";

/** Quantos cabos 8 pinos o adaptador 16 pinos da placa de vídeo usa. */
export const adapterPlugs = (boardPowerW: number) =>
  Math.min(4, Math.max(2, Math.ceil(boardPowerW / 150)));

export const powerRule: Rule = (build) => {
  const { psu, gpu } = build;
  if (!psu) return [];
  const issues: Issue[] = [];
  const w = psu.specs.wattage;
  const { loadW, recommendedPsuW } = estimatePower(build);
  const powerParts = [psu.slug, ...(build.cpu ? [build.cpu.slug] : []), ...(gpu ? [gpu.slug] : [])];

  if (build.cpu || gpu) {
    if (w < loadW) {
      issues.push({
        code: "power.insufficient",
        severity: "error",
        message: `A fonte de ${w} W não aguenta este PC: o consumo estimado chega a ${loadW} W.`,
        hint: `Escolha uma fonte de pelo menos ${recommendedPsuW} W.`,
        parts: powerParts,
      });
    } else if (w < loadW * 1.2) {
      issues.push({
        code: "power.low-headroom",
        severity: "warning",
        message: `A fonte de ${w} W fica no limite (consumo estimado de ${loadW} W). Picos da placa de vídeo podem desligar o PC.`,
        hint: `O recomendado é ${recommendedPsuW} W.`,
        parts: powerParts,
      });
    } else if (w < recommendedPsuW) {
      issues.push({
        code: "power.below-recommended",
        severity: "info",
        message: `A fonte de ${w} W dá conta (consumo estimado de ${loadW} W), mas sobra pouco para upgrades. O recomendado é ${recommendedPsuW} W.`,
        parts: powerParts,
      });
    }
    if (gpu && w >= loadW * 1.2 && w < gpu.specs.recommendedPsuW) {
      issues.push({
        code: "power.gpu-vendor",
        severity: "info",
        message: `O fabricante da ${partName(gpu)} recomenda fonte de ${gpu.specs.recommendedPsuW} W (estimativa conservadora para o PC inteiro).`,
        parts: [psu.slug, gpu.slug],
      });
    }
  }

  if (psu.specs.efficiency === "none") {
    issues.push({
      code: "power.no-certification",
      severity: "warning",
      message: `A fonte ${partName(psu)} não tem certificação 80 Plus. Fontes sem selo costumam entregar menos do que anunciam.`,
      hint: "Prefira uma fonte 80 Plus Bronze ou melhor.",
      parts: [psu.slug],
    });
  }

  if (gpu) {
    const c = gpu.specs.powerConnectors;
    const have8 = psu.specs.connectors.pcie8pin;
    const need8 = c.pcie8pin + c.pcie6pin;
    if (need8 > have8) {
      issues.push({
        code: "power.pcie-connectors",
        severity: "error",
        message: `A placa de vídeo precisa de ${need8} cabo(s) PCIe 8 pinos e a fonte tem ${have8}.`,
        hint: "Escolha uma fonte com mais cabos PCIe.",
        parts: [psu.slug, gpu.slug],
      });
    }
    if (c.hpwr16pin > 0 && psu.specs.connectors.hpwr16pin < c.hpwr16pin) {
      const plugs = adapterPlugs(gpu.specs.boardPowerW) * c.hpwr16pin;
      issues.push(
        have8 >= plugs
          ? {
              code: "power.16pin-adapter",
              severity: "warning",
              message: `A placa de vídeo usa conector 12V-2x6 (16 pinos) e a fonte não tem esse cabo. Funciona com o adaptador que vem com a placa, usando ${plugs} cabos PCIe 8 pinos.`,
              hint: "Encaixe o adaptador até o fim e sem dobrar perto do conector. Uma fonte ATX 3.x com cabo nativo é mais segura.",
              parts: [psu.slug, gpu.slug],
            }
          : {
              code: "power.16pin-missing",
              severity: "error",
              message: `A placa de vídeo usa conector 12V-2x6 (16 pinos). A fonte não tem esse cabo nem os ${plugs} cabos PCIe 8 pinos que o adaptador exige.`,
              hint: "Escolha uma fonte ATX 3.x com cabo 12V-2x6.",
              parts: [psu.slug, gpu.slug],
            },
      );
    }
    if (gpu.specs.boardPowerW >= 250 && psu.specs.atxVersion === "2.x") {
      issues.push({
        code: "power.atx3",
        severity: "info",
        message:
          "Para placas de vídeo acima de 250 W, fontes ATX 3.x lidam melhor com os picos de consumo.",
        parts: [psu.slug, gpu.slug],
      });
    }
  }

  const sataDevices = expandDrives(build.storage).filter((d) => !isM2(d.part)).length;
  if (sataDevices > psu.specs.connectors.sata) {
    issues.push({
      code: "power.sata",
      severity: "warning",
      message: `São ${sataDevices} discos SATA e a fonte tem ${psu.specs.connectors.sata} conectores de energia SATA.`,
      parts: [psu.slug],
    });
  }
  return issues;
};
