"use client";

import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Button, buttonClasses } from "@/components/ui";

/** Shown in place of a screen that broke. Reloading also picks up a new version of the site. */
export default function CrashScreen() {
  return (
    <PageShell size="phone">
      <h1 className="font-condensed text-6xl leading-[0.9] font-extrabold">Something broke here</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Your room is safe, and so is everything you saved. Reload the page to carry on.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Button size="lg" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
        <Link href="/" className={buttonClasses({ variant: "ghost", size: "lg" })}>
          Go to the home page
        </Link>
      </div>
    </PageShell>
  );
}
