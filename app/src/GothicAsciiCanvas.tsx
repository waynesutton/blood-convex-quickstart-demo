import { useEffect, useRef } from "react";

interface Splat {
  side: "left" | "right" | "bg";
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  seed: number;
  alpha: number;
}

interface Streak {
  nx: number;
  yStart: number;
  yEnd: number;
  width: number;
  density: number;
  seed: number;
}

interface DripSpec {
  side: "left" | "right";
  /** 0 at the outer edge, 1 at the inner edge of that side's drip band. */
  along: number;
  length: number;
  neck: number;
  stem: number;
  bulb: number;
  speed: number;
  phase: number;
  bead: boolean;
}

const SHADE = ".:+=*%8#MW@";

function hash2(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const BAYER4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

function createDrips(): DripSpec[] {
  const left: Array<Omit<DripSpec, "side">> = [
    { along: 0.06, length: 11, neck: 3.4, stem: 1.7, bulb: 3.6, speed: 0.22, phase: 0.1, bead: true },
    { along: 0.22, length: 18, neck: 3.1, stem: 1.5, bulb: 3.3, speed: 0.18, phase: 1.4, bead: false },
    { along: 0.38, length: 8, neck: 2.8, stem: 1.4, bulb: 3.1, speed: 0.26, phase: 2.2, bead: true },
    { along: 0.54, length: 24, neck: 3.6, stem: 1.8, bulb: 3.8, speed: 0.16, phase: 0.7, bead: true },
    { along: 0.70, length: 14, neck: 3.0, stem: 1.5, bulb: 3.4, speed: 0.2, phase: 3.1, bead: false },
    { along: 0.86, length: 28, neck: 3.3, stem: 1.6, bulb: 3.7, speed: 0.14, phase: 1.9, bead: true },
    { along: 0.97, length: 16, neck: 2.7, stem: 1.3, bulb: 3.0, speed: 0.19, phase: 2.6, bead: false },
  ];
  const right: Array<Omit<DripSpec, "side">> = [
    { along: 0.05, length: 13, neck: 3.5, stem: 1.7, bulb: 3.7, speed: 0.21, phase: 0.4, bead: true },
    { along: 0.20, length: 21, neck: 3.2, stem: 1.6, bulb: 3.5, speed: 0.17, phase: 1.8, bead: false },
    { along: 0.36, length: 9, neck: 2.9, stem: 1.4, bulb: 3.2, speed: 0.25, phase: 2.9, bead: true },
    { along: 0.52, length: 26, neck: 3.7, stem: 1.8, bulb: 3.9, speed: 0.15, phase: 0.9, bead: true },
    { along: 0.68, length: 15, neck: 3.1, stem: 1.5, bulb: 3.4, speed: 0.2, phase: 3.4, bead: false },
    { along: 0.84, length: 30, neck: 3.4, stem: 1.7, bulb: 3.8, speed: 0.13, phase: 2.1, bead: true },
    { along: 0.96, length: 17, neck: 2.8, stem: 1.3, bulb: 3.1, speed: 0.18, phase: 1.1, bead: true },
  ];
  return [
    ...left.map((d) => ({ ...d, side: "left" as const })),
    ...right.map((d) => ({ ...d, side: "right" as const })),
  ];
}

function createStreaks(): Streak[] {
  return [
    { nx: 0.04, yStart: 0.22, yEnd: 0.78, width: 2.4, density: 0.28, seed: 11 },
    { nx: 0.12, yStart: 0.34, yEnd: 0.7, width: 1.8, density: 0.2, seed: 17 },
    { nx: 0.88, yStart: 0.28, yEnd: 0.82, width: 2.2, density: 0.26, seed: 41 },
    { nx: 0.96, yStart: 0.2, yEnd: 0.86, width: 2.6, density: 0.3, seed: 53 },
  ];
}

function createSplats(): Splat[] {
  return [
    { side: "left", nx: 0.35, ny: 0.42, rx: 3.6, ry: 2.8, seed: 101, alpha: 0.28 },
    { side: "left", nx: 0.62, ny: 0.68, rx: 2.8, ry: 2.2, seed: 107, alpha: 0.22 },
    { side: "right", nx: 0.4, ny: 0.38, rx: 3.8, ry: 3.0, seed: 127, alpha: 0.3 },
    { side: "right", nx: 0.7, ny: 0.66, rx: 3.2, ry: 2.6, seed: 139, alpha: 0.24 },
  ];
}

function shadeChar(density: number, specular: boolean): string {
  if (specular && density > 0.35) return density > 0.7 ? "*" : ":";
  const i = Math.max(0, Math.min(SHADE.length - 1, Math.floor(density * (SHADE.length - 1))));
  return SHADE[i];
}

function dripColor(edge: number, specular: boolean, alpha: number, light: boolean): string {
  const a = light ? alpha * 0.38 : alpha;
  if (specular) return `rgba(255, 90, 114, ${Math.min(1, a + 0.08).toFixed(3)})`;
  if (edge > 0.72) return `rgba(110, 10, 25, ${a.toFixed(3)})`;
  if (edge > 0.38) return `rgba(201, 24, 50, ${a.toFixed(3)})`;
  return `rgba(220, 31, 58, ${a.toFixed(3)})`;
}

export function GothicAsciiCanvas({ theme }: { theme: "blood" | "light" }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mq.addEventListener("change", onMq);

    const drips = createDrips();
    const streaks = createStreaks();
    const splats = createSplats();

    const cellW = 9;
    const cellH = 14;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / cellW);
      rows = Math.ceil(height / cellH);
    }

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameAccum = 0;

    function contentFade(xPx: number): number {
      const contentW = Math.min(width, 1040);
      const left = (width - contentW) / 2;
      const right = left + contentW;
      if (xPx < left - 8 || xPx > right + 8) return 1;
      const into = xPx < width / 2 ? (xPx - (left - 8)) / 90 : ((right + 8) - xPx) / 90;
      return Math.max(0.28, 1 - Math.max(0, into) * 0.62);
    }

    function drawFrame(t: number) {
      if (!ctx) return;
      const isBlood = theme === "blood";
      const light = !isBlood;

      ctx.fillStyle = isBlood ? "#08080a" : "#ffffff";
      ctx.fillRect(0, 0, width, height);

      if (isBlood) {
        const px = 8;
        const gx = Math.ceil(width / px);
        const gy = Math.ceil(height / px);
        const drift = t * 0.14;
        for (let y = 0; y < gy; y++) {
          const ny = y / gy;
          const horizonBand = Math.exp(-Math.pow((ny - 0.68) / 0.28, 2));
          const groundBand = ny > 0.72 ? (ny - 0.72) * 0.65 : 0;
          const baseFog = horizonBand * 0.42 + groundBand * 0.25;
          if (baseFog < 0.04) continue;
          for (let x = 0; x < gx; x++) {
            const nx = x / gx;
            const wave =
              0.5 +
              0.28 * Math.sin(nx * 5.2 + drift) +
              0.22 * Math.cos(nx * 11.4 - ny * 4.5 - drift * 0.6);
            const val = baseFog * wave;
            const threshold = BAYER4[(y & 3) * 4 + (x & 3)];
            if (val > threshold * 0.78) {
              ctx.fillStyle = val > 0.34 ? "rgba(34, 42, 52, 0.42)" : "rgba(21, 26, 33, 0.48)";
              ctx.fillRect(x * px, y * px, px - 1, px - 1);
            }
          }
        }
      }

      ctx.font = '13px "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';
      ctx.textBaseline = "top";

      if (isBlood) {
        for (const s of streaks) {
          const centerCol = Math.floor(s.nx * cols);
          const rStart = Math.floor(s.yStart * rows);
          const rEnd = Math.floor(s.yEnd * rows);
          const halfW = Math.ceil(s.width);
          for (let r = rStart; r <= rEnd; r++) {
            for (let dc = -halfW; dc <= halfW; dc++) {
              const c = centerCol + dc;
              if (c < 0 || c >= cols) continue;
              const h = hash2(c + s.seed * 7, r * 3 + s.seed);
              const dist = Math.abs(dc) / (s.width + 0.5);
              const vWave = 0.65 + 0.35 * Math.sin(r * 0.22 + c * 0.7 + s.seed);
              const prob = (1 - dist * dist) * s.density * vWave;
              if (h > prob) continue;
              const alpha = 0.16 * (0.55 + 0.45 * (1 - dist)) * contentFade(c * cellW);
              ctx.fillStyle = `rgba(155, 18, 36, ${alpha.toFixed(3)})`;
              ctx.fillText(SHADE[Math.max(1, Math.floor((1 - dist) * 5))], c * cellW, r * cellH);
            }
          }
        }
      }

      const bandCols = Math.max(10, Math.round(cols * 0.24));
      for (const sp of splats) {
        if (light && sp.side === "bg") continue;
        const cx =
          sp.side === "right"
            ? cols - 1 - Math.floor(sp.nx * bandCols)
            : Math.floor(sp.nx * bandCols);
        const cy = Math.floor(sp.ny * rows);
        const rx = Math.ceil(sp.rx);
        const ry = Math.ceil(sp.ry);
        for (let dy = -ry; dy <= ry; dy++) {
          for (let dx = -rx; dx <= rx; dx++) {
            const c = cx + dx;
            const r = cy + dy;
            if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
            const dist = Math.hypot(dx / sp.rx, dy / sp.ry);
            const n = hash2(c * 5 + sp.seed, r * 11 + sp.seed);
            if (dist > 1.05 - n * 0.45) continue;
            const alpha = (isBlood ? sp.alpha : sp.alpha * 0.32) * (1 - dist * 0.45) * contentFade(c * cellW);
            ctx.fillStyle = isBlood
              ? `rgba(176, 20, 42, ${alpha.toFixed(3)})`
              : `rgba(165, 18, 38, ${alpha.toFixed(3)})`;
            ctx.fillText(shadeChar(1 - dist * 0.6, false), c * cellW, r * cellH);
          }
        }
      }

      // Pooling meniscus along the upper left and upper right, arching into each drip neck.
      const poolRows = width < 640 ? 3 : 4;
      for (let r = 0; r < poolRows; r++) {
        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);
          const inLeft = nx <= 0.26;
          const inRight = nx >= 0.74;
          if (!inLeft && !inRight) continue;
          const local = inLeft ? nx / 0.26 : (1 - nx) / 0.26;
          const scallop = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(local * Math.PI * 3.4)), 1.4);
          const depth = (poolRows + 1.6) * scallop;
          if (r > depth) continue;
          const edge = r / Math.max(1, depth);
          const density = 0.45 + (1 - edge) * 0.5;
          const alpha = (isBlood ? 0.72 : 0.22) * (0.7 + 0.3 * (1 - edge)) * contentFade(c * cellW);
          const specular = local > 0.42 && local < 0.5 && r <= 1;
          ctx.fillStyle = dripColor(edge, specular, alpha, light);
          ctx.fillText(shadeChar(density, specular), c * cellW, r * cellH);
        }
      }

      for (const d of drips) {
        const cycle = reducedMotion ? 0.55 : (t * d.speed + d.phase) % 1;
        const stretch = 0.72 + cycle * 0.55;
        const length = d.length * stretch;
        const pinch = cycle > 0.72 ? (cycle - 0.72) / 0.28 : 0;
        const cx =
          d.side === "left"
            ? d.along * bandCols
            : cols - 1 - d.along * bandCols;

        const top = poolRows - 0.4;
        const tip = top + length;
        const bulbCenter = tip - d.bulb * 0.72;
        const neckPinch = 1 - pinch * 0.55;

        const minC = Math.max(0, Math.floor(cx - d.bulb - 2));
        const maxC = Math.min(cols - 1, Math.ceil(cx + d.bulb + 2));
        const minR = Math.max(0, Math.floor(top));
        const maxR = Math.min(rows - 1, Math.ceil(tip + 1));

        for (let r = minR; r <= maxR; r++) {
          const y = r + 0.5;
          if (y < top - 0.2 || y > tip + 0.6) continue;
          const p = (y - top) / Math.max(1, length);

          // Funnel from the pool into a wide neck, tapering stem, plump teardrop bulb.
          let half: number;
          if (p < 0.18) {
            const u = p / 0.18;
            half = d.neck * (1.05 - 0.35 * u);
          } else if (p < 0.62) {
            const u = (p - 0.18) / 0.44;
            half = d.neck * 0.7 * (1 - u) + d.stem * 0.72 * u;
            half += 0.22 * Math.sin(p * 16 + d.phase);
          } else {
            const u = (p - 0.62) / 0.38;
            const swell = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
            half = d.stem * 0.7 + (d.bulb * 1.15 - d.stem * 0.7) * Math.pow(swell, 0.72);
          }
          if (p > 0.55 && p < 0.74) half *= neckPinch;
          if (p > 0.9) half *= 1 - (p - 0.9) * 1.6;
          if (half < 0.45) continue;

          for (let c = minC; c <= maxC; c++) {
            const dx = c + 0.5 - cx;
            const edge = Math.abs(dx) / half;
            if (edge > 1.02) continue;
            const density = Math.max(0.12, 1 - edge * 0.78) * (p > 0.7 ? 1 : 0.86);
            const specular = dx > -half * 0.28 && dx < half * 0.08 && edge < 0.55;
            const fade = contentFade(c * cellW);
            const alpha = (isBlood ? 0.86 : 0.28) * (0.62 + 0.38 * density) * fade;
            ctx.fillStyle = dripColor(edge, specular, alpha, light);
            ctx.fillText(shadeChar(density, specular), c * cellW, r * cellH);
          }
        }

        // Detached falling ASCII teardrop after the neck pinches.
        if (d.bead && (reducedMotion ? d.phase % 1 > 0.4 : cycle > 0.78)) {
          const fall = reducedMotion ? 0.45 : (cycle - 0.78) / 0.22;
          const beadY = tip + 2 + fall * 10;
          const beadR = 2.3;
          const beadHalf = 2.6;
          for (let r = Math.floor(beadY - beadR); r <= Math.ceil(beadY + beadR + 1); r++) {
            if (r < 0 || r >= rows) continue;
            const vy = (r + 0.5 - beadY) / beadR;
            for (let c = Math.floor(cx - beadHalf - 1); c <= Math.ceil(cx + beadHalf + 1); c++) {
              if (c < 0 || c >= cols) continue;
              const dx = c + 0.5 - cx;
              const taper = vy < 0 ? 0.55 + 0.45 * (vy + 1) : 1;
              const edge = Math.hypot(dx / (beadHalf * taper), vy);
              if (edge > 1) continue;
              const density = 1 - edge * 0.7;
              const specular = dx > -0.6 && dx < 0.5 && edge < 0.55;
              const alpha = (isBlood ? 0.8 : 0.24) * contentFade(c * cellW);
              ctx.fillStyle = dripColor(edge, specular, alpha, light);
              ctx.fillText(shadeChar(density, specular), c * cellW, r * cellH);
            }
          }
        }
      }
    }

    drawFrame(0);

    function loop(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (!reducedMotion) {
        frameAccum += dt;
        if (frameAccum >= 1 / 24) {
          elapsed += frameAccum;
          drawFrame(elapsed);
          frameAccum = 0;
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

  return <canvas ref={canvasRef} className="gothic-ascii-bg" aria-hidden="true" />;
}
