import type { CpuSpecs, GpuSpecs } from "../parts";

/**
 * Índices de desempenho RELATIVOS e aproximados (média de reviews públicos), só para ordenar
 * sugestões. GPU: rasterização em 1080p, RTX 4060 = 100.
 */
const GPU: Record<string, number> = {
  "Radeon RX 6600": 82,
  "GeForce RTX 3060": 85,
  "Radeon RX 7600": 95,
  "GeForce RTX 4060": 100,
  "Arc B580": 105,
  "GeForce RTX 5060": 118,
  "GeForce RTX 4060 Ti": 120,
  "Radeon RX 9060 XT": 135,
  "GeForce RTX 5060 Ti": 138,
  "GeForce RTX 4070": 150,
  "GeForce RTX 4070 SUPER": 175,
  "GeForce RTX 5070": 180,
  "Radeon RX 9070": 205,
  "Radeon RX 9070 XT": 225,
  "GeForce RTX 5070 Ti": 230,
  "GeForce RTX 5080": 270,
};

/** CPU: jogos (1080p, GPU forte) e multitarefa/edição. Ryzen 5 7600 = 100 nos dois. */
const CPU: Record<string, { game: number; multi: number }> = {
  "Ryzen 5 5500": { game: 70, multi: 75 },
  "Ryzen 5 5600": { game: 80, multi: 80 },
  "Ryzen 5 5600GT": { game: 72, multi: 78 },
  "Ryzen 7 5700X": { game: 84, multi: 105 },
  "Ryzen 7 5700X3D": { game: 100, multi: 98 },
  "Ryzen 5 7600": { game: 100, multi: 100 },
  "Ryzen 5 8600G": { game: 90, multi: 96 },
  "Ryzen 7 7800X3D": { game: 135, multi: 125 },
  "Ryzen 5 9600X": { game: 110, multi: 112 },
  "Ryzen 7 9700X": { game: 112, multi: 140 },
  "Ryzen 7 9800X3D": { game: 150, multi: 145 },
  "Core i3-12100F": { game: 72, multi: 60 },
  "Core i5-12400F": { game: 85, multi: 85 },
  "Core i5-12400": { game: 85, multi: 85 },
  "Core i5-13400F": { game: 88, multi: 110 },
  "Core i5-14400F": { game: 90, multi: 115 },
  "Core i5-14600KF": { game: 110, multi: 160 },
  "Core i7-14700KF": { game: 118, multi: 210 },
  "Core Ultra 5 225F": { game: 92, multi: 120 },
  "Core Ultra 5 245K": { game: 105, multi: 165 },
  "Core Ultra 7 265K": { game: 115, multi: 220 },
};

export function gpuScore(g: Pick<GpuSpecs, "chip" | "vramGB" | "boardPowerW">): number {
  return GPU[g.chip] ?? Math.round(g.boardPowerW * 0.7 + g.vramGB * 2);
}

/** Vídeo integrado, na mesma escala da GPU (só para estudo/escritório). */
export function igpuScore(cpu: Pick<CpuSpecs, "integratedGraphics">): number {
  const name = cpu.integratedGraphics ?? "";
  if (!name) return 0;
  if (/760M|780M/.test(name)) return 30;
  if (/7 CUs|Vega/.test(name)) return 18;
  return 10;
}

export function cpuScore(
  model: string,
  s: Pick<CpuSpecs, "cores" | "threads" | "boostClockGHz">,
): { game: number; multi: number } {
  const known = CPU[model];
  if (known) return known;
  return { game: Math.round(s.boostClockGHz * 19), multi: Math.round(s.threads * 6 + s.cores * 2) };
}
