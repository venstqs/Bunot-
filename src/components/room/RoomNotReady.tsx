import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Button, buttonClasses } from "@/components/ui";
import type { RoomView } from "./useRoom";

/** While a room opens, or when it can't. */
export function RoomNotReady({
  view,
  onRetry,
}: {
  view: Extract<RoomView, { state: "loading" | "error" }>;
  onRetry: () => void;
}) {
  if (view.state === "loading") {
    return (
      <PageShell size="phone">
        <p className="py-16 text-center text-muted">Opening the room…</p>
      </PageShell>
    );
  }
  return (
    <PageShell size="phone">
      <h1 className="font-condensed text-5xl leading-none font-extrabold">
        {view.missing ? "We can't find that room" : "That didn't load"}
      </h1>
      <p className="mt-4 text-muted">
        {view.missing
          ? "Check the link or the five letters with whoever sent them. Rooms are deleted 60 days after the exchange."
          : view.message}
      </p>
      <div className="mt-6">
        {view.missing ? (
          <Link href="/" className={buttonClasses({ size: "lg" })}>
            Go to the home page
          </Link>
        ) : (
          <Button size="lg" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </PageShell>
  );
}
