/**
 * Шингэний физик (WebGL) — "splash cursor" эффектийн хөдөлгүүр.
 *
 * Арга нь Jos Stam-ийн "Stable Fluids"-ийн GPU хувилбар:
 *   хурдны талбайг урсгах (advection) → эргүүлэг хадгалах (vorticity) →
 *   даралтыг тэнцвэржүүлэх (pressure, Jacobi) → будгийг урсгах.
 * Хулгана хөдлөх бүрт тэр цэгт хурд + өнгө "цацна" (splat).
 *
 * Хурдны тулд: симуляц 128px, будаг 768px нягтралтай; хулгана 4 сек хөдлөхгүй бол зогсоно.
 */

const CONFIG = {
  SIM_RESOLUTION: 128,
  DYE_RESOLUTION: 768,
  DENSITY_DISSIPATION: 4.2, // өнгө хэр хурдан бүдгэрэх (их = богино сүүл)
  VELOCITY_DISSIPATION: 2.4,
  PRESSURE: 0.12,
  PRESSURE_ITERATIONS: 18,
  CURL: 3, // эргүүлгийн хүч
  SPLAT_RADIUS: 0.08, // цацралтын хэмжээ
  SPLAT_FORCE: 3000,
  IDLE_STOP_MS: 4000,
};

// ---------- Shader-ууд (GLSL ES 1.0 — WebGL1, WebGL2 хоёуланд) ----------
const BASE_VERTEX = `
precision highp float;
attribute vec2 aPosition;
varying vec2 vUv, vL, vR, vT, vB;
uniform vec2 texelSize;
void main () {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const CLEAR = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float value;
void main () { gl_FragColor = value * texture2D(uTexture, vUv); }`;

const SPLAT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main () {
  vec2 p = vUv - point;
  p.x *= aspectRatio;
  vec3 splat = exp(-dot(p, p) / radius) * color;
  gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + splat, 1.0);
}`;

const ADVECTION = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;
void main () {
  vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
  gl_FragColor = texture2D(uSource, coord) / (1.0 + dissipation * dt);
}`;

const DIVERGENCE = `
precision mediump float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).x;
  float R = texture2D(uVelocity, vR).x;
  float T = texture2D(uVelocity, vT).y;
  float B = texture2D(uVelocity, vB).y;
  vec2 C = texture2D(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

const CURL = `
precision mediump float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).y;
  float R = texture2D(uVelocity, vR).y;
  float T = texture2D(uVelocity, vT).x;
  float B = texture2D(uVelocity, vB).x;
  gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

const VORTICITY = `
precision highp float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main () {
  float L = texture2D(uCurl, vL).x;
  float R = texture2D(uCurl, vR).x;
  float T = texture2D(uCurl, vT).x;
  float B = texture2D(uCurl, vB).x;
  float C = texture2D(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 vel = texture2D(uVelocity, vUv).xy + force * dt;
  gl_FragColor = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0);
}`;

const PRESSURE = `
precision mediump float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  float div = texture2D(uDivergence, vUv).x;
  gl_FragColor = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRADIENT_SUBTRACT = `
precision mediump float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  vec2 vel = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
  gl_FragColor = vec4(vel, 0.0, 1.0);
}`;

// Дэлгэцэнд: тод хэсэг нь илүү тунгалаг бус (premultiplied alpha)
const DISPLAY = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexture;
void main () {
  vec3 c = texture2D(uTexture, vUv).rgb;
  c = 1.0 - exp(-c * 1.4);            // зөөлөн tone map — хэт цайхаас сэргийлнэ
  float a = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c, a);
}`;

// ---------- Брэндийн өнгө: говийн улбар, элс, алтан, гүн улаан ----------
const PALETTE: [number, number, number][] = [
  [0.83, 0.35, 0.16], // ember
  [0.95, 0.55, 0.22], // улбар шар
  [0.92, 0.72, 0.42], // элс
  [0.98, 0.78, 0.35], // алтан
  [0.62, 0.2, 0.1], // гүн улаан
];
function brandColor(): [number, number, number] {
  const [r, g, b] = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  const k = 0.1 + Math.random() * 0.04; // тод байдал (бага = бүдэг)
  return [r * k, g * k, b * k];
}

