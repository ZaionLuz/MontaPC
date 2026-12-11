import "server-only";
import { revalidateTag } from "next/cache";
import { parseAffiliateTemplates } from "@/integrations/affiliate/links";
import type { PriceSource } from "@/integrations/prices/types";
import { CATALOG_TAG } from "@/server/catalog/queries";
import { emailSenderFromEnv } from "@/integrations/email/email";
import { checkAlerts } from "@/server/alerts";
import { db } from "@/server/db";
import { sourcesFromEnv } from "./sources";
import { runPriceUpdate } from "./update";

/** Atualização usada pelo cron e pelo botão do /admin; invalida o catálogo em cache. */
export async function runConfiguredUpdate(sources: PriceSource[] = sourcesFromEnv(db)) {
  const summaries = await runPriceUpdate(db, sources, {
    affiliate: parseAffiliateTemplates(process.env.AFFILIATE_LINKS),
  });
  if (summaries.some((s) => s.saved > 0 || s.outOfStock > 0)) revalidateTag(CATALOG_TAG, "max");
  const alerts = await checkAlerts(db, emailSenderFromEnv()).catch((e: Error) => {
    console.error("[alertas]", e.message);
    return null;
  });
  if (alerts) console.log(`[alertas] ${alerts.checked} ativos, ${alerts.sent} avisados`);
  return summaries;
}
