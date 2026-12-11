import { describe, expect, it } from "vitest";
import { parseMoney, parseOfferFeed } from "./feed";

describe("parseMoney", () => {
  it.each([
    ["R$ 1.234,56", 123456],
    ["1234,5", 123450],
    ["1234.56", 123456],
    ["1,234.56", 123456],
    ["1.234", 123400],
    ["12.5", 1250],
    ["899", 89900],
    ["", null],
    ["0", null],
    ["abc", null],
  ])("%s → %s", (text, cents) => expect(parseMoney(text)).toBe(cents));
});

describe("parseOfferFeed", () => {
  const csv = [
    "SKU;Título;Preço;Preço PIX;Parcelas;Valor parcela;Link;Estoque;EAN;Condição",
    'A1;"AMD Ryzen 5 7600";R$ 1.199,90;R$ 1.079,91;10;119,99;https://loja.test/a1;sim;0730143314442;novo',
    "A2;GPU usada;900;;;;https://loja.test/a2;1;;usado",
    "A3;Sem preço;;;;;https://loja.test/a3;0;;",
    "A4;Fora de estoque;500;;;;https://loja.test/a4;0;;",
    "A4;Duplicado;500;;;;https://loja.test/a4b;1;;",
  ].join("\n");

  it("lê colunas em português, dinheiro BR e estoque", () => {
    const r = parseOfferFeed(csv, "kabum");
    expect(r.offers.map((o) => o.externalId)).toEqual(["A1", "A4"]);
    expect(r.offers[0]).toMatchObject({
      storeSlug: "kabum",
      title: "AMD Ryzen 5 7600",
      priceCents: 119990,
      pixPriceCents: 107991,
      installments: 10,
      installmentCents: 11999,
      inStock: true,
      ean: "0730143314442",
      condition: "NEW",
    });
    expect(r.offers[1]?.inStock).toBe(false);
  });

  it("aponta linhas inválidas e ids repetidos, ignora usados", () => {
    const r = parseOfferFeed(csv, "kabum");
    expect(r.errors.map((e) => e.line)).toEqual([4, 6]);
    expect(r.errors[0]?.message).toMatch(/priceCents/);
    expect(r.errors[1]?.message).toMatch(/repetido/);
  });

  it("exige as colunas mínimas", () => {
    const r = parseOfferFeed("id,title\n1,x", "kabum");
    expect(r.offers).toEqual([]);
    expect(r.errors.map((e) => e.message)).toEqual([
      "coluna obrigatória ausente: priceCents",
      "coluna obrigatória ausente: url",
    ]);
  });
});
