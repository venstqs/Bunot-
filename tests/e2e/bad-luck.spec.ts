import { expect, test } from "@playwright/test";
import { newPhone, noSideScroll, quickRoom, setPin, shot, typePin } from "./helpers";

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
  await expect(note).toBeVisible();
  await shot(page, "41-too-old");
});

test("a browser that can is never told so", async ({ page }) => {
  await page.goto("/new");
  await page.waitForTimeout(13_000);
  await expect(page.getByText("This browser may be too old")).toBeHidden();
});

test("slow speakers don't hold up the draw", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chrome freezes the page while it waits for them.");
  const code = await quickRoom(page, { players: ["Uncle Boy", "Maria"] });
  const lock = await page.evaluate(
    async (path) => (await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status,
    `/api/rooms/${code}/lock`,
  );
  expect(lock).toBe(200);
  // Speakers that need two seconds in all, and a note of what was on screen when they froze the page.
  await page.addInitScript(() => {
    let onScreen = "";
    const look = () => {
      onScreen = document.body?.innerText ?? "";
      requestAnimationFrame(look);
    };
    look();
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        const end = performance.now() + 2_000;
        super();
        sessionStorage.setItem("on screen", onScreen);
        while (performance.now() < end);
      }
    };
  });
  await page.goto(`/r/${code}`);
  await page.getByRole("button", { name: "Draw my slip" }).click();
  await expect(page.getByRole("button", { name: "Hide it" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("on screen"))).toContain("Mixing the bowl");
});

test("an organizer who forgot their PIN chooses a new one", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const code = await quickRoom(page, { players: ["Uncle Boy", "Maria"] });
  const tv = await newPhone(browser);
  await tv.goto(`/r/${code}`);
  await tv.getByRole("button", { name: /Aunt Baby/ }).click();
  await expect(tv.getByText("open Organize the room and choose a new one")).toBeVisible();
  await typePin(tv, "1111");
  await expect(tv.getByRole("heading", { name: "You're in." })).toBeVisible();

  // Logging out with a forgotten PIN would be the end of it, so that asks first.
  await page.goto(`/r/${code}`);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("dialog", { name: "Do you know your PIN?" })).toBeVisible();
  await shot(page, "42-log-out");
  await page.getByRole("button", { name: "Stay logged in" }).click();

  await page.getByRole("link", { name: "Organize the room" }).click();
  await page.getByRole("button", { name: "Choose a new PIN" }).click();
  await setPin(page, "4444");
  await expect(page.getByText("Your new PIN is set.")).toBeVisible();
  await noSideScroll(page);
  await shot(page, "43-new-pin");

  // This phone is still in. The other one is not, and takes only the new PIN.
  await page.getByRole("link", { name: "Back to your own screen" }).click();
  await expect(page.getByRole("heading", { name: "You're in." })).toBeVisible();
  await tv.reload();
  await tv.getByRole("button", { name: /Aunt Baby/ }).click();
  await typePin(tv, "1111");
  await expect(tv.getByText("That PIN is not right.")).toBeVisible();
  await typePin(tv, "4444");
  await expect(tv.getByRole("heading", { name: "You're in." })).toBeVisible();

  await tv.getByRole("button", { name: "Log out" }).click();
  await tv.getByRole("button", { name: "Yes, log out" }).click();
  await expect(tv.getByRole("heading", { name: "Who are you?" })).toBeVisible();
  // The question locks the page behind it. That has to be undone.
  expect(await tv.evaluate(() => document.body.style.overflow)).toBe("");
});
