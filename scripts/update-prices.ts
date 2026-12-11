/**
 * Atualiza preços de todas as fontes configuradas.
 *   pnpm prices:update                     # todas as fontes do ambiente
 *   pnpm prices:update --only mercadolivre # só uma fonte (id)
 *   pnpm prices:update --csv kabum=feed.csv # CSV local de uma loja
 *   pnpm prices:update --dry-run           # não grava nada
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { CsvFeedSource } from "@/integrations/feeds/feed-source";
import { parseAffiliateTemplates } from "@/integrations/affiliate/links";
import { createPrismaClient } from "@/server/prisma";
import { sourcesFromEnv } from "@/server/prices/sources";
import { runPriceUpdate } from "@/server/prices/update";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const db = createPrismaClient();
  try {
    let sources = sourcesFromEnv(db);
    const csv = arg("--csv");
    if (csv) {
      const [store, file] = csv.split("=");
      if (!store || !file) throw new Error("use --csv loja=arquivo.csv");
      sources = [new CsvFeedSource(store, { text: readFileSync(file, "utf8") })];
    }
    const only = arg("--only");
    if (only) sources = sources.filter((s) => s.id === only);
    if (!sources.length) {
      console.log("Nenhuma fonte de preço configurada. Veja PRICE_FEEDS e ML_* no .env.example.");
      return;
    }
    const summaries = await runPriceUpdate(db, sources, {
      dryRun: process.argv.includes("--dry-run"),
      affiliate: parseAffiliateTemplates(process.env.AFFILIATE_LINKS),
    });
    if (summaries.some((s) => !s.ok)) process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
