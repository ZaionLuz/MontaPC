import { assignM2, expandDrives, isM2, slotAccepts } from "../m2-assignment";
import { partName, type Issue, type Rule } from "../types";

const GEN_SPEED: Record<number, string> = { 3: "3.500", 4: "7.000", 5: "14.000" };

export const storageRule: Rule = (build) => {
  const { motherboard: mb, case: pcCase } = build;
  const drives = expandDrives(build.storage);
  if (drives.length === 0) return [];
  const issues: Issue[] = [];
  const m2Drives = drives.filter((d) => isM2(d.part));
  const sataDrives = drives.filter((d) => !isM2(d.part));

  if (mb) {
    const a = assignM2(build)!;
    const slots = mb.specs.m2Slots;

    if (m2Drives.length > 0 && slots.length === 0) {
      issues.push({
        code: "storage.m2-none",
        severity: "error",
        message: `A placa-mãe ${partName(mb)} não tem slot M.2.`,
        hint: 'Use um SSD SATA de 2,5" ou escolha outra placa.',
        parts: [...new Set(m2Drives.map((d) => d.part.slug)), mb.slug],
      });
    } else {
      const reported = new Set<string>();
      for (const d of a.unplaced) {
        if (reported.has(d.part.slug)) continue;
        reported.add(d.part.slug);
        const fitsAny = slots.some((s) => slotAccepts(s, d.part));
        const nvme = d.part.specs.kind === "NVME";
        issues.push(
          fitsAny
            ? {
                code: "storage.m2-count",
                severity: "error",
                message: `Faltam slots M.2: você escolheu ${m2Drives.length} SSDs M.2 e a placa ${partName(mb)} só tem ${slots.length} slot(s) que servem.`,
                hint: "Remova um SSD M.2 ou troque por um SSD SATA.",
                parts: [d.part.slug, mb.slug],
              }
            : {
                code: "storage.m2-incompatible",
                severity: "error",
                message: `O SSD ${partName(d.part)} (${nvme ? "NVMe" : "M.2 SATA"}, ${d.part.specs.formFactor}) não encaixa em nenhum slot M.2 da placa ${partName(mb)}.`,
                hint: nvme
                  ? "Os slots desta placa não aceitam esse tamanho de SSD."
                  : "Os slots desta placa só aceitam SSD NVMe.",
                parts: [d.part.slug, mb.slug],
              },
        );
      }

      for (const p of a.placements) {
        const driveGen = p.drive.part.specs.pcieGen;
        if (driveGen && p.effectiveGen && driveGen > p.effectiveGen) {
          const byCpu = p.slot.pcieGen !== null && p.effectiveGen < p.slot.pcieGen;
          issues.push({
            code: "storage.m2-slow",
            severity: "info",
            message: `O SSD ${partName(p.drive.part)} é PCIe ${driveGen}.0, mas no slot ${p.slot.name} vai rodar em PCIe ${p.effectiveGen}.0 (até ~${GEN_SPEED[p.effectiveGen]} MB/s)${byCpu ? " por limitação do processador" : ""}.`,
            hint: "Funciona normalmente; um SSD mais barato daria o mesmo desempenho aqui.",
            parts: [p.drive.part.slug, mb.slug],
          });
        }
      }

      const freeSata = mb.specs.sataPorts - a.disabledSataPorts.length;
      if (a.disabledSataPorts.length > 0) {
        const slotsUsed = a.placements
          .filter((p) => p.slot.sataSharing)
          .map((p) => p.slot.name)
          .join(", ");
        issues.push({
          code: "storage.sata-disabled",
          severity: sataDrives.length > freeSata ? "warning" : "info",
          message: `Usar o slot ${slotsUsed} desativa a(s) porta(s) SATA ${a.disabledSataPorts.join(", ")} da placa.`,
          hint: "Ligue seus SSDs/HDs SATA nas outras portas.",
          parts: [mb.slug],
        });
      }
      if (sataDrives.length > freeSata) {
        issues.push({
          code: "storage.sata-ports",
          severity: "error",
          message: `São ${sataDrives.length} discos SATA, mas só ${freeSata} porta(s) SATA ficam livres na placa.`,
          hint: "Use menos discos SATA ou troque algum por SSD M.2.",
          parts: [...new Set(sataDrives.map((d) => d.part.slug)), mb.slug],
        });
      }
    }
  }

  if (pcCase) {
    const hdds = sataDrives.filter((d) => d.part.specs.formFactor === "3.5").length;
    const ssd25 = sataDrives.filter((d) => d.part.specs.formFactor === "2.5").length;
    const free35 = pcCase.specs.bays35 - hdds;
    if (hdds > pcCase.specs.bays35 || ssd25 > pcCase.specs.bays25 + Math.max(0, free35)) {
      issues.push({
        code: "storage.bays",
        severity: "warning",
        message: `O gabinete ${partName(pcCase)} tem ${pcCase.specs.bays35} baia(s) de 3,5" e ${pcCase.specs.bays25} de 2,5": não cabem todos os discos.`,
        parts: [...new Set(sataDrives.map((d) => d.part.slug)), pcCase.slug],
      });
    }
  }
  return issues;
};
