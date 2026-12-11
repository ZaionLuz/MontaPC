"use server";

import { redirect } from "next/navigation";
import { confirmAlert, unsubscribeAlert } from "@/server/alerts";
import { db } from "@/server/db";

export async function confirmAlertAction(form: FormData) {
  const r = await confirmAlert(db, String(form.get("t") ?? ""));
  redirect(
    r ? `/alertas/confirmar?ok=1&p=${encodeURIComponent(r.partSlug)}` : "/alertas/confirmar?erro=1",
  );
}

export async function unsubscribeAlertAction(form: FormData) {
  const r = await unsubscribeAlert(db, String(form.get("t") ?? ""));
  redirect(r ? "/alertas/cancelar?ok=1" : "/alertas/cancelar?erro=1");
}
