import { expect, test, type Page } from "@playwright/test";
import { ALLOW_ORDERS, findProduct } from "./catalog";

// Bank transfer only exists once the owner saved bank details. Sets TEST details, then clears them again.
test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "desktop only");
test.skip(!ALLOW_ORDERS || !process.env.E2E_ADMIN_EMAIL, "needs E2E_ALLOW_ORDERS=1 and an admin, local backend only");

async function signIn(page: Page, next: string) {
  await page.goto(`/connexion?next=${next}`);
  await page.getByLabel("E-mail").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin"));
}

async function setBank(page: Page, holder: string, rib: string) {
  await page.goto("/admin/settings");
  await page.locator("#bankHolder").fill(holder);
  await page.locator("#bankRib").fill(rib);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/enregistr/i).first()).toBeVisible();
}

test("buyer pays by transfer: order waits until staff confirm the transfer", async ({ page, context }) => {
  await signIn(page, "/admin/settings");
  await setBank(page, "TEST TITULAIRE", "000000000000000000000000");
  try {
    const shop = await context.newPage();
    const { path } = await findProduct(shop, "prix-asc");
    await shop.goto(path);
    await shop.getByRole("button", { name: "Ajouter au panier" }).first().click();
    await shop.goto("/commande");
    await shop.getByLabel("Nom du destinataire *").fill("Ahmed Alaoui");
    await shop.getByLabel("Téléphone du destinataire au Maroc *").fill("06" + String(Date.now()).slice(-8));
    await shop.getByLabel("Ville *").fill("Fès");
    await shop.getByLabel("Adresse de livraison *").fill("Derb test n° 3, médina");
    await shop.getByLabel("Votre nom *").fill("Salma Alaoui");
    await shop.getByLabel("Votre téléphone *").fill("+34 6" + String(Date.now()).slice(-8));
    await shop.getByLabel("Vous habitez *").selectOption("Espagne");
    await shop.getByText("Je paie par virement bancaire").click();
    await expect(shop.getByText("TEST TITULAIRE").first()).toBeVisible();
    await shop.getByRole("button", { name: "Envoyer le cadeau" }).first().click();
    await expect(shop).toHaveURL(/\/commande\/confirmation\/EI\d{6}-[A-Z0-9]{4}$/);
    const number = shop.url().split("/").pop()!;
    await expect(shop.getByText(/La commande attend votre virement/)).toBeVisible();
    await expect(shop.getByText(number).first()).toBeVisible();

    await page.goto(`/admin/orders?q=${number}`);
    await page.getByRole("link", { name: number }).click();
    await expect(page.getByRole("button", { name: "Confirmer", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Virement reçu" }).click();
    await expect(page.getByRole("button", { name: "Confirmer", exact: true })).toBeVisible();
  } finally {
    await setBank(page, "", "");
  }
  // Without bank details the option disappears again
  const shop2 = await context.newPage();
  await shop2.goto("/commande");
  await expect(shop2.getByText("Je paie par virement bancaire")).toHaveCount(0);
});
