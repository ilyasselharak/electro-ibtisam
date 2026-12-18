import { expect, test, type Page } from "@playwright/test";
import { ALLOW_ORDERS, findProduct } from "./catalog";

// Full gift journey on a LOCAL test backend: order → confirmation → private tracking → admin → smile photo.
// Writes real orders: E2E_ALLOW_ORDERS=1, plus E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD for the admin part.
test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "one order run per suite (desktop)");
test.skip(!ALLOW_ORDERS, "writes real orders: run with E2E_ALLOW_ORDERS=1 against a local backend only");

const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? "", password: process.env.E2E_ADMIN_PASSWORD ?? "" };
const RECIPIENT = { name: "Fatima Benali", phone: "06" + String(Date.now()).slice(-8), address: "Rue des Orangers n° 12, quartier Gueliz" };
// 1×1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

const BUYER_PHONE = "+33 7" + String(Date.now()).slice(-8);
let trackUrl = "";
let adminState: Awaited<ReturnType<import("@playwright/test").BrowserContext["storageState"]>> | undefined;
let orderNumber = "";

async function addToCart(page: Page) {
  const { path } = await findProduct(page, "prix-asc");
  await page.goto(path);
  await page.getByRole("button", { name: "Ajouter au panier" }).first().click();
}

test("gift order paid by the recipient on delivery", async ({ page }) => {
  await addToCart(page);
  await page.goto("/commande");
  await page.getByLabel("Nom du destinataire *").fill(RECIPIENT.name);
  await page.getByText("Maman", { exact: true }).click();
  await page.getByLabel("Téléphone du destinataire au Maroc *").fill(RECIPIENT.phone);
  await page.getByLabel("Ville *").fill("Marrakech");
  await page.getByLabel("Adresse de livraison *").fill(RECIPIENT.address);
  await page.locator("#message").fill("Pour toi maman, je t'embrasse fort.");
  await page.getByLabel("Votre nom *").fill("Youssef Benali");
  await page.getByLabel("Votre téléphone *").fill(BUYER_PHONE);
  await page.getByLabel("Vous habitez *").selectOption("France");
  await page.getByRole("button", { name: "Envoyer le cadeau" }).first().click();

  await expect(page).toHaveURL(/\/commande\/confirmation\/EI\d{6}-[A-Z0-9]{4}$/);
  orderNumber = page.url().split("/").pop()!;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("C'est noté, le cadeau pour Fatima est commandé");
  // Address of the recipient is not repeated on the page
  await expect(page.getByText(RECIPIENT.address)).toHaveCount(0);
  // WhatsApp notice links: prefilled, sent by the buyer
  const fr = page.getByRole("link", { name: "Message en français" });
  const ar = page.getByRole("link", { name: "Message en arabe" });
  await expect(fr).toHaveAttribute("href", new RegExp(`^https://wa\\.me/212${RECIPIENT.phone.slice(1)}\\?text=`));
  await expect(ar).toHaveAttribute("href", /^https:\/\/wa\.me\/212\d{9}\?text=/);
  const text = decodeURIComponent((await fr.getAttribute("href"))!.split("text=")[1]);
  expect(text).toContain("Youssef");
  trackUrl = (await page.getByRole("link", { name: "Ouvrir le suivi" }).getAttribute("href"))!;
  expect(trackUrl).toMatch(/^\/suivi\/[A-Za-z0-9_-]{43}$/);
});

