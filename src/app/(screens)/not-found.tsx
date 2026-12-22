import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Badge, Card, CardDescription, CardTitle, buttonClasses } from "@/components/ui";

export default function NotFound() {
  return (
    <PageShell size="phone">
      <Card variant="highlight" padding="lg" className="text-center">
        <Badge tone="gold" className="mx-auto">
          404
        </Badge>
        <CardTitle className="mt-4 text-2xl">Page not found</CardTitle>
        <CardDescription className="mt-2">
          We couldn&apos;t find that page or room link. Double-check the URL or head back home.
        </CardDescription>
        <div className="mt-6">
          <Link href="/" className={buttonClasses({ variant: "primary", size: "lg", fullWidth: true })}>
            Back to Bunot!
          </Link>
        </div>
      </Card>
    </PageShell>
  );
}
