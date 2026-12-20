"use client";

/**
 * Root layout өөрөө унасан үеийн сүүлчийн хамгаалалт. Глобал CSS энд ачаалагдахгүй
 * тул загварыг шууд (inline) бичсэн.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="mn">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          background: "#1c1a18",
          color: "#cbcdc8",
          fontFamily: "system-ui, sans-serif",
          padding: "1.5rem",
        }}
      >
        <title>Алдаа · MCK Cashmere</title>
        <main style={{ maxWidth: 480 }}>
          <p style={{ color: "#d4582a", letterSpacing: "0.2em", fontSize: 12 }}>MCK CASHMERE</p>
          <h1 style={{ color: "#f3f2ef", fontSize: 32, lineHeight: 1.1, margin: "12px 0 16px" }}>
            Уучлаарай, сайт түр ажиллахгүй байна.
          </h1>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 48,
              padding: "0 24px",
              border: 0,
              borderRadius: 2,
              background: "#d4582a",
              color: "#1c1a18",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Дахин оролдох
          </button>
        </main>
      </body>
    </html>
  );
}
