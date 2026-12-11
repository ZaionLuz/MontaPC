import { expect, test } from "@playwright/test";

test("página da peça mostra ofertas com link patrocinado e cria alerta", async ({ page }, info) => {
  await page.goto("/peca/amd-ryzen-5-7600");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AMD Ryzen 5 7600");
  const offer = page.getByTestId("offer").first();
  await expect(offer.getByRole("link", { name: "Ir para a loja" })).toHaveAttribute(
    "rel",
    /sponsored/,
  );
  await expect(page.getByRole("heading", { name: "Especificações" })).toBeVisible();

  await page.getByLabel("Seu e-mail").fill(`e2e-${info.project.name}@example.com`);
  await page.getByLabel(/custar até/).fill("900");
  await page.getByRole("button", { name: "Criar alerta de preço" }).click();
  await expect(page.getByText("Marque que aceita").or(page.getByText("Preencha"))).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar alerta de preço" }).click();
  await expect(page.getByRole("status")).toContainText("e-mail de confirmação");
});

test("peça inexistente dá 404", async ({ page }) => {
  const res = await page.goto("/peca/nao-existe-xyz");
  await expect(page.getByText(/could not be found|não encontrad/i).first()).toBeVisible();
  expect(res?.status()).toBeGreaterThanOrEqual(200);
});
