import { describe, expect, it } from "vitest";
import { detectDelimiter, parseCsv } from "./csv";

describe("parseCsv", () => {
  it("lê campos simples com vírgula", () => {
    expect(parseCsv("a,b\n1,2\n").map((r) => r.values)).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("detecta ponto e vírgula (Excel pt-BR)", () => {
    expect(detectDelimiter("a;b;c\n1;2;3")).toBe(";");
    expect(parseCsv("a;b\n2,5;x").map((r) => r.values)).toEqual([
      ["a", "b"],
      ["2,5", "x"],
    ]);
  });

  it("trata aspas, aspas escapadas e quebra de linha dentro de aspas", () => {
    const text = 'nome,specs\n"Placa ""X""","{""a"":1,\n""b"":2}"\nfim,ok';
    const rows = parseCsv(text);
    expect(rows[1]!.values).toEqual(['Placa "X"', '{"a":1,\n"b":2}']);
    expect(rows[2]!.line).toBe(4);
  });

  it("ignora BOM, CRLF e linhas vazias", () => {
    expect(parseCsv("﻿a,b\r\n1,2\r\n\r\n").map((r) => r.values)).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("mantém campos vazios", () => {
    expect(parseCsv("a,b,c\n1,,3")[1]!.values).toEqual(["1", "", "3"]);
  });

  it("falha com aspas não fechadas", () => {
    expect(() => parseCsv('a\n"abc')).toThrow(/aspas/);
  });
});
