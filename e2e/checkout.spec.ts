import { expect, test, type Page } from "@playwright/test";
import { findProduct } from "./catalog";

async function addAndCheckout(page: Page, lang: "fr" | "ar") {
  const { path } = await findProduct(page, "prix-asc");
  const p = lang === "ar" ? "/ar" : "";
  await page.goto(p + path);
  await page.getByRole("button", { name: lang === "ar" ? "أضف إلى السلة" : "Ajouter au panier" }).first().click();
  await page.goto(`${p}/commande`);
}

test("gift checkout is the default and validates recipient and buyer (fr)", async ({ page }) => {
  await addAndCheckout(page, "fr");
  await expect(page.getByRole("radio", { name: "À offrir" })).toBeChecked();
  await page.getByRole("button", { name: "Envoyer le cadeau" }).first().click();
  const alerts = page.getByRole("alert");
  await expect(alerts.filter({ hasText: "Indiquez le nom du destinataire" })).toBeVisible();
  await expect(alerts.filter({ hasText: /Numéro marocain du destinataire invalide/ })).toBeVisible();
  await expect(alerts.filter({ hasText: "Indiquez votre nom" })).toBeVisible();
  await expect(alerts.filter({ hasText: "Indiquez votre pays" })).toBeVisible();
});

test("no bank details in settings: bank transfer is not offered", async ({ page }) => {
  await addAndCheckout(page, "fr");
  await expect(page.getByText("Le destinataire paie à la livraison")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Je paie par virement/ })).toHaveCount(0);
});

test("card message is limited and previewed", async ({ page }) => {
  await addAndCheckout(page, "fr");
  await page.getByLabel("Nom du destinataire *").fill("Fatima Benali");
  await page.locator("#message").fill("Pour toi maman");
  await expect(page.getByText("Pour toi maman").last()).toBeVisible();
  await expect(page.locator("#message")).toHaveAttribute("maxlength", "240");
});

test("self checkout validates in Arabic", async ({ page }) => {
  await addAndCheckout(page, "ar");
  await page.locator('input[name="gift-mode"][value="self"]').check({ force: true });
  await page.getByRole("button", { name: "تأكيد الطلب" }).first().click();
  const alerts = page.getByRole("alert");
  await expect(alerts.filter({ hasText: "أدخل اسمك الكامل" })).toBeVisible();
  await expect(alerts.filter({ hasText: /^اختر مدينتك$/ })).toBeVisible();
});

test("mobile keeps the total and the submit button in a sticky bar", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await addAndCheckout(page, "fr");
  const bar = page.locator("form#checkout-form > div.fixed");
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button", { name: "Envoyer le cadeau" })).toBeVisible();
});
