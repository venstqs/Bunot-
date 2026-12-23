import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Barrio, Snowfall } from "@/components/decor/Decor";
import { earlyScript } from "@/components/layout/earlyScript";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ElderModeProvider } from "@/components/providers/ElderModeProvider";
import "@/styles/globals.css";

// Variable, with the width and optical-size axes, so headlines can be set condensed.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: {
    default: "Bunot! Family Secret Santa from one link",
    template: "%s, Bunot!",
  },
  description:
    "Run your family's Secret Santa from one shared link: pick your name, draw who you're giving to, trade hints all week and reveal it all on the TV.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0E2619",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: earlyScript }} />
      </head>
      <body className="flex min-h-dvh flex-col text-warm">
        <ElderModeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-gold focus:px-4 focus:py-2 focus:font-semibold focus:text-gold-ink"
          >
            Skip to content
          </a>
          <p
            id="too-old"
            hidden
            suppressHydrationWarning
            className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-slip bg-paper p-5 text-lg leading-snug text-ink"
          >
            Nothing happening? This browser may be too old. Open the link on a phone or laptop instead, or
            connect a laptop to the TV.
          </p>
          <Snowfall />
          <SiteHeader />
          <main id="main-content" className="relative flex-1">
            {children}
          </main>
          <footer className="pt-10 text-sm text-muted">
            <Barrio />
            <div className="bg-card">
              <p className="mx-auto w-full max-w-5xl px-5 pt-3 pb-8 sm:px-8">
                Bunot! runs in the browser on phones, laptops and smart TVs. There is nothing to install.
              </p>
            </div>
          </footer>
        </ElderModeProvider>
      </body>
    </html>
  );
}
