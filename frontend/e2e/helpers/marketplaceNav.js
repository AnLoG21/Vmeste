/** Navigate marketplace workspace tabs across desktop side-nav and mobile menu. */

export async function prepareMarketplacePage(page, { advanced = false } = {}) {
  await page.addInitScript((mode) => {
    try {
      localStorage.setItem("vmeste_mp_ui_mode", mode);
      localStorage.setItem("vmeste_mp_onboard_done", "1");
    } catch {
      /* ignore */
    }
  }, advanced ? "advanced" : "beginner");
}

export async function openMarketplaceTab(page, tabName) {
  const side = page.locator(".mp-nav").getByRole("button", { name: tabName, exact: true });
  if (await side.isVisible().catch(() => false)) {
    await side.click();
    return;
  }

  const pill = page.locator(".mp-nav-mobile").getByRole("button", { name: tabName, exact: true });
  if (await pill.isVisible().catch(() => false)) {
    await pill.click();
    return;
  }

  await page.getByRole("button", { name: "Меню разделов" }).click();
  await page.getByRole("menuitem", { name: tabName, exact: true }).click();
}

export async function enableLiveMode(page) {
  const liveBtn = page
    .locator(".mp-env-switch, .mp-env-pick")
    .getByRole("button", { name: /^Боевой/ })
    .first();
  await liveBtn.click();
  const confirm = page.getByRole("button", { name: "Включить боевой" });
  if (await confirm.isVisible({ timeout: 2_000 }).catch(() => false)) {
    await confirm.click();
  }
}
