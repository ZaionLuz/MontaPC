import { parseCsv } from "@/domain/catalog/csv";
import { rawOfferSchema, type RawOffer } from "./offer-update";

/** Colunas aceitas no feed de ofertas (nomes em pt ou en, sem acento/caixa). */
const COLUMNS: Record<string, keyof RawOffer> = {
  id: "externalId",
  sku: "externalId",
  externalid: "externalId",
  codigo: "externalId",
  title: "title",
  titulo: "title",
  nome: "title",
  name: "title",
  price: "priceCents",
  preco: "priceCents",
  pixprice: "pixPriceCents",
  precopix: "pixPriceCents",
  pix: "pixPriceCents",
  installments: "installments",
  parcelas: "installments",
  installmentprice: "installmentCents",
  valorparcela: "installmentCents",
  url: "url",
  link: "url",
  instock: "inStock",
  estoque: "inStock",
  disponivel: "inStock",
  availability: "inStock",
  ean: "ean",
  gtin: "ean",
  mpn: "mpn",
  codigofabricante: "mpn",
  condition: "condition",
  condicao: "condition",
  tipo: "type",
  type: "type",
};

const key = (h: string) =>
  h
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

/** "R$ 1.234,56", "1234.56", "1234,5" → centavos. */
export function parseMoney(text: string): number | null {
  let t = text.replace(/[^\d.,-]/g, "");
  if (!t) return null;
  const lastComma = t.lastIndexOf(",");
  const lastDot = t.lastIndexOf(".");
  if (lastComma > lastDot) t = t.replace(/\./g, "").replace(",", ".");
  else if (lastComma >= 0) t = t.replace(/,/g, "");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // "1.234" = mil e pouco
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

function parseStock(text: string): boolean {
  if (/^\d+$/.test(text.trim())) return Number(text.trim()) > 0;
  const v = key(text);
  if (!v) return true;
  return ["sim", "true", "yes", "instock", "emestoque", "disponivel", "s", "y"].includes(v);
}

function parseCondition(text: string): "NEW" | "REFURBISHED" | null {
  const v = key(text);
  if (!v || v === "new" || v === "novo") return "NEW";
  if (v === "refurbished" || v === "recondicionado") return "REFURBISHED";
  return null; // usado e afins ficam de fora do feed
}

export type FeedResult = { offers: RawOffer[]; errors: { line: number; message: string }[] };

/** Lê um feed CSV de ofertas de uma loja (afiliado ou exportado pela própria loja). */
export function parseOfferFeed(text: string, storeSlug: string): FeedResult {
  const [header, ...rows] = parseCsv(text);
  const result: FeedResult = { offers: [], errors: [] };
  if (!header) return result;
  const map = header.values.map((h) => COLUMNS[key(h)] ?? null);
  for (const required of ["externalId", "title", "priceCents", "url"] as const) {
    if (!map.includes(required)) {
      result.errors.push({ line: 1, message: `coluna obrigatória ausente: ${required}` });
    }
  }
  if (result.errors.length) return result;

  const seen = new Set<string>();
  for (const row of rows) {
    if (row.values.every((v) => !v.trim())) continue;
    const obj: Record<string, unknown> = { storeSlug, inStock: true };
    let skip = false;
    map.forEach((field, i) => {
      const cell = (row.values[i] ?? "").trim();
      if (!field || cell === "") return;
      switch (field) {
        case "priceCents":
        case "pixPriceCents":
        case "installmentCents":
          obj[field] = parseMoney(cell);
          break;
        case "installments":
          obj[field] = Number.parseInt(cell, 10) || null;
          break;
        case "inStock":
          obj[field] = parseStock(cell);
          break;
        case "condition": {
          const c = parseCondition(cell);
          if (!c) skip = true;
          else obj[field] = c;
          break;
        }
        default:
          obj[field] = cell;
      }
    });
    if (skip) continue;
    const parsed = rawOfferSchema.safeParse(obj);
    if (!parsed.success) {
      result.errors.push({
        line: row.line,
        message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      });
      continue;
    }
    if (seen.has(parsed.data.externalId)) {
      result.errors.push({ line: row.line, message: `id repetido: ${parsed.data.externalId}` });
      continue;
    }
    seen.add(parsed.data.externalId);
    result.offers.push(parsed.data);
  }
  return result;
}
