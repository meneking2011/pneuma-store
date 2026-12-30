"use client";

import { fastImage } from "@/lib/imageUrl";
import { useEffect, useRef, useState } from "react";

/**
 * Plays a transparent product video on a canvas.
 *
 * The source is an ordinary opaque video that is twice as wide as the product:
 * the left half holds the (premultiplied) colour and the right half the matte.
 * A tiny WebGL shader joins them back into real transparency and adds a faint
 * mirrored reflection underneath. This works in every browser, including Safari,
 * where alpha WebM is unreliable. Without WebGL (or with reduced motion) the
 * transparent poster image is shown instead.
 */

const REFLECT = 1.4; // canvas height = product height * REFLECT (the extra part is the reflection)

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*0.5+0.5, 0.5-p.y*0.5); gl_Position = vec4(p,0.,1.); }`;
const FRAG = `precision mediump float; varying vec2 v; uniform sampler2D t; uniform float k; uniform float key;
void main(){
  float P = 1.0 / k; float tv = v.y / P; float f = 1.0;
  if (v.y > P) { tv = (2.0 * P - v.y) / P; float d = (v.y - P) / P; f = 0.32 * (1.0 - d) * (1.0 - d); if (tv < 0.0) { gl_FragColor = vec4(0.0); return; } }
  vec3 c; float a;
  if (key > 0.5) {
    c = texture2D(t, vec2(v.x, tv)).rgb;
    vec3 bg = (texture2D(t, vec2(0.02, 0.02)).rgb + texture2D(t, vec2(0.98, 0.02)).rgb + texture2D(t, vec2(0.02, 0.98)).rgb + texture2D(t, vec2(0.98, 0.98)).rgb) * 0.25;
    a = smoothstep(0.10, 0.26, distance(c, bg));
    c *= a;
  } else {
    c = texture2D(t, vec2(v.x * 0.5, tv)).rgb;
    a = texture2D(t, vec2(0.5 + v.x * 0.5, tv)).r;
  }
  gl_FragColor = vec4(c * f, a * f);
}`;

type Props = {
  /** Path without extension, e.g. "/media/products/neck-pillow" (prefers .webm, with .mp4 fallback). */
  src: string;
  /** A full video URL (an uploaded clip). Wins over `src`. */
  url?: string;
  /** "matte" = colour|matte side by side (default). "key" = plain clip, background removed automatically. */
  mode?: "matte" | "key";
  /** Transparent poster shown first, and as the fallback. */
  poster?: string;
  /** Width / height of the product itself (not the side-by-side video). */
  aspect?: number;
  /** Where in the loop to start, 0 to 1, so several products do not rotate in sync. */
  startAt?: number;
  /** Draw the soft mirrored reflection under the product. */
  reflection?: boolean;
  /** Render with real reduced-motion / no-WebGL fallback decisions made by the parent. */
  still?: boolean;
  className?: string;
};

export default function AlphaVideo({ src, url, mode = "matte", poster, aspect = 1, startAt = 0, reflection = true, still = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const k = reflection ? REFLECT : 1;

  useEffect(() => {
    if (still) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      setFailed(true);
      return;
    }

    const compile = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(prog, "k"), k);
    gl.uniform1f(gl.getUniformLocation(prog, "key"), mode === "key" ? 1 : 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "none";
    video.crossOrigin = "anonymous";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    if (url) {
      video.src = url;
    } else {
      for (const [ext, type] of [["webm", "video/webm"], ["mp4", "video/mp4"]] as const) {
        const s = document.createElement("source");
        s.src = `${src}.${ext}`;
        s.type = type;
        video.appendChild(s);
      }
    }

    let visible = false;
    let requested = false;
    let raf = 0;
    let sized = false;
    let alive = true;
    let lastTime = -1;

    const draw = () => {
      if (!alive) return;
      if (visible && video.readyState >= 2) {
        if (!sized) {
          // Size the canvas backing store once, from the product's real pixel height.
          const h = Math.min(video.videoHeight * k, 1400);
          canvas.height = Math.round(h);
          canvas.width = Math.round(((mode === "key" ? video.videoWidth : video.videoWidth / 2) / video.videoHeight) * (h / k));
          gl.viewport(0, 0, canvas.width, canvas.height);
          sized = true;
        }
        if (video.currentTime !== lastTime) {
          lastTime = video.currentTime;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          setReady(true);
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const onMeta = () => {
      if (startAt > 0 && isFinite(video.duration)) video.currentTime = video.duration * startAt;
      video.play().catch(() => {
        /* autoplay blocked: poster stays */
      });
    };
    video.addEventListener("loadedmetadata", onMeta, { once: true });
    video.addEventListener("error", () => setFailed(true), { once: true });

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (!requested) {
            requested = true;
            video.load();
          }
          video.play().catch(() => undefined);
        } else video.pause();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    const onVis = () => {
      if (document.hidden) video.pause();
      else if (visible) video.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVis);

    raf = requestAnimationFrame(draw);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      video.pause();
      video.removeAttribute("src");
      video.load();
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, url, mode, k, startAt, still]);

  const useStill = still || failed;

  return (
    <div className={`alpha-video${className ? ` ${className}` : ""}`} style={{ aspectRatio: `${aspect} / ${k}` }}>
      {poster && (!ready || useStill) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="av-poster" src={fastImage(poster, 720)} alt="" style={{ height: `${100 / k}%` }} />
      ) : null}
      {useStill ? null : <canvas ref={canvasRef} className="av-canvas" aria-hidden="true" />}
    </div>
  );
}
