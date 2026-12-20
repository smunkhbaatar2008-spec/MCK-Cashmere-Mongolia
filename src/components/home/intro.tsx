"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { mulberry32 } from "@/lib/random";

/*
 * Нүүрний оршил: хар дэлгэц дээр "MCK / CASHMERE / MONGOLIA" зурагдаж,
 * ард нь од ээлж дараалан гарна. Дараа нь хөшиг дээшээ гарч нүүр нээгдэнэ.
 *
 * - Бүх хөдөлгөөн CSS-д (globals.css → "ОРШИЛ"). JS ажиллахгүй байсан ч
 *   CSS өөрөө 4 секундэд хөшгийг нуудаг тул хуудас хаалттай үлдэхгүй.
 * - Товших, товчлуур дарах, гүйлгэх үед шууд алгасна.
 * - "Хөдөлгөөн багасгах" горимд огт харагдахгүй.
 * - Хуудас анх ачаалагдахад л нэг удаа; сайт дотор буцаж ирэхэд давтагдахгүй.
 */

let played = false;
const noop = () => () => {};

/** Од: box-shadow жагсаалт (seed-тэй тул сервер, хөтөч ижил). */
function starField(seed: number, count: number, size: number, warm = 0) {
  const rnd = mulberry32(seed);
  const list: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd() * 100).toFixed(2);
    const y = (rnd() * 100).toFixed(2);
    const r = rnd();
    const color =
      r < warm
        ? "rgb(232 105 58 / 0.9)"
        : r < warm * 2
          ? "rgb(250 214 160 / 0.9)"
          : "rgb(243 242 239 / 0.85)";
    list.push(`${x}vw ${y}vh 0 ${size}px ${color}`);
  }
  return list.join(",");
}

const STARS = [
  starField(11, 90, 0, 0.04),
  starField(23, 45, 0.5, 0.08),
  starField(37, 16, 1, 0.12),
];

/** Тод "гялбаа" одод — бичиг зурагдах үед дараалан тодорно. */
const GLINTS = [
  { x: "18%", y: "24%", d: "0.55s", s: 1 },
  { x: "79%", y: "19%", d: "0.95s", s: 0.7 },
  { x: "71%", y: "72%", d: "1.35s", s: 0.85 },
  { x: "27%", y: "76%", d: "1.7s", s: 0.6 },
  { x: "88%", y: "47%", d: "2.05s", s: 0.5 },
];

export function Intro() {
  // Hydration үед сервертэй адил (true); сайт дотор буцаж ирэхэд false
  const firstLoad = useSyncExternalStore(
    noop,
    () => !played,
    () => true,
  );
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!firstLoad) return;
    const skip = () => setLeaving(true);
    const opts = { passive: true, once: true } as const;
    window.addEventListener("pointerdown", skip, opts);
    window.addEventListener("keydown", skip, opts);
    window.addEventListener("wheel", skip, opts);
    window.addEventListener("touchmove", skip, opts);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
    };
  }, [firstLoad]);

  if (!firstLoad || done) return null;

  return (
    <div
      aria-hidden
      className={leaving ? "intro theme-dark is-leaving" : "intro theme-dark"}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === "intro-exit") {
          played = true;
          setDone(true);
        }
      }}
    >
      <div className="intro__sky">
        {STARS.map((shadow, i) => (
          <span
            key={i}
            className={`intro__stars intro__stars--${i + 1}`}
            style={{ boxShadow: shadow }}
          />
        ))}
        <span className="intro__comet" />
      </div>

      <div className="intro__glow" />

      {GLINTS.map((g, i) => (
        <svg
          key={i}
          className="intro__glint"
          viewBox="-10 -10 20 20"
          style={{
            left: g.x,
            top: g.y,
            animationDelay: g.d,
            ["--s" as string]: g.s,
          }}
        >
          <path d="M0-10 L1.1-1.1 L10 0 L1.1 1.1 L0 10 L-1.1 1.1 L-10 0 L-1.1-1.1Z" />
        </svg>
      ))}

      <div className="intro__mark">
        <svg className="intro__logo" viewBox="0 0 1000 400">
          <defs>
            <clipPath id="intro-clip-mck">
              <text
                x="500"
                y="250"
                textAnchor="middle"
                className="intro__mck-text"
              >
                MCK
              </text>
            </clipPath>
            <linearGradient id="intro-sheen" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* MCK: эхлээд хүрээ нь зурагдана → дараа нь дүүрнэ → гэрэл гүйнэ */}
          <text
            x="500"
            y="250"
            textAnchor="middle"
            className="intro__mck-text intro__draw intro__draw--mck"
          >
            MCK
          </text>
          <text
            x="500"
            y="250"
            textAnchor="middle"
            className="intro__mck-text intro__fill intro__fill--mck"
          >
            MCK
          </text>
          <g clipPath="url(#intro-clip-mck)">
            <rect
              className="intro__sheen"
              x="-260"
              y="0"
              width="240"
              height="400"
              fill="url(#intro-sheen)"
            />
          </g>

          <text
            x="500"
            y="338"
            dx="14"
            textAnchor="middle"
            className="intro__cash-text intro__draw intro__draw--cash"
          >
            CASHMERE
          </text>
          <text
            x="500"
            y="338"
            dx="14"
            textAnchor="middle"
            className="intro__cash-text intro__fill intro__fill--cash"
          >
            CASHMERE
          </text>
        </svg>

        <div className="intro__country">
          <span className="intro__rule" />
          <span className="intro__letters">
            {"MONGOLIA".split("").map((ch, i) => (
              <span key={i} style={{ animationDelay: `${1.85 + i * 0.05}s` }}>
                {ch}
              </span>
            ))}
          </span>
          <span className="intro__rule intro__rule--r" />
        </div>
      </div>
    </div>
  );
}
