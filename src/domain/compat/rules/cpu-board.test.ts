import { describe, expect, it } from "vitest";
import { board, codes, cpu } from "../test/factories";
import { cpuBoardRule } from "./cpu-board";

describe("CPU x placa-mãe", () => {
  it("sem as duas peças não avalia", () => {
    expect(cpuBoardRule({ cpu: cpu() })).toEqual([]);
  });

  it("soquete diferente é erro", () => {
    const r = cpuBoardRule({
      cpu: cpu({ socket: "AM5" }),
      motherboard: board({ socket: "AM4", chipset: "B550" }),
    });
    expect(codes(r)).toEqual(["cpu.socket"]);
    expect(r[0]!.severity).toBe("error");
    expect(r[0]!.message).toContain("AM5");
  });

  it("geração nativa não gera aviso", () => {
    expect(cpuBoardRule({ cpu: cpu(), motherboard: board() })).toEqual([]);
  });

  it("Ryzen 9000 em B650 pede BIOS (aviso) e cita o Flashback quando existe", () => {
    const r = cpuBoardRule({
      cpu: cpu({ generation: "ryzen-9000" }),
      motherboard: board({ chipset: "B650", biosFlashback: true }),
    });
    expect(codes(r)).toEqual(["cpu.bios"]);
    expect(r[0]!.severity).toBe("warning");
    expect(r[0]!.hint).toContain("Flashback");
  });

  it("Ryzen 5000 em B550 é só informativo (estoque antigo)", () => {
    const r = cpuBoardRule({
      cpu: cpu({ socket: "AM4", generation: "ryzen-5000" }),
      motherboard: board({ socket: "AM4", chipset: "B550", memoryType: "DDR4" }),
    });
    expect(r.map((i) => i.severity)).toEqual(["info"]);
  });

  it("Intel 13ª geração em H610 pede BIOS", () => {
    const r = cpuBoardRule({
      cpu: cpu({ socket: "LGA1700", generation: "intel-13" }),
      motherboard: board({ socket: "LGA1700", chipset: "H610" }),
    });
    expect(codes(r)).toEqual(["cpu.bios"]);
    expect(r[0]!.hint).toContain("loja");
  });

  it("combinação não suportada é erro", () => {
    const r = cpuBoardRule({
      cpu: cpu({ socket: "AM4", generation: "ryzen-3000" }),
      motherboard: board({ socket: "AM4", chipset: "B550" }),
    });
    expect(r).toEqual([]); // Ryzen 3000 em B550 é nativo
    const r2 = cpuBoardRule({
      cpu: cpu({ socket: "AM5", generation: "ryzen-5000" }),
      motherboard: board({ socket: "AM5", chipset: "B650" }),
    });
    expect(codes(r2)).toEqual(["cpu.chipset"]);
  });
});
