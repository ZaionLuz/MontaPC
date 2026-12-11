import { describe, expect, it } from "vitest";
import { decodeSelection, encodeSelection, extractBuildCode } from "./code";

describe("extractBuildCode", () => {
  it("aceita código ou link", () => {
    expect(extractBuildCode("ab23cd45")).toBe("ab23cd45");
    expect(extractBuildCode("https://montapc.com.br/b/ab23cd45/")).toBe("ab23cd45");
    expect(extractBuildCode("  AB23CD45 ")).toBe("ab23cd45");
    expect(extractBuildCode("xyz")).toBeNull();
    expect(extractBuildCode(undefined)).toBeNull();
  });
});

describe("seleção na URL", () => {
  it("ida e volta", () => {
    const sel = {
      cpu: "amd-ryzen-5-5600",
      gpu: "x-y",
      ram: [{ slug: "kit", quantity: 1 }],
      storage: [{ slug: "ssd", quantity: 2 }],
    };
    const text = encodeSelection(sel);
    expect(text).toBe("cpu:amd-ryzen-5-5600,gpu:x-y,ram:kit,storage:ssd*2");
    expect(decodeSelection(text)).toEqual(sel);
  });

  it("rejeita texto inválido ou categoria desconhecida", () => {
    expect(decodeSelection("cpu:A B")).toBeNull();
    expect(decodeSelection("monitor:x")).toBeNull();
    expect(decodeSelection("")).toBeNull();
  });
});
