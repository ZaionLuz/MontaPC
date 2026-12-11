import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ConsoleEmailSender } from "@/integrations/email/email";
import { createPrismaClient } from "@/server/prisma";
import { checkAlerts, confirmAlert, createAlert, unsubscribeAlert } from "./alerts";

const hasDb = Boolean(process.env.DATABASE_URL);
const db = hasDb ? createPrismaClient() : (null as never);
const PART = "teste-alerta-gpu";
const STORE = "teste-alerta-loja";
const EMAIL = "alerta-teste@example.com";

async function cleanup() {
  await db.priceAlert.deleteMany({ where: { email: EMAIL } });
  await db.store.deleteMany({ where: { slug: STORE } });
  await db.part.deleteMany({ where: { slug: PART } });
}

describe.skipIf(!hasDb)("alertas (banco)", () => {
  const mail = new ConsoleEmailSender();
  beforeAll(async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    await cleanup();
    const part = await db.part.create({
      data: { slug: PART, type: "GPU", brand: "Teste", model: "GPU 1", specs: {} },
    });
    const store = await db.store.create({
      data: { slug: STORE, name: "Loja Teste", website: "https://t.test" },
    });
    await db.offer.create({
      data: {
        partId: part.id,
        storeId: store.id,
        externalId: "a1",
        title: "x",
        priceCents: 120000,
        pixPriceCents: 110000,
        url: "https://t.test/a1",
        source: "CSV",
      },
    });
  });
  afterAll(async () => {
    await cleanup();
    await db.$disconnect();
  });

  it("fluxo completo: criar, confirmar, avisar uma vez, cancelar", async () => {
    expect(await createAlert(db, mail, { email: EMAIL, partSlug: PART, target: 115000 })).toEqual({
      ok: true,
    });
    expect(mail.sent.at(-1)?.subject).toMatch(/Confirme/);
    const token = /t=([\w-]+)/.exec(mail.sent.at(-1)!.text)![1]!;

    expect((await checkAlerts(db, mail)).sent).toBe(0); // sem confirmação
    expect(await confirmAlert(db, token)).toMatchObject({ partSlug: PART });
    expect((await checkAlerts(db, mail)).sent).toBe(1);
    expect(mail.sent.at(-1)?.subject).toBe("Baixou: Teste GPU 1 por R$ 1.100,00");
    expect((await checkAlerts(db, mail)).sent).toBe(0); // já avisado

    expect(await unsubscribeAlert(db, token)).toEqual({ partName: "Teste GPU 1" });
    expect(await confirmAlert(db, token)).toBeNull();
    expect(
      await createAlert(db, mail, { email: EMAIL, partSlug: "nao-existe", target: 1000 }),
    ).toMatchObject({ ok: false });
  });
});
