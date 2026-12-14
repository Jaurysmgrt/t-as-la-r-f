import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@tas-la-ref.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "";
const stamp = Date.now().toString(36);

async function login(page: Page, email: string, password: string, next = "/moi") {
  await page.goto(`/connexion?suite=${encodeURIComponent(next)}`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

test("recherche approximative depuis l'accueil", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox").first().fill("kamelott");
  await page.getByRole("combobox").first().press("Enter");
  await expect(page).toHaveURL(/recherche\?q=kamelott/);
  await expect(page.getByRole("link", { name: /C'est pas faux/ }).first()).toBeVisible();
});

test("suggestions instantanées et fiche", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox").first().fill("pas faux");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.goto("/ref/c-est-pas-faux");
  await expect(page.getByRole("heading", { level: 1, name: "C'est pas faux" })).toBeVisible();
  await expect(page.getByText("Origine documentée")).toBeVisible();
});

test("recherche par description et absence de résultat", async ({ page }) => {
  await page.goto("/recherche?q=" + encodeURIComponent("le gars qui fait une tête choquée"));
  await expect(page.getByRole("link", { name: /cligne des yeux/ }).first()).toBeVisible();
  await page.goto("/recherche?q=zzqxwv%20qqvbnk");
  await expect(page.getByRole("heading", { name: /Rien trouvé/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Proposer cette référence" })).toBeVisible();
});

test("inscription, favori, collection, proposition, export", async ({ page }) => {
  await page.goto("/inscription");
  await page.getByLabel("E-mail").fill(`test-${stamp}@exemple.test`);
  await page.getByLabel("Pseudo").fill(`test_${stamp}`);
  await page.getByLabel("Mot de passe").fill("une phrase de passe solide");
  await page.getByLabel(/J'accepte/).check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Bienvenue")).toBeVisible();

  await page.goto("/ref/this-is-fine");
  await page.getByRole("button", { name: "Favori" }).click();
  await expect(page.getByText("Ajoutée aux favoris")).toBeVisible();
  await page.getByRole("button", { name: "Collection" }).click();
  await page.getByLabel("Nom de la nouvelle collection").fill("Réactions boulot");
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await expect(page.getByText("Collection créée avec cette référence")).toBeVisible();

  await page.goto("/moi");
  await expect(page.getByRole("link", { name: /This is fine/ })).toBeVisible();

  await page.goto("/proposer");
  await page.getByLabel("Nom ou réplique la plus connue").fill(`Le chat qui tombe du canapé ${stamp}`);
  await page.getByLabel("Ce qu'on y voit").fill("Un chat glisse lentement du canapé en fixant la caméra, l'air digne.");
  await page.getByLabel("Émotions, situations, mots-clés").fill("chat\ntomber\ndignité");
  await page.getByRole("button", { name: "Envoyer la proposition" }).click();
  await expect(page.getByRole("heading", { name: "Merci !" })).toBeVisible();

  const res = await page.request.get("/api/me/export");
  expect(res.status()).toBe(200);
  expect((await res.json()).favorites.length).toBeGreaterThan(0);
});

test.describe("studio", () => {
  test.skip(!ADMIN_PASSWORD, "E2E_ADMIN_PASSWORD non défini");

  test("tableau de bord, création de fiche, média et recherche par image", async ({ page }) => {
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, "/studio");
    await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();

    await page.goto("/studio/catalogue/nouveau");
    await page.getByLabel("Titre", { exact: true }).fill(`Capture de test ${stamp}`);
    await page.getByLabel(/^Description/).fill("Un disque blanc sur fond cobalt, image de test générée pour vérifier le pipeline.");
    await page.getByLabel("Statut").selectOption("published");
    await page.getByLabel("Droits du média").selectOption("user_owned");
    await page.getByLabel("Mots-clés").fill("test\ndisque");
    await page.getByRole("button", { name: "Créer la référence" }).click();
    await page.waitForURL(/\/studio\/catalogue\/[0-9a-f-]{36}$/);

    await page.getByLabel("Fichier (image, GIF, MP4/WebM)").setInputFiles(path.join(__dirname, "../fixtures/test-image.png"));
    await page.getByRole("button", { name: "Téléverser" }).click();
    await expect(page.getByText(/Média ajouté/)).toBeVisible({ timeout: 30_000 });

    await page.goto("/recherche/image");
    await page.locator('input[type="file"]').setInputFiles(path.join(__dirname, "../fixtures/test-image-small.jpg"));
    await expect(page.getByRole("heading", { name: "Visuellement proches" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(`Capture de test ${stamp}`).first()).toBeVisible();
  });

  test("modération d'une proposition", async ({ page }) => {
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, "/studio/moderation");
    const card = page.locator("article").filter({ hasText: "Le chat qui tombe du canapé" }).first();
    await expect(card).toBeVisible();
    await card.getByRole("button", { name: "Accepter" }).click();
    await expect(page.getByText("Publiée").first()).toBeVisible();
  });
});
