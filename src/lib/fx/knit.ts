/**
 * Сүлжмэл даавууг canvas дээр гогцоо гогцоогоор зурна.
 * Нүд бүр нэг "V" гогцоо. Гурван утас: 0 = үндсэн, 1 = хээ, 2 = онцлох (зочны өөрийн хатгасан хээ ч үүгээр).
 * Өнгө солигдоход доороос дээш, мөр бүр ээлжлэн зүүн/баруун тийш дахин нэхэгдэнэ.
 */

/** Алхан хээ — 8 гогцоогоор давтагдана (X = хээний утас). */
const ALKHAN = [
  "XXXXXXX.",
  "X.....X.",
  "X.XXX.X.",
  "X.X...X.",
  "X.XXXXX.",
  "X.......",
  "XXXXXXXX",
];
const DIAMOND = ["...X....", "..XXX...", ".XX.XX..", "..XXX...", "...X...."];

/** Босоо давталт: алхан хээ, цэгэн зурвас, ромбо. "o" = онцлох утас. */
const PATTERN = [
  "........",
  "o.o.o.o.",
  "........",
  ...ALKHAN,
  "........",
  "o.o.o.o.",
  "........",
  "........",
  ...DIAMOND,
  "........",
];

const DURATION = 1500;
const IVORY = "#ece6da";
const CHARCOAL = "#2e2a27";
const EMBER = "#d4582a";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = ([r, g, b]: Rgb, k = 1, a = 1) => {
  const f = (v: number) =>
    Math.round(
      Math.max(0, Math.min(255, k <= 1 ? v * k : v + (255 - v) * (k - 1))),
    );
  return `rgb(${f(r)} ${f(g)} ${f(b)} / ${a})`;
};
const luminance = ([r, g, b]: Rgb) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const distance = (a: Rgb, b: Rgb) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Үндсэн өнгөнд тохирох хээ, онцлох утасны өнгө */
function yarns(main: string): [string, string, string] {
  const m = rgb(main);
  const pattern = luminance(m) > 0.5 ? CHARCOAL : IVORY;
  const accent = distance(m, rgb(EMBER)) < 110 ? CHARCOAL : EMBER;
  return [main, pattern, accent];
}

const SHADES = 3;

