/** Constantes do domínio de peças. Sem dependência de React ou banco. */

export const PART_TYPES = [
  "CPU",
  "MOTHERBOARD",
  "RAM",
  "GPU",
  "STORAGE",
  "PSU",
  "CASE",
  "COOLER",
  "NOTEBOOK",
] as const;
export type PartType = (typeof PART_TYPES)[number];

export const PART_TYPE_LABEL: Record<PartType, string> = {
  CPU: "Processador",
  MOTHERBOARD: "Placa-mãe",
  RAM: "Memória RAM",
  GPU: "Placa de vídeo",
  STORAGE: "Armazenamento",
  PSU: "Fonte",
  CASE: "Gabinete",
  COOLER: "Cooler",
  NOTEBOOK: "Notebook",
};

export const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"] as const;
export type Socket = (typeof SOCKETS)[number];

/** Chipsets por soquete. */
export const CHIPSETS_BY_SOCKET = {
  AM4: ["A320", "B350", "X370", "B450", "X470", "A520", "B550", "X570"],
  AM5: ["A620", "B650", "B650E", "X670", "X670E", "B840", "B850", "X870", "X870E"],
  LGA1700: ["H610", "B660", "H670", "Z690", "B760", "H770", "Z790"],
  LGA1851: ["H810", "B860", "Z890"],
} as const satisfies Record<Socket, readonly string[]>;

export const CHIPSETS = Object.values(CHIPSETS_BY_SOCKET).flat() as unknown as readonly [
  Chipset,
  ...Chipset[],
];
export type Chipset = (typeof CHIPSETS_BY_SOCKET)[Socket][number];

/** Geração da CPU — usada na matriz chipset x geração (suporte nativo ou via BIOS). */
export const CPU_GENERATIONS = [
  "ryzen-3000",
  "ryzen-5000",
  "ryzen-7000",
  "ryzen-8000g",
  "ryzen-9000",
  "intel-12",
  "intel-13",
  "intel-14",
  "core-ultra-200s",
] as const;
export type CpuGeneration = (typeof CPU_GENERATIONS)[number];

export const MEMORY_TYPES = ["DDR4", "DDR5"] as const;
export type MemoryType = (typeof MEMORY_TYPES)[number];

/** Do maior para o menor. */
export const BOARD_FORM_FACTORS = ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"] as const;
export type BoardFormFactor = (typeof BOARD_FORM_FACTORS)[number];

export const M2_SIZES = ["2230", "2242", "2260", "2280", "22110"] as const;
export type M2Size = (typeof M2_SIZES)[number];

export const VIDEO_OUTPUTS = ["HDMI", "DisplayPort", "DVI", "VGA", "USB-C"] as const;
export type VideoOutput = (typeof VIDEO_OUTPUTS)[number];

export const RADIATOR_POSITIONS = ["front", "top", "rear", "side", "bottom"] as const;
export type RadiatorPosition = (typeof RADIATOR_POSITIONS)[number];

export const RADIATOR_SIZES = [120, 140, 240, 280, 360, 420] as const;
export type RadiatorSize = (typeof RADIATOR_SIZES)[number];

export const PSU_FORM_FACTORS = ["ATX", "SFX", "SFX-L"] as const;
export type PsuFormFactor = (typeof PSU_FORM_FACTORS)[number];

export const PSU_EFFICIENCY = [
  "none",
  "80 Plus White",
  "80 Plus Bronze",
  "80 Plus Silver",
  "80 Plus Gold",
  "80 Plus Platinum",
  "80 Plus Titanium",
] as const;
export type PsuEfficiency = (typeof PSU_EFFICIENCY)[number];
