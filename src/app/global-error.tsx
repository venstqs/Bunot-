"use client";

/** Only for when the frame around every screen breaks, so it can't count on the site's styles. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: "18vh 24px",
          background: "#0e2619",
          color: "#fbf7ef",
          font: "18px/1.5 system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <title>Bunot!</title>
        <h1>Something broke here</h1>
        <p>Your room is safe, and so is everything you saved. Reload the page to carry on.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            marginTop: 16,
            padding: "16px 28px",
            border: 0,
            borderRadius: 999,
            background: "#d42f3f",
            color: "#fff",
            font: "inherit",
            fontWeight: 600,
          }}
        >
          Reload the page
        </button>
      </body>
    </html>
  );
}
