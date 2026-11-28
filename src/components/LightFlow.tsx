"use client";

import { useEffect, useRef } from "react";

/*
 * Full-page flowing light: a bundle of thin glowing strands that sweeps across the viewport and
 * turns as you scroll. One WebGL fragment shader, drawn at reduced resolution (the glow is soft, so
 * upscaling is invisible), paused while the tab is hidden, a single still frame for reduced motion.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform vec2 res;
uniform float time;
uniform float scroll;
uniform float dark;
uniform vec2 mouse;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  vec2 uv = gl_FragCoord.xy / res;
  float aspect = res.x / res.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // The bundle turns and drifts with scroll, and leans a little toward the cursor.
  float a = -0.55 + scroll * 0.42 + mouse.x * 0.06;
  float c = cos(a), s = sin(a);
  p = mat2(c, -s, s, c) * p;
  p.y += 0.18 * sin(scroll * 0.9) + mouse.y * 0.04;
  p.x += 0.25 * sin(scroll * 0.55);

  float t = time * 0.12;
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  const int N = 26;
  for (int i = 0; i < N; i++) {
    float fi = float(i) / float(N - 1);
    // base S-curve shared by the bundle; each strand fans out more toward the ends
    float base = 0.22 * sin(p.x * 1.35 + t + scroll * 0.6) + 0.08 * sin(p.x * 3.1 - t * 1.3 + 1.7);
    float fan = (fi - 0.5) * (0.06 + 0.34 * smoothstep(-0.2, 1.2, abs(p.x + 0.15)));
    float wob = 0.012 * sin(p.x * 9.0 + fi * 17.0 + t * 3.0);
    float d = abs(p.y - (base + fan + wob));
    float core = exp(-d * d * 52000.0);      // hair-thin line
    float halo = exp(-d * d * 900.0) * 0.06; // soft glow around it
    float w = 0.55 + 0.45 * sin(fi * 23.0 + t * 2.0 + p.x * 2.0);
    float k = (core + halo) * w;
    vec3 tint = mix(vec3(0.17, 0.56, 0.88), vec3(0.45, 0.80, 1.0), fi);
    tint = mix(tint, vec3(0.55, 0.95, 0.90), smoothstep(0.75, 1.0, fi) * 0.5);
    col += tint * k;
    alpha += k;
  }

  // a bright knot where the strands gather
  float knot = exp(-dot(p - vec2(-0.15, 0.0), p - vec2(-0.15, 0.0)) * 9.0);
  col += vec3(0.35, 0.7, 1.0) * knot * 0.35;
  alpha += knot * 0.25;

  // sparkles drifting along the bundle
  vec2 cell = gl_FragCoord.xy / 7.0;
  vec2 g = floor(cell);
  float r = hash(g);
  float roundDot = smoothstep(0.45, 0.05, length(fract(cell) - 0.5));
  float near = exp(-pow(p.y - 0.22 * sin(p.x * 1.35 + t + scroll * 0.6), 2.0) * 40.0);
  float sp = step(0.997, r) * roundDot * near * (0.5 + 0.5 * sin(time * 2.0 + r * 40.0));
  col += vec3(0.7, 0.9, 1.0) * sp;
  alpha += sp;

  // vignette so text stays readable at the edges
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(aspect * 0.8, 1.0)));
  col *= vig; alpha *= vig;

  col = 1.0 - exp(-col * 1.6);
  alpha = clamp(alpha, 0.0, 1.0);
  if (dark < 0.5) { col = mix(vec3(0.10, 0.42, 0.78), col, 0.25); alpha *= 0.5; }
  gl_FragColor = vec4(col * alpha, alpha);
}`;

export function LightFlow({ dim = false }: { dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("res"), uTime = u("time"), uScroll = u("scroll"), uDark = u("dark"), uMouse = u("mouse");

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scale = Math.min(window.devicePixelRatio || 1, 2) * (innerWidth < 768 ? 0.4 : 0.5);
    const resize = () => {
      canvas.width = Math.max(1, Math.round(innerWidth * scale));
      canvas.height = Math.max(1, Math.round(innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const isDark = () => {
      const a = document.documentElement.dataset.theme;
      return a ? a === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    };

    let raf = 0, smooth = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
    const start = performance.now();
    const draw = () => {
      const target = scrollY / Math.max(1, innerHeight);
      smooth += (target - smooth) * 0.08;
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 12 : (performance.now() - start) / 1000);
      gl.uniform1f(uScroll, smooth);
      gl.uniform1f(uDark, isDark() ? 1 : 0);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduced) raf = requestAnimationFrame(loop); };
    const onMove = (e: PointerEvent) => { tmx = e.clientX / innerWidth - 0.5; tmy = 0.5 - e.clientY / innerHeight; };
    const onScrollStill = () => { if (reduced) { smooth = scrollY / Math.max(1, innerHeight); draw(); } };

    resize();
    if (reduced) draw(); else raf = requestAnimationFrame(loop);
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScrollStill, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    const mo = new MutationObserver(() => reduced && draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", onScrollStill);
      document.removeEventListener("visibilitychange", onVis);
      mo.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-700 ${dim ? "opacity-35" : "opacity-100"}`} />;
}
