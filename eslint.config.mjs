import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "next-env.d.ts", "coverage/**"]),
  {
    // Privacy rule 1: nothing the browser can load may import server code.
    files: ["src/components/**", "src/app/(screens)/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/server/*", "**/server/*"] }],
    },
  },
]);
