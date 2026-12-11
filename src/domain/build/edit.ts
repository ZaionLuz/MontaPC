import type { BuildSelection, SingleSlot } from "./selection";

export type MultiSlot = "ram" | "storage";

export function setSingle(sel: BuildSelection, slot: SingleSlot, slug: string): BuildSelection {
  return { ...sel, [slot]: slug };
}

export function removeSingle(sel: BuildSelection, slot: SingleSlot): BuildSelection {
  const next = { ...sel };
  delete next[slot];
  return next;
}

/** RAM: escolher um kit substitui o atual. Armazenamento: soma (ou aumenta a quantidade). */
export function addMulti(sel: BuildSelection, slot: MultiSlot, slug: string): BuildSelection {
  if (slot === "ram") return { ...sel, ram: [{ slug, quantity: 1 }] };
  const existing = sel.storage.find((s) => s.slug === slug);
  return {
    ...sel,
    storage: existing
      ? sel.storage.map((s) =>
          s.slug === slug ? { ...s, quantity: Math.min(8, s.quantity + 1) } : s,
        )
      : [...sel.storage, { slug, quantity: 1 }],
  };
}

export function setQuantity(
  sel: BuildSelection,
  slot: MultiSlot,
  slug: string,
  quantity: number,
): BuildSelection {
  const max = slot === "ram" ? 4 : 8;
  const q = Math.max(0, Math.min(max, Math.round(quantity)));
  const list = sel[slot]
    .map((s) => (s.slug === slug ? { ...s, quantity: q } : s))
    .filter((s) => s.quantity > 0);
  return { ...sel, [slot]: list };
}

export function removeMulti(sel: BuildSelection, slot: MultiSlot, slug: string): BuildSelection {
  return { ...sel, [slot]: sel[slot].filter((s) => s.slug !== slug) };
}
