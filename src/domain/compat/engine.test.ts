import { describe, expect, it } from "vitest";
import {
  checkBuild,
  checkCandidate,
  filterCandidates,
  missingCategories,
  withPart,
} from "./engine";
import { board, codes, cpu, gpu, okBuild, one, ram, ssd } from "./test/factories";

describe("motor de compatibilidade", () => {
  it("build completa e compatível fica ok", () => {
    const r = checkBuild(okBuild());
    expect(r.status).not.toBe("error");
    expect(r.counts.error).toBe(0);
  });

  it("ordena erros antes de avisos e informativos", () => {
    const b = {
      ...okBuild(),
      motherboard: board({ socket: "AM4", chipset: "B550", memoryType: "DDR4" }),
    };
    const r = checkBuild(b);
    expect(r.status).toBe("error");
    const sev = r.issues.map((i) => i.severity);
    expect(sev).toEqual(
      [...sev].sort(
        (a, b) => ["error", "warning", "info"].indexOf(a) - ["error", "warning", "info"].indexOf(b),
      ),
    );
  });

  it("withPart substitui peças únicas, troca a RAM e soma armazenamento", () => {
    const b = okBuild();
    const g = gpu();
    expect(withPart(b, g).gpu).toBe(g);
    expect(withPart(b, ram()).ram).toHaveLength(1);
    expect(withPart(b, ssd()).storage).toHaveLength(2);
  });

  it("checkCandidate só traz problemas da peça candidata", () => {
    const b = { cpu: cpu(), motherboard: board() };
    const bad = board({ socket: "LGA1700", chipset: "B760" });
    const r = checkCandidate(b, bad);
    expect(r.compatible).toBe(false);
    expect(codes(r.issues)).toContain("cpu.socket");
    expect(checkCandidate(b, ram()).issues).toEqual([]);
  });

  it("filterCandidates põe compatíveis primeiro e explica os incompatíveis", () => {
    const b = { cpu: cpu() };
    const am4 = board({ socket: "AM4", chipset: "B550", memoryType: "DDR4" }, "AM4");
    const am5 = board({}, "AM5");
    const r = filterCandidates(b, [am4, am5]);
    expect(r.map((c) => c.part.model)).toEqual(["AM5", "AM4"]);
    expect(r[1]!.issues[0]!.message).toContain("AM4");
  });

  it("missingCategories considera vídeo integrado e cooler box", () => {
    expect(missingCategories({})).toEqual([
      "cpu",
      "motherboard",
      "ram",
      "storage",
      "gpu",
      "psu",
      "case",
    ]);
    const b = { cpu: cpu({ integratedGraphics: null, includesCooler: false }), ram: [one(ram())] };
    expect(missingCategories(b)).toEqual([
      "motherboard",
      "storage",
      "gpu",
      "cooler",
      "psu",
      "case",
    ]);
    expect(missingCategories(okBuild())).toEqual([]);
  });
});

describe("peças faltando", () => {
  it("CPU sem vídeo integrado não é incompatível só porque falta a placa de vídeo", () => {
    const c = cpu({ integratedGraphics: null });
    expect(checkCandidate({}, c).compatible).toBe(true);
    const r = checkBuild({ cpu: c });
    expect(r.status).toBe("ok");
    expect(codes(r.issues)).toContain("video.none");
  });
});
