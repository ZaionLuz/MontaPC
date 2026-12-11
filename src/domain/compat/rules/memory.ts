import { partName, type Issue, type Rule } from "../types";

export const memoryRule: Rule = ({ cpu, motherboard: mb, ram = [] }) => {
  const items = ram.filter((r) => r.quantity > 0);
  if (items.length === 0) return [];
  const issues: Issue[] = [];
  const ramSlugs = items.map((r) => r.part.slug);
  const modules = items.reduce((s, r) => s + r.part.specs.modules * r.quantity, 0);
  const totalGB = items.reduce(
    (s, r) => s + r.part.specs.modules * r.part.specs.moduleSizeGB * r.quantity,
    0,
  );
  const types = [...new Set(items.map((r) => r.part.specs.type))];

  if (types.length > 1) {
    issues.push({
      code: "memory.mixed-type",
      severity: "error",
      message: "Você escolheu memórias DDR4 e DDR5 juntas. Elas não funcionam na mesma placa.",
      hint: "Use só um tipo de memória.",
      parts: ramSlugs,
    });
  }

  // Tipo de memória
  for (const r of items) {
    if (mb && r.part.specs.type !== mb.specs.memoryType) {
      issues.push({
        code: "memory.type",
        severity: "error",
        message: `A memória ${partName(r.part)} é ${r.part.specs.type}, mas a placa-mãe ${partName(mb)} só aceita ${mb.specs.memoryType}.`,
        hint: `Escolha uma memória ${mb.specs.memoryType}.`,
        parts: [r.part.slug, mb.slug],
      });
    } else if (!mb && cpu && !cpu.specs.memorySupport.some((m) => m.type === r.part.specs.type)) {
      issues.push({
        code: "memory.cpu-type",
        severity: "error",
        message: `O processador ${partName(cpu)} não funciona com memória ${r.part.specs.type}.`,
        hint: `Use ${cpu.specs.memorySupport.map((m) => m.type).join(" ou ")}.`,
        parts: [r.part.slug, cpu.slug],
      });
    }
  }

  // Slots e capacidade
  if (mb && modules > mb.specs.memorySlots) {
    issues.push({
      code: "memory.slots",
      severity: "error",
      message: `São ${modules} pentes de memória, mas a placa-mãe tem só ${mb.specs.memorySlots} slots.`,
      hint: "Use menos pentes, de maior capacidade.",
      parts: [...ramSlugs, mb.slug],
    });
  }
  if (mb && totalGB > mb.specs.maxMemoryGB) {
    issues.push({
      code: "memory.capacity-board",
      severity: "error",
      message: `São ${totalGB} GB de memória, mas a placa-mãe aceita no máximo ${mb.specs.maxMemoryGB} GB.`,
      parts: [...ramSlugs, mb.slug],
    });
  }
  if (cpu && totalGB > cpu.specs.maxMemoryGB) {
    issues.push({
      code: "memory.capacity-cpu",
      severity: "error",
      message: `São ${totalGB} GB de memória, mas o processador aceita no máximo ${cpu.specs.maxMemoryGB} GB.`,
      parts: [...ramSlugs, cpu.slug],
    });
  }

  // Velocidade
  for (const r of items) {
    const speed = r.part.specs.speedMTs;
    const cpuMax = cpu?.specs.memorySupport.find((m) => m.type === r.part.specs.type)?.maxSpeedMTs;
    if (mb && r.part.specs.type === mb.specs.memoryType && speed > mb.specs.maxMemorySpeedMTs) {
      issues.push({
        code: "memory.speed-board",
        severity: "warning",
        message: `A memória ${partName(r.part)} é de ${speed} MT/s, mas a placa-mãe vai até ${mb.specs.maxMemorySpeedMTs} MT/s. Ela vai funcionar, só que mais devagar.`,
        hint: "Uma memória mais lenta e mais barata entrega o mesmo resultado nesta placa.",
        parts: [r.part.slug, mb.slug],
      });
    } else if (cpu && cpuMax && speed > cpuMax) {
      const profile = r.part.specs.profile;
      issues.push({
        code: "memory.speed-cpu",
        severity: "info",
        message: profile
          ? `O processador suporta oficialmente memória até ${cpuMax} MT/s. Para a ${partName(r.part)} rodar a ${speed} MT/s, ative o perfil ${profile} na BIOS. Funciona na grande maioria dos casos, mas não é garantido.`
          : `A memória é de ${speed} MT/s, acima dos ${cpuMax} MT/s oficiais do processador. Normalmente funciona, mas não é garantido.`,
        parts: [r.part.slug, cpu.slug],
      });
    }
  }

  // Canais e combinação de pentes
  if (modules === 1 && (!mb || mb.specs.memorySlots >= 2)) {
    const igpu = cpu?.specs.integratedGraphics
      ? " (com vídeo integrado a perda é ainda maior)"
      : "";
    issues.push({
      code: "memory.single-channel",
      severity: "warning",
      message: `Com um pente só, a memória roda em canal único e o PC perde desempenho${igpu}.`,
      hint: "Prefira um kit com 2 pentes iguais (ex.: 2x8 GB em vez de 1x16 GB).",
      parts: ramSlugs,
    });
  } else if (modules > 1 && modules % 2 === 1) {
    issues.push({
      code: "memory.odd-modules",
      severity: "warning",
      message: `Com ${modules} pentes (número ímpar), parte da memória fica fora do modo dual channel.`,
      hint: "Use 2 ou 4 pentes iguais.",
      parts: ramSlugs,
    });
  }
  if (items.length > 1 || items.some((r) => r.quantity > 1)) {
    issues.push({
      code: "memory.mixed-kits",
      severity: "warning",
      message:
        "Misturar kits de memória (mesmo que iguais) pode impedir que eles rodem na velocidade anunciada.",
      hint: "Prefira um único kit com todos os pentes.",
      parts: ramSlugs,
    });
  }
  if (types.length === 1 && types[0] === "DDR5" && modules >= 4) {
    issues.push({
      code: "memory.ddr5-four",
      severity: "warning",
      message: "Com 4 pentes de DDR5, a placa geralmente precisa baixar a velocidade da memória.",
      hint: "Para velocidade máxima, prefira 2 pentes de maior capacidade.",
      parts: ramSlugs,
    });
  }
  return issues;
};
