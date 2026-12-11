import { expect, test } from "@playwright/test";
import path from "node:path";

const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "e2e-admin";

test("admin exige senha, mostra o painel e importa CSV de ofertas", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.getByLabel("Senha do admin").fill("errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Senha incorreta.")).toBeVisible();

  await page.getByLabel("Senha do admin").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Painel de preços" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Pichau", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Importar CSV" }).click();
  await page.getByLabel("Loja").selectOption("pichau");
  await page
    .getByLabel(/Arquivo CSV/)
    .setInputFiles(path.join(__dirname, "fixtures/ofertas-pichau.csv"));
  await page.getByRole("button", { name: "Importar ofertas" }).click();
  await expect(page.getByTestId("update-summary")).toContainText("2 anúncios, 1 gravados");
});
