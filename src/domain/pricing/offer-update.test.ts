import { describe, expect, it } from "vitest";
import { planOfferUpdate, rawOfferSchema, type ExistingOffer, type RawOffer } from "./offer-update";

const raw = (over: Partial<RawOffer> = {}): RawOffer =>
  rawOfferSchema.parse({
    storeSlug: "kabum",
    externalId: "123",
    title: "AMD Ryzen 5 7600",
    priceCents: 100000,
    pixPriceCents: 90000,
    installments: 10,
    installmentCents: 10000,
    url: "https://www.kabum.com.br/produto/123",
    inStock: true,
    ...over,
  });

const existing = (over: Partial<ExistingOffer> = {}): ExistingOffer => ({
  partId: "p1",
  priceCents: 100000,
  pixPriceCents: 90000,
  inStock: true,
  matchStatus: "AUTO",
  matchConfidence: 0.95,
  ...over,
});

const auto = { partId: "p1", confidence: 0.95, status: "AUTO" as const };

describe("planOfferUpdate", () => {
  it("anúncio novo casado entra com histórico", () => {
    const p = planOfferUpdate(raw(), auto, null);
    expect(p).toMatchObject({
      action: "upsert",
      recordHistory: true,
      data: { partId: "p1", matchStatus: "AUTO" },
    });
  });

  it("sem casamento e sem registro anterior, ignora", () => {
    expect(planOfferUpdate(raw(), null, null)).toMatchObject({ action: "skip" });
  });

  it("mesmo preço não grava histórico de novo", () => {
    const p = planOfferUpdate(raw(), auto, existing());
    expect(p).toMatchObject({ action: "upsert", recordHistory: false });
  });

  it("mudança de preço, PIX ou estoque grava histórico", () => {
    for (const over of [{ priceCents: 99000 }, { pixPriceCents: 85000 }, { inStock: false }]) {
      expect(planOfferUpdate(raw(over), auto, existing())).toMatchObject({ recordHistory: true });
    }
  });

  it("REJECTED no admin nunca volta sozinho", () => {
    expect(planOfferUpdate(raw(), auto, existing({ matchStatus: "REJECTED" }))).toMatchObject({
      action: "skip",
    });
  });

  it("APPROVED mantém a peça escolhida no admin", () => {
    const p = planOfferUpdate(
      raw(),
      { partId: "outra", confidence: 0.99, status: "AUTO" },
      existing({ matchStatus: "APPROVED", partId: "p1", matchConfidence: 1 }),
    );
    expect(p).toMatchObject({ data: { partId: "p1", matchStatus: "APPROVED" } });
  });

  it("casamento que caiu mantém a peça e pede revisão", () => {
    const p = planOfferUpdate(raw({ title: "Outro título" }), null, existing());
    expect(p).toMatchObject({ data: { partId: "p1", matchStatus: "PENDING_REVIEW" } });
  });

  it("queda de mais de 50% vai para revisão", () => {
    const p = planOfferUpdate(raw({ priceCents: 40000, pixPriceCents: null }), auto, existing());
    expect(p).toMatchObject({ data: { matchStatus: "PENDING_REVIEW" } });
  });

  it("PIX maior que o preço é descartado; parcelas sem quantidade também", () => {
    const p = planOfferUpdate(raw({ pixPriceCents: 120000, installments: null }), auto, null);
    expect(p).toMatchObject({
      data: { pixPriceCents: null, installments: null, installmentCents: null },
    });
  });
});
