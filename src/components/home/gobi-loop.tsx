import { mulberry32 } from "@/lib/random";
import { cn } from "@/lib/utils";

import { GobiCanvas } from "./gobi-canvas";
import { PauseOffscreen } from "./pause-offscreen";

/* ────────────────────────────────────────────────────────────────
 * Говийн хүүхэлдэйн үзэгдэл — зураг биш, SVG + CSS (хэдхэн KB).
 * Хөдөлгөөний бүх тохиргоо globals.css → ".gobi" хэсэгт.
 * ──────────────────────────────────────────────────────────────── */

const TILE_W = 1440;
const TILE_H = 400;

/**
 * Давтагдах (зүүн, баруун ирмэг нь яг таардаг) элсэн манхны хэлбэр.
 * 1 − |sin(u/2)| нь орой нь хурц, хөндий нь зөөлөн — жинхэнэ манхан шиг.
 * Бүхэл үетэй долгионуудын нийлбэр тул хавтан залгаас харагдахгүй үргэлжилнэ.
 */
function dunePath(
  seed: number,
  base: number,
  amp: number,
  waves: number[],
): string {
  const rand = mulberry32(seed);
  const parts = waves.map((k) => ({
    k,
    phase: rand() * Math.PI * 2,
    a: 0.35 + rand() * 0.65,
  }));
  const norm = parts.reduce((s, p) => s + p.a, 0);
  const pts: string[] = [];
  for (let x = 0; x <= TILE_W; x += 8) {
    const t = (x / TILE_W) * Math.PI * 2;
    let v = 0;
    for (const p of parts)
      v += p.a * (1 - Math.abs(Math.sin((p.k * t + p.phase) / 2)));
    pts.push(`${x},${(base - (v / norm - 0.5) * 2 * amp).toFixed(1)}`);
  }
  return `M0,${TILE_H} L${pts.join(" L")} L${TILE_W},${TILE_H} Z`;
}

const DUNES = [
  {
    d: dunePath(11, 150, 46, [2, 3, 5]),
    fill: "#c7865a",
    speed: "110s",
    height: "62%",
  },
  {
    d: dunePath(23, 200, 60, [1, 3, 4]),
    fill: "#a65a34",
    speed: "75s",
    height: "52%",
  },
  {
    d: dunePath(37, 230, 70, [2, 3, 7]),
    fill: "#6f3622",
    speed: "48s",
    height: "40%",
  },
  {
    d: dunePath(53, 250, 80, [1, 2, 5]),
    fill: "#2b1c16",
    speed: "30s",
    height: "30%",
  },
];

function starField(seed: number, count: number): string {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => {
    const x = (rand() * 100).toFixed(2);
    const y = (rand() * 55).toFixed(2);
    const a = (0.4 + rand() * 0.6).toFixed(2);
    return `${x}vw ${y}svh 0 ${rand() > 0.88 ? 1 : 0}px rgb(243 242 239 / ${a})`;
  }).join(",");
}
const STARS_A = starField(7, 70);
const STARS_B = starField(19, 35);

const DUST = (() => {
  const rand = mulberry32(2026);
  return Array.from({ length: 16 }, () => ({
    left: `${(rand() * 70).toFixed(1)}%`,
    bottom: `${(4 + rand() * 34).toFixed(1)}%`,
    size: rand() > 0.7 ? 3 : 2,
    dur: `${(3.5 + rand() * 4).toFixed(1)}s`,
    delay: `${(-rand() * 7.5).toFixed(1)}s`,
    alpha: (0.25 + rand() * 0.45).toFixed(2),
  }));
})();

const line =
  "gobi__line absolute bottom-0 left-0 font-heading font-sharp text-display-xl font-bold text-snow";

