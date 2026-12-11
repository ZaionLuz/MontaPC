import { buildSelectionSchema, SINGLE_SLOTS, type BuildSelection } from "./selection";

const CODE = /([23456789abcdefghjkmnpqrstuvwxyz]{8})\/?$/;

/** Aceita o código ("ab23cd45") ou o link inteiro (".../b/ab23cd45"). */
export function extractBuildCode(input: string | undefined | null): string | null {
  if (!input) return null;
  const m = CODE.exec(input.trim().toLowerCase());
  return m ? m[1]! : null;
}

/**
 * Seleção legível para URL: "cpu:amd-ryzen-5-5600,ram:kit*2,storage:ssd".
 * Usada para abrir sugestões no montador sem salvar nada.
 */
export function encodeSelection(sel: BuildSelection): string {
  const parts: string[] = [];
  for (const s of SINGLE_SLOTS) if (sel[s]) parts.push(`${s}:${sel[s]}`);
  for (const slot of ["ram", "storage"] as const)
    for (const i of sel[slot])
      parts.push(`${slot}:${i.slug}${i.quantity > 1 ? `*${i.quantity}` : ""}`);
  return parts.join(",");
}

export function decodeSelection(text: string | undefined | null): BuildSelection | null {
  if (!text) return null;
  const raw: Record<string, unknown> = { ram: [], storage: [] };
  for (const entry of text.split(",")) {
    const m = /^([a-z]+):([a-z0-9-]+)(?:\*(\d))?$/.exec(entry.trim());
    if (!m) return null;
    const [, slot, slug, q] = m;
    if (slot === "ram" || slot === "storage")
      (raw[slot] as unknown[]).push({ slug, quantity: Number(q ?? 1) });
    else raw[slot!] = slug;
  }
  const r = buildSelectionSchema.strict().safeParse(raw);
  return r.success ? r.data : null;
}
