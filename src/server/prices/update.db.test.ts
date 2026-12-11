import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { RawOffer } from "@/domain/pricing";
import type { PriceSource } from "@/integrations/prices/types";
import { createPrismaClient } from "@/server/prisma";
import { runPriceUpdate } from "./update";

// Teste contra o Postgres de verdade (o CI sobe um). Usa dados próprios e limpa no fim.
const hasDb = Boolean(process.env.DATABASE_URL);
const db = hasDb ? createPrismaClient() : (null as never);
const STORE = "teste-precos";
const PART = "teste-precos-ryzen-5-7600";

function source(offers: RawOffer[], complete = true): PriceSource {
  return {
    id: `csv:${STORE}`,
    label: "teste",
    kind: "CSV",
    storeSlugs: [STORE],
    complete,
    async *fetchOffers() {
      yield* offers;
    },
  };
}

const offer = (over: Partial<RawOffer> = {}): RawOffer => ({
  storeSlug: STORE,
  externalId: "x1",
  title: "Processador TesteMarca Ryzen 5 7600 AM5",
  priceCents: 100000,
  pixPriceCents: 90000,
  installments: 10,
  installmentCents: 10000,
  url: "https://loja.test/x1",
  inStock: true,
  condition: "NEW",
  ...over,
});

async function cleanup() {
  await db.store.deleteMany({ where: { slug: STORE } });
  await db.part.deleteMany({ where: { slug: PART } });
}

describe.skipIf(!hasDb)("runPriceUpdate (banco)", () => {
  beforeAll(async () => {
    await cleanup();
    await db.store.create({
      data: { slug: STORE, name: "Loja Teste", website: "https://loja.test" },
    });
    await db.part.create({
      data: { slug: PART, type: "CPU", brand: "TesteMarca", model: "Ryzen 5 7600", specs: {} },
    });
  });
  afterAll(async () => {
    await cleanup();
    await db.$disconnect();
  });

  const run = (offers: RawOffer[], complete = true) =>
    runPriceUpdate(db, [source(offers, complete)], {
      affiliate: { [STORE]: "https://rede.test/c?u={url}" },
    });

  it("grava oferta, histórico, link de afiliado e a execução", async () => {
    const [s] = await run([offer(), offer({ externalId: "lixo", title: "Mouse RGB 7200" })]);
    expect(s).toMatchObject({ ok: true, seen: 2, saved: 1, unmatched: 1 });
    const o = await db.offer.findFirstOrThrow({
      where: { store: { slug: STORE } },
      include: { history: true, part: true },
    });
    expect(o.part.slug).toBe(PART);
    expect(o.matchStatus).toBe("AUTO");
    expect(o.source).toBe("CSV");
    expect(o.affiliateUrl).toBe("https://rede.test/c?u=https%3A%2F%2Floja.test%2Fx1");
    expect(o.history).toHaveLength(1);
    const runRow = await db.priceSourceRun.findFirstOrThrow({ where: { store: { slug: STORE } } });
    expect(runRow).toMatchObject({
      ok: true,
      offersSeen: 2,
      offersSaved: 1,
      source: `csv:${STORE}`,
    });
  });

  it("só grava histórico quando o preço muda", async () => {
    await run([offer()]);
    await run([offer({ priceCents: 95000, pixPriceCents: 85500 })]);
    const o = await db.offer.findFirstOrThrow({
      where: { store: { slug: STORE } },
      include: { history: { orderBy: { capturedAt: "asc" } } },
    });
    expect(o.priceCents).toBe(95000);
    expect(o.history.map((h) => h.priceCents)).toEqual([100000, 95000]);
  });

  it("feed completo marca sem estoque o que sumiu", async () => {
    const [s] = await run([offer({ externalId: "x2", url: "https://loja.test/x2" })]);
    expect(s?.outOfStock).toBe(1);
    const x1 = await db.offer.findFirstOrThrow({
      where: { externalId: "x1", store: { slug: STORE } },
    });
    expect(x1.inStock).toBe(false);
  });

  it("rejeitado no admin não volta", async () => {
    await db.offer.updateMany({
      where: { store: { slug: STORE } },
      data: { matchStatus: "REJECTED" },
    });
    const [s] = await run([
      offer({ externalId: "x2", url: "https://loja.test/x2", priceCents: 1 }),
    ]);
    expect(s).toMatchObject({ saved: 0, skipped: 1 });
  });

  it("fonte que falha não derruba e fica registrada", async () => {
    const broken: PriceSource = {
      ...source([]),
      async *fetchOffers() {
        throw new Error("feed fora do ar");
      },
    };
    const [s] = await runPriceUpdate(db, [broken]);
    expect(s).toMatchObject({ ok: false, error: "feed fora do ar" });
    const last = await db.priceSourceRun.findFirstOrThrow({
      where: { store: { slug: STORE } },
      orderBy: { startedAt: "desc" },
    });
    expect(last).toMatchObject({ ok: false, error: "feed fora do ar" });
  });
});
