import { expect, test } from "@playwright/test";
import { quickRoom, shot } from "./helpers";

/** Slow phones, crashes and browsers from another age. */
test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, "One size is enough.");

// Vercel keeps them one folder deeper than a local build does.
const SCRIPTS = /\/_next\/static\/(immutable\/)?chunks\//;

test("keeps what was typed before the page finished loading", async ({ page }) => {
  let arrive = () => {};
  const scripts = new Promise<void>((ok) => (arrive = ok));
  await page.route(SCRIPTS, async (route) => {
    if (route.request().resourceType() === "script") await scripts;
    await route.continue();
  });
  await page.goto("/new", { waitUntil: "commit" });
  await page.getByLabel("Your name, as the family knows you").fill("Ana");
  await page.getByLabel("Room name").fill("Early Christmas");
  await page.getByText("Wishlists", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  arrive();
  await expect(page.getByRole("button", { name: "Next" })).toBeEnabled();
  await expect(page.getByLabel("Your name, as the family knows you")).toHaveValue("Ana");
  await expect(page.getByLabel("Room name")).toHaveValue("Early Christmas");
  await expect(page.getByRole("switch", { name: "Wishlists" })).not.toBeChecked();
});

test("a crash offers a way back", async ({ page }) => {
  const code = await quickRoom(page, { budgetPhp: 500, players: ["Uncle Boy", "Maria"] });
  await page.context().clearCookies();
  // Breaks the peso amount on the first load only.
  await page.addInitScript(() => {
    if (sessionStorage.getItem("broke")) return;
    sessionStorage.setItem("broke", "once");
    Intl.NumberFormat = function () {
      throw new Error("Broken on purpose");
    } as unknown as typeof Intl.NumberFormat;
  });
  await page.goto(`/r/${code}`);
  await expect(page.getByRole("heading", { name: "Something broke here" })).toBeVisible();
  await shot(page, "40-crash");
  await page.getByRole("button", { name: "Reload the page" }).click();
  await expect(page.getByRole("heading", { name: "Who are you?" })).toBeVisible();
});

test("a browser that can't run the site is told so", async ({ page }) => {
  await page.route(SCRIPTS, (route) =>
    route.request().resourceType() === "script" ? route.abort() : route.continue(),
  );
  await page.goto("/new");
  const note = page.getByText("This browser may be too old");
  await expect(note).toBeHidden();
  await expect(note).toBeVisible({ timeout: 15_000 });
  await shot(page, "41-too-old");
});

test("a browser that can is never told so", async ({ page }) => {
  await page.goto("/new");
  await page.waitForTimeout(13_000);
  await expect(page.getByText("This browser may be too old")).toBeHidden();
});
