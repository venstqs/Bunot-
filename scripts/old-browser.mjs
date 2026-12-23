/**
 * Plays a whole room in an old Chrome, the way a TV from that year would. Playwright can't: it only
 * speaks to recent versions, so this uses the debugging port directly.
 *
 *   node scripts/old-browser.mjs <old chrome.exe> [site, http://localhost:3000] [folder for pictures]
 *
 * It makes a room, so point it at a local copy, not at the live site: `pnpm build`, then
 * `BUNOT_LOCAL_DB=1 pnpm start`. `pnpm dev` won't do: only the build is made to work on old browsers.
 *
 * TVs keep the version they were sold with. Samsung: 2020 has 69, 2021 76, 2022 85, 2023 94, 2024 108.
 * LG: 2020 has 68, 2021 79, 2022 87, 2023 94, 2024 108. Old builds are kept at
 * https://commondatastorage.googleapis.com/chromium-browser-snapshots/index.html
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
function within(ms, work) {
  let timer;
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Error("Took too long")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * The game itself. `browser` needs `open(url)`, `run(code)`, `size(width, height)` and `picture(name)`.
 * The code it runs is sent as text, in words Chrome 68 knows. Throws at the first thing that is missing.
 */
export async function play(browser, site) {
  const { open, run, size, picture } = browser;

  /** Waits for words on the page. A page that is still loading may not answer, so each try is short. */
  async function see(words, ms = 12_000) {
    const code = `return !!document.body && document.body.innerText.indexOf(${JSON.stringify(words)}) >= 0`;
    for (const end = Date.now() + ms; Date.now() < end; await pause(150)) {
      const isThere = await Promise.race([run(code).catch(() => false), pause(1_500)]);
      if (isThere) return;
    }
    throw new Error(`Never saw "${words}"`);
  }
  async function press(name) {
    const isPressed = await run(`
      var all = Array.prototype.slice.call(document.querySelectorAll("button, a"));
      var hit = all.filter(function (b) {
        return b.innerText.trim().indexOf(${JSON.stringify(name)}) === 0 || b.getAttribute("aria-label") === ${JSON.stringify(name)};
      })[0];
      if (hit) hit.click();
      return !!hit;`);
    if (!isPressed) throw new Error(`No button "${name}"`);
  }
  const call = (path, method, body) =>
    run(`
      var reply = await fetch(${JSON.stringify(path)}, {
        method: ${JSON.stringify(method)},
        headers: { "content-type": "application/json" },
        body: ${body ? JSON.stringify(JSON.stringify(body)) : "undefined"}
      });
      var json = await reply.json();
      if (!json.ok) throw new Error(${JSON.stringify(`${method} ${path} `)} + JSON.stringify(json));
      return json.data;`);

  const tv = () => size(1280, 720);
  const phone = () => size(390, 760);

  await tv();
  await open(`${site}/`);
  await see("Create a room");
  const ground = await run("return getComputedStyle(document.documentElement).backgroundColor");
  if (ground !== "rgb(14, 38, 25)") throw new Error(`The page has no style: the background is ${ground}`);
  await pause(900);
  await picture("1-home");

  const { room } = await call("/api/rooms", "POST", {
    name: "Dela Cruz Christmas",
    exchangeDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
    hulaDays: 1,
    organizer: { displayName: "Aunt Baby", pin: "1111" },
    players: [{ displayName: "Uncle Boy" }, { displayName: "Maria Cristina Villanueva-Santos" }],
  });
  const home = `${site}/r/${room.code}`;
  const api = `/api/rooms/${room.code}`;

  await phone();
  for (const [name, url, words] of [
    ["2-room", home, "The family tree"],
    ["3-organize", `${home}/organize`, "Lock the room and draw"],
    ["4-new", `${site}/new`, "House rules"],
  ]) {
    await open(url);
    await see(words);
    await pause(400);
    await picture(name);
  }

  await call(api, "PATCH", { status: "joining" });
  await call(`${api}/lock`, "POST", {});
  await open(home);
  await see("Draw my slip");
  await picture("5-bowl");
  await press("Draw my slip");
  await see("Hide it");
  await pause(1_500); // The confetti settles.
  await picture("6-slip");

  // Party Mode: out, then in again with the PIN pad.
  await open(`${home}/party`);
  await see("One phone, everyone draws");
  await press("Start Party Mode");
  await see("Your PIN first");
  for (let i = 0; i < 4; i++) await press("Digit 1");
  await see("Who's next?");
  await picture("7-party");
  await press("AB");
  await see("Enter your 4-digit PIN");
  await tv();
  await picture("8-pin");
  for (let i = 0; i < 4; i++) await press("Digit 1");
  await see("Show my person");

  await open(`${home}/tv`);
  await see("Get everyone to the sofa");
  await pause(600);
  await picture("9-tv-waiting");
  await call(`${api}/reveal/next`, "POST", { from: null });
  await see("1 of 3");
  await press("Show the real Santa");
  await see("It was");
  await pause(2_000); // The drumroll.
  await picture("a-tv-santa");
  await press("Show the letter");
  await see("A letter for");
  await pause(900);
  await picture("b-tv-letter");
  let reveal = await call(`${api}/reveal`, "GET");
  while (reveal.phase === "in_progress") {
    const { index, step } = reveal.card;
    reveal = await call(`${api}/reveal/next`, "POST", { from: { index, step } });
  }
  await see("That's everyone.");
  await pause(700);
  await picture("c-tv-final");
}

