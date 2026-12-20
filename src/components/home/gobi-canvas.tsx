"use client";

import { useEffect, useRef } from "react";

import { FRAGMENT, VERTEX } from "./gobi-shader";

/** Нэг мөчлөг (өдөр → жаргал → шөнө → үүр), секунд */
const CYCLE = 15;

/** Мөчлөгийн хэсэг → дэлгэцийн бичиг (globals.css: .gobi--gl[data-phase]) */
function phaseName(p: number) {
  if (p < 0.27) return "day";
  if (p < 0.6) return "dusk";
  if (p < 0.92) return "night";
  return "day";
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("Gobi shader:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/**
 * Говийн WebGL үзэгдэл. Ажиллахгүй нөхцөлд (WebGL байхгүй, хөдөлгөөн багасгах горим,
 * shader алдаа) юу ч хийхгүй — доор нь байгаа CSS хувилбар хэвээр харагдана.
 *
 * Хурд:
 * - Үзэгдэл дэлгэцэнд ойртох үед л shader-ийг бэлтгэнэ (нүүрний эхний ачаалалд нөлөөлөхгүй).
 * - Дэлгэцээс гарах, таб нуугдахад зогсоно.
 * - Кадр удаан бол нягтралаа автоматаар бууруулна.
 */
export function GobiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>(".gobi");
    if (!canvas || !section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let gl: WebGLRenderingContext | null = null;
    let raf = 0;
    let visible = false;
    let started = false;
    let scale = window.innerWidth < 768 ? 0.55 : 0.75;
    let lastPhase = "";
    let uRes: WebGLUniformLocation | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uPhase: WebGLUniformLocation | null = null;
    let uSunX: WebGLUniformLocation | null = null;
    const progress = section.querySelector<HTMLElement>(".gobi__progress");
    const t0 = performance.now();
    // Гүйцэтгэл хэмжих
    let frames = 0;
    let slowSince = performance.now();

    function resize() {
      if (!canvas || !gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function init(): boolean {
      gl = canvas!.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
      if (!gl) return false;
      const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
      if (!vs || !fs) return false;
      const prog = gl.createProgram();
      if (!prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      uRes = gl.getUniformLocation(prog, "u_res");
      uTime = gl.getUniformLocation(prog, "u_time");
      uPhase = gl.getUniformLocation(prog, "u_phase");
      uSunX = gl.getUniformLocation(prog, "u_sunX");
      resize();
      return true;
    }

    function frame(now: number) {
      if (!gl || !canvas || !section) return;
      raf = requestAnimationFrame(frame);

      const t = (now - t0) / 1000;
      // Туршилтад: data-freeze="0.5" бол мөчлөгийн тэр мөчид зогсоно
      const frozen = section.dataset.freeze;
      const phase = frozen !== undefined ? Number(frozen) : (t / CYCLE) % 1;

      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t % 600);
      gl.uniform1f(uPhase, phase);
      gl.uniform1f(uSunX, canvas.width < canvas.height ? 0.6 : 0.64);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const name = phaseName(phase);
      if (name !== lastPhase) {
        section.dataset.phase = name;
        lastPhase = name;
      }
      if (progress) progress.style.transform = `scaleX(${phase.toFixed(4)})`;
      if (!started) {
        started = true;
        section.classList.add("gobi--gl");
      }

      // 2 секунд тутамд FPS шалгаж, удаан бол нягтрал бууруулна (доод хязгаар 0.35)
      frames++;
      const span = now - slowSince;
      if (span > 2000) {
        const fps = (frames * 1000) / span;
        if (fps < 40 && scale > 0.36) {
          scale = Math.max(0.35, scale * 0.8);
        }
        frames = 0;
        slowSince = now;
      }
    }

    function start() {
      if (raf || document.hidden || !visible) return;
      frames = 0;
      slowSince = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !gl && !init()) {
          io.disconnect();
          return;
        }
        if (visible) start();
        else stop();
      },
      { rootMargin: "200px" },
    );
    io.observe(section);

    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      section.classList.remove("gobi--gl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="gobi__canvas absolute inset-0 size-full" />;
}
