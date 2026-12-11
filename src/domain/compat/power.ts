import { expandDrives } from "./m2-assignment";
import type { BuildParts } from "./types";

export type PowerEstimate = {
  /** Consumo máximo estimado em carga (W). */
  loadW: number;
  /** Fonte recomendada, com folga (W, múltiplo de 50). */
  recommendedPsuW: number;
  breakdown: { label: string; watts: number }[];
};

/** Folga sobre o consumo máximo: cobre picos rápidos da GPU, envelhecimento e eficiência. */
export const PSU_HEADROOM = 1.4;
const roundUp50 = (w: number) => Math.ceil(w / 50) * 50;

export function estimatePower(b: BuildParts): PowerEstimate {
  const breakdown: { label: string; watts: number }[] = [];
  const add = (label: string, watts: number) => watts > 0 && breakdown.push({ label, watts });

  if (b.cpu) add("Processador (máx.)", b.cpu.specs.maxPowerW);
  if (b.gpu) add("Placa de vídeo", b.gpu.specs.boardPowerW);
  const hasAny = Object.values(b).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));
  if (!hasAny) return { loadW: 0, recommendedPsuW: 0, breakdown };

  add("Placa-mãe", 50);
  const ramW = (b.ram ?? []).reduce(
    (s, r) => s + r.part.specs.modules * r.quantity * (r.part.specs.type === "DDR5" ? 6 : 4),
    0,
  );
  add("Memória", ramW);
  const storageW = expandDrives(b.storage).reduce(
    (s, d) => s + (d.part.specs.kind === "NVME" ? 7 : d.part.specs.kind === "HDD" ? 9 : 4),
    0,
  );
  add("Armazenamento", storageW);
  const coolingW =
    (b.case?.specs.includedFans ?? 0) * 3 +
    (b.cooler ? (b.cooler.specs.kind === "AIO" ? 15 : b.cooler.specs.fans * 2) : 0);
  add("Ventoinhas e cooler", coolingW);
  add("USB e periféricos", 15);

  const loadW = breakdown.reduce((s, x) => s + x.watts, 0);
  return { loadW, recommendedPsuW: Math.max(400, roundUp50(loadW * PSU_HEADROOM)), breakdown };
}
