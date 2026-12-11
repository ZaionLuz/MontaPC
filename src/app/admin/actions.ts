"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CsvFeedSource } from "@/integrations/feeds/feed-source";
import { requireAdmin } from "@/server/admin/auth";
import {
  ADMIN_COOKIE,
  adminSecret,
  constantTimeEqual,
  SESSION_TTL_MS,
  signSession,
} from "@/server/admin/session-token";
import { CATALOG_TAG } from "@/server/catalog/queries";
import { db } from "@/server/db";
import { runConfiguredUpdate } from "@/server/prices/run";
import type { SourceSummary } from "@/server/prices/update";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const password = process.env.ADMIN_PASSWORD;
  const secret = adminSecret(process.env);
  if (!password || !secret)
    return { error: "Admin desativado: defina ADMIN_PASSWORD no ambiente." };
  const typed = String(form.get("password") ?? "");
  if (!constantTimeEqual(typed, password)) {
    await new Promise((r) => setTimeout(r, 800)); // freia tentativa e erro
    return { error: "Senha incorreta." };
  }
  (await cookies()).set(ADMIN_COOKIE, await signSession(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  redirect("/admin");
}

export async function logoutAction() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

export type UpdateState = { summaries?: SourceSummary[]; error?: string };

export async function updatePricesAction(): Promise<UpdateState> {
  await requireAdmin();
  try {
    const summaries = await runConfiguredUpdate();
    revalidatePath("/admin");
    return { summaries };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

const MAX_CSV_BYTES = 5 * 1024 * 1024;

export async function uploadCsvAction(_prev: UpdateState, form: FormData): Promise<UpdateState> {
  await requireAdmin();
  const store = String(form.get("store") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha um arquivo CSV." };
  if (file.size > MAX_CSV_BYTES) return { error: "Arquivo maior que 5 MB." };
  if (!(await db.store.findUnique({ where: { slug: store } }))) return { error: "Loja inválida." };
  try {
    const source = new CsvFeedSource(store, { text: await file.text() });
    const summaries = await runConfiguredUpdate([source]);
    revalidatePath("/admin");
    return { summaries };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

const reviewSchema = z.object({
  offerId: z.string().min(1),
  partId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
});

export async function reviewOfferAction(form: FormData) {
  await requireAdmin();
  const input = reviewSchema.parse(Object.fromEntries(form));
  if (input.decision === "approve") {
    await db.offer.update({
      where: { id: input.offerId },
      data: { matchStatus: "APPROVED", partId: input.partId, matchConfidence: 1 },
    });
  } else {
    await db.offer.update({ where: { id: input.offerId }, data: { matchStatus: "REJECTED" } });
  }
  revalidateTag(CATALOG_TAG, "max");
  revalidatePath("/admin/revisao");
}

const usedSchema = z.object({
  partId: z.string().min(1),
  platform: z.enum(["OLX", "Facebook Marketplace", "Enjoei", "Mercado Livre (usado)", "Outro"]),
  url: z.url().refine((u) => u.startsWith("https://"), "use um link https"),
  price: z
    .string()
    .transform((t) => Math.round(Number(t.replace(/\./g, "").replace(",", ".")) * 100))
    .pipe(z.number().int().positive()),
  city: z.string().max(80).optional(),
  note: z.string().max(200).optional(),
});

export type UsedState = { ok?: boolean; error?: string };

export async function addUsedOfferAction(_prev: UsedState, form: FormData): Promise<UsedState> {
  await requireAdmin();
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => v !== ""));
  const parsed = usedSchema.safeParse(raw);
  if (!parsed.success)
    return {
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  const { price, ...data } = parsed.data;
  await db.manualOffer.create({ data: { ...data, priceCents: price } });
  revalidateTag(CATALOG_TAG, "max");
  revalidatePath("/admin/usados");
  return { ok: true };
}

export async function toggleUsedOfferAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const offer = await db.manualOffer.findUnique({ where: { id } });
  if (!offer) return;
  await db.manualOffer.update({ where: { id }, data: { active: !offer.active } });
  revalidateTag(CATALOG_TAG, "max");
  revalidatePath("/admin/usados");
}
