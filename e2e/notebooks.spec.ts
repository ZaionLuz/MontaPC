import { expect, test } from "@playwright/test";

test("notebooks filtram por uso e preço, com motivo do aviso", async ({ page }) => {
  await page.goto("/notebooks?uso=jogos");
  const cards = page.getByTestId("notebook");
  await expect(cards.first()).toContainText("Atende bem");
  await expect(cards.last()).toContainText("Não recomendado");
  await expect(cards.last()).toContainText("Sem placa de vídeo dedicada");

  await page.goto("/notebooks?uso=jogos&ate=3500");
  for (const text of await cards.allInnerTexts()) expect(text).not.toContain("Legion");
});
