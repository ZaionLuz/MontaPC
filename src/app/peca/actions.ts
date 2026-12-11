"use server";

import { alertInputSchema } from "@/domain/alerts";
import { emailSenderFromEnv } from "@/integrations/email/email";
import { createAlert } from "@/server/alerts";
import { db } from "@/server/db";

export type AlertFormState = { ok?: boolean; error?: string };

export async function createAlertAction(
  _prev: AlertFormState,
  form: FormData,
): Promise<AlertFormState> {
  if (form.get("website")) return { ok: true }; // campo-isca para robôs
  const parsed = alertInputSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  try {
    const r = await createAlert(db, emailSenderFromEnv(), parsed.data);
    return r.ok ? { ok: true } : { error: r.error };
  } catch {
    return { error: "Não deu para criar o alerta agora. Tente de novo em instantes." };
  }
}
