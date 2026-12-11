import type { CatalogPart, PartType, SpecsByType } from "../parts";

export type Facet = {
  key: string;
  label: string;
  /** Valor do filtro para a peça (string comparável). */
  value: (p: CatalogPart) => string | null;
};

const s =
  <T extends PartType>(_type: T, fn: (specs: SpecsByType[T]) => string | null) =>
  (p: CatalogPart) =>
    fn(p.specs as SpecsByType[T]);

const bucket = (v: number, steps: number[], unit: string) => {
  const step = [...steps].reverse().find((x) => v >= x);
  return step === undefined ? null : `${step}${unit}+`;
};

/** Filtros por specs de cada categoria. */
export const FACETS: Partial<Record<PartType, Facet[]>> = {
  CPU: [
    { key: "socket", label: "Soquete", value: s("CPU", (x) => x.socket) },
    {
      key: "igpu",
      label: "Vídeo integrado",
      value: s("CPU", (x) => (x.integratedGraphics ? "Com" : "Sem")),
    },
    {
      key: "cores",
      label: "Núcleos",
      value: s("CPU", (x) => bucket(x.cores, [4, 6, 8, 12, 16], "")),
    },
  ],
  MOTHERBOARD: [
    { key: "socket", label: "Soquete", value: s("MOTHERBOARD", (x) => x.socket) },
    { key: "formFactor", label: "Tamanho", value: s("MOTHERBOARD", (x) => x.formFactor) },
    { key: "memoryType", label: "Memória", value: s("MOTHERBOARD", (x) => x.memoryType) },
    { key: "wifi", label: "Wi-Fi", value: s("MOTHERBOARD", (x) => (x.wifi ? "Com" : "Sem")) },
  ],
  RAM: [
    { key: "type", label: "Tipo", value: s("RAM", (x) => x.type) },
    {
      key: "total",
      label: "Capacidade",
      value: s("RAM", (x) => `${x.modules * x.moduleSizeGB} GB`),
    },
  ],
  GPU: [
    { key: "brand", label: "Chip", value: s("GPU", (x) => x.chipBrand) },
    { key: "vram", label: "Memória de vídeo", value: s("GPU", (x) => `${x.vramGB} GB`) },
  ],
  STORAGE: [
    {
      key: "kind",
      label: "Tipo",
      value: s("STORAGE", (x) =>
        x.kind === "NVME" ? "SSD NVMe" : x.kind === "HDD" ? "HD" : "SSD SATA",
      ),
    },
    {
      key: "capacity",
      label: "Capacidade",
      value: s("STORAGE", (x) =>
        x.capacityGB >= 1000 ? `${x.capacityGB / 1000} TB` : `${x.capacityGB} GB`,
      ),
    },
  ],
  PSU: [
    { key: "watts", label: "Potência", value: s("PSU", (x) => `${x.wattage} W`) },
    { key: "eff", label: "Certificação", value: s("PSU", (x) => x.efficiency) },
  ],
  CASE: [{ key: "size", label: "Tamanho", value: s("CASE", (x) => x.size) }],
  COOLER: [
    {
      key: "kind",
      label: "Tipo",
      value: s("COOLER", (x) => (x.kind === "AIO" ? "Water cooler" : "A ar")),
    },
  ],
};

/** Opções de cada faceta, a partir das peças da lista (ordenadas, sem repetição). */
export function facetOptions(
  type: PartType,
  parts: CatalogPart[],
): { facet: Facet; options: string[] }[] {
  return (FACETS[type] ?? []).map((facet) => {
    const values = new Set<string>();
    for (const p of parts) {
      const v = facet.value(p);
      if (v) values.add(v);
    }
    const options = [...values].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    return { facet, options };
  });
}

export type PartQuery = {
  text?: string;
  brands?: string[];
  maxPriceCents?: number | null;
  facets?: Record<string, string>;
};

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filtra peças por texto (marca/modelo/specs), marca, preço máximo e facetas. */
export function matchesQuery(
  p: CatalogPart,
  priceCents: number | null,
  q: PartQuery,
  specText: string,
): boolean {
  if (q.text) {
    const hay = norm(`${p.brand} ${p.model} ${specText}`);
    if (
      !norm(q.text)
        .split(/\s+/)
        .filter(Boolean)
        .every((w) => hay.includes(w))
    )
      return false;
  }
  if (q.brands?.length && !q.brands.includes(p.brand)) return false;
  if (q.maxPriceCents && (priceCents === null || priceCents > q.maxPriceCents)) return false;
  for (const [key, wanted] of Object.entries(q.facets ?? {})) {
    if (!wanted) continue;
    const facet = FACETS[p.type]?.find((f) => f.key === key);
    if (facet && facet.value(p) !== wanted) return false;
  }
  return true;
}
