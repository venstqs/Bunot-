import { expect, type Browser, type Page } from "@playwright/test";

const shots = process.env.SHOTS_DIR;
export const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
};

/** Everything a watched page complained about. Each test ends by expecting none. */
export const errors: string[] = [];
export const watch = (page: Page) => {
  const note = (text: string) => {
    // Leaving a page cancels what it was still loading, and Safari calls that an access control error.
    if (!text.endsWith("due to access control checks.")) errors.push(text);
  };
  page.on("pageerror", (e) => note(`${page.url()} ${e.message}`));
  page.on("console", (m) => {
    // Failed requests are logged by the browser itself; a 401 before login is normal.
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) note(m.text());
  });
};

export const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

export async function typePin(page: Page, pin: string) {
  for (const digit of pin) await page.getByRole("button", { name: `Digit ${digit}` }).click();
}
export async function setPin(page: Page, pin: string) {
  await typePin(page, pin);
  await expect(page.getByText("Type it once more")).toBeVisible();
  await typePin(page, pin);
}
export async function newPhone(browser: Browser, viewport = { width: 390, height: 844 }) {
  const page = await (await browser.newContext({ viewport })).newPage();
  watch(page);
  return page;
}

/** The date in Manila, some days from now. */
export const inDays = (days: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(Date.now() + days * 86_400_000);

/**
 * Makes a room the quick way, from the page itself, for tests about something else. The page ends up
 * signed in as Aunt Baby, the organizer, with PIN 1111.
 */
export async function quickRoom(page: Page, room: { budgetPhp?: number; kidOf?: Record<string, string>; players: string[] }) {
  await page.goto("/api/health");
  return page.evaluate(
    async ({ players, kidOf = {}, budgetPhp = null, exchangeDate }) => {
      const call = async (path: string, method: string, body: object) => {
        const reply = await fetch(path, {
          method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await reply.json();
        if (!json.ok) throw new Error(`${path}: ${JSON.stringify(json)}`);
        return json.data;
      };
      const me = await call("/api/rooms", "POST", {
        name: "Santos Christmas",
        budgetPhp,
        exchangeDate,
        organizer: { displayName: "Aunt Baby", pin: "1111" },
        players: players.map((displayName) => ({ displayName, isKid: displayName in kidOf })),
      });
      const code: string = me.room.code;
      const idOf = (name: string) =>
        me.room.players.find((p: { id: string; displayName: string }) => p.displayName === name).id;
      const updatePlayers = Object.entries(kidOf).map(([kid, by]) => ({ id: idOf(kid), managedBy: idOf(by) }));
      if (updatePlayers.length > 0) await call(`/api/rooms/${code}`, "PATCH", { updatePlayers });
      await call(`/api/rooms/${code}`, "PATCH", { status: "joining" });
      return code;
    },
    { ...room, exchangeDate: inDays(1) },
  );
}
