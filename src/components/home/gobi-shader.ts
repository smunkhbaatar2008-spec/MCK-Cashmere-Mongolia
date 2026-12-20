/**
 * Говийн үзэгдлийн WebGL shader (GLSL ES 1.0 — бүх утас, хөтөч дэмжинэ).
 * Пиксел бүрт: тэнгэр (өдөр/жаргал/шөнө) → нар → од, сүүн зам → 5 давхар манхан
 * (гэрэл/сүүдэр, оройн туяа, элсний долгион, хийсэх элс) → агаарын манан → film grain.
 */

export const VERTEX = /* glsl */ `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

export const FRAGMENT = /* glsl */ `
precision highp float;

uniform vec2 u_res;      // canvas-ийн пиксел хэмжээ
uniform float u_time;    // секунд (гулсалт, салхи)
uniform float u_phase;   // 0..1 — өдөр шөнийн мөчлөг
uniform float u_sunX;    // нарны хэвтээ байрлал (0..1)

// ---------- Санамсаргүй тоо, noise ----------
float hash(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// 1D gradient noise, ойролцоогоор [-1, 1]
float gnoise(float x) {
  float i = floor(x);
  float f = fract(x);
  float g0 = hash(i) * 2.0 - 1.0;
  float g1 = hash(i + 1.0) * 2.0 - 1.0;
  float u = f * f * (3.0 - 2.0 * f);
  return mix(g0 * f, g1 * (f - 1.0), u) * 2.0;
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash2(i);
  float b = hash2(i + vec2(1.0, 0.0));
  float c = hash2(i + vec2(0.0, 1.0));
  float d = hash2(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

// ---------- Манхны хэлбэр ----------
// 1 - |noise| → хурц орой (ridge). Domain warp нь оройг жигд бус болгоно.
float dune(float x, float seed) {
  x += 0.35 * gnoise(x * 0.5 + seed * 3.1);
  float r = 1.0 - abs(gnoise(x + seed));
  r = r * r;
  float swell = gnoise(x * 0.37 + seed * 7.0);
  float small = gnoise(x * 3.1 + seed * 1.7);
  return r * 0.85 + swell * 0.45 + small * 0.06;
}

// ---------- Нарны өндөр мөчлөгийн дагуу ----------
// 0–.25 өдөр, .25–.50 жаргал, .50–.62 үдшийн туяа, .62–.86 шөнө, .86–1 үүр
float sunElevation(float p) {
  if (p < 0.50) return mix(0.80, 0.33, smoothstep(0.02, 0.50, p));
  if (p < 0.62) return mix(0.33, -0.30, smoothstep(0.50, 0.62, p));
  if (p < 0.86) return -0.30;
  return mix(-0.30, 0.80, smoothstep(0.86, 1.0, p));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float px = 1.5 / u_res.y;

  float e = sunElevation(u_phase);
  float horizon = 0.46;
  float rel = e - horizon;
  float dayAmt = smoothstep(0.0, 0.28, rel);
  float night = 1.0 - smoothstep(-0.70, -0.28, rel);
  float golden = (1.0 - dayAmt) * (1.0 - night);

  vec2 sun = vec2(u_sunX * aspect, e);

  // Өдөр халуун агаар чичирнэ (тэнгэрийн хаяанд)
  p.x += sin(p.y * 140.0 + u_time * 7.0) * 0.0012 * dayAmt * exp(-abs(p.y - horizon) * 18.0);

  // ---------- Тэнгэр ----------
  float g = pow(clamp(uv.y, 0.0, 1.0), 0.85);
  vec3 dayZ = vec3(0.20, 0.33, 0.47), dayH = vec3(0.93, 0.80, 0.62);
  vec3 dusZ = vec3(0.14, 0.11, 0.22), dusH = vec3(0.98, 0.47, 0.20);
  vec3 nigZ = vec3(0.012, 0.016, 0.040), nigH = vec3(0.07, 0.07, 0.13);
  vec3 skyDay = mix(dayH, dayZ, g);
  vec3 skyDusk = mix(dusH, dusZ, smoothstep(0.0, 0.85, g));
  vec3 skyNight = mix(nigH, nigZ, g);
  vec3 sky = mix(skyDay, skyDusk, golden + night * 0.0);
  sky = mix(sky, skyNight, night);

  // Нарны гэрэл (Mie) болон хаяаны туяа
  float d = distance(p, sun);
  float sunVis = 1.0 - night;
  sky += vec3(1.0, 0.62, 0.32) * exp(-d * 3.2) * 0.55 * sunVis;
  sky += vec3(1.0, 0.85, 0.6) * exp(-d * 14.0) * 0.45 * sunVis;
  float band = exp(-abs(p.y - horizon) * 7.0) * exp(-abs(p.x - sun.x) * 0.9);
  sky += vec3(1.0, 0.38, 0.12) * band * golden * 0.6;

  // Нарны диск (захаараа бага зэрэг бараан — limb darkening)
  float r = 0.075;
  float disk = smoothstep(r + px, r - px, d);
  vec3 sunCol = mix(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.55, 0.25), golden);
  sunCol *= 1.0 - mix(0.08, 0.3, golden) * pow(d / r, 2.0);
  vec3 col = mix(sky, sunCol, disk * sunVis);
  // Нарны гэрэлтэлт (bloom) — өдөр хүчтэй
  col += vec3(1.0, 0.92, 0.75) * exp(-max(d - r, 0.0) * 40.0) * 0.35 * dayAmt;

  // ---------- Од, сүүн зам ----------
  if (night > 0.0) {
    vec2 sp = p * 140.0;
    vec2 cell = floor(sp);
    vec2 f = fract(sp) - 0.5;
    float h = hash2(cell);
    vec2 off = vec2(hash2(cell + 3.1), hash2(cell + 7.7)) - 0.5;
    float star = step(0.975, h) * smoothstep(0.16, 0.0, length(f - off * 0.6));
    float tw = 0.55 + 0.45 * sin(u_time * (2.0 + h * 5.0) + h * 60.0);
    float skyMask = smoothstep(horizon - 0.02, horizon + 0.25, p.y);
    col += vec3(0.95, 0.95, 1.0) * star * tw * night * skyMask * 1.3;
    // Сүүн зам — налуу зурвас
    vec2 q = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6);
    float mw = exp(-pow((q.y - 0.12) * 4.0, 2.0)) * fbm(q * 5.0 + 3.0);
    col += vec3(0.55, 0.55, 0.75) * mw * 0.22 * night * skyMask;
  }

  vec3 horizonCol = mix(mix(dayH, dusH, golden), nigH, night);

  // ---------- Манхнууд (холоос ойр) ----------
  vec2 L = normalize(vec2(clamp((sun.x - p.x) * 0.9, -1.0, 1.0), max(rel + 0.35, 0.08)));
  vec3 litDay = vec3(0.93, 0.64, 0.40), shDay = vec3(0.45, 0.25, 0.18);
  vec3 litGold = vec3(1.00, 0.52, 0.24), shGold = vec3(0.30, 0.12, 0.12);
  vec3 litNig = vec3(0.24, 0.26, 0.38), shNig = vec3(0.06, 0.06, 0.11);
  vec3 lit = mix(mix(litDay, litGold, golden), litNig, night);
  vec3 sh = mix(mix(shDay, shGold, golden), shNig, night);

  // Босоо (утасны) дэлгэцэнд манхнуудыг нягтруулна — эс бөгөөс хэт сунаж харагдана
  float zoom = mix(1.9, 1.0, smoothstep(0.6, 1.3, aspect));

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float base = 0.43 - fi * 0.075;
    float amp = 0.045 + fi * 0.022;
    float freq = 1.25 + fi * 0.65;
    float speed = 0.010 + fi * fi * 0.012;
    float seed = 1.0 + fi * 13.7;
    float z = mix(zoom, 1.0, fi / 4.0); // алсын давхарт л нягтруулна
    float x = p.x * freq * z + u_time * speed;

    float h = base + amp * dune(x, seed);
    if (p.y > h + 0.08) continue; // хурдасгал: энэ давхраас дээгүүр бол алгасна
    float depth = h - p.y; // оройгоос доош хэр зай

    // Гэрэл/сүүдрийн хил гүн рүү налуу явна → манхны нүүр 3D мэт харагдана.
    // (Хэрвээ зөвхөн x-ээр тооцвол босоо "хөшиг" шиг харагддаг.)
    float side = clamp((sun.x - p.x) * 3.0, -1.0, 1.0); // нарны доор зөөлөн шилжинэ
    float xs = x - side * depth * freq * 2.2;
    float hs = dune(xs, seed);
    float eps = 0.004;
    float dh = (dune(xs + eps, seed) - dune(xs - eps, seed)) / (2.0 * eps) * amp * freq * z;
    vec2 n = normalize(vec2(-dh, 1.0));
    float diff = clamp(dot(n, L), 0.0, 1.0);
    diff = smoothstep(0.1, 0.85, diff);
    // Оройгоос доош холдох тусам гэрэл/сүүдрийн ялгаа зөөлөрнө
    diff = mix(diff, 0.45 + 0.1 * hs, smoothstep(0.0, 0.22, depth) * 0.65);

    vec3 dc = mix(sh, lit, diff);

    // Элсний салхин долгион — нарийн, налуу, зөвхөн ойрын давхарт
    if (i >= 3) {
      float rip = sin(p.x * 150.0 + depth * 220.0 + fbm(vec2(p.x * 6.0, depth * 18.0)) * 5.0);
      dc *= 1.0 + rip * 0.022 * smoothstep(0.0, 0.03, depth);
    }
    // Оройн туяа — нимгэн, нарны эсрэг гэрэлтэх зураас
    float rim = smoothstep(0.005, 0.0, depth) * (0.25 + golden * 0.8) * (1.0 - night * 0.6);
    dc += vec3(1.0, 0.72, 0.48) * rim * 0.3;
    // Ёроол руу бага зэрэг бараан
    dc *= 1.0 - smoothstep(0.0, 0.3, depth) * 0.22;

    // Агаарын манан: алс нь тэнгэрийн өнгөнд уусна
    float fog = (0.62 - fi * 0.14) * (1.0 - 0.45 * night);
    dc = mix(dc, horizonCol, max(fog, 0.0));

    float a = smoothstep(h + px, h - px, p.y);
    col = mix(col, dc, a);

    // Оройгоос хийсэх элс
    if (i >= 2) {
      float above = p.y - h;
      if (above > 0.0 && above < 0.08) {
        float spray = fbm(vec2(p.x * 9.0 - u_time * (1.2 + fi * 0.3), p.y * 26.0 + u_time * 0.5));
        spray = smoothstep(0.55, 0.85, spray) * exp(-above * 55.0) * (1.0 - night * 0.8);
        col = mix(col, lit * 1.05, spray * 0.35);
      }
    }
  }

  // Хаяаны тоосон манан
  col = mix(col, horizonCol, exp(-abs(p.y - horizon + 0.05) * 9.0) * 0.10 * (1.0 - night));

  // ---------- Кино эффект ----------
  float vig = smoothstep(1.25, 0.35, length((uv - vec2(0.5, 0.55)) * vec2(1.0, 1.15)));
  col *= mix(0.72, 1.0, vig);
  col += (hash2(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * 0.035;
  col = clamp(col, 0.0, 1.0);
  col = col * col * (3.0 - 2.0 * col) * 0.35 + col * 0.65; // зөөлөн contrast

  gl_FragColor = vec4(col, 1.0);
}
`;
