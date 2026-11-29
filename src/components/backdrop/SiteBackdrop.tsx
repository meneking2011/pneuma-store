"use client";

import { useEffect, useRef } from "react";
import { FRAG, VERT } from "./shaders";

/**
 * Fixed full-screen WebGL backdrop for the whole site.
 * Aurora ribbons over a glossy floor in the vortex colours. (The home hero plays the vortex video itself.)
 * Plain WebGL (no Three.js) so it stays light on phones. If WebGL is missing, the CSS gradient shows.
 */
export default function SiteBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(program, "uRes"),
      time: gl.getUniformLocation(program, "uTime"),
      vortex: gl.getUniformLocation(program, "uVortex"),
      center: gl.getUniformLocation(program, "uCenter"),
      horizon: gl.getUniformLocation(program, "uHorizon"),
      zoom: gl.getUniformLocation(program, "uZoom"),
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    let time = 4;

    const resize = () => {
      const scale = window.innerWidth < 760 ? 0.55 : 0.7;
      canvas.width = Math.max(2, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(2, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduced) time += dt;

      const mobile = window.innerWidth < 760;
      const scrolled = window.scrollY / window.innerHeight;

      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.vortex, 0);
      gl.uniform2f(u.center, mobile ? 0.5 : 0.72, (mobile ? 0.7 : 0.52) + Math.min(scrolled, 1) * 0.3);
      gl.uniform1f(u.horizon, mobile ? 0.16 : 0.28);
      gl.uniform1f(u.zoom, mobile ? 1.5 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!reduced && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onResize = () => {
      resize();
      kick();
    };

    resize();
    kick();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", kick, { passive: true });
    document.addEventListener("visibilitychange", kick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", kick);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  return <canvas ref={canvasRef} className="site-backdrop" aria-hidden="true" />;
}
