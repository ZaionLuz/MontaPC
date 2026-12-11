import { z } from "../zod";
import {
  BOARD_FORM_FACTORS,
  CHIPSETS,
  CPU_GENERATIONS,
  M2_SIZES,
  MEMORY_TYPES,
  PSU_EFFICIENCY,
  PSU_FORM_FACTORS,
  RADIATOR_POSITIONS,
  RADIATOR_SIZES,
  SOCKETS,
  VIDEO_OUTPUTS,
  type PartType,
} from "./constants";

const posInt = z.int().positive();
const nonNegInt = z.int().nonnegative();
const mm = z.number().positive().max(1000);

const memoryType = z.enum(MEMORY_TYPES);
const socket = z.enum(SOCKETS);

/* ---------------- CPU ---------------- */
export const cpuSpecsSchema = z
  .object({
    socket,
    generation: z.enum(CPU_GENERATIONS),
    cores: posInt,
    threads: posInt,
    baseClockGHz: z.number().positive().max(10),
    boostClockGHz: z.number().positive().max(10),
    /** TDP nominal (W). */
    tdpW: posInt,
    /** Consumo máximo sustentado (PPT na AMD, PL2/MTP na Intel). */
    maxPowerW: posInt,
    /** Nome da GPU integrada; null = sem vídeo integrado (ex.: Intel "F", Ryzen 5500/5600). */
    integratedGraphics: z.string().min(1).nullable(),
    /** Velocidade oficial máxima por tipo de memória (MT/s). */
    memorySupport: z
      .array(z.object({ type: memoryType, maxSpeedMTs: posInt }))
      .min(1)
      .max(2),
    maxMemoryGB: posInt,
    l3CacheMB: posInt,
    pcieGen: z.int().min(3).max(5),
    includesCooler: z.boolean(),
  })
  .refine((s) => s.threads >= s.cores, { message: "threads deve ser >= cores", path: ["threads"] })
  .refine((s) => s.boostClockGHz >= s.baseClockGHz, {
    message: "boost deve ser >= base",
    path: ["boostClockGHz"],
  })
  .refine((s) => s.maxPowerW >= s.tdpW, {
    message: "maxPowerW deve ser >= tdpW",
    path: ["maxPowerW"],
  });

/* ---------------- Placa-mãe ---------------- */
export const m2SlotSchema = z
  .object({
    /** Nome como impresso na placa/manual, ex.: "M2_1". */
    name: z.string().min(1),
    source: z.enum(["CPU", "CHIPSET"]),
    /** Protocolos aceitos pelo slot. */
    interfaces: z.array(z.enum(["NVME", "SATA"])).min(1),
    /** Geração PCIe (null se o slot for só SATA). */
    pcieGen: z.int().min(3).max(5).nullable(),
    sizes: z.array(z.enum(M2_SIZES)).min(1),
    /** Portas SATA desativadas quando o slot está ocupado. */
    sataSharing: z
      .object({
        ports: z.array(posInt).min(1),
        /** "ANY": qualquer SSD no slot desativa; "SATA_MODE": só SSD M.2 SATA desativa. */
        when: z.enum(["ANY", "SATA_MODE"]),
      })
      .nullable(),
  })
  .refine((s) => (s.interfaces.includes("NVME") ? s.pcieGen !== null : true), {
    message: "slot NVMe precisa de pcieGen",
    path: ["pcieGen"],
  });

export const motherboardSpecsSchema = z.object({
  socket,
  chipset: z.enum(CHIPSETS),
  formFactor: z.enum(BOARD_FORM_FACTORS),
  memoryType,
  memorySlots: z.int().min(1).max(8),
  maxMemoryGB: posInt,
  /** Velocidade máxima anunciada (com OC/XMP/EXPO), em MT/s. */
  maxMemorySpeedMTs: posInt,
  m2Slots: z.array(m2SlotSchema),
  sataPorts: nonNegInt,
  /** Saídas de vídeo traseiras (vazio = sem saída de vídeo). */
  videoOutputs: z.array(z.enum(VIDEO_OUTPUTS)),
  pcieX16Slots: z.int().min(1),
  wifi: z.boolean(),
  /** Atualiza a BIOS sem CPU instalada (USB BIOS Flashback / Q-Flash Plus / Flash BIOS Button). */
  biosFlashback: z.boolean(),
});

