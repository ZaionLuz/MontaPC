import type {
  BoardPart,
  BuildParts,
  CasePart,
  CoolerPart,
  CpuPart,
  GpuPart,
  PsuPart,
  RamPart,
  StoragePart,
} from "../types";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };

let n = 0;
const id = (prefix: string) => `${prefix}-${++n}`;

export function cpu(specs: DeepPartial<CpuPart["specs"]> = {}, model = "CPU Teste"): CpuPart {
  return {
    type: "CPU",
    brand: "AMD",
    model,
    slug: id("cpu"),
    specs: {
      socket: "AM5",
      generation: "ryzen-7000",
      cores: 6,
      threads: 12,
      baseClockGHz: 3.8,
      boostClockGHz: 5.1,
      tdpW: 65,
      maxPowerW: 88,
      integratedGraphics: "Radeon Graphics",
      memorySupport: [{ type: "DDR5", maxSpeedMTs: 5200 }],
      maxMemoryGB: 192,
      l3CacheMB: 32,
      pcieGen: 5,
      includesCooler: true,
      ...specs,
    } as CpuPart["specs"],
  };
}

export function board(
  specs: DeepPartial<BoardPart["specs"]> = {},
  model = "Placa Teste",
): BoardPart {
  return {
    type: "MOTHERBOARD",
    brand: "ASUS",
    model,
    slug: id("board"),
    specs: {
      socket: "AM5",
      chipset: "B650",
      formFactor: "ATX",
      memoryType: "DDR5",
      memorySlots: 4,
      maxMemoryGB: 192,
      maxMemorySpeedMTs: 6400,
      m2Slots: [
        {
          name: "M2_1",
          source: "CPU",
          interfaces: ["NVME"],
          pcieGen: 4,
          sizes: ["2280"],
          sataSharing: null,
        },
      ],
      sataPorts: 4,
      videoOutputs: ["HDMI"],
      pcieX16Slots: 1,
      wifi: false,
      biosFlashback: false,
      ...specs,
    } as BoardPart["specs"],
  };
}

export function ram(specs: DeepPartial<RamPart["specs"]> = {}, model = "RAM Teste"): RamPart {
  return {
    type: "RAM",
    brand: "Kingston",
    model,
    slug: id("ram"),
    specs: {
      type: "DDR5",
      modules: 2,
      moduleSizeGB: 16,
      speedMTs: 5200,
      casLatency: 40,
      profile: null,
      heightMm: 34,
      rgb: false,
      ...specs,
    } as RamPart["specs"],
  };
}

export function gpu(specs: DeepPartial<GpuPart["specs"]> = {}, model = "GPU Teste"): GpuPart {
  return {
    type: "GPU",
    brand: "MSI",
    model,
    slug: id("gpu"),
    specs: {
      chipBrand: "NVIDIA",
      chip: "GeForce RTX 4060",
      vramGB: 8,
      memoryType: "GDDR6",
      lengthMm: 250,
      slotWidth: 2,
      boardPowerW: 115,
      recommendedPsuW: 550,
      powerConnectors: { pcie6pin: 0, pcie8pin: 1, hpwr16pin: 0 },
      pcieGen: 4,
      pcieLanes: 16,
      ...specs,
    } as GpuPart["specs"],
  };
}

export function ssd(
  specs: DeepPartial<StoragePart["specs"]> = {},
  model = "SSD Teste",
): StoragePart {
  return {
    type: "STORAGE",
    brand: "Kingston",
    model,
    slug: id("ssd"),
    specs: {
      kind: "NVME",
      formFactor: "M.2-2280",
      pcieGen: 4,
      capacityGB: 1000,
      seqReadMBs: 6000,
      seqWriteMBs: 4000,
      dram: false,
      tbw: 600,
      ...specs,
    } as StoragePart["specs"],
  };
}

export function sataSsd(model = "SSD SATA Teste"): StoragePart {
  return ssd({ kind: "SATA_SSD", formFactor: "2.5", pcieGen: null, seqReadMBs: 550 }, model);
}

export function hdd(model = "HDD Teste"): StoragePart {
  return ssd({ kind: "HDD", formFactor: "3.5", pcieGen: null, seqReadMBs: 200, tbw: null }, model);
}

export function psu(specs: DeepPartial<PsuPart["specs"]> = {}, model = "Fonte Teste"): PsuPart {
  return {
    type: "PSU",
    brand: "Corsair",
    model,
    slug: id("psu"),
    specs: {
      wattage: 650,
      efficiency: "80 Plus Bronze",
      formFactor: "ATX",
      modular: "none",
      atxVersion: "2.x",
      connectors: { pcie8pin: 2, hpwr16pin: 0, sata: 6 },
      lengthMm: 140,
      ...specs,
    } as PsuPart["specs"],
  };
}

export function pcCase(
  specs: DeepPartial<CasePart["specs"]> = {},
  model = "Gabinete Teste",
): CasePart {
  return {
    type: "CASE",
    brand: "Corsair",
    model,
    slug: id("case"),
    specs: {
      size: "Mid Tower",
      supportedMotherboards: ["ATX", "Micro-ATX", "Mini-ITX"],
      maxGpuLengthMm: 360,
      maxCoolerHeightMm: 170,
      psuFormFactors: ["ATX"],
      maxPsuLengthMm: 200,
      expansionSlots: 7,
      radiators: [
        { position: "front", sizes: [120, 240, 280, 360] },
        { position: "top", sizes: [120, 240] },
      ],
      bays25: 2,
      bays35: 2,
      includedFans: 2,
      ...specs,
    } as CasePart["specs"],
  };
}

export function airCooler(
  specs: DeepPartial<CoolerPart["specs"]> = {},
  model = "Cooler Teste",
): CoolerPart {
  return {
    type: "COOLER",
    brand: "DeepCool",
    model,
    slug: id("cooler"),
    specs: {
      kind: "AIR",
      sockets: ["AM4", "AM5", "LGA1700", "LGA1851"],
      heightMm: 155,
      radiatorMm: null,
      tdpW: 220,
      fans: 1,
      rgb: false,
      ...specs,
    } as CoolerPart["specs"],
  };
}

export function aio(radiatorMm: 240 | 280 | 360, model = "AIO Teste"): CoolerPart {
  return airCooler({ kind: "AIO", heightMm: null, radiatorMm, tdpW: null, fans: 2 }, model);
}

export const codes = (issues: { code: string }[]) => issues.map((i) => i.code);
export const one = <T>(part: T, quantity = 1) => ({ part, quantity });

/** Build completa e compatível (AM5), usada como base. */
export function okBuild(): Required<BuildParts> {
  return {
    cpu: cpu(),
    motherboard: board(),
    gpu: gpu(),
    psu: psu(),
    case: pcCase(),
    cooler: airCooler(),
    ram: [one(ram())],
    storage: [one(ssd())],
  };
}
