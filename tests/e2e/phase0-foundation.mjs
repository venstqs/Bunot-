import assert from "node:assert/strict";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SECRET_LIHAM_SNIPPET = "Thank you for everything you did for the family";

async function run() {
  // 1. /api/health returns contract version header and payload
  const healthRes = await fetch(`${BASE_URL}/api/health`, { cache: "no-store" });
  assert.equal(healthRes.status, 200, `Expected /api/health 200, got ${healthRes.status}`);
  assert.equal(
    healthRes.headers.get("x-bunot-contract"),
    "1.1.0",
    "Expected x-bunot-contract header to be 1.1.0",
  );
  const healthJson = await healthRes.json();
  assert.equal(healthJson?.ok, true, "Expected health ok=true");
  assert.equal(
    healthJson?.data?.contractVersion,
    "1.1.0",
    "Expected contractVersion to be 1.1.0",
  );

  // 2. Landing page renders without secret data
  const homeRes = await fetch(`${BASE_URL}/`, { cache: "no-store" });
  assert.equal(homeRes.status, 200, `Expected / 200, got ${homeRes.status}`);
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes("Bunot!"), "Expected landing page to include 'Bunot!'");
  assert.ok(
    homeHtml.includes("Secret Santa for the whole family"),
    "Expected landing page to include the headline",
  );
  assert.ok(
    !homeHtml.includes(SECRET_LIHAM_SNIPPET),
    "Landing page must never include secret Liham text",
  );

  // 3. Component Gallery renders without secret data
  const galleryRes = await fetch(`${BASE_URL}/gallery`, { cache: "no-store" });
  assert.equal(galleryRes.status, 200, `Expected /gallery 200, got ${galleryRes.status}`);
  const galleryHtml = await galleryRes.text();
  assert.ok(
    galleryHtml.includes("Component Gallery"),
    "Expected /gallery to include 'Component Gallery'",
  );
  assert.ok(
    !galleryHtml.includes(SECRET_LIHAM_SNIPPET),
    "Gallery page must never include secret Liham text",
  );

  console.log(`Phase 0 smoke checks passed against ${BASE_URL}`);
}

run().catch((err) => {
  console.error("Phase 0 smoke check failed:", err);
  process.exit(1);
});
