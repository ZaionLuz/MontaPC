import type { CatalogPart } from "../parts";

export type Severity = "error" | "warning" | "info";

export type Issue = {
  /** Identificador estável da regra/caso, ex.: "cpu.socket". */
  code: string;
  /** error bloqueia; warning pede atenção; info só informa. */
  severity: Severity;
  /** Mensagem curta para leigo. */
  message: string;
  /** Como resolver (opcional). */
  hint?: string;
  /** Slugs das peças envolvidas. */
  parts: string[];
  /** O problema é a falta de uma peça (ex.: placa de vídeo), não uma incompatibilidade. */
  missing?: true;
};

type P<T extends CatalogPart["type"]> = Extract<CatalogPart, { type: T }>;
export type CpuPart = P<"CPU">;
export type BoardPart = P<"MOTHERBOARD">;
export type RamPart = P<"RAM">;
export type GpuPart = P<"GPU">;
export type StoragePart = P<"STORAGE">;
export type PsuPart = P<"PSU">;
export type CasePart = P<"CASE">;
export type CoolerPart = P<"COOLER">;

export type Qty<T> = { part: T; quantity: number };

/** Build em montagem: todas as categorias são opcionais. */
export type BuildParts = {
  cpu?: CpuPart;
  motherboard?: BoardPart;
  gpu?: GpuPart;
  psu?: PsuPart;
  case?: CasePart;
  cooler?: CoolerPart;
  ram?: Qty<RamPart>[];
  storage?: Qty<StoragePart>[];
};

export type Rule = (build: BuildParts) => Issue[];

export const partName = (p: { brand: string; model: string }) => `${p.brand} ${p.model}`;
