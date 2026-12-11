export type Region = "SE" | "S" | "CO" | "NE" | "N";

export const REGION_LABEL: Record<Region, string> = {
  SE: "Sudeste",
  S: "Sul",
  CO: "Centro-Oeste",
  NE: "Nordeste",
  N: "Norte",
};

/** "01310-100" ou "01310100" → "01310100"; inválido → null. */
export function normalizeCep(text: string | null | undefined): string | null {
  const digits = (text ?? "").replace(/\D/g, "");
  return /^\d{8}$/.test(digits) && digits !== "00000000" ? digits : null;
}

export function formatCep(cep: string): string {
  return `${cep.slice(0, 5)}-${cep.slice(5)}`;
}

/** Região pela faixa de CEP dos Correios (aproximação suficiente para estimar frete). */
export function regionOfCep(cep: string): Region {
  const p = Number(cep.slice(0, 2));
  if (p <= 39) return "SE"; // SP, RJ, ES, MG
  if (p <= 65) return "NE"; // BA, SE, PE, AL, PB, RN, CE, PI, MA
  if (p <= 69) return "N"; // PA, AP, AM, RR, AC
  if (p <= 73) return "CO"; // DF, GO
  if (p <= 75) return "CO"; // GO
  if (p === 76) return "N"; // RO
  if (p === 77) return "N"; // TO
  if (p <= 79) return "CO"; // MT, MS
  return "S"; // PR, SC, RS
}
