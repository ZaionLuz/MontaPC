import { z } from "../zod";
import {
  PART_TYPES,
  SPECS_SCHEMA_BY_TYPE,
  safeParsePart,
  type CatalogPart,
  type PartType,
} from "../parts";
import { parseCsv } from "./csv";

export type ImportError = { line: number; messages: string[] };
export type ImportResult = { parts: CatalogPart[]; errors: ImportError[] };

const BASE_COLUMNS = ["type", "brand", "model", "slug", "mpn", "ean", "imageUrl", "specs"] as const;
const TYPE_ALIASES: Record<string, PartType> = {
  processador: "CPU",
  "placa-mae": "MOTHERBOARD",
  "placa-mãe": "MOTHERBOARD",
  placamae: "MOTHERBOARD",
  memoria: "RAM",
  memória: "RAM",
  "placa-de-video": "GPU",
  "placa-de-vídeo": "GPU",
  armazenamento: "STORAGE",
  ssd: "STORAGE",
  fonte: "PSU",
  gabinete: "CASE",
};

function parseType(raw: string): PartType | null {
  const v = raw.trim();
  const upper = v.toUpperCase();
  if ((PART_TYPES as readonly string[]).includes(upper)) return upper as PartType;
  return TYPE_ALIASES[v.toLowerCase().replace(/\s+/g, "-")] ?? null;
}

/**
 * Converte o texto de uma célula `specs.*` no valor JSON correspondente:
 * "true/false/sim/não" -> boolean, "null" -> null, números (aceita vírgula decimal),
 * "a|b|c" -> array, texto iniciando com [ ou { -> JSON.
 */
export function coerceCell(raw: string): unknown {
  const v = raw.trim();
  if (/^[[{]/.test(v)) return JSON.parse(v);
  if (v.includes("|")) return v.split("|").map((x) => coerceCell(x));
  const lower = v.toLowerCase();
  if (lower === "true" || lower === "sim") return true;
  if (lower === "false" || lower === "não" || lower === "nao") return false;
  if (lower === "null") return null;
  if (/^-?\d+([.,]\d+)?$/.test(v)) return Number(v.replace(",", "."));
  return v;
}

/** Campos de lista com um único valor ("AM4") viram ["AM4"]. */
function wrapArrayFields(type: PartType, specs: Record<string, unknown>) {
  const schema = SPECS_SCHEMA_BY_TYPE[type];
  if (!(schema instanceof z.ZodObject)) return;
  for (const [key, field] of Object.entries(schema.shape as Record<string, z.ZodType>)) {
    const inner = field instanceof z.ZodNullable ? (field.unwrap() as z.ZodType) : field;
    const value = specs[key];
    if (
      inner instanceof z.ZodArray &&
      value !== undefined &&
      value !== null &&
      !Array.isArray(value)
    ) {
      specs[key] = [value];
    }
  }
}

function setPath(target: Record<string, unknown>, path: string[], value: unknown) {
  let obj = target;
  for (const key of path.slice(0, -1)) {
    if (typeof obj[key] !== "object" || obj[key] === null) obj[key] = {};
    obj = obj[key] as Record<string, unknown>;
  }
  obj[path.at(-1)!] = value;
}

/**
 * Importa peças de um CSV. Colunas: type, brand, model e (opcionais) slug, mpn, ean, imageUrl,
 * specs (JSON inteiro) e/ou colunas `specs.<campo>` (ex.: specs.socket, specs.powerConnectors.pcie8pin).
 * Nada é gravado aqui: devolve as peças válidas e os erros por linha.
 */
export function importPartsFromCsv(text: string): ImportResult {
  const records = parseCsv(text);
  if (records.length === 0) return { parts: [], errors: [{ line: 1, messages: ["CSV vazio"] }] };

  const header = records[0]!.values.map((h) => h.trim());
  const errors: ImportError[] = [];
  const unknown = header.filter(
    (h) => !(BASE_COLUMNS as readonly string[]).includes(h) && !h.startsWith("specs."),
  );
  if (unknown.length)
    errors.push({ line: 1, messages: [`colunas desconhecidas: ${unknown.join(", ")}`] });
  for (const required of ["type", "brand", "model"]) {
    if (!header.includes(required))
      errors.push({ line: 1, messages: [`coluna obrigatória ausente: ${required}`] });
  }
  if (errors.length) return { parts: [], errors };

  const parts: CatalogPart[] = [];
  const seen = new Map<string, number>();

  for (const { line, values } of records.slice(1)) {
    const messages: string[] = [];
    if (values.length !== header.length) {
      errors.push({ line, messages: [`esperava ${header.length} colunas, veio ${values.length}`] });
      continue;
    }
    const cell = (name: string) => {
      const i = header.indexOf(name);
      const v = i >= 0 ? values[i]!.trim() : "";
      return v === "" ? undefined : v;
    };

    const type = parseType(cell("type") ?? "");
    if (!type) messages.push(`tipo inválido: "${cell("type") ?? ""}"`);

    let specs: Record<string, unknown> = {};
    const specsJson = cell("specs");
    if (specsJson) {
      try {
        specs = JSON.parse(specsJson) as Record<string, unknown>;
      } catch {
        messages.push("coluna specs não é um JSON válido");
      }
    }
    header.forEach((h, i) => {
      if (!h.startsWith("specs.")) return;
      const raw = values[i]!;
      if (raw.trim() === "") return;
      try {
        setPath(specs, h.slice("specs.".length).split("."), coerceCell(raw));
      } catch {
        messages.push(`${h}: JSON inválido`);
      }
    });

    if (messages.length) {
      errors.push({ line, messages });
      continue;
    }

    wrapArrayFields(type!, specs);
    const result = safeParsePart({
      type,
      brand: cell("brand"),
      model: cell("model"),
      slug: cell("slug"),
      mpn: cell("mpn"),
      ean: cell("ean"),
      imageUrl: cell("imageUrl"),
      specs,
    });
    if (!result.ok) {
      errors.push({ line, messages: result.issues });
      continue;
    }
    const prev = seen.get(result.part.slug);
    if (prev) {
      errors.push({ line, messages: [`slug "${result.part.slug}" repetido (linha ${prev})`] });
      continue;
    }
    seen.set(result.part.slug, line);
    parts.push(result.part);
  }
  return { parts, errors };
}
