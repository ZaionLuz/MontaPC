/**
 * Parser CSV (RFC 4180) sem dependências.
 * Suporta aspas, aspas escapadas (""), quebras de linha dentro de aspas, CRLF e BOM.
 * Detecta ";" (Excel pt-BR) ou "," pela primeira linha.
 */
export function detectDelimiter(text: string): "," | ";" {
  const firstLine = text.replace(/^﻿/, "").split(/\r?\n/, 1)[0] ?? "";
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;
  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ",") commas++;
    else if (!inQuotes && ch === ";") semicolons++;
  }
  return semicolons > commas ? ";" : ",";
}

export type CsvRecord = { line: number; values: string[] };

export function parseCsv(text: string, delimiter = detectDelimiter(text)): CsvRecord[] {
  const src = text.replace(/^﻿/, "");
  const records: CsvRecord[] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let line = 1;
  let rowStart = 1;

  const endRow = () => {
    row.push(field);
    field = "";
    if (!(row.length === 1 && row[0] === "")) records.push({ line: rowStart, values: row });
    row = [];
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === "") inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\r" && src[i + 1] === "\n") {
      // CRLF: o \n fecha a linha
    } else if (ch === "\n" || ch === "\r") {
      endRow();
      line++;
      rowStart = line;
    } else field += ch;
  }
  if (inQuotes) throw new Error(`CSV inválido: aspas não fechadas (linha ${rowStart})`);
  if (field !== "" || row.length > 0) endRow();
  return records;
}
