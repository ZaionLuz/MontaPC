import { describe, expect, it } from "vitest";
import {
  alertInputSchema,
  confirmEmail,
  priceEmail,
  shouldNotify,
  type AlertState,
} from "./alerts";

const now = new Date("2026-12-11T12:00:00Z");
const day = 24 * 3600 * 1000;
const base: AlertState = {
  targetCents: 100000,
  confirmedAt: new Date(now.getTime() - day),
  unsubscribedAt: null,
  lastNotifiedAt: null,
  lastNotifiedCents: null,
};

describe("shouldNotify", () => {
  it("avisa quando chega no alvo", () => {
    expect(shouldNotify(base, 100000, now)).toBe(true);
    expect(shouldNotify(base, 100001, now)).toBe(false);
  });
  it("não avisa sem confirmação, cancelado ou sem preço", () => {
    expect(shouldNotify({ ...base, confirmedAt: null }, 1, now)).toBe(false);
    expect(shouldNotify({ ...base, unsubscribedAt: now }, 1, now)).toBe(false);
    expect(shouldNotify(base, null, now)).toBe(false);
  });
  it("depois de avisar, só se cair mais e passadas 24h", () => {
    const told = {
      ...base,
      lastNotifiedAt: new Date(now.getTime() - 2 * day),
      lastNotifiedCents: 95000,
    };
    expect(shouldNotify(told, 95000, now)).toBe(false);
    expect(shouldNotify(told, 94000, now)).toBe(true);
    expect(
      shouldNotify({ ...told, lastNotifiedAt: new Date(now.getTime() - 3600_000) }, 90000, now),
    ).toBe(false);
  });
});

describe("alertInputSchema", () => {
  it("normaliza e-mail e valor em reais", () => {
    const r = alertInputSchema.parse({
      email: " Eu@Ex.com ",
      partSlug: "x",
      target: "1.299,90",
      consent: "on",
    });
    expect(r).toEqual({ email: "eu@ex.com", partSlug: "x", target: 129990, consent: "on" });
  });
  it("exige consentimento e valor válido", () => {
    expect(
      alertInputSchema.safeParse({ email: "a@b.co", partSlug: "x", target: "5", consent: "on" })
        .success,
    ).toBe(false);
    expect(
      alertInputSchema.safeParse({ email: "a@b.co", partSlug: "x", target: "500" }).success,
    ).toBe(false);
  });
});

describe("textos", () => {
  it("confirmação e aviso têm os links", () => {
    expect(confirmEmail("RTX", "R$ 1.000", "https://x/c").text).toContain("https://x/c");
    const p = priceEmail({
      partName: "RTX",
      priceText: "R$ 900",
      storeName: "KaBuM!",
      partLink: "https://x/p",
      unsubscribeLink: "https://x/u",
    });
    expect(p.subject).toBe("Baixou: RTX por R$ 900");
    expect(p.text).toContain("https://x/u");
  });
});
