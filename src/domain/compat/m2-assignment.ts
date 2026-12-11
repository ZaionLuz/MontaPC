import type { M2Slot } from "../parts";
import type { BuildParts, StoragePart } from "./types";

export type DriveUnit = { part: StoragePart; index: number };
export type M2Placement = { drive: DriveUnit; slot: M2Slot; effectiveGen: number | null };
export type M2Assignment = {
  placements: M2Placement[];
  unplaced: DriveUnit[];
  /** Portas SATA desativadas pelos slots ocupados. */
  disabledSataPorts: number[];
};

export const isM2 = (d: StoragePart) => d.specs.formFactor.startsWith("M.2");
const protocol = (d: StoragePart) => (d.specs.kind === "NVME" ? "NVME" : "SATA");
const size = (d: StoragePart) => d.specs.formFactor.slice("M.2-".length) as M2Slot["sizes"][number];

export function slotAccepts(slot: M2Slot, d: StoragePart): boolean {
  return slot.interfaces.includes(protocol(d)) && slot.sizes.includes(size(d));
}

export function expandDrives(storage: BuildParts["storage"] = []): DriveUnit[] {
  return storage.flatMap((s) =>
    Array.from({ length: Math.max(0, s.quantity) }, (_, index) => ({ part: s.part, index })),
  );
}

function effectiveGen(slot: M2Slot, cpuPcieGen?: number): number | null {
  if (slot.pcieGen === null) return null;
  return slot.source === "CPU" && cpuPcieGen ? Math.min(slot.pcieGen, cpuPcieGen) : slot.pcieGen;
}

function disabledPorts(placements: M2Placement[]): number[] {
  const ports = new Set<number>();
  for (const p of placements) {
    const sh = p.slot.sataSharing;
    if (sh && (sh.when === "ANY" || protocol(p.drive.part) === "SATA"))
      sh.ports.forEach((x) => ports.add(x));
  }
  return [...ports].sort((a, b) => a - b);
}

/**
 * Distribui os SSDs M.2 nos slots da placa escolhendo a melhor combinação:
 * 1) encaixar o máximo de SSDs; 2) não faltar porta SATA; 3) desativar menos portas SATA;
 * 4) perder menos velocidade PCIe.
 */
export function assignM2(build: BuildParts): M2Assignment | null {
  const mb = build.motherboard;
  if (!mb) return null;
  const all = expandDrives(build.storage);
  const m2 = all.filter((d) => isM2(d.part));
  const sataDrives = all.length - m2.length;
  const slots = mb.specs.m2Slots;
  const cpuGen = build.cpu?.specs.pcieGen;

  let best: { placements: M2Placement[]; score: number[] } | null = null;
  const score = (placements: M2Placement[]) => {
    const disabled = disabledPorts(placements);
    const sataOverflow = Math.max(0, sataDrives - (mb.specs.sataPorts - disabled.length));
    const speedLoss = placements.reduce(
      (s, p) => s + Math.max(0, (p.drive.part.specs.pcieGen ?? 0) - (p.effectiveGen ?? 0)),
      0,
    );
    return [m2.length - placements.length, sataOverflow, disabled.length, speedLoss];
  };
  const better = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!;
    return false;
  };

  const used = new Set<number>();
  const current: M2Placement[] = [];
  const walk = (i: number) => {
    if (i === m2.length) {
      const s = score(current);
      if (!best || better(s, best.score)) best = { placements: [...current], score: s };
      return;
    }
    const drive = m2[i]!;
    slots.forEach((slot, si) => {
      if (used.has(si) || !slotAccepts(slot, drive.part)) return;
      used.add(si);
      current.push({ drive, slot, effectiveGen: effectiveGen(slot, cpuGen) });
      walk(i + 1);
      current.pop();
      used.delete(si);
    });
    walk(i + 1); // deixar este SSD sem slot
  };
  walk(0);

  const placements = best!.placements;
  const placed = new Set(placements.map((p) => p.drive));
  return {
    placements,
    unplaced: m2.filter((d) => !placed.has(d)),
    disabledSataPorts: disabledPorts(placements),
  };
}
