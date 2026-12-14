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
  // Side switch exists in DOM on mobile but is display:none — only count visible controls.
  const alreadyLive = page.locator(".mp-env-switch.is-live:visible, .mp-env-card.is-live.is-active:visible").first();
  if (await alreadyLive.count().then((n) => n > 0).catch(() => false)) return;

  const liveBtn = page
    .locator(".mp-env-switch, .mp-env-pick")
    .getByRole("button", { name: /^Боевой/ })
    .first();
  await liveBtn.click();

  // Prefer the confirm dialog — banner also has "Включить боевой" and sits under the modal.
  const dialog = page.locator(".vmeste-confirm-backdrop, [role='dialog']").filter({
    hasText: /боевой/i,
  });
  await dialog.waitFor({ state: "visible", timeout: 5_000 });
  await dialog.locator("button.vmeste-confirm-ok, button").filter({ hasText: /Включить боевой/i }).click();
  await dialog.waitFor({ state: "hidden", timeout: 10_000 });
}