export function GobiLoop() {
  return (
    <PauseOffscreen
      className="gobi theme-dark relative h-svh min-h-[560px] overflow-hidden bg-night"
      aria-labelledby="gobi-title"
    >
      {/* CSS хувилбар — WebGL ажиллахгүй үед (эсвэл ачаалагдах хүртэл) харагдана */}
      <div className="gobi__scene absolute inset-0">
        {/* Тэнгэр: өдөр → жаргал → шөнө */}
        <div aria-hidden className="gobi__sky-day absolute inset-0" />
        <div aria-hidden className="gobi__sky-dusk absolute inset-0" />
        <div aria-hidden className="gobi__sky-night absolute inset-0" />

        {/* Одод */}
        <div aria-hidden className="gobi__stars absolute inset-0">
          <span
            className="absolute top-0 left-0 block size-px rounded-full"
            style={{ boxShadow: STARS_A }}
          />
          <span
            className="gobi__star-twinkle absolute top-0 left-0 block size-px rounded-full"
            style={{ boxShadow: STARS_B }}
          />
        </div>

        {/* Нар — манхны цаана шингэнэ */}
        <div
          aria-hidden
          className="gobi__sun absolute top-[24%] left-[58%] md:left-[64%]"
        >
          <div className="relative size-[clamp(84px,17vmin,190px)] -translate-x-1/2">
            <div className="absolute -inset-[140%] rounded-full bg-[radial-gradient(circle,rgb(255_190_120/0.45),rgb(212_88_42/0.12)_45%,transparent_70%)]" />
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_45%_40%,#fff1d6,#ffc27a_55%,#f08a45)] shadow-[0_0_60px_rgb(255_170_90/0.6)]" />
          </div>
        </div>

        {/* Манхнууд — 4 давхар, урд нь хурдан (parallax) */}
        {DUNES.map((dune, i) => (
          <div
            key={i}
            aria-hidden
            className="absolute inset-x-0 bottom-0 overflow-hidden"
            style={{ height: dune.height }}
          >
            <div
              className="gobi__dune-track flex h-full"
              style={
                {
                  "--speed": dune.speed,
                  width: "calc(2 * max(100vw, 1100px))",
                } as React.CSSProperties
              }
            >
              {[0, 1].map((k) => (
                <svg
                  key={k}
                  viewBox={`0 0 ${TILE_W} ${TILE_H}`}
                  preserveAspectRatio="none"
                  className="block h-full w-1/2 shrink-0"
                >
                  <path d={dune.d} fill={dune.fill} />
                </svg>
              ))}
            </div>
          </div>
        ))}

        {/* Шөнө манхнуудыг харанхуйлна */}
        <div
          aria-hidden
          className="gobi__shade pointer-events-none absolute inset-0"
        />

        {/* Салхинд хийсэх элс */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {DUST.map((p, i) => (
            <span
              key={i}
              className="gobi__dust absolute rounded-full bg-[#f3d2a2]"
              style={
                {
                  left: p.left,
                  bottom: p.bottom,
                  width: p.size,
                  height: p.size,
                  "--dur": p.dur,
                  "--delay": p.delay,
                  "--alpha": p.alpha,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      {/* WebGL хувилбар — дэмждэг төхөөрөмж дээр дээрх CSS үзэгдлийг орлоно */}
      <GobiCanvas />

      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-night/85 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 px-5 pb-14 md:px-12 md:pb-20">
        <div className="mx-auto max-w-[1600px]">
          <p className="mb-5 text-eyebrow text-ember uppercase">Говь</p>
          <h2 id="gobi-title" className="sr-only">
            Говийн өдөр, жаргал, шөнө. Шөнө ноолуур дулаахан.
          </h2>
          <div aria-hidden className="relative min-h-[2.1em] text-display-xl">
            <p className={cn(line, "gobi__line--day")}>
              Говийн
              <br />
              өдөр.
            </p>
            <p className={cn(line, "gobi__line--dusk")}>
              Говь улбар
              <br />
              <span className="text-ember">туяанд.</span>
            </p>
            <p className={cn(line, "gobi__line--night")}>
              Шөнө — ноолуур
              <br />
              дулаахан.
            </p>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className="gobi__progress absolute inset-x-0 bottom-0 h-[3px] bg-ember"
      />
    </PauseOffscreen>
  );
}
