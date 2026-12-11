import type { CatalogPart } from "./part";

const n = (v: number) => v.toLocaleString("pt-BR");
const gb = (v: number) => (v >= 1000 ? `${n(v / 1000)} TB` : `${n(v)} GB`);

/** Specs principais em linguagem curta, para listas e cartões. */
export function specSummary(p: CatalogPart): string[] {
  switch (p.type) {
    case "CPU": {
      const s = p.specs;
      return [
        s.socket,
        `${s.cores} núcleos / ${s.threads} threads`,
        `até ${n(s.boostClockGHz)} GHz`,
        s.integratedGraphics ? "com vídeo integrado" : "sem vídeo integrado",
        s.includesCooler ? "cooler na caixa" : "sem cooler",
      ];
    }
    case "MOTHERBOARD": {
      const s = p.specs;
      return [
        `${s.socket} ${s.chipset}`,
        s.formFactor,
        `${s.memoryType} (${s.memorySlots} slots)`,
        `${s.m2Slots.length} M.2`,
        ...(s.wifi ? ["Wi-Fi"] : []),
      ];
    }
    case "RAM": {
      const s = p.specs;
      const total = s.modules * s.moduleSizeGB;
      return [
        `${total} GB (${s.modules}x${s.moduleSizeGB})`,
        s.type,
        `${n(s.speedMTs)} MT/s`,
        `CL${s.casLatency}`,
      ];
    }
    case "GPU": {
      const s = p.specs;
      return [
        s.chip,
        `${s.vramGB} GB ${s.memoryType}`,
        `${s.boardPowerW} W`,
        `${n(s.lengthMm)} mm`,
      ];
    }
    case "STORAGE": {
      const s = p.specs;
      const kind =
        s.kind === "NVME" ? `NVMe PCIe ${s.pcieGen}.0` : s.kind === "HDD" ? "HD" : "SSD SATA";
      return [gb(s.capacityGB), kind, `${n(s.seqReadMBs)} MB/s`];
    }
    case "PSU": {
      const s = p.specs;
      return [
        `${s.wattage} W`,
        s.efficiency.replace("80 Plus ", ""),
        s.formFactor,
        ...(s.atxVersion !== "2.x" ? [`ATX ${s.atxVersion}`] : []),
        s.modular === "full" ? "modular" : s.modular === "semi" ? "semi-modular" : "não modular",
      ];
    }
    case "CASE": {
      const s = p.specs;
      return [s.size, `GPU até ${s.maxGpuLengthMm} mm`, `cooler até ${s.maxCoolerHeightMm} mm`];
    }
    case "COOLER": {
      const s = p.specs;
      return s.kind === "AIO"
        ? [`Water cooler ${s.radiatorMm} mm`, ...(s.tdpW ? [`${s.tdpW} W`] : [])]
        : [`Cooler a ar ${s.heightMm} mm`, ...(s.tdpW ? [`${s.tdpW} W`] : [])];
    }
    case "NOTEBOOK": {
      const s = p.specs;
      return [s.cpu, s.gpu, `${s.ramGB} GB`, `${s.screen.sizeIn}"`];
    }
  }
}
