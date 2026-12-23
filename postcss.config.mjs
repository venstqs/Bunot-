import oldBrowsers from "./postcss.old-browsers.mjs";

// Tailwind stays a name: Turbopack bundles whatever this file imports, and Tailwind can't be bundled.
const config = { plugins: ["@tailwindcss/postcss", oldBrowsers()] };
export default config;
