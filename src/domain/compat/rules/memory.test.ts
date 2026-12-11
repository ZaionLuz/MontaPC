import { describe, expect, it } from "vitest";
import { board, codes, cpu, one, ram } from "../test/factories";
import { memoryRule } from "./memory";

describe("memória", () => {
  it("kit de 2 pentes compatível não gera nada", () => {
    expect(memoryRule({ cpu: cpu(), motherboard: board(), ram: [one(ram())] })).toEqual([]);
  });

  it("DDR4 em placa DDR5 é erro", () => {
    const r = memoryRule({
      motherboard: board(),
      ram: [one(ram({ type: "DDR4", speedMTs: 3200 }))],
    });
    expect(codes(r)).toEqual(["memory.type"]);
    expect(r[0]!.severity).toBe("error");
  });

  it("sem placa, checa o tipo contra o processador", () => {
    const r = memoryRule({ cpu: cpu(), ram: [one(ram({ type: "DDR4", speedMTs: 3200 }))] });
    expect(codes(r)).toContain("memory.cpu-type");
  });

  it("DDR4 e DDR5 juntas é erro", () => {
    const r = memoryRule({ ram: [one(ram()), one(ram({ type: "DDR4" }))] });
    expect(codes(r)).toContain("memory.mixed-type");
  });

  it("mais pentes que slots é erro", () => {
    const r = memoryRule({ motherboard: board({ memorySlots: 2 }), ram: [one(ram(), 2)] });
    expect(codes(r)).toContain("memory.slots");
  });

  it("capacidade acima do máximo da placa e da CPU é erro", () => {
    const r = memoryRule({
      cpu: cpu({ maxMemoryGB: 64 }),
      motherboard: board({ maxMemoryGB: 64 }),
      ram: [one(ram({ moduleSizeGB: 48 }))],
    });
    expect(codes(r)).toEqual(
      expect.arrayContaining(["memory.capacity-board", "memory.capacity-cpu"]),
    );
  });

  it("velocidade acima do suportado pela placa é aviso", () => {
    const r = memoryRule({
      motherboard: board({ maxMemorySpeedMTs: 5600 }),
      ram: [one(ram({ speedMTs: 6000 }))],
    });
    expect(codes(r)).toEqual(["memory.speed-board"]);
    expect(r[0]!.severity).toBe("warning");
  });

  it("velocidade acima do oficial da CPU é informativo e cita o perfil", () => {
    const r = memoryRule({
      cpu: cpu(),
      motherboard: board(),
      ram: [one(ram({ speedMTs: 6000, profile: "EXPO" }))],
    });
    expect(codes(r)).toEqual(["memory.speed-cpu"]);
    expect(r[0]!.severity).toBe("info");
    expect(r[0]!.message).toContain("EXPO");
  });

  it("um pente só é aviso de canal único", () => {
    const r = memoryRule({ cpu: cpu(), motherboard: board(), ram: [one(ram({ modules: 1 }))] });
    expect(codes(r)).toEqual(["memory.single-channel"]);
    expect(r[0]!.message).toContain("vídeo integrado");
  });

  it("número ímpar de pentes e kits misturados geram aviso", () => {
    const r = memoryRule({ motherboard: board(), ram: [one(ram()), one(ram({ modules: 1 }))] });
    expect(codes(r)).toEqual(expect.arrayContaining(["memory.odd-modules", "memory.mixed-kits"]));
  });

  it("4 pentes DDR5 gera aviso de velocidade", () => {
    const r = memoryRule({
      motherboard: board(),
      ram: [one(ram({ modules: 4, moduleSizeGB: 8 }))],
    });
    expect(codes(r)).toEqual(["memory.ddr5-four"]);
  });
});