/* ---------------- RAM ---------------- */
export const ramSpecsSchema = z.object({
  type: memoryType,
  modules: z.int().min(1).max(8),
  moduleSizeGB: posInt,
  speedMTs: posInt,
  casLatency: posInt,
  /** Perfil de overclock de fábrica. */
  profile: z.enum(["XMP", "EXPO", "XMP/EXPO"]).nullable(),
  heightMm: mm.nullable(),
  rgb: z.boolean(),
});

/* ---------------- GPU ---------------- */
export const gpuSpecsSchema = z.object({
  /** Fabricante do chip. */
  chipBrand: z.enum(["NVIDIA", "AMD", "Intel"]),
  /** Chip, ex.: "GeForce RTX 4060". */
  chip: z.string().min(1),
  vramGB: posInt,
  memoryType: z.string().min(1),
  lengthMm: mm,
  /** Largura em slots (ex.: 2, 2.5, 3). */
  slotWidth: z.number().min(1).max(5),
  /** Consumo típico da placa (TBP/TGP), W. */
  boardPowerW: posInt,
  /** Fonte recomendada pelo fabricante, W. */
  recommendedPsuW: posInt,
  powerConnectors: z.object({
    pcie6pin: nonNegInt,
    pcie8pin: nonNegInt,
    /** 12VHPWR / 12V-2x6 (16 pinos). */
    hpwr16pin: nonNegInt,
  }),
  pcieGen: z.int().min(3).max(5),
  pcieLanes: z.union([z.literal(4), z.literal(8), z.literal(16)]),
});

/* ---------------- Armazenamento ---------------- */
export const storageSpecsSchema = z
  .object({
    kind: z.enum(["NVME", "SATA_SSD", "HDD"]),
    formFactor: z.enum(["M.2-2230", "M.2-2242", "M.2-2280", "2.5", "3.5"]),
    /** Para NVMe: geração PCIe. */
    pcieGen: z.int().min(3).max(5).nullable(),
    capacityGB: posInt,
    seqReadMBs: posInt,
    seqWriteMBs: posInt,
    /** Tem cache DRAM (null = desconhecido / não se aplica). */
    dram: z.boolean().nullable(),
    tbw: posInt.nullable(),
  })
  .refine((s) => (s.kind === "NVME" ? s.pcieGen !== null : s.pcieGen === null), {
    message: "pcieGen é obrigatório só para NVMe",
    path: ["pcieGen"],
  })
  .refine((s) => (s.kind === "HDD" ? !s.formFactor.startsWith("M.2") : true), {
    message: "HDD não pode ser M.2",
    path: ["formFactor"],
  })
  .refine((s) => (s.kind === "NVME" ? s.formFactor.startsWith("M.2") : true), {
    message: "NVMe precisa ser M.2",
    path: ["formFactor"],
  });

/* ---------------- Fonte ---------------- */
export const psuSpecsSchema = z.object({
  wattage: posInt,
  efficiency: z.enum(PSU_EFFICIENCY),
  formFactor: z.enum(PSU_FORM_FACTORS),
  modular: z.enum(["full", "semi", "none"]),
  /** Padrão ATX (3.x tem conector 16 pinos nativo e suporta picos maiores). */
  atxVersion: z.enum(["2.x", "3.0", "3.1"]),
  connectors: z.object({
    /** Conectores PCIe 6+2 pinos. */
    pcie8pin: nonNegInt,
    hpwr16pin: nonNegInt,
    sata: nonNegInt,
  }),
  lengthMm: mm.nullable(),
});