test("private tracking page shows steps and the card, never the address or phone", async ({ page, context }) => {
  await context.clearCookies();
  const res = await page.goto(trackUrl);
  expect(res?.status()).toBe(200);
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Le cadeau pour Fatima");
  for (const s of ["Reçue", "Confirmée", "Expédiée", "Livrée"]) await expect(page.getByText(s, { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Pour toi maman, je t'embrasse fort.")).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain(RECIPIENT.address);
  expect(html).not.toContain(RECIPIENT.phone);
  expect(html).not.toContain("Benali");
  expect(html).not.toContain(BUYER_PHONE.replace(/\D/g, "").slice(2));
  await expect(page.getByText("La photo du sourire")).toHaveCount(0);
});

test("a wrong or altered token is a 404", async ({ page }) => {
  expect((await page.goto("/suivi/" + "A".repeat(43)))?.status()).toBe(404);
  expect((await page.goto(trackUrl.slice(0, -1) + (trackUrl.endsWith("x") ? "y" : "x")))?.status()).toBe(404);
  expect((await page.goto("/suivi/short"))?.status()).toBe(404);
});

test("a 'pour moi' order goes through cash on delivery", async ({ page }) => {
  await addToCart(page);
  await page.goto("/commande");
  await page.getByText("Pour moi", { exact: true }).click();
  await page.getByLabel("Nom complet *").fill("Test Playwright");
  await page.getByLabel("Téléphone *").fill("07" + String(Date.now()).slice(-8));
  await page.getByLabel("Ville *").fill("Rabat");
  await page.getByLabel("Adresse complète *").fill("Quartier Agdal, rue de test n° 1");
  await page.getByRole("button", { name: "Confirmer la commande" }).first().click();
  await expect(page).toHaveURL(/\/commande\/confirmation\/EI\d{6}-[A-Z0-9]{4}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Merci, votre commande est enregistrée !");
});

test("admin sees the gift, prints the card, and adds the smile photo with consent", async ({ page }) => {
  test.skip(!ADMIN.email, "needs E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD");
  await page.goto("/connexion?next=/admin/orders");
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Mot de passe").fill(ADMIN.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin"));
  await page.goto(`/admin/orders?q=${orderNumber}`);
  await page.getByRole("link", { name: orderNumber }).click();
  await expect(page.getByText("Cadeau").first()).toBeVisible();
  await expect(page.getByText("Pour toi maman, je t'embrasse fort.").first()).toBeVisible();
  await expect(page.getByText(RECIPIENT.address)).toBeVisible();
  await expect(page.getByText("Youssef Benali").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Imprimer la carte" })).toBeVisible();
  await expect(page.locator('a[href^="https://wa.me/212"]').first()).toBeVisible();

  // No consent → no upload button
  await expect(page.getByRole("button", { name: "Ajouter la photo" })).toHaveCount(0);
  await page.getByRole("button", { name: "Confirmer", exact: true }).click();
  await expect(page.getByRole("button", { name: "Marquer expédiée" })).toBeVisible();
  await page.getByRole("button", { name: "Marquer expédiée" }).click();
  await expect(page.getByRole("button", { name: "Marquer livrée" })).toBeVisible();

  await page.getByText("Le destinataire accepte la photo").click();
  await page.getByLabel("Mot de remerciement du destinataire (facultatif)").fill("Merci mon fils, il est parfait.");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("button", { name: "Ajouter la photo" })).toBeVisible();
  await page.locator("#delivery-photo").setInputFiles({ name: "sourire.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("img", { name: "Photo de la livraison" })).toBeVisible();

  // Not delivered yet → the buyer does not see the photo
  adminState = await page.context().storageState();
  await page.context().clearCookies();
  await page.goto(trackUrl);
  await expect(page.getByText("La photo du sourire")).toHaveCount(0);
  await expect(page.getByText("Merci mon fils, il est parfait.")).toHaveCount(0);
});

test("after delivery the buyer sees the smile photo and the thank-you note", async ({ browser, baseURL }) => {
  test.skip(!adminState, "needs the admin session from the previous test");
  const admin = await browser.newContext({ storageState: adminState, baseURL });
  const page = await admin.newPage();
  await page.goto(`/admin/orders?q=${orderNumber}`);
  await page.getByRole("link", { name: orderNumber }).click();
  await page.getByRole("button", { name: "Marquer livrée" }).click();
  await expect(page.getByText("Visible par l'acheteur sur son lien de suivi.")).toBeVisible();
  await admin.close();

  const buyer = await browser.newContext({ baseURL });
  const view = await buyer.newPage();
  await view.goto(trackUrl);
  await expect(view.getByText("La photo du sourire")).toBeVisible();
  await expect(view.getByRole("img", { name: "Photo de la livraison du cadeau" })).toBeVisible();
  await expect(view.getByText("Merci mon fils, il est parfait.")).toBeVisible();
  await buyer.close();
});
