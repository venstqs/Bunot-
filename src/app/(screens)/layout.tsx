import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Barrio, Snowfall } from "@/components/decor/Decor";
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
  weight: ["400", "500", "600", "700"],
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

const elderModeScript = `try{document.documentElement.dataset.elder=localStorage.getItem("bunot:elder-mode")==="true"?"true":"false"}catch(e){}`;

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
        {/* Applies Big text before first paint, so the page does not jump after loading. */}
        <script dangerouslySetInnerHTML={{ __html: elderModeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col text-warm">
        <ElderModeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-gold focus:px-4 focus:py-2 focus:font-semibold focus:text-gold-ink"
          >
            Skip to content
          </a>
          <Snowfall />
          <SiteHeader />
          <main id="main-content" className="relative flex-1">
            {children}
          </main>
          <footer className="pt-10 text-sm text-muted">
            <Barrio />
            <div className="bg-card">
              <p className="mx-auto w-full max-w-5xl px-5 pt-3 pb-8 sm:px-8">
                Bunot! runs in the browser on any phone, laptop or TV. There is nothing to install.
              </p>
            </div>
          </footer>
        </ElderModeProvider>
      </body>
    </html>
  );
}
