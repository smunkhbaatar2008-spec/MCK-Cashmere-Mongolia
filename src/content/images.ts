/**
 * ТҮР ЗУРГИЙН БҮРТГЭЛ — сольж болох бүх зураг энд.
 *
 * Бүгд Unsplash-ийн үнэгүй лицензтэй (https://unsplash.com/license) түр зураг.
 * MCK Cashmere-ийн бараа БИШ. Бодит зураг ирэхэд:
 *   1. Шинэ зургаа WebP болгож 3 хэмжээгээр (sm 480, md 960, lg 1600px өргөн) бэлдэнэ
 *      (4-р үе шатнаас эхлэн админаас оруулахад R2 дээр автоматаар хийгдэнэ).
 *   2. Энэ файлд `src`, `width`, `height`, `alt`-ыг солино. Өөр файлд хүрэх шаардлагагүй.
 *
 * `width`/`height` нь lg хувилбарын хэмжээ — хуудас үсрэхээс (CLS) сэргийлж харьцааг өгнө.
 */

export type ImageAsset = {
  /** Зургийн юуг харуулж буйг хэлсэн тайлбар (дэлгэц уншигч, SEO). */
  alt: string;
  width: number;
  height: number;
  src: { sm: string; md: string; lg: string };
  /** Эх сурвалж — түр зургийн лиценз шалгахад. */
  source: string;
  /** Түр зураг эсэх. Бодит зураг тавихад false болгоно. */
  placeholder: boolean;
};

function local(
  name: string,
  ratio: [w: number, h: number],
  alt: string,
  source: string,
): ImageAsset {
  const width = 1600;
  const height = Math.round((width * ratio[1]) / ratio[0]);
  const base = `/placeholder/${name}`;
  return {
    alt,
    width,
    height,
    src: { sm: `${base}-sm.webp`, md: `${base}-md.webp`, lg: `${base}-lg.webp` },
    source,
    placeholder: true,
  };
}

const unsplash = (id: string) => `https://unsplash.com/photos/${id}`;

export const images = {
  // ── Ноолуурын бүтэц (ойрын зураг) ──────────────────────────────
  textureHeather: local(
    "texture-heather",
    [2000, 1500],
    "Саарал бор холимог сүлжмэлийн ойрын зураг",
    unsplash("YR68IEvkggo"),
  ),
  textureOchre: local(
    "texture-ochre",
    [2000, 1333],
    "Шаргал улбар сүлжмэлийн ойрын зураг",
    unsplash("lxw686JyMT8"),
  ),

  // ── Хувцас, загвар өмсөгч ──────────────────────────────────────
  modelBeige: local(
    "model-beige",
    [2000, 1500],
    "Цайвар сүлжмэл цамц өмссөн эмэгтэй",
    unsplash("rz3sw-8VNCw"),
  ),
  modelIvory: local(
    "model-ivory",
    [2000, 2499],
    "Зузаан цагаан сүлжмэл цамцаа засаж буй хүн",
    unsplash("mU88MlEFcoU"),
  ),
  modelScarf: local(
    "model-scarf",
    [2000, 1325],
    "Цагаан ороолт, бор цамцтай эмэгтэй",
    unsplash("9KEulEikk3Y"),
  ),
  knitStack: local(
    "knit-stack",
    [2000, 3000],
    "Давхарлан эвхсэн сүлжмэл цамцнууд ба утас",
    unsplash("6-HTjxp21xo"),
  ),

  // ── Байгаль ────────────────────────────────────────────────────
  goats: local(
    "goats",
    [2000, 1333],
    "Уулын бэлд бөөгнөрсөн ноолуурын ямаа",
    unsplash("seYofty7s2s"),
  ),
  gobiSky: local(
    "gobi-sky",
    [2000, 1600],
    "Өндөр тэнгэр доорх говийн элсэн манхан",
    unsplash("eBBxwh2zkig"),
  ),
  gobiGolden: local(
    "gobi-golden",
    [2000, 1331],
    "Нар жаргах үеийн алтлаг говийн манхан",
    unsplash("uzVUwf4ri8E"),
  ),
  steppeGer: local(
    "steppe-ger",
    [2000, 1333],
    "Ногоон хээр дэх гэр, цаана нь уулс",
    unsplash("Z26QvyTYrrs"),
  ),
} as const satisfies Record<string, ImageAsset>;

export type ImageKey = keyof typeof images;