export class Knit {
  private ctx: CanvasRenderingContext2D;
  private cols = 0;
  private rows = 0;
  private cw = 0;
  private ch = 0;
  private offset = 0;
  private sprites: HTMLCanvasElement[][] = [];
  private own = new Set<number>();
  private raf = 0;
  private drawn = 0;
  private start = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private color: string,
    private still: boolean,
  ) {
    this.ctx = canvas.getContext("2d")!;
  }

  /** Хэмжээ өөрчлөгдөхөд торыг шинээр тооцно. */
  resize(width: number, height: number) {
    if (width < 1 || height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.cols = Math.round(width / (width < 520 ? 10 : 13));
    // Бүхэл пикселийн нүд — гогцоо хооронд зурааас гарахгүй
    this.cw = Math.ceil(this.canvas.width / this.cols);
    this.ch = Math.round(this.cw * 0.86);
    this.rows = Math.ceil(this.canvas.height / this.ch);
    // Хээ голдоо тэгш хэмтэй байрлана
    this.offset = Math.floor((this.cols % 8) / 2);
    this.own.clear();
    this.sprites = yarns(this.color).map((c) => this.makeSprites(c));
    const finished = this.drawn > 0 && this.raf === 0;
    if (finished || this.still) this.paintAll();
    else if (this.raf) this.knit();
  }

  setColor(color: string) {
    this.color = color;
    this.sprites = yarns(color).map((c) => this.makeSprites(c));
    this.knit();
  }

  /** Доороос дээш нэхнэ. */
  knit() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.still) return this.paintAll();
    this.drawn = 0;
    this.start = performance.now();
    const total = this.cols * this.rows;
    const frame = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - this.start) / DURATION));
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const target = Math.round(eased * total);
      for (; this.drawn < target; this.drawn++) {
        const up = Math.floor(this.drawn / this.cols);
        const along = this.drawn % this.cols;
        this.stitch(up % 2 ? this.cols - 1 - along : along, this.rows - 1 - up);
      }
      this.raf = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    this.raf = requestAnimationFrame(frame);
  }

  /** Заагчийн доорх гогцоог онцлох утсаар хатгана. x, y — 0..1. Шинээр хатгасан бол true. */
  sew(x: number, y: number): boolean {
    const c = Math.floor((x * this.canvas.width) / this.cw);
    const r = Math.floor((y * this.canvas.height) / this.ch);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return false;
    const key = r * this.cols + c;
    if (this.own.has(key)) return false;
    this.own.add(key);
    this.stitch(c, r);
    // Дээд гогцооны сүүл энэ нүдэн дээр давхцдаг тул дахин зурна
    if (r > 0) this.tail(c, r - 1);
    return true;
  }

  unpick() {
    this.own.clear();
    this.knit();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
  }

  private paintAll() {
    for (let r = this.rows - 1; r >= 0; r--)
      for (let c = 0; c < this.cols; c++) this.stitch(c, r);
    this.drawn = this.cols * this.rows;
  }

  private yarnAt(c: number, r: number): 0 | 1 | 2 {
    if (this.own.has(r * this.cols + c)) return 2;
    const ch = PATTERN[(r + 1) % PATTERN.length][(c - this.offset + 8) % 8];
    return ch === "X" ? 1 : ch === "o" ? 2 : 0;
  }

  private sprite(c: number, r: number): HTMLCanvasElement | undefined {
    // Тогтмол "санамсаргүй" сүүдэр — гараар нэхсэн мэт жигд бус
    const shade = ((c * 73856093) ^ (r * 19349663)) >>> 0;
    return this.sprites[this.yarnAt(c, r)]?.[shade % SHADES];
  }

  private stitch(c: number, r: number) {
    const s = this.sprite(c, r);
    if (s) this.ctx.drawImage(s, c * this.cw, r * this.ch);
  }

  /** Зөвхөн доод нүд рүү орсон сүүлийг зурна (өөрийнх нь нүдэнд хүрэхгүй). */
  private tail(c: number, r: number) {
    const s = this.sprite(c, r);
    if (!s) return;
    const h = s.height - this.ch;
    this.ctx.drawImage(s, 0, this.ch, s.width, h, c * this.cw, (r + 1) * this.ch, s.width, h);
  }

  private makeSprites(hex: string): HTMLCanvasElement[] {
    const base = rgb(hex);
    return Array.from({ length: SHADES }, (_, i) => {
      const k = 0.94 + i * 0.05;
      const { cw: w, ch: h } = this;
      const s = document.createElement("canvas");
      s.width = w;
      s.height = Math.ceil(h * 1.45);
      const g = s.getContext("2d")!;
      // Гогцоо хоорондын гүн
      g.fillStyle = css(base, 0.5 * k);
      g.fillRect(0, 0, w, h);
      for (const side of [-1, 1]) {
        g.save();
        g.translate(w / 2 + side * w * 0.235, h * 0.68);
        g.rotate(side * 0.42);
        const rx = w * 0.235;
        const ry = h * 0.69;
        const shade = g.createLinearGradient(-rx, 0, rx, 0);
        shade.addColorStop(0, css(base, (side < 0 ? 0.86 : 0.7) * k));
        shade.addColorStop(0.45, css(base, 1.1 * k));
        shade.addColorStop(1, css(base, (side < 0 ? 0.7 : 0.86) * k));
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fillStyle = shade;
        g.fill();
        g.clip();
        // Утасны мушгиа
        g.strokeStyle = css(base, 0.62 * k, 0.4);
        g.lineWidth = Math.max(0.6, w * 0.035);
        for (let y = -ry; y < ry; y += h * 0.26) {
          g.beginPath();
          g.moveTo(-rx, y);
          g.lineTo(rx, y + h * 0.2 * side);
          g.stroke();
        }
        g.restore();
      }
      return s;
    });
  }
}
