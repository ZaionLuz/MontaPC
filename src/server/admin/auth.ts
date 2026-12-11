import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, adminSecret, verifySession } from "./session-token";

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  await io(); // a validade depende do relógio: nunca no prerender
  return verifySession(adminSecret(process.env), token);
}

/** Toda página e action do admin chama isto, além do proxy. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
