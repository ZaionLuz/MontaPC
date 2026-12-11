/** Transforma as specs em linhas legíveis para a página da peça. */
const LABELS: Record<string, string> = {
  socket: "Soquete",
  cores: "Núcleos",
  threads: "Threads",
  baseClockGHz: "Clock base (GHz)",
  boostClockGHz: "Clock turbo (GHz)",
  tdpW: "TDP (W)",
  maxPowerW: "Consumo máximo (W)",
  integratedGpu: "Vídeo integrado",
  memorySupport: "Memória suportada",
  l3CacheMB: "Cache L3 (MB)",
  includesCooler: "Cooler na caixa",
  maxSpeedMTs: "até (MT/s)",
  memoryTypes: "Memória suportada",
  maxMemorySpeedMTs: "Memória até (MT/s)",
  maxMemoryGB: "Memória máxima (GB)",
  boxCooler: "Cooler na caixa",
  generation: "Geração",
  pcieGen: "PCIe",
  chipset: "Chipset",
  formFactor: "Formato",
  memoryType: "Tipo de memória",
  memorySlots: "Slots de memória",
  m2Slots: "Slots M.2",
  sataPorts: "Portas SATA",
  wifi: "Wi-Fi",
  biosFlashback: "BIOS Flashback",
  videoOutputs: "Saídas de vídeo",
  type: "Tipo",
  capacityGB: "Capacidade (GB)",
  modules: "Módulos",
  moduleSizeGB: "Por módulo (GB)",
  speedMTs: "Velocidade (MT/s)",
  casLatency: "Latência (CL)",
  profile: "Perfil",
  heightMm: "Altura (mm)",
  chip: "Chip",
  chipBrand: "Fabricante do chip",
  vramGB: "VRAM (GB)",
  boardPowerW: "Consumo (W)",
  recommendedPsuW: "Fonte recomendada (W)",
  lengthMm: "Comprimento (mm)",
  slotWidth: "Espessura (slots)",
  powerConnectors: "Conectores de energia",
  pcieLanes: "Linhas PCIe",
  interface: "Interface",
  readMBps: "Leitura (MB/s)",
  writeMBps: "Escrita (MB/s)",
  wattage: "Potência (W)",
  efficiency: "Certificação",
  modular: "Modular",
  atxVersion: "Padrão ATX",
  connectors: "Conectores",
  supportedMotherboards: "Placas-mãe aceitas",
  maxGpuLengthMm: "GPU até (mm)",
  maxCoolerHeightMm: "Cooler até (mm)",
  maxPsuLengthMm: "Fonte até (mm)",
  psuFormFactors: "Formato de fonte",
  radiators: "Radiadores",
  includedFans: "Ventoinhas inclusas",
  expansionSlots: "Slots de expansão",
  kind: "Tipo",
  sockets: "Soquetes",
  radiatorMm: "Radiador (mm)",
  fans: "Ventoinhas",
  rgb: "RGB",
  cpu: "Processador",
  gpu: "Placa de vídeo",
  dedicatedGpu: "GPU dedicada",
  ramGB: "RAM (GB)",
  ramType: "Tipo de RAM",
  ramUpgradeable: "RAM expansível",
  maxRamGB: "RAM máxima (GB)",
  storageGB: "Armazenamento (GB)",
  freeM2Slots: "Slots M.2 livres",
  screen: "Tela",
  weightKg: "Peso (kg)",
  batteryWh: "Bateria (Wh)",
  os: "Sistema",
};

const humanize = (k: string) =>
  LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

function format(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean") return v ? "Sim" : "Não";
  if (typeof v === "number") return v.toLocaleString("pt-BR");
  if (typeof v === "string") return v;
  if (Array.isArray(v)) {
    if (v.length === 0) return "Nenhum";
    if (v.every((x) => typeof x !== "object")) return v.map((x) => format(x)).join(", ");
    if (v.length <= 3) return v.map((x) => format(x)).join(" | ");
    return `${v.length}`;
  }
  if (typeof v === "object") {
    const parts = Object.entries(v as Record<string, unknown>)
      .map(([k, x]) => {
        const f = format(x);
        return f === null || f === "0" ? null : `${humanize(k)}: ${f}`;
      })
      .filter(Boolean);
    return parts.length ? parts.join("; ") : null;
  }
  return String(v);
}

export function specRows(specs: Record<string, unknown>): { label: string; value: string }[] {
  return Object.entries(specs).flatMap(([k, v]) => {
    const value = format(v);
    return value === null ? [] : [{ label: humanize(k), value }];
  });
}
