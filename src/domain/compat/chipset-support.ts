import type { Chipset, CpuGeneration } from "../parts";

/**
 * Suporte do chipset à geração da CPU.
 * - native: funciona de fábrica.
 * - bios-maybe: placas fabricadas antes do lançamento da CPU podem precisar de BIOS nova (estoque antigo).
 * - bios: precisa de BIOS atualizada.
 * - none: não suportado oficialmente.
 */
export type ChipsetSupport = "native" | "bios-maybe" | "bios" | "none";

type Matrix = Partial<Record<CpuGeneration, Partial<Record<Chipset, ChipsetSupport>>>>;

const all = (chipsets: Chipset[], s: ChipsetSupport) =>
  Object.fromEntries(chipsets.map((c) => [c, s])) as Partial<Record<Chipset, ChipsetSupport>>;

const AM5_600: Chipset[] = ["A620", "B650", "B650E", "X670", "X670E"];
const AM5_800: Chipset[] = ["B840", "B850", "X870", "X870E"];
const LGA1700_600: Chipset[] = ["H610", "B660", "H670", "Z690"];
const LGA1700_700: Chipset[] = ["B760", "H770", "Z790"];

const MATRIX: Matrix = {
  "ryzen-3000": {
    ...all(["A320", "B350", "X370", "B450", "X470"], "bios"),
    ...all(["B550", "X570"], "native"),
    A520: "native",
  },
  "ryzen-5000": {
    ...all(["A320", "B350", "X370", "B450", "X470"], "bios"),
    ...all(["A520", "B550", "X570"], "bios-maybe"),
  },
  "ryzen-7000": { ...all(AM5_600, "native"), ...all(AM5_800, "native") },
  "ryzen-8000g": { ...all(AM5_600, "bios-maybe"), ...all(AM5_800, "native") },
  "ryzen-9000": { ...all(AM5_600, "bios"), ...all(AM5_800, "native") },
  "intel-12": { ...all(LGA1700_600, "native"), ...all(LGA1700_700, "native") },
  "intel-13": { ...all(LGA1700_600, "bios"), ...all(LGA1700_700, "native") },
  "intel-14": { ...all(LGA1700_600, "bios"), ...all(LGA1700_700, "bios-maybe") },
  "core-ultra-200s": all(["H810", "B860", "Z890"], "native"),
};

export function chipsetSupport(chipset: Chipset, generation: CpuGeneration): ChipsetSupport {
  return MATRIX[generation]?.[chipset] ?? "none";
}

/** Chipsets em que o slot x16 da placa de vídeo é PCIe 3.0 (os demais são 4.0 ou mais). */
const PCIE3_GPU_CHIPSETS = new Set<Chipset>([
  "A320",
  "B350",
  "X370",
  "B450",
  "X470",
  "A520",
  "B840",
]);

/** Geração PCIe do slot da placa de vídeo, aproximada pelo chipset (3 ou 4+). */
export function boardGpuPcieGen(chipset: Chipset): number {
  return PCIE3_GPU_CHIPSETS.has(chipset) ? 3 : 4;
}
