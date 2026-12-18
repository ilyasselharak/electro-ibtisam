import { expect, test } from "@playwright/test";
import { findProduct } from "./catalog";

// No horizontal overflow from 320 to 1920 px, with screenshots: OVERFLOW_SHOTS=<dir> npx playwright test overflow --project=desktop
const WIDTHS = [320, 375, 768, 1024, 1440, 1920];
const DIR = process.env.OVERFLOW_SHOTS ?? "screenshots/overflow";
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? "", password: process.env.E2E_ADMIN_PASSWORD ?? "" };

test.skip(({ isMobile }) => isMobile, "widths are set explicitly");

const STORE = ["/", "/ar", "/idees-cadeaux", "/ar/idees-cadeaux/pour-maman", "/categorie/froid", "PRODUCT", "/ar/PRODUCT", "/panier", "/commande", "/ar/commande"];

test("storefront has no horizontal overflow", async ({ page }) => {
  test.setTimeout(600_000);
  const { path } = await findProduct(page, "prix-asc");
  await page.goto(path);
  await page.getByRole("button", { name: "Ajouter au panier" }).first().click();
  const failures: string[] = [];
  for (const raw of STORE) {
    const url = raw.replace("PRODUCT", path.replace(/^\//, ""));
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(400);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) failures.push(`${url} @${w}: +${over}px`);
      await page.screenshot({ path: `${DIR}/${url.replace(/\//g, "_") || "_"}-${w}.png`, fullPage: true });
    }
  }
  expect(failures).toEqual([]);
});

test("admin has no horizontal overflow", async ({ page }) => {
  test.skip(!ADMIN.email, "needs E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD");
  test.setTimeout(600_000);
  await page.goto("/connexion?next=/admin");
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Mot de passe").fill(ADMIN.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin"));
  await page.goto("/admin/orders");
  const first = await page.locator('a[href^="/admin/orders/"]').first().getAttribute("href");
  const failures: string[] = [];
  for (const url of ["/admin", "/admin/orders", first ?? "/admin/orders", "/admin/settings", "/admin/products"]) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(400);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) failures.push(`${url} @${w}: +${over}px`);
      await page.screenshot({ path: `${DIR}/admin${url.replace(/\//g, "_")}-${w}.png`, fullPage: true });
    }
  }
  expect(failures).toEqual([]);
});
