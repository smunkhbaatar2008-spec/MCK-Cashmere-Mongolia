import { ImageResponse } from "next/og";

export const alt = "MCK Cashmere — Mongolia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const KEY = [
  "XXXXXXX.",
  "X.....X.",
  "X.XXX.X.",
  "X.X...X.",
  "X.XXXXX.",
  "X.......",
  "XXXXXXXX",
];
const CELL = 15;

/** Сошиалд хуваалцахад гарах зураг: алхан хээтэй зурвас + нэр. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#1c1a18",
        color: "#f3f2ef",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "72px 72px 0",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 220,
            fontWeight: 700,
            letterSpacing: -12,
            lineHeight: 1,
          }}
        >
          MCK<span style={{ color: "#d4582a" }}>.</span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 40,
            letterSpacing: 10,
            color: "#cbcdc8",
          }}
        >
          CASHMERE MONGOLIA
        </div>
      </div>
      <svg
        width={1200}
        height={KEY.length * CELL}
        viewBox={`0 0 1200 ${KEY.length * CELL}`}
      >
        {KEY.flatMap((row, y) =>
          Array.from({ length: 1200 / CELL }, (_, x) =>
            row[x % 8] === "X" ? (
              <rect
                key={`${x}-${y}`}
                x={x * CELL}
                y={y * CELL}
                width={CELL}
                height={CELL}
                fill="#d4582a"
              />
            ) : null,
          ),
        )}
      </svg>
    </div>,
    size,
  );
}
