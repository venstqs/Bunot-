import { expect, test, type Browser, type Page } from "@playwright/test";

/** A whole room, played by four people on their own phones and one TV, on the real API. */
test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, "One run is enough; it opens its own TV.");
test.setTimeout(150_000);

const shots = process.env.SHOTS_DIR;
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
};
const errors: string[] = [];
const watch = (page: Page) => {
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => {
    // Failed requests are logged by the browser itself; a 401 before login is normal.
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text());
  });
};
const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

async function typePin(page: Page, pin: string) {
  for (const digit of pin) await page.getByRole("button", { name: `Digit ${digit}` }).click();
}
async function setPin(page: Page, pin: string) {
  await typePin(page, pin);
  await expect(page.getByText("Type it once more")).toBeVisible();
  await typePin(page, pin);
}
async function newPhone(browser: Browser, viewport = { width: 390, height: 844 }) {
  const page = await (await browser.newContext({ viewport })).newPage();
  watch(page);
  return page;
}

test("a family creates a room, draws, plays and reveals", async ({ browser, page: host }) => {
  watch(host);
  await host.goto("/");
  await host.getByRole("link", { name: "Create a room" }).first().click();

  await host.getByLabel("Your name, as the family knows you").fill("Aunt Baby");
  await host.getByLabel("Room name").fill("Dela Cruz Christmas");
  // Two days away, so the draw opens Guessing Week the same day.
  const soon = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(Date.now() + 2 * 86_400_000);
  await host.getByLabel("Exchange date").fill(soon);
  await expect(host.getByLabel("Budget per gift, in pesos")).toHaveCount(0);
  await host.getByText("Budget", { exact: true }).click();
  await expect(host.getByLabel("Budget per gift, in pesos")).toHaveValue("500");
  await noSideScroll(host);
  await shot(host, "01-create");
  await host.getByRole("button", { name: "Next" }).click();
  const nameField = host.getByLabel("Add a name");
  for (const name of ["Uncle Boy", "Maria Cristina Villanueva-Santos", "Junior"]) {
    await nameField.fill(name);
    await host.getByRole("button", { name: "Add", exact: true }).click();
  }
  await host.getByRole("button", { name: "Junior is a kid" }).click();
  await noSideScroll(host);
  await shot(host, "02-people");
  await host.getByRole("button", { name: "Next" }).click();
  await host.getByRole("button", { name: "Add a household" }).click();
  const home = host.getByRole("group", { name: "Household 1" });
  await home.getByRole("button", { name: "Uncle Boy" }).click();
  await home.getByRole("button", { name: "Junior" }).click();
  await expect(home.getByText("2 living here")).toBeVisible();
  await noSideScroll(host);
  await shot(host, "03-pairs");
  await host.getByRole("button", { name: "Next" }).click();
  await setPin(host, "1111");

  await expect(host).toHaveURL(/\/r\/[A-Z]{5}\/organize$/, { timeout: 30_000 }); // The local database may be starting.
  const code = /\/r\/([A-Z]{5})\//.exec(host.url())![1]!;
  await expect(host.getByText(code, { exact: true })).toBeVisible();
  await host.getByRole("button", { name: "Edit Junior" }).click();
  await host.getByLabel("Who plays for them?").selectOption({ label: "Kid, Uncle Boy plays for them" });
  await shot(host, "04-edit-person");
  await host.getByRole("button", { name: "Save", exact: true }).click();
  await expect(host.getByText("Kid, Uncle Boy plays for them")).toBeVisible();
  await expect(host.getByText("Household 1").first()).toBeVisible();
  await host.getByRole("button", { name: "Show a QR code" }).click();
  await expect(host.getByRole("img", { name: /QR code that opens/ })).toBeVisible();
  await noSideScroll(host);
  await shot(host, "05-organize");

  // Two more people join from the link, the first by typing the code on the home page.
  const boy = await newPhone(browser);
  await boy.goto("/");
  await boy.getByLabel(/type its five letters/).fill(code.toLowerCase());
  await boy.getByRole("button", { name: "Open room" }).click();
  await expect(boy.getByRole("heading", { name: "Who are you?" })).toBeVisible();
  await noSideScroll(boy);
  await shot(boy, "06-join");
  await boy.getByRole("button", { name: /Uncle Boy/ }).click();
  await shot(boy, "07-pin");
  await setPin(boy, "2222");
  await expect(boy.getByRole("heading", { name: "You're in." })).toBeVisible();
  await boy.getByRole("button", { name: "Add a wish" }).click();
  await boy.getByLabel("What is it?").fill("Barbecue tongs");
  await boy.getByLabel("Link, if you have one").fill("example.com/tongs");
  await boy.getByRole("button", { name: "Save wish" }).click();
  await expect(boy.getByText("Barbecue tongs")).toBeVisible();
  await expect(boy.getByText("2 more sleeps until gifts")).toBeVisible();
  await noSideScroll(boy);
  await shot(boy, "08-in");

  const maria = await newPhone(browser, { width: 360, height: 740 });
  await maria.goto(`/r/${code}`);
  await maria.getByRole("button", { name: /Maria Cristina/ }).click();
  await setPin(maria, "3333");
  await expect(maria.getByRole("heading", { name: "You're in." })).toBeVisible();

  // A wrong PIN on someone else's name goes nowhere.
  const stranger = await newPhone(browser);
  await stranger.goto(`/r/${code}`);
  await stranger.getByRole("button", { name: /Uncle Boy/ }).click();
  await typePin(stranger, "9999");
  await expect(stranger.getByRole("alert").filter({ hasText: "not right" })).toBeVisible();

  await host.reload();
  await host.getByRole("button", { name: "Lock the room and draw" }).click();
  await host.getByRole("button", { name: "Draw names", exact: true }).click();
  await expect(host.getByText(/^Guessing Week\./)).toBeVisible();

  const players = [
    { page: host, name: "Aunt Baby" },
    { page: boy, name: "Uncle Boy" },
    { page: maria, name: "Maria Cristina Villanueva-Santos" },
    { page: boy, name: "Junior" },
  ];
  await host.goto(`/r/${code}`);
  for (const { page, name } of players) {
    if (name === "Junior") await page.getByRole("button", { name: "Switch to Junior" }).click();
    else await page.reload();
    await expect(page.getByRole("heading", { name: "Names are drawn." })).toBeVisible();
    if (name === "Uncle Boy") await shot(page, "09-slip-closed");
    await page.getByRole("button", { name: "Draw my slip" }).click();
    if (name === "Uncle Boy") {
      await page.waitForTimeout(900);
      await shot(page, "09b-mixing");
      await expect(page.getByText("You got one…")).toBeVisible();
      await page.waitForTimeout(700);
      await shot(page, "09c-picked");
      await expect(page.getByRole("button", { name: "Hide it" })).toBeVisible();
      await page.waitForTimeout(550);
      await shot(page, "09d-confetti");
    }
    await expect(page.getByRole("button", { name: "Hide it" })).toBeVisible();
    // The checklist is each player's own, even on a shared phone.
    await expect(page.getByLabel("Found the gift")).not.toBeChecked();
    await page.getByLabel("Found the gift").check();
    await page.getByLabel("Letter", { exact: true }).fill(`Thank you for this year. Love, ${name}`);
    await page.getByRole("button", { name: "Seal my letter" }).click();
    await expect(page.getByRole("button", { name: "Letter saved" })).toBeVisible();
    await page.waitForTimeout(600); // The slip finishes unfolding.
    await noSideScroll(page);
    await shot(page, `10-slip-open-${name.split(" ")[0]}`);

    await page.getByRole("button", { name: "Go to today's hint" }).click();
    await page.getByLabel("Your answer").fill("I always get to the spring rolls first.");
    await page.getByRole("button", { name: "Send today's hint" }).click();
    await expect(page.getByText("Sent for today.")).toBeVisible();
    const guess = name === "Aunt Baby" ? "Uncle Boy" : "Aunt Baby";
    await page.getByRole("button", { name: guess, exact: true }).click();
    await page.getByRole("button", { name: "Lock in my guess" }).click();
    await expect(page.getByText("Today you guessed")).toBeVisible();
    await noSideScroll(page);
  }
  await maria.reload();
  await expect(maria.getByText("spring rolls").first()).toBeVisible();
  await shot(maria, "11-today");

  // Uncle Boy goes back from Junior to himself without a PIN.
  await boy.getByRole("button", { name: "Switch to Uncle Boy" }).click();
  await expect(boy.getByText("Playing as Uncle Boy")).toBeVisible();
  await boy.getByRole("tab", { name: "My person" }).click();
  await boy.getByRole("button", { name: "Show my person" }).click();
  await expect(boy.getByLabel("Found the gift")).toBeChecked();

  await host.goto(`/r/${code}/organize`);
  await host.getByRole("button", { name: "Show the hints" }).click();
  await host.getByRole("button", { name: "Hide", exact: true }).first().click();
  await expect(host.getByText("Day 1, hidden")).toBeVisible();
  await shot(host, "12-organize-week");

  const tv = await newPhone(browser, { width: 1280, height: 720 });
  await tv.goto(`/r/${code}/tv`);
  await tv.getByRole("link", { name: "Log in on this screen" }).click();
  await tv.getByRole("button", { name: /Aunt Baby/ }).click();
  await typePin(tv, "1111");
  await expect(tv.getByText("Playing as Aunt Baby")).toBeVisible();
  await tv.goto(`/r/${code}/tv`);
  await expect(tv.getByRole("heading", { name: "Reveal Night" })).toBeVisible();
  await shot(tv, "13-tv-waiting");
  await tv.getByRole("button", { name: "Turn on the sound" }).click();
  await expect(tv.getByRole("button", { name: "Turn on the sound" })).toHaveCount(0);

  await host.getByRole("button", { name: "Start Reveal Night" }).click();
  await host.getByRole("button", { name: "Start the night" }).click();
  await host.getByRole("link", { name: "Open the remote" }).click();
  for (let person = 1; person <= 4; person++) {
    await expect(host.getByText(`Reveal Night, ${person} of 4`)).toBeVisible();
    await expect(tv.getByText(`${person} of 4`, { exact: true })).toBeVisible();
    await expect(tv.getByText(/It was/)).toHaveCount(0);
    if (person === 1) await shot(tv, "14-tv-guess");
    await host.getByRole("button", { name: "Show the real Santa" }).click();
    await expect(tv.getByText(/It was/)).toBeVisible();
    await expect(tv.getByText("Thank you for this year")).toHaveCount(0);
    await tv.waitForTimeout(person === 1 ? 2_100 : 500); // The drumroll, once.
    if (person === 1) await shot(tv, "15-tv-santa");
    await host.getByRole("button", { name: "Show the letter" }).click();
    await expect(tv.getByText("Thank you for this year")).toBeVisible();
    await tv.waitForTimeout(500);
    if (person <= 2) await shot(tv, `16-tv-letter-${person}`);
    if (person === 1) await shot(host, "17-remote");
    await host.getByRole("button", { name: person === 4 ? "Finish and show the scores" : "Next person" }).click();
  }
  await expect(tv.getByRole("heading", { name: "That's everyone." })).toBeVisible();
  await expect(tv.getByText("Best Detective.")).toBeVisible();
  await shot(tv, "18-tv-final");
  await maria.reload();
  await expect(maria.getByText(/Your Santa was/)).toBeVisible();
  await expect(maria.getByRole("heading", { name: "Scores" })).toBeVisible();
  await noSideScroll(maria);
  await shot(maria, "19-after");
  await expect(host.getByRole("button", { name: "Copy next year's link" })).toBeVisible();

  expect(errors).toEqual([]);
});

