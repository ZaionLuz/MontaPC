import { chipsetSupport } from "../chipset-support";
import { partName, type Issue, type Rule } from "../types";

export const cpuBoardRule: Rule = ({ cpu, motherboard: mb }) => {
  if (!cpu || !mb) return [];
  const parts = [cpu.slug, mb.slug];
  if (cpu.specs.socket !== mb.specs.socket) {
    return [
      {
        code: "cpu.socket",
        severity: "error",
        message: `O processador ${partName(cpu)} usa soquete ${cpu.specs.socket}, mas a placa-mãe ${partName(mb)} é ${mb.specs.socket}. Eles não encaixam.`,
        hint: `Escolha uma placa-mãe ${cpu.specs.socket}.`,
        parts,
      },
    ];
  }

  const support = chipsetSupport(mb.specs.chipset, cpu.specs.generation);
  const flashback = mb.specs.biosFlashback
    ? "Esta placa atualiza a BIOS por pendrive mesmo sem processador (BIOS Flashback)."
    : "Esta placa não atualiza a BIOS sem processador: peça para a loja atualizar ou use um processador compatível mais antigo para atualizar.";

  const issues: Issue[] = [];
  if (support === "none") {
    issues.push({
      code: "cpu.chipset",
      severity: "error",
      message: `O chipset ${mb.specs.chipset} não suporta oficialmente o ${partName(cpu)}.`,
      hint: "Escolha uma placa com chipset mais novo.",
      parts,
    });
  } else if (support === "bios") {
    issues.push({
      code: "cpu.bios",
      severity: "warning",
      message: `A placa ${partName(mb)} precisa de BIOS atualizada para reconhecer o ${partName(cpu)}.`,
      hint: flashback,
      parts,
    });
  } else if (support === "bios-maybe") {
    issues.push({
      code: "cpu.bios-maybe",
      severity: "info",
      message: `Placas ${mb.specs.chipset} de estoque antigo podem precisar de BIOS atualizada para o ${partName(cpu)}. As fabricadas recentemente já vêm prontas.`,
      hint: flashback,
      parts,
    });
  }
  return issues;
};