async function main([exe, site = "http://localhost:3000", folder]) {
  if (!exe) throw new Error("Which Chrome? node scripts/old-browser.mjs <old chrome.exe> [site] [folder for pictures]");
  if (folder) mkdirSync(folder, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), "bunot-old-"));
  const flags = ["--headless", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run"];
  const chrome = spawn(exe, [...flags, "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"]);
  const closed = new Promise((done) => chrome.on("exit", done).on("error", done));
  let endpoint = "";
  let version = "";
  const complaints = new Set();
  try {
    endpoint = await new Promise((found, fail) => {
      let text = "";
      chrome.on("error", fail);
      chrome.on("exit", () => fail(new Error("Chrome closed before it was ready.")));
      chrome.stderr.on("data", (data) => {
        text += data;
        const match = /DevTools listening on (ws:\S+)/.exec(text);
        if (match) found(match[1]);
      });
    });
    const ask = async (path) => (await fetch(`http://${new URL(endpoint).host}/json/${path}`)).json();
    version = (await ask("version")).Browser.replace("Headless", "");
    let page;
    for (let tries = 0; !page && tries < 50; tries++) {
      if (tries > 0) await pause(100); // Some versions open the page a moment after the port.
      page = (await ask("list")).find((t) => t.type === "page");
    }
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ready) => (socket.onopen = ready));

    let lastId = 0;
    const waiting = new Map();
    const crash = Promise.withResolvers();
    socket.onmessage = ({ data }) => {
      const { id, method, params, result, error } = JSON.parse(data);
      if (id) {
        waiting.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
        waiting.delete(id);
      }
      if (method === "Inspector.targetCrashed") crash.reject(new Error("The page crashed"));
      if (method === "Runtime.exceptionThrown") {
        const { exception, text } = params.exceptionDetails;
        complaints.add((exception?.description ?? text).split("\n")[0]);
      }
    };
    const send = (method, params = {}) =>
      new Promise((done) => {
        waiting.set(++lastId, done);
        socket.send(JSON.stringify({ id: lastId, method, params }));
      });
    for (const domain of ["Page", "Runtime", "Inspector"]) await send(`${domain}.enable`);

    const browser = {
      open: (url) => send("Page.navigate", { url }),
      size: (width, height) =>
        send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }),
      async run(code) {
        const expression = `(async function () { ${code} })()`;
        const reply = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        const problem = reply.exceptionDetails;
        if (problem) throw new Error(problem.exception?.description ?? problem.text);
        return reply.result.value;
      },
      async picture(name) {
        if (!folder) return;
        const { data } = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(join(folder, `${version.replace(/\D+(\d+).*/, "$1")}-${name}.png`), data, "base64");
      },
    };
    await within(100_000, Promise.race([play(browser, site), crash.promise]));
  } catch (error) {
    complaints.add(error.message);
  } finally {
    // Asked first: on Windows, killing it leaves its helpers running, holding on to the files.
    if (endpoint) {
      const socket = new WebSocket(endpoint);
      socket.onopen = () => socket.send(JSON.stringify({ id: 1, method: "Browser.close" }));
    }
    const timer = setTimeout(() => chrome.kill(), endpoint ? 5_000 : 0);
    await closed;
    clearTimeout(timer);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 });
    } catch {
      console.warn(`Could not delete ${profile}`);
    }
  }
  console.log(`${version || exe}: ${complaints.size > 0 ? "FAILED" : "played the whole game"}`);
  for (const complaint of complaints) console.log(`  ${complaint}`);
  process.exitCode = complaints.size > 0 ? 1 : 0;
}

if (import.meta.main) await main(process.argv.slice(2));
