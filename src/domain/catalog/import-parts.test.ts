import { describe, expect, it } from "vitest";
import { coerceCell, importPartsFromCsv } from "./import-parts";

const header =
  "type;brand;model;specs.kind;specs.sockets;specs.heightMm;specs.radiatorMm;specs.tdpW;specs.fans;specs.rgb";

describe("coerceCell", () => {
  it("converte tipos comuns", () => {
    expect(coerceCell("12")).toBe(12);
    expect(coerceCell("2,5")).toBe(2.5);
    expect(coerceCell("sim")).toBe(true);
    expect(coerceCell("false")).toBe(false);
    expect(coerceCell("null")).toBeNull();
    expect(coerceCell("AM4|AM5")).toEqual(["AM4", "AM5"]);
    expect(coerceCell('[{"a":1}]')).toEqual([{ a: 1 }]);
    expect(coerceCell("DDR5")).toBe("DDR5");
  });
});

describe("importPartsFromCsv", () => {
  it("importa com colunas specs.* e aliases de tipo", () => {
    const csv = `${header}\ncooler;DeepCool;AK400;AIR;AM4|AM5|LGA1700;155;null;220;1;não`;
    const r = importPartsFromCsv(csv);
    expect(r.errors).toEqual([]);
    expect(r.parts).toHaveLength(1);
    expect(r.parts[0]).toMatchObject({
      type: "COOLER",
      slug: "deepcool-ak400",
      specs: { sockets: ["AM4", "AM5", "LGA1700"], heightMm: 155, rgb: false },
    });
  });

  it("aceita specs como JSON inteiro e caminhos aninhados", () => {
    const specs = JSON.stringify({
      wattage: 650,
      efficiency: "80 Plus Bronze",
      formFactor: "ATX",
      modular: "none",
      atxVersion: "2.x",
      connectors: { pcie8pin: 0, hpwr16pin: 0, sata: 5 },
      lengthMm: 140,
    }).replace(/"/g, '""');
    const csv = `type,brand,model,specs,specs.connectors.pcie8pin\nPSU,X,Y 650,"${specs}",2`;
    const r = importPartsFromCsv(csv);
    expect(r.errors).toEqual([]);
    expect(r.parts[0]!.specs).toMatchObject({ connectors: { pcie8pin: 2, sata: 5 } });
  });

  it("reporta erros por linha sem derrubar as linhas válidas", () => {
    const csv = [
      header,
      "COOLER;DeepCool;AK400;AIR;AM4;155;null;220;1;false",
      "COOLER;X;Ruim;AIR;AM4;;null;220;1;false",
      "torradeira;X;Y;;;;;;;",
      "COOLER;DeepCool;AK400;AIR;AM4;155;null;220;1;false",
      "COOLER;curta",
    ].join("\n");
    const r = importPartsFromCsv(csv);
    expect(r.parts).toHaveLength(1);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5, 6]);
    expect(r.errors[0]!.messages.join()).toContain("heightMm");
    expect(r.errors[1]!.messages.join()).toContain("tipo inválido");
    expect(r.errors[2]!.messages.join()).toContain("repetido");
    expect(r.errors[3]!.messages.join()).toContain("colunas");
  });

  it("rejeita cabeçalho sem colunas obrigatórias ou com colunas desconhecidas", () => {
    expect(importPartsFromCsv("brand,model\nX,Y").errors[0]!.messages[0]).toContain("type");
    expect(
      importPartsFromCsv("type,brand,model,preco\nCPU,X,Y,1").errors[0]!.messages[0],
    ).toContain("preco");
  });
});