type FBO = {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelX: number;
  texelY: number;
  attach: (id: number) => number;
};
type DoubleFBO = {
  width: number;
  height: number;
  texelX: number;
  texelY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
};
type Format = { internal: number; format: number };

/** Canvas дээр шингэний эффект эхлүүлнэ. Дэмжихгүй бол null. Буцаах функц нь цэвэрлэнэ. */
export function startFluid(canvas: HTMLCanvasElement): (() => void) | null {
  const params: WebGLContextAttributes = {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  };
  const gl2 = canvas.getContext("webgl2", params);
  const gl = (gl2 ??
    canvas.getContext("webgl", params)) as WebGLRenderingContext | null;
  if (!gl) return null;
  const isGL2 = Boolean(gl2);

  // ---- Хагас нарийвчлалтай (half float) текстурын дэмжлэг ----
  let halfFloat: number;
  let rgba: Format, rg: Format, r: Format;
  if (isGL2) {
    const g = gl as WebGL2RenderingContext;
    if (!g.getExtension("EXT_color_buffer_float")) return null;
    halfFloat = g.HALF_FLOAT;
    rgba = { internal: g.RGBA16F, format: g.RGBA };
    rg = { internal: g.RG16F, format: g.RG };
    r = { internal: g.R16F, format: g.RED };
  } else {
    const ext = gl.getExtension("OES_texture_half_float");
    if (!ext || !gl.getExtension("OES_texture_half_float_linear")) return null;
    halfFloat = ext.HALF_FLOAT_OES;
    rgba = rg = r = { internal: gl.RGBA, format: gl.RGBA };
  }
  if (!canRender(gl, rgba, halfFloat)) return null;
  if (!canRender(gl, rg, halfFloat)) rg = rgba;
  if (!canRender(gl, r, halfFloat)) r = rg;

  // ---- Програмууд ----
  const vs = compile(gl, gl.VERTEX_SHADER, BASE_VERTEX);
  if (!vs) return null;
  const make = (src: string) => {
    const fs = compile(gl, gl.FRAGMENT_SHADER, src);
    return fs ? program(gl, vs, fs) : null;
  };
  const progs = {
    clear: make(CLEAR),
    splat: make(SPLAT),
    advection: make(ADVECTION),
    divergence: make(DIVERGENCE),
    curl: make(CURL),
    vorticity: make(VORTICITY),
    pressure: make(PRESSURE),
    gradient: make(GRADIENT_SUBTRACT),
    display: make(DISPLAY),
  };
  if (Object.values(progs).some((p) => !p)) return null;
  const P = progs as { [K in keyof typeof progs]: Program };

  // ---- Бүтэн дэлгэцийн дөрвөлжин ----
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
    gl.STATIC_DRAW,
  );
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array([0, 1, 2, 0, 2, 3]),
    gl.STATIC_DRAW,
  );
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  const blit = (target: FBO | null) => {
    if (target) {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };

  // ---- Framebuffer-ууд ----
  let dye: DoubleFBO,
    velocity: DoubleFBO,
    divergence: FBO,
    curl: FBO,
    pressure: DoubleFBO;
  const initFramebuffers = () => {
    const sim = resolution(gl, CONFIG.SIM_RESOLUTION);
    const dyeRes = resolution(gl, CONFIG.DYE_RESOLUTION);
    dye = doubleFbo(gl, dyeRes.w, dyeRes.h, rgba, halfFloat, gl.LINEAR);
    velocity = doubleFbo(gl, sim.w, sim.h, rg, halfFloat, gl.LINEAR);
    divergence = fbo(gl, sim.w, sim.h, r, halfFloat, gl.NEAREST);
    curl = fbo(gl, sim.w, sim.h, r, halfFloat, gl.NEAREST);
    pressure = doubleFbo(gl, sim.w, sim.h, r, halfFloat, gl.NEAREST);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      initFramebuffers();
    }
  };
  resize();

  // ---- Нэг алхам ----
  const step = (dt: number) => {
    gl.disable(gl.BLEND);

    P.curl.use(gl);
    gl.uniform2f(P.curl.u.texelSize, velocity.texelX, velocity.texelY);
    gl.uniform1i(P.curl.u.uVelocity, velocity.read.attach(0));
    blit(curl);

    P.vorticity.use(gl);
    gl.uniform2f(P.vorticity.u.texelSize, velocity.texelX, velocity.texelY);
    gl.uniform1i(P.vorticity.u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(P.vorticity.u.uCurl, curl.attach(1));
    gl.uniform1f(P.vorticity.u.curl, CONFIG.CURL);
    gl.uniform1f(P.vorticity.u.dt, dt);
    blit(velocity.write);
    velocity.swap();

    P.divergence.use(gl);
    gl.uniform2f(P.divergence.u.texelSize, velocity.texelX, velocity.texelY);
    gl.uniform1i(P.divergence.u.uVelocity, velocity.read.attach(0));
    blit(divergence);

    P.clear.use(gl);
    gl.uniform1i(P.clear.u.uTexture, pressure.read.attach(0));
    gl.uniform1f(P.clear.u.value, CONFIG.PRESSURE);
    blit(pressure.write);
    pressure.swap();

    P.pressure.use(gl);
    gl.uniform2f(P.pressure.u.texelSize, velocity.texelX, velocity.texelY);
    gl.uniform1i(P.pressure.u.uDivergence, divergence.attach(0));
    for (let i = 0; i < CONFIG.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(P.pressure.u.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    P.gradient.use(gl);
    gl.uniform2f(P.gradient.u.texelSize, velocity.texelX, velocity.texelY);
    gl.uniform1i(P.gradient.u.uPressure, pressure.read.attach(0));
    gl.uniform1i(P.gradient.u.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    P.advection.use(gl);
    gl.uniform2f(P.advection.u.texelSize, velocity.texelX, velocity.texelY);
    const vId = velocity.read.attach(0);
    gl.uniform1i(P.advection.u.uVelocity, vId);
    gl.uniform1i(P.advection.u.uSource, vId);
    gl.uniform1f(P.advection.u.dt, dt);
    gl.uniform1f(P.advection.u.dissipation, CONFIG.VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(P.advection.u.uVelocity, velocity.read.attach(0));
    gl.uniform1i(P.advection.u.uSource, dye.read.attach(1));
    gl.uniform1f(P.advection.u.dissipation, CONFIG.DENSITY_DISSIPATION);
    blit(dye.write);
    dye.swap();
  };

  const render = () => {
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); // дэлгэцийг цэвэрлэх — өнгөний текстурыг биш
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    P.display.use(gl);
    gl.uniform1i(P.display.u.uTexture, dye.read.attach(0));
    blit(null);
  };

  const splat = (
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: [number, number, number],
    radiusScale = 1,
  ) => {
    const aspect = canvas.width / canvas.height;
    P.splat.use(gl);
    gl.uniform1i(P.splat.u.uTarget, velocity.read.attach(0));
    gl.uniform1f(P.splat.u.aspectRatio, aspect);
    gl.uniform2f(P.splat.u.point, x, y);
    gl.uniform3f(P.splat.u.color, dx, dy, 0);
    const radius =
      (CONFIG.SPLAT_RADIUS / 100) * (aspect > 1 ? aspect : 1) * radiusScale;
    gl.uniform1f(P.splat.u.radius, radius);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(P.splat.u.uTarget, dye.read.attach(0));
    gl.uniform3f(P.splat.u.color, color[0], color[1], color[2]);
    blit(dye.write);
    dye.swap();
  };

  // ---- Хулгана ----
  const pointer = {
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    moved: false,
    down: false,
    ready: false,
  };
  let color = brandColor();
  let colorTimer = 0;
  let raf = 0;
  let last = performance.now();
  let lastInput = 0;

  const loop = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.016666);
    last = now;
    resize();

    colorTimer += dt;
    if (colorTimer > 0.6) {
      colorTimer = 0;
      color = brandColor();
    }
    if (pointer.moved) {
      pointer.moved = false;
      splat(
        pointer.x,
        pointer.y,
        pointer.dx * CONFIG.SPLAT_FORCE,
        pointer.dy * CONFIG.SPLAT_FORCE,
        color,
      );
    }
    step(dt);
    render();

    if (now - lastInput < CONFIG.IDLE_STOP_MS && !document.hidden)
      raf = requestAnimationFrame(loop);
    else {
      raf = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); // дэлгэцийг цэвэрлэх — өнгөний текстурыг биш
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const wake = () => {
    lastInput = performance.now();
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const x = e.clientX / window.innerWidth;
    const y = 1 - e.clientY / window.innerHeight;
    if (!pointer.ready) {
      pointer.ready = true;
      pointer.x = x;
      pointer.y = y;
      return;
    }
    const aspect = window.innerWidth / window.innerHeight;
    pointer.dx = (x - pointer.x) * (aspect < 1 ? aspect : 1);
    pointer.dy = (y - pointer.y) / (aspect > 1 ? aspect : 1);
    pointer.x = x;
    pointer.y = y;
    pointer.moved = Math.abs(pointer.dx) > 0 || Math.abs(pointer.dy) > 0;
    wake();
  };

  // Дарахад том цацралт
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const x = e.clientX / window.innerWidth;
    const y = 1 - e.clientY / window.innerHeight;
    const c = brandColor();
    splat(
      x,
      y,
      (Math.random() - 0.5) * 400,
      (Math.random() - 0.5) * 400,
      [c[0] * 3, c[1] * 3, c[2] * 3],
      1.2,
    );
    wake();
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

// ---------- Туслах функцууд ----------
type Program = {
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
  use: (gl: WebGLRenderingContext) => void;
};

function compile(
  gl: WebGLRenderingContext,
  type: number,
  src: string,
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("Fluid shader:", gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function program(
  gl: WebGLRenderingContext,
  vs: WebGLShader,
  fs: WebGLShader,
): Program | null {
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPosition");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const u: Program["u"] = {};
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(prog, i)!.name;
    u[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, u, use: (g) => g.useProgram(prog) };
}

function resolution(gl: WebGLRenderingContext, res: number) {
  let aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
  if (aspect < 1) aspect = 1 / aspect;
  const min = Math.round(res);
  const max = Math.round(res * aspect);
  return gl.drawingBufferWidth > gl.drawingBufferHeight
    ? { w: max, h: min }
    : { w: min, h: max };
}

function fbo(
  gl: WebGLRenderingContext,
  w: number,
  h: number,
  f: Format,
  type: number,
  filter: number,
): FBO {
  gl.activeTexture(gl.TEXTURE0);
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, w, h, 0, f.format, type, null);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0,
  );
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return {
    texture,
    fbo: fb,
    width: w,
    height: h,
    texelX: 1 / w,
    texelY: 1 / h,
    attach: (id) => {
      gl.activeTexture(gl.TEXTURE0 + id);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      return id;
    },
  };
}

function doubleFbo(
  gl: WebGLRenderingContext,
  w: number,
  h: number,
  f: Format,
  type: number,
  filter: number,
): DoubleFBO {
  let a = fbo(gl, w, h, f, type, filter);
  let b = fbo(gl, w, h, f, type, filter);
  return {
    width: w,
    height: h,
    texelX: 1 / w,
    texelY: 1 / h,
    get read() {
      return a;
    },
    get write() {
      return b;
    },
    swap() {
      [a, b] = [b, a];
    },
  };
}

function canRender(
  gl: WebGLRenderingContext,
  f: Format,
  type: number,
): boolean {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, 4, 4, 0, f.format, type, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    tex,
    0,
  );
  const ok =
    gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(tex);
  return ok;
}
