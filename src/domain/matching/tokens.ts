/** Tokenização de títulos de anúncio e nomes de peça para casamento. */

const UNIT_ALIASES: [RegExp, string][] = [
  [/^(\d+)g$/, "$1gb"],
  [/^(\d+)t$/, "$1tb"],
  [/^(\d+)mhz$/, "$1mhz"],
  [/^(\d+)mts$/, "$1mhz"],
  [/^(\d+)w$/, "$1w"],
];

/** Palavras que aparecem em títulos mas não identificam o produto. */
export const NOISE = new Set([
  "placa",
  "de",
  "da",
  "do",
  "video",
  "mae",
  "memoria",
  "ram",
  "processador",
  "fonte",
  "gabinete",
  "cooler",
  "para",
  "pc",
  "gamer",
  "com",
  "e",
  "sem",
  "the",
  "edition",
  "novo",
  "original",
  "lacrado",
  "nf",
  "nota",
  "fiscal",
  "garantia",
  "envio",
  "imediato",
  "pronta",
  "entrega",
  "box",
  "desktop",
  "ssd",
  "hd",
  "interno",
  "air",
  "water",
  "watercooler",
  "cpu",
  "gpu",
  "cor",
  "preto",
  "black",
  "branco",
  "white",
]);

/** Sufixos que mudam o produto: "RTX 4060" ≠ "RTX 4060 Ti". */
export const MODIFIERS = new Set([
  "ti",
  "super",
  "xt",
  "xtx",
  "gre",
  "x3d",
  "ii",
  "iii",
  "v2",
  "v3",
]);

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ");
}

export function tokenize(text: string): string[] {
  const raw = normalizeText(text)
    .replace(/(\d+)\s*(gb|tb|mhz|mt\/s|w)\b/g, "$1$2")
    .replace(/mt\/s/g, "mts")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return raw.map((t) => {
    for (const [re, to] of UNIT_ALIASES) if (re.test(t)) return t.replace(re, to);
    return t;
  });
}

/** Peso do token: números e códigos de modelo identificam mais que palavras. */
export function tokenWeight(token: string): number {
  if (NOISE.has(token)) return 0;
  if (/\d/.test(token)) return 2;
  return 1;
}

/** "2x8gb": kit com mais de um módulo/unidade. */
export function isKit(token: string): boolean {
  return /^\d+x\d+(gb|tb)$/.test(token);
}

export function isCapacity(token: string): boolean {
  return /^\d+(gb|tb)$/.test(token);
}

/** "BX8071512400F" e "bx80715-12400f" viram a mesma coisa. */
export function normalizeCode(code: string | null | undefined): string {
  return (code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
