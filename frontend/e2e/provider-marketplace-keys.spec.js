import { test, expect } from "@playwright/test";
import { installProviderMocks } from "./helpers/mockProvider.js";
import { enableLiveMode, openMarketplaceTab, prepareMarketplacePage } from "./helpers/marketplaceNav.js";

test.describe("Provider marketplace keys", () => {
  test("/marketplaces → Настройки → Боевой → Сохранить ключи", async ({ page }) => {
    await prepareMarketplacePage(page, { advanced: true });
    await installProviderMocks(page, { providerSphere: "marketplaces" });

    const patches = [];
    page.on("request", (req) => {
      if (req.method() === "PATCH" && req.url().includes("/marketplaces/settings")) {
        try {
          patches.push(JSON.parse(req.postData() || "{}"));
        } catch {
          /* ignore */
        }
      }
    });

    await page.goto("/marketplaces");
    await expect(page.getByRole("heading", { name: "Маркетплейсы" })).toBeVisible({
      timeout: 20_000,
    });

    await openMarketplaceTab(page, "Настройки");
    await expect(page.getByRole("heading", { name: "Ключи площадок" })).toBeVisible({
      timeout: 10_000,
    });

    await enableLiveMode(page);

    await expect
      .poll(() => patches.some((p) => p.environment === "prod"), { timeout: 15_000 })
      .toBe(true);
    await expect(page.locator(".mp-env-card.is-live.is-active, .mp-env-switch.is-live:visible").first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("button", { name: "Сохранить ключи" }).click();
    await expect
      .poll(() => patches.length >= 2, { timeout: 15_000 })
      .toBe(true);
  });
});
