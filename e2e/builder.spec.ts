import { expect, test, type Page } from "@playwright/test";

async function pick(page: Page, slot: string, search: string, button = "Escolher") {
  const open = page
    .getByTestId(`slot-${slot}`)
    .getByRole("button", { name: /Escolher|Trocar|Adicionar/ });
  // No mobile a barra fixa de baixo cobre parte da lista; aciona pelo teclado.
  await open.focus();
  await open.press("Enter");
  const sheet = page.getByRole("dialog");
  await sheet.getByPlaceholder(/Buscar/).fill(search);
  await sheet
    .getByTestId("part-row")
    .first()
    .getByRole("button", { name: button, exact: true })
    .click();
  await expect(sheet).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/montar");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("monta um PC compatível, salva e abre o link", async ({ page }) => {
  await pick(page, "cpu", "Ryzen 5 7600");
  await pick(page, "motherboard", "B650");
  await pick(page, "ram", "DDR5");
  await pick(page, "gpu", "RTX 4060");
  await pick(page, "storage", "NVMe");
  await pick(page, "psu", "650");
  await pick(page, "case", "");

  await expect(page.getByTestId("slot-cpu")).toHaveAttribute("data-status", "ok");
  await expect(page.getByTestId("slot-motherboard")).toHaveAttribute("data-status", "ok");

  const summary = page
    .getByTestId("mobile-bar")
    .isVisible()
    .then(async (mobile) => {
      if (mobile) {
        await page.getByTestId("mobile-bar").press("Enter");
        return page.getByRole("dialog");
      }
      return page.locator("aside");
    });
  const box = await summary;
  await expect(box.getByTestId("total-pix")).toContainText("R$");
  await box.getByRole("button", { name: "Salvar e gerar link" }).click();
  const link = box.getByTestId("share-link");
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  expect(href).toMatch(/\/b\/[a-z0-9]{8}$/);

  await page.goto(href!);
  await expect(page.getByText("AMD Ryzen 5 7600").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar uma cópia" })).toBeVisible();
});

test("mostra peças incompatíveis só quando pedido, com o motivo", async ({ page }) => {
  await pick(page, "cpu", "Ryzen 5 7600");
  await page.getByTestId("slot-motherboard").getByRole("button", { name: "Escolher" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByPlaceholder(/Buscar/).fill("B760");
  await expect(sheet.getByTestId("part-row")).toHaveCount(0);

  await sheet.getByRole("switch").click();
  const row = sheet.getByTestId("part-row").first();
  await expect(row).toContainText(/soquete/i);
  await row.getByRole("button", { name: "Escolher mesmo assim" }).click();
  await expect(page.getByTestId("slot-motherboard")).toHaveAttribute("data-status", "error");
});

test("sugestão por orçamento abre editável no montador", async ({ page }) => {
  await page.goto("/simples?orcamento=4000&uso=jogos-1080p");
  await expect(page.getByTestId("suggestion").first()).toBeVisible();
  await page.getByRole("link", { name: "Editar no montador" }).first().click();
  await expect(page).toHaveURL(/\/montar\?s=/);
  await expect(page.getByTestId("slot-gpu")).not.toContainText("Escolher");
});

test("compra pronta calcula frete pelo CEP", async ({ page }) => {
  await page.goto("/simples?orcamento=5000&uso=jogos-1080p");
  await page.getByRole("link", { name: "Editar no montador" }).first().click();
  await page.waitForURL(/\/montar\?s=/);
  const base = page.url().replace("/montar?", "/comprar?");

  await page.goto(`${base}&cep=123`);
  await expect(page.getByText("CEP inválido").first()).toBeVisible();

  await page.goto(`${base}&cep=01310-100`);
  const first = page.getByTestId("scenario").first();
  await expect(first).toContainText("Menor preço");
  await expect(first.getByRole("link").first()).toHaveAttribute("rel", /sponsored/);
});
