import { ImageResponse } from "next/og";

export const alt = "Bunot! Secret Santa for the whole family, from one link.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview card in Messenger and Viber. Never shows a room's name or people. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          background: "#0e2619",
          color: "#fbf7ef",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
          <div style={{ fontSize: 120, fontWeight: 800, letterSpacing: -4 }}>Bunot!</div>
          <div style={{ fontSize: 46, lineHeight: 1.25, color: "#b8ccbe" }}>
            Secret Santa for the whole family, from one link.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 370,
            height: 330,
            padding: 40,
            borderRadius: 8,
            background: "#fbf7ef",
            color: "#0e2619",
            transform: "rotate(4deg)",
          }}
        >
          <div style={{ fontSize: 28, color: "#4a5e52" }}>You&apos;re the Secret Santa for</div>
          <div style={{ fontSize: 92, fontWeight: 800, color: "#a82230" }}>???</div>
        </div>
      </div>
    ),
    size,
  );
}
