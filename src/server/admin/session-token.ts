/**
 * Sessão do /admin: cookie "expira.assinatura" (HMAC-SHA256). Usa Web Crypto para
 * rodar igual no proxy e nas server actions. Sem ADMIN_PASSWORD o admin fica fechado.
 */
export const ADMIN_COOKIE = "montapc_admin";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const enc = new TextEncoder();

function b64url(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/** Comparação em tempo constante para strings do mesmo tamanho. */
export function constantTimeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Segredo de assinatura: ADMIN_SESSION_SECRET ou derivado da senha (trocar a senha derruba sessões). */
export function adminSecret(env: Record<string, string | undefined>): string | null {
  if (!env.ADMIN_PASSWORD) return null;
  return env.ADMIN_SESSION_SECRET || `montapc-admin:${env.ADMIN_PASSWORD}`;
}

export async function signSession(secret: string, now = Date.now()): Promise<string> {
  const exp = String(now + SESSION_TTL_MS);
  return `${exp}.${await hmac(secret, exp)}`;
}

export async function verifySession(
  secret: string | null,
  token: string | undefined,
  now = Date.now(),
): Promise<boolean> {
  if (!secret || !token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < now) return false;
  return constantTimeEqual(sig, await hmac(secret, exp));
}
