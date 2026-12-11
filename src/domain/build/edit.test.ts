import { describe, expect, it } from "vitest";
import { addMulti, removeMulti, removeSingle, setQuantity, setSingle } from "./edit";
import { emptySelection } from "./selection";

describe("edição da seleção", () => {
  it("define e remove peças únicas sem mutar", () => {
    const a = emptySelection();
    const b = setSingle(a, "cpu", "x");
    expect(b.cpu).toBe("x");
    expect(a.cpu).toBeUndefined();
    expect(removeSingle(b, "cpu").cpu).toBeUndefined();
  });

  it("RAM substitui o kit; armazenamento soma e agrupa", () => {
    let s = addMulti(emptySelection(), "ram", "a");
    s = addMulti(s, "ram", "b");
    expect(s.ram).toEqual([{ slug: "b", quantity: 1 }]);
    s = addMulti(s, "storage", "ssd");
    s = addMulti(s, "storage", "ssd");
    s = addMulti(s, "storage", "hd");
    expect(s.storage).toEqual([
      { slug: "ssd", quantity: 2 },
      { slug: "hd", quantity: 1 },
    ]);
  });

  it("quantidade é limitada e zero remove", () => {
    let s = addMulti(emptySelection(), "ram", "a");
    s = setQuantity(s, "ram", "a", 9);
    expect(s.ram[0]!.quantity).toBe(4);
    s = setQuantity(s, "ram", "a", 0);
    expect(s.ram).toEqual([]);
    expect(removeMulti(addMulti(emptySelection(), "storage", "x"), "storage", "x").storage).toEqual(
      [],
    );
  });
});
