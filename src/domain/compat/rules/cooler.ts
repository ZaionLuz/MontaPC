import { partName, type Issue, type Rule } from "../types";

export const coolerRule: Rule = ({ cpu, cooler }) => {
  if (!cpu) return [];
  if (!cooler) {
    return cpu.specs.includesCooler
      ? []
      : [
          {
            code: "cooler.missing",
            severity: "warning",
            missing: true,
            message: `O ${partName(cpu)} não vem com cooler na caixa. Escolha um cooler.`,
            parts: [cpu.slug],
          },
        ];
  }
  const issues: Issue[] = [];
  const parts = [cpu.slug, cooler.slug];
  if (!cooler.specs.sockets.includes(cpu.specs.socket)) {
    issues.push({
      code: "cooler.socket",
      severity: "error",
      message: `O cooler ${partName(cooler)} não tem suporte de fixação para o soquete ${cpu.specs.socket}.`,
      hint: `Escolha um cooler compatível com ${cpu.specs.socket}.`,
      parts,
    });
  }
  const tdp = cooler.specs.tdpW;
  if (tdp !== null) {
    if (tdp < cpu.specs.tdpW) {
      issues.push({
        code: "cooler.tdp",
        severity: "warning",
        message: `O cooler dissipa até ${tdp} W, menos que os ${cpu.specs.tdpW} W do processador. Ele vai esquentar e perder desempenho.`,
        hint: "Escolha um cooler mais forte.",
        parts,
      });
    } else if (tdp < cpu.specs.maxPowerW) {
      issues.push({
        code: "cooler.tdp-boost",
        severity: "info",
        message: `O cooler (${tdp} W) dá conta do uso normal, mas em carga pesada o processador pode chegar a ${cpu.specs.maxPowerW} W e reduzir um pouco o clock.`,
        parts,
      });
    }
  }
  if (cpu.specs.includesCooler) {
    issues.push({
      code: "cooler.box-included",
      severity: "info",
      message: `O ${partName(cpu)} já vem com cooler na caixa. O cooler extra é opcional (menos barulho e temperatura).`,
      parts,
    });
  }
  return issues;
};
