/**
 * Importa peças de um CSV.
 *   pnpm parts:import caminho.csv            valida e grava (aborta se houver erro)
 *   pnpm parts:import caminho.csv --dry-run  só valida
 *   pnpm parts:import caminho.csv --partial  grava as linhas válidas mesmo com erros
 * Formato: veja catalog/examples/parts-example.csv e o README.
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { importPartsFromCsv } from "@/domain/catalog";
import { upsertParts } from "@/server/catalog/upsert-parts";
import { createPrismaClient } from "@/server/prisma";

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const dryRun = args.includes("--dry-run");
  const partial = args.includes("--partial");
  if (!file) {
    console.error("Uso: pnpm parts:import <arquivo.csv> [--dry-run] [--partial]");
    process.exit(2);
  }

  const { parts, errors } = importPartsFromCsv(await readFile(file, "utf8"));
  for (const e of errors) console.error(`linha ${e.line}: ${e.messages.join("; ")}`);
  console.log(`${parts.length} peça(s) válida(s), ${errors.length} linha(s) com erro.`);

  if (dryRun) process.exit(errors.length ? 1 : 0);
  if (errors.length && !partial) {
    console.error("Nada foi gravado. Corrija os erros ou use --partial.");
    process.exit(1);
  }

  const db = createPrismaClient();
  try {
    const r = await upsertParts(db, parts);
    console.log(`Gravado: ${r.created} nova(s), ${r.updated} atualizada(s).`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