test("a family with no rules just draws, gives and reveals", async ({ browser, page: host }) => {
  watch(host);
  await host.goto("/new");
  await host.getByLabel("Your name, as the family knows you").fill("Ana");
  await host.getByLabel("Room name").fill("Simple Christmas");
  await host.getByText("Wishlists", { exact: true }).click();
  await host.getByText("Hints and guesses", { exact: true }).click();
  await expect(host.getByLabel("How many days")).toHaveCount(0);
  await shot(host, "20-no-rules");
  await host.getByRole("button", { name: "Next" }).click();
  for (const name of ["Ben", "Carla"]) {
    await host.getByLabel("Add a name").fill(name);
    await host.getByRole("button", { name: "Add", exact: true }).click();
  }
  await host.getByRole("button", { name: "Next" }).click();

  // Two of three can't be kept apart, and the screen says so before the draw does.
  await host.getByRole("button", { name: "Add a household" }).click();
  const home = host.getByRole("group", { name: "Household 1" });
  await home.getByRole("button", { name: "Ben" }).click();
  await home.getByRole("button", { name: "Carla" }).click();
  await expect(home.getByRole("alert")).toBeVisible();
  await shot(host, "21-household-too-big");
  await home.getByRole("button", { name: "Ben" }).click();
  await host.getByRole("button", { name: "Next" }).click();
  await setPin(host, "1111");
  await expect(host).toHaveURL(/\/r\/[A-Z]{5}\/organize$/, { timeout: 30_000 });
  const code = /\/r\/([A-Z]{5})\//.exec(host.url())![1]!;

  const phones = [host];
  for (const name of ["Ben", "Carla"]) {
    const page = await newPhone(browser);
    await page.goto(`/r/${code}`);
    await expect(page.getByText("budget")).toHaveCount(0);
    await page.getByRole("button", { name: new RegExp(name) }).click();
    await setPin(page, "2222");
    await expect(page.getByRole("heading", { name: "You're in." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add a wish" })).toHaveCount(0);
    phones.push(page);
  }
  await shot(phones[1]!, "22-in-no-rules");

  await host.reload();
  await host.getByRole("button", { name: "Lock the room and draw" }).click();
  await host.getByRole("button", { name: "Draw names", exact: true }).click();
  await expect(host.getByRole("button", { name: "Start Reveal Night" })).toBeEnabled();
  await shot(host, "23-organize-no-rules");
  await host.goto(`/r/${code}`);
  for (const page of phones) {
    await page.reload();
    await page.getByRole("button", { name: "Draw my slip" }).click();
    await expect(page.getByRole("button", { name: "Hide it" })).toBeVisible();
    await expect(page.getByText("would love")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Go to today's hint" })).toHaveCount(0);
    await noSideScroll(page);
  }
  await host.waitForTimeout(1_800); // The confetti settles.
  await shot(host, "24-slip-no-rules");

  await host.goto(`/r/${code}/organize`);
  await host.getByRole("button", { name: "Start Reveal Night" }).click();
  await host.getByRole("button", { name: "Start the night" }).click();
  await host.getByRole("link", { name: "Open the remote" }).click();
  const tv = await host.context().newPage();
  watch(tv);
  await tv.setViewportSize({ width: 1280, height: 720 });
  await tv.goto(`/r/${code}/tv`);
  await expect(tv.getByText("Your Secret Santa is")).toBeVisible();
  await expect(tv.getByText("guess")).toHaveCount(0);
  await shot(tv, "25-tv-no-rules");
  await host.bringToFront();
  for (let person = 1; person <= 3; person++) {
    await expect(host.getByText(`Reveal Night, ${person} of 3`)).toBeVisible();
    await host.getByRole("button", { name: "Show the real Santa" }).click();
    await host.getByRole("button", { name: "Show the letter" }).click();
    await host.getByRole("button", { name: person === 3 ? "Finish the night" : "Next person" }).click();
  }
  await expect(tv.getByRole("heading", { name: "That's everyone." })).toBeVisible();
  await expect(tv.getByText("Best Detective.")).toHaveCount(0);
  await phones[1]!.reload();
  await expect(phones[1]!.getByText(/Your Santa was/)).toBeVisible();
  await expect(phones[1]!.getByRole("heading", { name: "Scores" })).toHaveCount(0);
  await shot(phones[1]!, "26-after-no-rules");

  expect(errors).toEqual([]);
});
