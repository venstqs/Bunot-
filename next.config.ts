import type { NextConfig } from "next";
import { oldBrowsers } from "./next.old-browsers";

const nextConfig: NextConfig = {
  ...oldBrowsers,
  poweredByHeader: false,
  serverExternalPackages: ["@node-rs/argon2", "pg", "@electric-sql/pglite"],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Content-Security-Policy",
          value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Wish links go to shops, which must not learn the room's address.
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default nextConfig;
