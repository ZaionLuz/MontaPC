import type { CatalogPart, PartType } from "../parts";
import { caseRule } from "./rules/case";
import { coolerRule } from "./rules/cooler";
import { cpuBoardRule } from "./rules/cpu-board";
import { memoryRule } from "./rules/memory";
import { pcieRule } from "./rules/pcie";
import { powerRule } from "./rules/power";
import { storageRule } from "./rules/storage";
import { videoRule } from "./rules/video";
import type { BuildParts, Issue, Rule, Severity } from "./types";

export const RULES: Rule[] = [
  cpuBoardRule,
  memoryRule,
  storageRule,
  caseRule,
  powerRule,
  coolerRule,
  videoRule,
  pcieRule,
];

const ORDER: Record<Severity, number> = { error: 0, warning: 1, info: 2 };

export type BuildCheck = {
  /** Status das incompatibilidades (peças faltando não contam; veja missingCategories). */
  status: "error" | "warning" | "ok";
  issues: Issue[];
  counts: Record<Severity, number>;
};

export function checkBuild(build: BuildParts): BuildCheck {
  const issues = RULES.flatMap((rule) => rule(build)).sort(
    (a, b) => ORDER[a.severity] - ORDER[b.severity],
  );
  const counts = { error: 0, warning: 0, info: 0 };
  for (const i of issues) if (!i.missing) counts[i.severity]++;
  return { status: counts.error ? "error" : counts.warning ? "warning" : "ok", issues, counts };
}

/** Categoria da build onde cada tipo de peça entra. */
export const SLOT_BY_TYPE = {
  CPU: "cpu",
  MOTHERBOARD: "motherboard",
  GPU: "gpu",
  PSU: "psu",
  CASE: "case",
  COOLER: "cooler",
  RAM: "ram",
  STORAGE: "storage",
} as const satisfies Partial<Record<PartType, keyof BuildParts>>;

export type BuildPartType = keyof typeof SLOT_BY_TYPE;
export type BuildPart = Extract<CatalogPart, { type: BuildPartType }>;

/**
 * Coloca uma peça na build. Peças únicas substituem a atual; RAM substitui (troca de kit);
 * armazenamento é adicionado aos discos que já existem.
 */
export function withPart(build: BuildParts, part: BuildPart): BuildParts {
  switch (part.type) {
    case "RAM":
      return { ...build, ram: [{ part, quantity: 1 }] };
    case "STORAGE":
      return { ...build, storage: [...(build.storage ?? []), { part, quantity: 1 }] };
    default:
      return { ...build, [SLOT_BY_TYPE[part.type]]: part };
  }
}

export type CandidateCheck = {
  part: BuildPart;
  compatible: boolean;
  /** Problemas que envolvem a peça candidata (erros primeiro). */
  issues: Issue[];
};

/** Avalia uma peça candidata contra a build atual: só os problemas que a envolvem. */
export function checkCandidate(build: BuildParts, part: BuildPart): CandidateCheck {
  const issues = checkBuild(withPart(build, part)).issues.filter(
    (i) => !i.missing && i.parts.includes(part.slug),
  );
  return { part, compatible: !issues.some((i) => i.severity === "error"), issues };
}

/** Lista de uma categoria com compatibilidade e motivo. Compatíveis primeiro, ordem original mantida. */
export function filterCandidates(build: BuildParts, parts: BuildPart[]): CandidateCheck[] {
  const checks = parts.map((p) => checkCandidate(build, p));
  return [...checks.filter((c) => c.compatible), ...checks.filter((c) => !c.compatible)];
}

export type Category = keyof BuildParts;

/** Categorias que ainda faltam para o PC funcionar. */
export function missingCategories(build: BuildParts): Category[] {
  const missing: Category[] = [];
  if (!build.cpu) missing.push("cpu");
  if (!build.motherboard) missing.push("motherboard");
  if (!build.ram?.length) missing.push("ram");
  if (!build.storage?.length) missing.push("storage");
  if (!build.gpu && !build.cpu?.specs.integratedGraphics) missing.push("gpu");
  if (!build.cooler && build.cpu && !build.cpu.specs.includesCooler) missing.push("cooler");
  if (!build.psu) missing.push("psu");
  if (!build.case) missing.push("case");
  return missing;
}
