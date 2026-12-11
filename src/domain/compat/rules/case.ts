import { partName, type Issue, type Rule } from "../types";

const POSITION_LABEL = {
  front: "na frente",
  top: "no topo",
  rear: "na traseira",
  side: "na lateral",
  bottom: "embaixo",
} as const;

/** Espessura típica de radiador + ventoinhas na frente (mm), que come espaço da placa de vídeo. */
export const FRONT_RADIATOR_DEPTH_MM = 55;

export const caseRule: Rule = ({ case: c, motherboard: mb, gpu, cooler, psu }) => {
  if (!c) return [];
  const issues: Issue[] = [];
  const cs = c.specs;

  if (mb && !cs.supportedMotherboards.includes(mb.specs.formFactor)) {
    issues.push({
      code: "case.board",
      severity: "error",
      message: `A placa-mãe ${partName(mb)} é ${mb.specs.formFactor}, mas o gabinete ${partName(c)} só aceita ${cs.supportedMotherboards.join(", ")}.`,
      hint: "Escolha um gabinete maior ou uma placa menor.",
      parts: [mb.slug, c.slug],
    });
  }

  let radiatorOnlyFront = false;
  if (cooler?.specs.kind === "AIO" && cooler.specs.radiatorMm) {
    const size = cooler.specs.radiatorMm;
    const positions = cs.radiators
      .filter((r) => (r.sizes as number[]).includes(size))
      .map((r) => r.position);
    if (positions.length === 0) {
      issues.push({
        code: "case.radiator",
        severity: "error",
        message: `O gabinete ${partName(c)} não tem lugar para radiador de ${size} mm.`,
        hint: "Escolha um water cooler menor ou outro gabinete.",
        parts: [cooler.slug, c.slug],
      });
    } else {
      radiatorOnlyFront = positions.every((p) => p === "front");
      issues.push({
        code: "case.radiator-ok",
        severity: "info",
        message: `O radiador de ${size} mm cabe ${positions.map((p) => POSITION_LABEL[p]).join(" ou ")}.`,
        parts: [cooler.slug, c.slug],
      });
    }
  }

  if (gpu) {
    const max = cs.maxGpuLengthMm;
    const len = gpu.specs.lengthMm;
    const parts = [gpu.slug, c.slug];
    if (len > max) {
      issues.push({
        code: "case.gpu-length",
        severity: "error",
        message: `A placa de vídeo ${partName(gpu)} tem ${len} mm e o gabinete ${partName(c)} aceita até ${max} mm.`,
        hint: "Escolha um gabinete maior ou uma placa de vídeo mais curta.",
        parts,
      });
    } else if (radiatorOnlyFront && cooler && len > max - FRONT_RADIATOR_DEPTH_MM) {
      issues.push({
        code: "case.gpu-radiator",
        severity: "warning",
        message: `O radiador do water cooler só cabe na frente e ocupa cerca de ${FRONT_RADIATOR_DEPTH_MM} mm: a placa de vídeo de ${len} mm pode não caber junto.`,
        hint: "Confira o espaço com radiador frontal no manual do gabinete.",
        parts: [...parts, cooler.slug],
      });
    } else if (max - len < 15) {
      issues.push({
        code: "case.gpu-tight",
        severity: "info",
        message: `A placa de vídeo cabe, mas fica justa: sobram ${Math.round(max - len)} mm.`,
        parts,
      });
    }
    const slotsNeeded = Math.ceil(gpu.specs.slotWidth);
    if (slotsNeeded > cs.expansionSlots) {
      issues.push({
        code: "case.gpu-slots",
        severity: "error",
        message: `A placa de vídeo ocupa ${slotsNeeded} slots e o gabinete tem só ${cs.expansionSlots} slots de expansão.`,
        parts,
      });
    }
  }

  if (cooler?.specs.kind === "AIR" && cooler.specs.heightMm) {
    const h = cooler.specs.heightMm;
    const max = cs.maxCoolerHeightMm;
    if (h > max) {
      issues.push({
        code: "case.cooler-height",
        severity: "error",
        message: `O cooler ${partName(cooler)} tem ${h} mm de altura e o gabinete aceita até ${max} mm. A tampa não fecha.`,
        hint: "Escolha um cooler mais baixo ou um gabinete mais largo.",
        parts: [cooler.slug, c.slug],
      });
    } else if (max - h < 5) {
      issues.push({
        code: "case.cooler-tight",
        severity: "info",
        message: `O cooler cabe, mas fica justo: sobram ${Math.round(max - h)} mm até a tampa.`,
        parts: [cooler.slug, c.slug],
      });
    }
  }

  if (psu) {
    const ff = psu.specs.formFactor;
    if (!cs.psuFormFactors.includes(ff)) {
      const sfxInAtx = ff !== "ATX" && cs.psuFormFactors.includes("ATX");
      issues.push(
        sfxInAtx
          ? {
              code: "case.psu-adapter",
              severity: "warning",
              message: `A fonte ${partName(psu)} é ${ff}; para instalar neste gabinete ATX é preciso um suporte adaptador ${ff}→ATX (geralmente vendido à parte).`,
              parts: [psu.slug, c.slug],
            }
          : {
              code: "case.psu-form",
              severity: "error",
              message: `A fonte ${partName(psu)} é ${ff}, mas o gabinete ${partName(c)} só aceita ${cs.psuFormFactors.join(" ou ")}.`,
              hint: `Escolha uma fonte ${cs.psuFormFactors.join(" ou ")}.`,
              parts: [psu.slug, c.slug],
            },
      );
    } else if (psu.specs.lengthMm && cs.maxPsuLengthMm && psu.specs.lengthMm > cs.maxPsuLengthMm) {
      issues.push({
        code: "case.psu-length",
        severity: "warning",
        message: `A fonte tem ${psu.specs.lengthMm} mm e o gabinete aceita até ${cs.maxPsuLengthMm} mm.`,
        parts: [psu.slug, c.slug],
      });
    }
  }
  return issues;
};
