import { test, expect } from "@playwright/test";
import { installProviderMocks } from "./helpers/mockProvider.js";
import { openMarketplaceTab, prepareMarketplacePage } from "./helpers/marketplaceNav.js";

test.describe("Provider marketplace analytics", () => {
  test("/marketplaces → Аналитика рендерится", async ({ page }) => {
    await prepareMarketplacePage(page, { advanced: true });
    await installProviderMocks(page, { providerSphere: "marketplaces" });

    await page.goto("/marketplaces");
    await expect(page.getByRole("heading", { name: "Маркетплейсы" })).toBeVisible({
      timeout: 20_000,
    });

    await openMarketplaceTab(page, "Аналитика");
    await expect(page.getByRole("heading", { name: "Период и фильтры", exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("button", { name: /Загрузить аналитику/i })).toBeVisible();
  });
});
