// Every file Turbopack sends to the browser starts with `globalThis`, which a 2020 TV (Chrome 68 or
// 69) has never heard of, so nothing ran there. In a browser `self` is the same object, and they all
// have it. The early script in the page fills the gap too, but cached files can run before it does.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const folder = fileURLToPath(new URL("../.next/static/chunks", import.meta.url));
let changed = 0;
for (const name of await readdir(folder, { recursive: true })) {
  if (!name.endsWith(".js")) continue;
  const file = join(folder, name);
  const code = await readFile(file, "utf8");
  const next = code.replace(/(?<![\w$.'"`])globalThis\b/g, "self");
  if (next === code) continue;
  await writeFile(file, next);
  changed++;
}
// Turbopack may stop doing this one day, and then this script can go.
if (changed === 0) throw new Error("No file used globalThis. Is scripts/after-build.mjs still needed?");
console.log(`Made ${changed} browser files work on TVs from 2020.`);
