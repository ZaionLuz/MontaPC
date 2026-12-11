import { boardGpuPcieGen } from "../chipset-support";
import { partName, type Rule } from "../types";

export const pcieRule: Rule = ({ cpu, motherboard: mb, gpu }) => {
  if (!gpu || (!cpu && !mb)) return [];
  const gens = [gpu.specs.pcieGen];
  if (cpu) gens.push(cpu.specs.pcieGen);
  if (mb) gens.push(boardGpuPcieGen(mb.specs.chipset));
  const effective = Math.min(...gens);
  if (effective > 3 || gpu.specs.pcieGen <= 3) return [];
  const parts = [gpu.slug, ...(cpu ? [cpu.slug] : []), ...(mb ? [mb.slug] : [])];
  return gpu.specs.pcieLanes <= 8
    ? [
        {
          code: "pcie.gpu-x8-gen3",
          severity: "warning",
          message: `A ${partName(gpu)} usa só ${gpu.specs.pcieLanes} linhas PCIe. Nesta plataforma PCIe 3.0 ela perde desempenho (em alguns jogos, 5% a 15%).`,
          hint: "Prefira processador e placa-mãe com PCIe 4.0, ou uma placa de vídeo x16.",
          parts,
        },
      ]
    : [
        {
          code: "pcie.gpu-gen3",
          severity: "info",
          message: `A placa de vídeo vai rodar em PCIe 3.0 nesta plataforma. Com 16 linhas a perda é pequena.`,
          parts,
        },
      ];
};
