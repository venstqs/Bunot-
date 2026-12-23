"use client";

import qrcode from "qrcode-generator";

const QUIET = 4; // The empty border scanners need, in squares.

/** Drawn here in the browser, so the room's link is never sent to a QR service. */
export function QrCode({ path, label }: { path: string; label: string }) {
  const qr = qrcode(0, "M");
  qr.addData(`${window.location.origin}${path}`);
  qr.make();
  const count = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) if (qr.isDark(y, x)) d += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  }
  const size = count + QUIET * 2;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="mx-auto block w-full max-w-[260px]">
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#0e2619" />
    </svg>
  );
}
