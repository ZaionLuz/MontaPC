import { describe, expect, it } from "vitest";
import { specRows } from "./spec-table";

describe("specRows", () => {
  it("formata tipos básicos e omite nulos", () => {
    expect(
      specRows({
        socket: "AM5",
        cores: 6,
        wifi: true,
        radiatorMm: null,
        sockets: ["AM4", "AM5"],
        m2Slots: [{}, {}],
        radiators: [{}, {}, {}, {}],
      }),
    ).toEqual([
      { label: "Soquete", value: "AM5" },
      { label: "Núcleos", value: "6" },
      { label: "Wi-Fi", value: "Sim" },
      { label: "Soquetes", value: "AM4, AM5" },
      { label: "Slots M.2", value: " | " },
      { label: "Radiadores", value: "4" },
    ]);
  });
  it("objetos viram lista e chaves desconhecidas são legíveis", () => {
    expect(specRows({ powerConnectors: { pcie8pin: 2, hpwr16pin: 0 }, fooBar: 1 })).toEqual([
      { label: "Conectores de energia", value: "Pcie8pin: 2" },
      { label: "Foo Bar", value: "1" },
    ]);
  });
});