/* ---------------- Gabinete ---------------- */
export const caseSpecsSchema = z.object({
  size: z.enum(["Full Tower", "Mid Tower", "Mini Tower", "SFF"]),
  supportedMotherboards: z.array(z.enum(BOARD_FORM_FACTORS)).min(1),
  maxGpuLengthMm: mm,
  maxCoolerHeightMm: mm,
  psuFormFactors: z.array(z.enum(PSU_FORM_FACTORS)).min(1),
  maxPsuLengthMm: mm.nullable(),
  expansionSlots: posInt,
  radiators: z.array(
    z.object({
      position: z.enum(RADIATOR_POSITIONS),
      sizes: z.array(z.union(RADIATOR_SIZES.map((n) => z.literal(n)))).min(1),
    }),
  ),
  bays25: nonNegInt,
  bays35: nonNegInt,
  includedFans: nonNegInt,
});

/* ---------------- Cooler ---------------- */
export const coolerSpecsSchema = z
  .object({
    kind: z.enum(["AIR", "AIO"]),
    sockets: z.array(socket).min(1),
    /** Altura do cooler a ar (mm). */
    heightMm: mm.nullable(),
    /** Tamanho do radiador do AIO (mm). */
    radiatorMm: z.union(RADIATOR_SIZES.map((n) => z.literal(n))).nullable(),
    /** Capacidade térmica informada pelo fabricante (W). Null se não divulgada. */
    tdpW: posInt.nullable(),
    fans: posInt,
    rgb: z.boolean(),
  })
  .refine((s) => (s.kind === "AIR" ? s.heightMm !== null && s.radiatorMm === null : true), {
    message: "cooler a ar precisa de heightMm e não tem radiador",
    path: ["heightMm"],
  })
  .refine((s) => (s.kind === "AIO" ? s.radiatorMm !== null : true), {
    message: "AIO precisa de radiatorMm",
    path: ["radiatorMm"],
  });

/* ---------------- Notebook ---------------- */
export const notebookSpecsSchema = z.object({
  cpu: z.string().min(1),
  gpu: z.string().min(1),
  /** GPU dedicada? */
  dedicatedGpu: z.boolean(),
  ramGB: posInt,
  ramType: z.string().min(1),
  ramUpgradeable: z.boolean(),
  maxRamGB: posInt.nullable(),
  storageGB: posInt,
  freeM2Slots: nonNegInt,
  screen: z.object({
    sizeIn: z.number().positive().max(20),
    resolution: z.string().regex(/^\d+x\d+$/),
    refreshHz: posInt,
    panel: z.string().min(1),
  }),
  weightKg: z.number().positive().max(10),
  batteryWh: z.number().positive().nullable(),
  os: z.string().min(1),
});

export const SPECS_SCHEMA_BY_TYPE = {
  CPU: cpuSpecsSchema,
  MOTHERBOARD: motherboardSpecsSchema,
  RAM: ramSpecsSchema,
  GPU: gpuSpecsSchema,
  STORAGE: storageSpecsSchema,
  PSU: psuSpecsSchema,
  CASE: caseSpecsSchema,
  COOLER: coolerSpecsSchema,
  NOTEBOOK: notebookSpecsSchema,
} as const satisfies Record<PartType, z.ZodType>;

export type CpuSpecs = z.infer<typeof cpuSpecsSchema>;
export type M2Slot = z.infer<typeof m2SlotSchema>;
export type MotherboardSpecs = z.infer<typeof motherboardSpecsSchema>;
export type RamSpecs = z.infer<typeof ramSpecsSchema>;
export type GpuSpecs = z.infer<typeof gpuSpecsSchema>;
export type StorageSpecs = z.infer<typeof storageSpecsSchema>;
export type PsuSpecs = z.infer<typeof psuSpecsSchema>;
export type CaseSpecs = z.infer<typeof caseSpecsSchema>;
export type CoolerSpecs = z.infer<typeof coolerSpecsSchema>;
export type NotebookSpecs = z.infer<typeof notebookSpecsSchema>;

export type SpecsByType = {
  CPU: CpuSpecs;
  MOTHERBOARD: MotherboardSpecs;
  RAM: RamSpecs;
  GPU: GpuSpecs;
  STORAGE: StorageSpecs;
  PSU: PsuSpecs;
  CASE: CaseSpecs;
  COOLER: CoolerSpecs;
  NOTEBOOK: NotebookSpecs;
};
