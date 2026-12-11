import { describe, expect, it } from "vitest";
import {
  adminSecret,
  constantTimeEqual,
  SESSION_TTL_MS,
  signSession,
  verifySession,
} from "./session-token";

describe("sessão do admin", () => {
  it("assina e valida", async () => {
    const t = await signSession("s3gredo", 1000);
    expect(await verifySession("s3gredo", t, 2000)).toBe(true);
  });

  it("recusa token expirado, adulterado ou de outro segredo", async () => {
    const t = await signSession("s3gredo", 1000);
    expect(await verifySession("s3gredo", t, 1000 + SESSION_TTL_MS + 1)).toBe(false);
    const [exp, sig] = t.split(".");
    expect(await verifySession("s3gredo", `${Number(exp) + 1}.${sig}`, 2000)).toBe(false);
    expect(await verifySession("outro", t, 2000)).toBe(false);
    expect(await verifySession("s3gredo", "lixo", 2000)).toBe(false);
    expect(await verifySession(null, t, 2000)).toBe(false);
  });

  it("sem ADMIN_PASSWORD não há segredo; trocar a senha muda o segredo", () => {
    expect(adminSecret({})).toBeNull();
    expect(adminSecret({ ADMIN_PASSWORD: "a" })).not.toBe(adminSecret({ ADMIN_PASSWORD: "b" }));
    expect(adminSecret({ ADMIN_PASSWORD: "a", ADMIN_SESSION_SECRET: "x" })).toBe("x");
  });

  it("compara em tempo constante", () => {
    expect(constantTimeEqual("abc", "abc")).toBe(true);
    expect(constantTimeEqual("abc", "abd")).toBe(false);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
  });
});
