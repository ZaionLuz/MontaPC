import { describe, expect, it } from "vitest";
import { board, cpu, ram } from "../compat/test/factories";
import type { CatalogPart } from "../parts";
import { buildSelectionSchema, isEmptySelection, selectionItems, toBuildParts } from "./selection";

describe("seleção da build", () => {
  const c = cpu();
  const m = board();
  const r = ram();
  const bySlug = new Map<string, CatalogPart>([c, m, r].map((p) => [p.slug, p]));

  it("valida e completa listas vazias", () => {
    expect(buildSelectionSchema.parse({ cpu: "amd-ryzen-5-5600" })).toEqual({
      cpu: "amd-ryzen-5-5600",
      ram: [],
      storage: [],
    });
    expect(buildSelectionSchema.safeParse({ cpu: "X Y" }).success).toBe(false);
    expect(buildSelectionSchema.safeParse({ ram: [{ slug: "a", quantity: 0 }] }).success).toBe(
      false,
    );
  });

  it("converte para peças, ignorando slug desconhecido ou de tipo errado", () => {
    const b = toBuildParts(
      {
        cpu: c.slug,
        motherboard: c.slug,
        gpu: "nao-existe",
        ram: [{ slug: r.slug, quantity: 2 }],
        storage: [],
      },
      bySlug,
    );
    expect(b.cpu).toBe(c);
    expect(b.motherboard).toBeUndefined();
    expect(b.gpu).toBeUndefined();
    expect(b.ram).toEqual([{ part: r, quantity: 2 }]);
  });

  it("lista itens e detecta seleção vazia", () => {
    expect(selectionItems({ cpu: "a", ram: [{ slug: "b", quantity: 2 }], storage: [] })).toEqual([
      { slug: "a", quantity: 1 },
      { slug: "b", quantity: 2 },
    ]);
    expect(isEmptySelection({ ram: [], storage: [] })).toBe(true);
  });
});
