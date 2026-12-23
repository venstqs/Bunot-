import { expect, test } from "@playwright/test";
import { errors, noSideScroll, quickRoom, setPin, shot, typePin, watch } from "./helpers";

test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, "Party Mode is for a phone.");
test.setTimeout(120_000);

test("one phone goes around the room", async ({ page }) => {
  watch(page);
  const code = await quickRoom(page, {
    players: ["Uncle Boy", "Maria Cristina Villanueva-Santos", "Junior"],
    kidOf: { Junior: "Uncle Boy" },
  });
  await page.goto(`/r/${code}/party`);
  await expect(page.getByRole("heading", { name: "Draw names first" })).toBeVisible();

  await page.goto(`/r/${code}/organize`);
  await expect(page.getByText("Only one phone in the room?")).toBeVisible();
  await page.getByRole("button", { name: "Lock the room and draw" }).click();
  await page.getByRole("button", { name: "Draw names", exact: true }).click();
  await page.getByRole("link", { name: "Start Party Mode" }).click();
  await expect(page.getByText("Starting signs Aunt Baby out of this phone.")).toBeVisible();
  await noSideScroll(page);
  await shot(page, "30-party-start");
  await page.getByRole("button", { name: "Start Party Mode" }).click();

  const grid = page.getByRole("heading", { name: "Who's next?" });
  const myPerson = page.getByText("You're the Secret Santa for");
  const isSignedOut = () => page.evaluate(async () => (await fetch("/api/me")).status === 401);

  // The organizer has forgotten their PIN. They find out before the phone signs them out, not after.
  await expect(page.getByRole("heading", { name: "Your PIN first" })).toBeVisible();
  await typePin(page, "9999");
  await expect(page.getByText("That PIN is not right.")).toBeVisible();
  expect(await isSignedOut()).toBe(false);
  await noSideScroll(page);
  await shot(page, "30b-party-own-pin");
  await page.getByRole("button", { name: "I forgot it" }).click();
  await setPin(page, "4444");
  await expect(grid).toBeVisible();
  await expect(page.getByText("0 of 4 drew on this phone.")).toBeVisible();
  expect(await isSignedOut()).toBe(true);
  await noSideScroll(page);
  await shot(page, "31-party-grid");

  // Being signed in before the party gets the organizer nothing: a PIN, like everyone else.
  await page.getByRole("button", { name: /Aunt Baby/ }).click();
  await typePin(page, "4444");
  await page.getByRole("button", { name: "Draw my slip" }).click();
  await expect(page.getByRole("button", { name: "Hide it and pass it on" })).toBeVisible();
  await expect(myPerson).toBeVisible();
  // Writing is for their own phone. Here it would only hold up the line.
  await expect(page.getByLabel("Letter", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Found the gift")).toHaveCount(0);
  await page.waitForTimeout(1_800); // The confetti settles.
  await noSideScroll(page);
  await shot(page, "32-party-slip");
  await page.getByRole("button", { name: "Hide it and pass it on" }).click();
  await expect(grid).toBeVisible();
  await expect(page.getByText("1 of 4 drew on this phone.")).toBeVisible();
  // Nothing of the last person's is left behind.
  await expect(myPerson).toHaveCount(0);
  expect(await isSignedOut()).toBe(true);

  // Tapping the kid first explains itself.
  await page.getByRole("button", { name: /Junior/ }).click();
  await expect(page.getByText("Does a grown-up play for Junior?")).toBeVisible();
  await page.getByRole("button", { name: "That's not me" }).click();

  // The phone picks the other two, in either order. Junior follows Uncle Boy.
  for (let turn = 0; turn < 2; turn++) {
    await page.getByRole("button", { name: "Let the phone pick" }).click();
    if (turn === 0) {
      await expect(page.getByText("And next is…")).toBeVisible();
      await shot(page, "33-party-pick");
    }
    const hello = page.getByRole("heading", { name: /^Hi, / });
    await expect(hello).toBeVisible({ timeout: 10_000 });
    const isBoy = (await hello.textContent())!.includes("Uncle Boy");
    await setPin(page, isBoy ? "2222" : "3333");
    await page.getByRole("button", { name: "Draw my slip" }).click();
    if (isBoy) {
      await page.getByRole("button", { name: "Hide it, then draw for Junior" }).click();
      await expect(page.getByRole("heading", { name: "Junior", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Draw my slip" }).click();
    }
    await page.getByRole("button", { name: "Hide it and pass it on" }).click();
    await expect(page.getByText(/Already drew here/)).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Everyone has drawn." })).toBeVisible();
  await page.waitForTimeout(1_800);
  await noSideScroll(page);
  await shot(page, "34-party-done");

  // A second look, then the phone goes on without opening it.
  await page.getByRole("button", { name: /Maria Cristina/ }).click();
  await typePin(page, "3333");
  await page.getByRole("button", { name: "Show my person" }).click();
  await expect(page.getByRole("button", { name: "Hide it and pass it on" })).toBeVisible();
  // A reload in the middle of a turn shows nobody's slip and asks to start again. The organizer can
  // reset Maria's PIN, so she isn't asked for it.
  await page.reload();
  await expect(page.getByRole("button", { name: "Start Party Mode" })).toBeVisible();
  await expect(myPerson).toHaveCount(0);
  await page.getByRole("button", { name: "Start Party Mode" }).click();
  await expect(page.getByRole("heading", { name: "Everyone has drawn." })).toBeVisible();

  expect(errors).toEqual([]);
});
