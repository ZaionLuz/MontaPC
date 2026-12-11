import { z } from "@/domain/zod";

export const alertInputSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("e-mail inválido")),
  partSlug: z.string().min(1).max(200),
  /** Preço-alvo em reais, aceita "1.299,90". */
  target: z
    .string()
    .transform((t) => Math.round(Number(t.replace(/\./g, "").replace(",", ".")) * 100))
    .pipe(z.number().int().min(1000, "valor mínimo: R$ 10").max(10_000_000)),
  consent: z.literal("on", { error: "Marque que aceita receber o e-mail." }),
});

export interface AlertState {
  targetCents: number;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  lastNotifiedAt: Date | null;
  lastNotifiedCents: number | null;
}

export const MIN_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * Avisa quando o menor preço chega no alvo. Depois de avisar, só avisa de novo se cair
 * abaixo do último preço avisado, e no máximo uma vez por dia.
 */
export function shouldNotify(a: AlertState, bestCents: number | null, now: Date): boolean {
  if (!a.confirmedAt || a.unsubscribedAt || bestCents === null) return false;
  if (bestCents > a.targetCents) return false;
  if (a.lastNotifiedAt === null || a.lastNotifiedCents === null) return true;
  if (now.getTime() - a.lastNotifiedAt.getTime() < MIN_INTERVAL_MS) return false;
  return bestCents < a.lastNotifiedCents;
}

export function confirmEmail(partName: string, targetText: string, link: string) {
  return {
    subject: `Confirme seu alerta de preço: ${partName}`,
    text: [
      `Você pediu para ser avisado quando ${partName} chegar a ${targetText}.`,
      "",
      `Confirme aqui: ${link}`,
      "",
      "Se não foi você, ignore este e-mail. Sem confirmação, não enviamos nada.",
    ].join("\n"),
  };
}

export function priceEmail(p: {
  partName: string;
  priceText: string;
  storeName: string;
  partLink: string;
  unsubscribeLink: string;
}) {
  return {
    subject: `Baixou: ${p.partName} por ${p.priceText}`,
    text: [
      `${p.partName} está por ${p.priceText} no PIX (${p.storeName}).`,
      "",
      `Ver ofertas: ${p.partLink}`,
      "",
      "Preços mudam rápido; confira na loja antes de comprar.",
      `Cancelar este alerta: ${p.unsubscribeLink}`,
    ].join("\n"),
  };
}
