import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { confirmEmail, priceEmail, shouldNotify } from "@/domain/alerts";
import { formatBRL } from "@/domain/pricing";
import type { EmailSender } from "@/integrations/email/email";

export const MAX_ALERTS_PER_EMAIL = 20;

export function siteUrl(env: NodeJS.ProcessEnv = process.env): string {
  return (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

const newToken = () => randomBytes(24).toString("base64url");

/** Cria (ou renova) o alerta e manda o e-mail de confirmação. Nada é enviado sem confirmar. */
export async function createAlert(
  db: PrismaClient,
  mail: EmailSender,
  input: { email: string; partSlug: string; target: number },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const part = await db.part.findUnique({
    where: { slug: input.partSlug },
    select: { id: true, brand: true, model: true },
  });
  if (!part) return { ok: false, error: "Peça não encontrada." };
  const count = await db.priceAlert.count({ where: { email: input.email, unsubscribedAt: null } });
  if (count >= MAX_ALERTS_PER_EMAIL)
    return { ok: false, error: "Limite de alertas para este e-mail." };

  const token = newToken();
  await db.priceAlert.upsert({
    where: { email_partId: { email: input.email, partId: part.id } },
    create: { email: input.email, partId: part.id, targetCents: input.target, token },
    update: {
      targetCents: input.target,
      token,
      confirmedAt: null,
      unsubscribedAt: null,
      lastNotifiedAt: null,
      lastNotifiedCents: null,
    },
  });
  const name = `${part.brand} ${part.model}`;
  await mail.send({
    to: input.email,
    ...confirmEmail(name, formatBRL(input.target), `${siteUrl()}/alertas/confirmar?t=${token}`),
  });
  return { ok: true };
}

export async function confirmAlert(db: PrismaClient, token: string) {
  const a = await db.priceAlert.findUnique({ where: { token }, include: { part: true } });
  if (!a || a.unsubscribedAt) return null;
  if (!a.confirmedAt)
    await db.priceAlert.update({ where: { id: a.id }, data: { confirmedAt: new Date() } });
  return {
    partName: `${a.part.brand} ${a.part.model}`,
    partSlug: a.part.slug,
    targetCents: a.targetCents,
  };
}

export async function unsubscribeAlert(db: PrismaClient, token: string) {
  const a = await db.priceAlert.findUnique({ where: { token }, include: { part: true } });
  if (!a) return null;
  if (!a.unsubscribedAt)
    await db.priceAlert.update({ where: { id: a.id }, data: { unsubscribedAt: new Date() } });
  return { partName: `${a.part.brand} ${a.part.model}` };
}

/** Roda depois de cada atualização de preços. Ofertas DEMO nunca disparam e-mail. */
export async function checkAlerts(db: PrismaClient, mail: EmailSender, now = new Date()) {
  const alerts = await db.priceAlert.findMany({
    where: { confirmedAt: { not: null }, unsubscribedAt: null },
    include: {
      part: {
        include: {
          offers: {
            where: {
              inStock: true,
              matchStatus: { in: ["AUTO", "APPROVED"] },
              source: { not: "DEMO" },
              store: { active: true },
            },
            include: { store: { select: { name: true } } },
          },
        },
      },
    },
  });
  let sent = 0;
  for (const a of alerts) {
    const best = a.part.offers
      .map((o) => ({ cents: o.pixPriceCents ?? o.priceCents, store: o.store.name }))
      .sort((x, y) => x.cents - y.cents)[0];
    if (!shouldNotify(a, best?.cents ?? null, now) || !best) continue;
    try {
      await mail.send({
        to: a.email,
        ...priceEmail({
          partName: `${a.part.brand} ${a.part.model}`,
          priceText: formatBRL(best.cents),
          storeName: best.store,
          partLink: `${siteUrl()}/peca/${a.part.slug}`,
          unsubscribeLink: `${siteUrl()}/alertas/cancelar?t=${a.token}`,
        }),
      });
      await db.priceAlert.update({
        where: { id: a.id },
        data: { lastNotifiedAt: now, lastNotifiedCents: best.cents },
      });
      sent++;
    } catch (e) {
      console.error(`[alertas] falha ao avisar ${a.id}:`, (e as Error).message);
    }
  }
  return { checked: alerts.length, sent };
}
