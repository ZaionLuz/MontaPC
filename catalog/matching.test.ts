import { describe, expect, it } from "vitest";
import { matchOffer } from "@/domain/matching";
import { parsePart } from "@/domain/parts";
import { catalogParts } from "./parts";

const parts = catalogParts.map((p) => parsePart(p));

describe("casamento com o catálogo real", () => {
  it.each(parts.map((p) => [p.slug, p] as const))("%s casa consigo mesma", (_slug, p) => {
    const titles = [
      `${p.brand} ${p.model}`,
      `Produto ${p.brand} ${p.model} Novo Lacrado com Nota Fiscal`,
    ];
    for (const title of titles) {
      expect(matchOffer({ title }, parts)).toMatchObject({ slug: p.slug, status: "AUTO" });
    }
  });
});
