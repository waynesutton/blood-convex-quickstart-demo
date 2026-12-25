import { useEffect, useRef } from "react";

const CORE = "@#M%";
const SPRAY = "*+:.";
const SLASH = "\\/%#*";

function hash2(x: number, y: number): number {
  let n = Math.imul(x, 1597334677) + Math.imul(y, 3812015801);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

interface Splash {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  seed: number;
}

interface Slash {
  nx: number;
  ny: number;
  len: number;
  angle: number;
  seed: number;
}

const SPLASHES: Splash[] = [
  { nx: 0.07, ny: 0.58, rx: 13, ry: 7.2, seed: 3 },
  { nx: 0.2, ny: 0.76, rx: 11, ry: 6.2, seed: 8 },
  { nx: 0.36, ny: 0.66, rx: 12, ry: 6.6, seed: 14 },
  { nx: 0.52, ny: 0.8, rx: 10, ry: 5.6, seed: 21 },
  { nx: 0.67, ny: 0.64, rx: 13.5, ry: 7.4, seed: 27 },
  { nx: 0.83, ny: 0.74, rx: 12, ry: 6.4, seed: 33 },
  { nx: 0.95, ny: 0.55, rx: 11, ry: 6.8, seed: 39 },
  { nx: 0.44, ny: 0.36, rx: 8, ry: 4.6, seed: 45 },
  { nx: 0.75, ny: 0.34, rx: 8.5, ry: 4.8, seed: 51 },
];

const SLASHES: Slash[] = [
  { nx: 0.12, ny: 0.28, len: 22, angle: 1.05, seed: 2 },
  { nx: 0.28, ny: 0.22, len: 24, angle: 1.22, seed: 5 },
  { nx: 0.47, ny: 0.18, len: 18, angle: 0.92, seed: 9 },
  { nx: 0.63, ny: 0.26, len: 20, angle: 1.15, seed: 12 },
  { nx: 0.79, ny: 0.2, len: 23, angle: 1.0, seed: 16 },
  { nx: 0.9, ny: 0.34, len: 16, angle: 1.28, seed: 19 },
];

export function FooterAsciiCanvas({ theme }: { theme: "blood" | "light" }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mq.addEventListener("change", onMq);

    const cellW = 9;
    const cellH = 13;
    let w = 0;
    let h = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let acc = 0;

    function put(c: number, r: number, ch: string, color: string, cols: number, rows: number) {
      if (!ctx) return;
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      ctx.fillStyle = color;
      ctx.fillText(ch, c * cellW, r * cellH);
    }

    function draw(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const isBlood = theme === "blood";
      const cols = Math.ceil(w / cellW);
      const rows = Math.ceil(h / cellH);
      const scale = isBlood ? 1 : 0.38;

      ctx.font = '13px "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';
      ctx.textBaseline = "top";

      const shimmer = reduced ? 1 : 0.92 + 0.08 * Math.sin(t * 1.1);

      for (const sp of SPLASHES) {
        const cx = sp.nx * cols;
        const cy = sp.ny * rows;
        const rx = sp.rx;
        const ry = sp.ry;
        for (let dy = -Math.ceil(ry) - 3; dy <= Math.ceil(ry) + 3; dy++) {
          for (let dx = -Math.ceil(rx) - 4; dx <= Math.ceil(rx) + 4; dx++) {
            const c = Math.round(cx + dx);
            const r = Math.round(cy + dy);
            const dist = Math.hypot(dx / rx, dy / ry);
            const n = hash2(c * 5 + sp.seed, r * 9 + sp.seed);
            const lobe = 0.18 * Math.sin(Math.atan2(dy, dx) * 5 + sp.seed);
            if (dist < 1.05 + lobe - n * 0.22) {
              const core = dist < 0.42;
              const ch = core
                ? CORE[Math.floor(n * CORE.length) % CORE.length]
                : dist < 0.75
                  ? "%#*+"[Math.floor(n * 4) % 4]
                  : "+:."[Math.floor(n * 3) % 3];
              const alpha = (core ? 0.78 : 0.55) * scale * shimmer * (1 - dist * 0.25);
              const color = core
                ? `rgba(220, 31, 58, ${alpha.toFixed(3)})`
                : `rgba(168, 18, 38, ${alpha.toFixed(3)})`;
              put(c, r, ch, color, cols, rows);
            } else if (dist < 1.85 && n > 0.78) {
              const alpha = 0.42 * scale * (1.9 - dist);
              put(c, r, SPRAY[Math.floor(n * SPRAY.length) % SPRAY.length], `rgba(190, 28, 50, ${alpha.toFixed(3)})`, cols, rows);
            }
          }
        }
      }

      for (const sl of SLASHES) {
        const x0 = sl.nx * cols;
        const y0 = sl.ny * rows;
        const steps = sl.len;
        for (let i = 0; i < steps; i++) {
          const u = i / Math.max(1, steps - 1);
          const c = Math.round(x0 + Math.cos(sl.angle) * i * 0.85);
          const r = Math.round(y0 + Math.sin(sl.angle) * i);
          const n = hash2(c + sl.seed, r * 3 + sl.seed);
          const ch = u > 0.82 ? "o" : SLASH[Math.floor((u * 3 + n) * SLASH.length) % SLASH.length];
          const alpha = (0.5 + 0.28 * (1 - u)) * scale;
          put(c, r, ch, `rgba(214, 36, 62, ${alpha.toFixed(3)})`, cols, rows);
          if (n > 0.55) {
            put(c + 1, r, n > 0.8 ? "*" : ".", `rgba(150, 16, 34, ${(alpha * 0.7).toFixed(3)})`, cols, rows);
          }
          // small teardrop tail near the lower end
          if (i === steps - 1) {
            put(c, r + 1, "@", `rgba(220, 31, 58, ${(0.5 * scale).toFixed(3)})`, cols, rows);
            put(c - 1, r + 1, "%", `rgba(150, 16, 34, ${(0.36 * scale).toFixed(3)})`, cols, rows);
            put(c + 1, r + 1, "#", `rgba(150, 16, 34, ${(0.36 * scale).toFixed(3)})`, cols, rows);
            put(c, r + 2, "*", `rgba(190, 28, 50, ${(0.32 * scale).toFixed(3)})`, cols, rows);
          }
        }
      }
    }

    draw(0);

    function loop(now: number) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!reduced) {
        acc += dt;
        if (acc >= 1 / 12) {
          elapsed += acc;
          draw(elapsed);
          acc = 0;
        }
      }
      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      mq.removeEventListener("change", onMq);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="footer-ascii-bg" aria-hidden="true" />;
}
