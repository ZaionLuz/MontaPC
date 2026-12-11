import type { NotebookSpecs } from "@/domain/parts";

export const NOTEBOOK_USES = {
  jogos: "Jogos",
  edicao: "Edição de foto e vídeo",
  estudo: "Estudo e trabalho",
  portatil: "Levar para todo lado",
} as const;
export type NotebookUse = keyof typeof NOTEBOOK_USES;
export const NOTEBOOK_USE_IDS = Object.keys(NOTEBOOK_USES) as NotebookUse[];

export type FitLevel = "ok" | "warn" | "error";
export interface Fit {
  level: FitLevel;
  reasons: string[];
}

const pixels = (res: string) => {
  const [w, h] = res.split("x").map(Number);
  return (w ?? 0) * (h ?? 0);
};

/** Quão bem o notebook atende ao uso, com motivos em português. Regras simples e explicáveis. */
export function notebookFit(s: NotebookSpecs, use: NotebookUse): Fit {
  const errors: string[] = [];
  const warns: string[] = [];
  const goods: string[] = [];
  const upgrade = s.ramUpgradeable && (s.maxRamGB ?? 0) > s.ramGB;

  switch (use) {
    case "jogos":
      if (!s.dedicatedGpu) errors.push("Sem placa de vídeo dedicada: só jogos leves.");
      else goods.push(`Placa de vídeo dedicada (${s.gpu}).`);
      if (s.ramGB < 16)
        (upgrade ? warns : errors).push(
          upgrade
            ? `${s.ramGB} GB de RAM: vale subir para 16 GB.`
            : `${s.ramGB} GB de RAM soldada, sem upgrade.`,
        );
      if (s.screen.refreshHz < 120)
        warns.push(`Tela de ${s.screen.refreshHz} Hz: jogos rápidos parecem menos fluidos.`);
      else goods.push(`Tela de ${s.screen.refreshHz} Hz.`);
      break;
    case "edicao":
      if (s.ramGB < 16)
        (upgrade ? warns : errors).push(
          upgrade
            ? `${s.ramGB} GB de RAM: para edição, suba para 16 GB ou mais.`
            : `${s.ramGB} GB de RAM sem upgrade: pouco para edição.`,
        );
      else goods.push(`${s.ramGB} GB de RAM.`);
      if (!s.dedicatedGpu && !/apple m/i.test(s.gpu))
        warns.push("Sem GPU dedicada: exportar vídeo demora mais.");
      if (pixels(s.screen.resolution) < 1920 * 1080) errors.push("Tela abaixo de Full HD.");
      if (s.storageGB < 512)
        warns.push(`${s.storageGB} GB de armazenamento enche rápido com vídeo.`);
      break;
    case "estudo":
      if (s.ramGB < 8) errors.push("Menos de 8 GB de RAM: vai travar com navegador e chamadas.");
      else goods.push(`${s.ramGB} GB de RAM dão conta do dia a dia.`);
      if (s.storageGB < 256) warns.push("Pouco armazenamento.");
      if (s.weightKg > 2.3)
        warns.push(`${s.weightKg.toLocaleString("pt-BR")} kg: pesado para carregar todo dia.`);
      break;
    case "portatil":
      if (s.weightKg > 2)
        errors.push(`${s.weightKg.toLocaleString("pt-BR")} kg: pesado para levar sempre.`);
      else if (s.weightKg > 1.7)
        warns.push(`${s.weightKg.toLocaleString("pt-BR")} kg: dá para levar, mas pesa.`);
      else goods.push(`Leve: ${s.weightKg.toLocaleString("pt-BR")} kg.`);
      if (s.batteryWh !== null && s.batteryWh < 50)
        warns.push(`Bateria de ${s.batteryWh} Wh: autonomia curta.`);
      if (s.dedicatedGpu) warns.push("GPU dedicada gasta mais bateria.");
      break;
  }

  const level: FitLevel = errors.length ? "error" : warns.length ? "warn" : "ok";
  return { level, reasons: [...errors, ...warns, ...(level === "ok" ? goods : goods.slice(0, 1))] };
}

/** Pontos de upgrade, úteis em qualquer uso. */
export function upgradeNotes(s: NotebookSpecs): string[] {
  const out: string[] = [];
  if (s.ramUpgradeable && s.maxRamGB) out.push(`RAM expansível até ${s.maxRamGB} GB.`);
  else out.push("RAM soldada: escolha já a quantidade certa.");
  if (s.freeM2Slots > 0) out.push(`${s.freeM2Slots} slot M.2 livre para outro SSD.`);
  return out;
}
