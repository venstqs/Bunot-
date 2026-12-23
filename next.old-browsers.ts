import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextConfig } from "next";

/**
 * Every file Turbopack sends to the browser starts with `globalThis`, which a 2020 TV (Chrome 68 or
 * 69) has never heard of, so nothing ran there. In a browser `self` is the same object, and they all
 * have it. The early script in the page fills the gap too, but cached files can run before it does.
 *
 * This runs inside `next build`, because Vercel collects the files before that command ends.
 */
async function useSelf({ distDir }: { distDir: string }) {
  const folder = join(distDir, "static");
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
  // Turbopack may stop doing this one day, and then this can go.
  if (changed === 0) throw new Error("No file used globalThis. Is next.old-browsers.ts still needed?");
  console.log(`Made ${changed} browser files work on TVs from 2020.`);
}

export const oldBrowsers: NextConfig = {
  compiler: { runAfterProductionCompile: useSelf },
  // Vercel never uploads the same file name twice, and the name comes from what was in the file before
  // useSelf. So a change to useSelf needs a new number here, or the old files stay online.
  outputHashSalt: "use-self-1",
};
