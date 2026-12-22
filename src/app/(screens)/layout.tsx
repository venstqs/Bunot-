import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ElderModeProvider } from "@/components/providers/ElderModeProvider";
import "@/styles/globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bunot! — Family Secret Santa from one link",
    template: "%s · Bunot!",
  },
  description:
    "Run a Filipino family bunutan (Secret Santa) straight from one shared link. No app to install, just pick your name, set a PIN, spin the tambiolo, and enjoy Reveal Night.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#101A33",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col bg-ground text-warm">
        <ElderModeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-gold focus:px-4 focus:py-2 focus:font-semibold focus:text-gold-ink"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content" className="relative flex-1">
            {children}
          </main>
          <footer className="border-t border-border-subtle/60 bg-ground/90">
            <div className="mx-auto max-w-3xl px-4 py-5 text-center text-xs leading-relaxed text-muted sm:px-6">
              Bunot! · Website only — no app to install · Built for Filipino families
            </div>
          </footer>
        </ElderModeProvider>
      </body>
    </html>
  );
}
