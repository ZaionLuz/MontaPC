import type { BuildPartType } from "@/domain/compat";
import type { MultiSlot, SingleSlot } from "@/domain/build";

export type CategoryDef =
  | { slot: SingleSlot; type: BuildPartType; label: string; multi?: false }
  | { slot: MultiSlot; type: BuildPartType; label: string; multi: true };

export const CATEGORIES: CategoryDef[] = [
  { slot: "cpu", type: "CPU", label: "Processador" },
  { slot: "motherboard", type: "MOTHERBOARD", label: "Placa-mãe" },
  { slot: "ram", type: "RAM", label: "Memória RAM", multi: true },
  { slot: "gpu", type: "GPU", label: "Placa de vídeo" },
  { slot: "storage", type: "STORAGE", label: "Armazenamento", multi: true },
  { slot: "psu", type: "PSU", label: "Fonte" },
  { slot: "case", type: "CASE", label: "Gabinete" },
  { slot: "cooler", type: "COOLER", label: "Cooler" },
];
