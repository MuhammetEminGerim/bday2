"use client";

import { useEffect, useRef } from "react";

interface Segment {
  x0: number;
  y0: number;
  len: number;
  baseAngle: number;
  thickness: number;
  depth: number; // 0 = root, 1 = sub, 2 = twig
  parentIdx: number; // -1 for root
  phase: number;
  layer: "back" | "front";
  // Computed each frame:
  wx0: number;
  wy0: number;
  wx1: number;
  wy1: number;
  curAngle: number;
}

interface BlossomNode {
  segIdx: number;
  t: number; // position along segment 0..1
  offsetAngle: number;
  offsetDist: number;
  radius: number;
  rot: number;
  tilt: number; // 0.65..1.0 perspective foreshortening
  kind: "flower" | "bud";
  layer: "back" | "front";
  warmth: number; // 0..1 backlit sunlight variation
  swayPhase: number;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Pre-renders a lush, photorealistic backlit 5-petal sakura blossom onto an offscreen sprite for smooth 60fps. */
function createFlowerSprite(warmth: number, isBack: boolean): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle ambient backlight halo behind the translucent petals
  if (!isBack) {
    const halo = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
    halo.addColorStop(0, "rgba(255, 196, 182, 0.32)");
    halo.addColorStop(1, "rgba(255, 160, 170, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw 5 sculpted overlapping petals with sunlit backlit gradients
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.save();
    ctx.rotate(angle);

    // Light comes from upper-left/behind: top petals glow brighter coral-peach, lower ones richer rose
    const sunDir = 0.5 + 0.5 * Math.cos(angle + 0.7);
    const bright = isBack ? 0.45 : 0.65 + sunDir * 0.35;

    const grad = ctx.createRadialGradient(0, -r * 0.15, r * 0.05, 0, -r * 0.55, r * 0.95);
    if (isBack) {
      grad.addColorStop(0, "#8f324a");
      grad.addColorStop(0.35, "#c96278");
      grad.addColorStop(0.8, "#e38c9c");
      grad.addColorStop(1, "#eeb0ba");
    } else {
      const tipLight = warmth > 0.5 ? "#ffe3d6" : "#ffd8dd";
      const midPink = bright > 0.8 ? "#ff9ea6" : "#f28394";
      grad.addColorStop(0, "#7c1f38");
      grad.addColorStop(0.24, "#d14e6c");
      grad.addColorStop(0.62, midPink);
      grad.addColorStop(0.92, tipLight);
      grad.addColorStop(1, "#fff1eb");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.48, -r * 0.28, -r * 0.48, -r * 0.88, -r * 0.12, -r);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(r * 0.12, -r);
    ctx.bezierCurveTo(r * 0.48, -r * 0.88, r * 0.48, -r * 0.28, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle dark-rose petal overlap crease & sunlit rim
    ctx.strokeStyle = isBack
      ? "rgba(90, 26, 44, 0.22)"
      : "rgba(255, 240, 232, 0.35)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Fine translucent petal veins
    ctx.strokeStyle = isBack
      ? "rgba(120, 34, 56, 0.16)"
      : "rgba(190, 62, 88, 0.2)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.12);
    ctx.quadraticCurveTo(-r * 0.1, -r * 0.45, -r * 0.15, -r * 0.75);
    ctx.moveTo(0, -r * 0.12);
    ctx.quadraticCurveTo(r * 0.1, -r * 0.45, r * 0.15, -r * 0.75);
    ctx.stroke();

    ctx.restore();
  }

  // Deep crimson-burgundy center cup
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.24);
  core.addColorStop(0, "#4d1022");
  core.addColorStop(0.6, "#8c2340");
  core.addColorStop(1, "rgba(140, 35, 64, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Radiating fine stamens with golden-amber pollen tips
  const stamenCount = isBack ? 8 : 14;
  for (let i = 0; i < stamenCount; i++) {
    const a = (i * Math.PI * 2) / stamenCount + (i % 2) * 0.14;
    const len = r * (0.24 + (i % 3) * 0.06);
    const sx = Math.cos(a) * len;
    const sy = Math.sin(a) * len;
    ctx.strokeStyle = isBack
      ? "rgba(235, 175, 165, 0.5)"
      : "rgba(255, 224, 200, 0.85)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.fillStyle = isBack ? "#d69a6c" : "#ffd27d";
    ctx.beginPath();
    ctx.arc(sx, sy, isBack ? 1.3 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return c;
}

/** Pre-renders a glossy coral-crimson cherry blossom bud with calyx. */
function createBudSprite(isBack: boolean): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.save();
  ctx.translate(size / 2, size / 2);

  // Calyx sepal base
  ctx.fillStyle = isBack ? "#4f3234" : "#5e3633";
  ctx.beginPath();
  ctx.moveTo(-4.5, 4);
  ctx.quadraticCurveTo(0, 12, 4.5, 4);
  ctx.closePath();
  ctx.fill();

  // Plump sunlit coral bud
  const grad = ctx.createRadialGradient(-3, -5, 1, 0, -2, 12);
  if (isBack) {
    grad.addColorStop(0, "#e68e9c");
    grad.addColorStop(0.6, "#b84760");
    grad.addColorStop(1, "#6b1f34");
  } else {
    grad.addColorStop(0, "#ffd4c8");
    grad.addColorStop(0.45, "#f07285");
    grad.addColorStop(0.85, "#b83652");
    grad.addColorStop(1, "#69192e");
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -3, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return c;
}

function buildCanopy(w: number, h: number) {
  const rand = seededRandom(20041225);
  const segments: Segment[] = [];
  const blossoms: BlossomNode[] = [];

  const canopyH = Math.min(h * 0.44, 380);
  const isMobile = w < 640;

  const addBranchChain = (
    startX: number,
    startY: number,
    angles: number[],
    lengths: number[],
    baseThick: number,
    layer: "back" | "front"
  ) => {
    let parentIdx = -1;
    let curX = startX;
    let curY = startY;

    for (let i = 0; i < angles.length; i++) {
      const idx = segments.length;
      const len = lengths[i];
      const thick = Math.max(1.4, baseThick * Math.pow(0.76, i));
      const seg: Segment = {
        x0: curX,
        y0: curY,
        len,
        baseAngle: angles[i],
        thickness: thick,
        depth: i,
        parentIdx,
        phase: rand() * Math.PI * 2,
        layer,
        wx0: curX,
        wy0: curY,
        wx1: curX + Math.cos(angles[i]) * len,
        wy1: curY + Math.sin(angles[i]) * len,
        curAngle: angles[i],
      };
      segments.push(seg);

      // Attach blossom clusters & buds along each segment
      const clusterCount =
        layer === "front"
          ? isMobile
            ? 2 + Math.floor(rand() * 2)
            : 3 + Math.floor(rand() * 3)
          : isMobile
            ? 2
            : 2 + Math.floor(rand() * 2);

      for (let b = 0; b < clusterCount; b++) {
        const isBud = rand() < 0.28;
        const baseR =
          layer === "front"
            ? isMobile
              ? 16 + rand() * 14
              : 22 + rand() * 22
            : isMobile
              ? 13 + rand() * 10
              : 16 + rand() * 16;

        blossoms.push({
          segIdx: idx,
          t: 0.18 + rand() * 0.82,
          offsetAngle: (rand() - 0.5) * Math.PI * 1.4,
          offsetDist: isBud ? 10 + rand() * 18 : 6 + rand() * 26,
          radius: isBud ? baseR * 0.42 : baseR,
          rot: rand() * Math.PI * 2,
          tilt: 0.74 + rand() * 0.26,
          kind: isBud ? "bud" : "flower",
          layer,
          warmth: rand(),
          swayPhase: rand() * Math.PI * 2,
        });
      }

      // Spawn a delicate sub-twig off intermediate segments
      if (i >= 1 && i < angles.length - 1 && rand() < 0.72) {
        const twigIdx = segments.length;
        const twigAngle =
          angles[i] + (rand() < 0.5 ? 1 : -1) * (0.45 + rand() * 0.55);
        const twigLen = len * (0.55 + rand() * 0.35);
        segments.push({
          x0: seg.wx1,
          y0: seg.wy1,
          len: twigLen,
          baseAngle: twigAngle,
          thickness: Math.max(1.2, thick * 0.62),
          depth: i + 1,
          parentIdx: idx,
          phase: rand() * Math.PI * 2,
          layer,
          wx0: seg.wx1,
          wy0: seg.wy1,
          wx1: seg.wx1 + Math.cos(twigAngle) * twigLen,
          wy1: seg.wy1 + Math.sin(twigAngle) * twigLen,
          curAngle: twigAngle,
        });

        const twigFlowers = isMobile ? 2 : 3;
        for (let tf = 0; tf < twigFlowers; tf++) {
          const isBud = tf === twigFlowers - 1 || rand() < 0.3;
          blossoms.push({
            segIdx: twigIdx,
            t: 0.35 + (tf / twigFlowers) * 0.65,
            offsetAngle: (rand() - 0.5) * Math.PI,
            offsetDist: 5 + rand() * 16,
            radius: isBud
              ? (isMobile ? 8 : 11) + rand() * 4
              : (isMobile ? 15 : 20) + rand() * 14,
            rot: rand() * Math.PI * 2,
            tilt: 0.76 + rand() * 0.24,
            kind: isBud ? "bud" : "flower",
            layer,
            warmth: rand(),
            swayPhase: rand() * Math.PI * 2,
          });
        }
      }

      curX = seg.wx1;
      curY = seg.wy1;
      parentIdx = idx;
    }
  };

  // Back softer depth canopy branches
  addBranchChain(
    -20,
    canopyH * 0.08,
    [0.24, 0.16, 0.32, 0.18],
    [w * 0.13, w * 0.12, w * 0.1, w * 0.08],
    7,
    "back"
  );
  addBranchChain(
    w + 20,
    canopyH * 0.12,
    [Math.PI - 0.28, Math.PI - 0.16, Math.PI - 0.35, Math.PI - 0.2],
    [w * 0.13, w * 0.12, w * 0.1, w * 0.09],
    7,
    "back"
  );
  addBranchChain(
    w * 0.42,
    -15,
    [0.65, 0.35, 0.18],
    [canopyH * 0.26, w * 0.09, w * 0.08],
    5.5,
    "back"
  );

  // Foreground lush dark-mahogany branches arching across top & dipping down sides
  // 1. Far-left dipping branch
  addBranchChain(
    -25,
    canopyH * 0.26,
    [0.52, 0.74, 0.92, 0.68],
    [w * 0.085, w * 0.075, canopyH * 0.22, canopyH * 0.18],
    8.5,
    "front"
  );
  // 2. Main upper-left sweeping arch toward center
  addBranchChain(
    -15,
    -10,
    [0.34, 0.22, 0.12, 0.28, 0.16],
    [w * 0.11, w * 0.11, w * 0.1, w * 0.09, w * 0.075],
    9.5,
    "front"
  );
  // 3. Upper-center-right arch
  addBranchChain(
    w * 0.68,
    -12,
    [Math.PI - 0.48, Math.PI - 0.28, Math.PI - 0.15, Math.PI - 0.34],
    [canopyH * 0.25, w * 0.095, w * 0.085, w * 0.07],
    7.5,
    "front"
  );
  // 4. Main upper-right sweeping arch
  addBranchChain(
    w + 15,
    -6,
    [Math.PI - 0.32, Math.PI - 0.18, Math.PI - 0.1, Math.PI - 0.25],
    [w * 0.11, w * 0.105, w * 0.095, w * 0.08],
    9.5,
    "front"
  );
  // 5. Far-right dipping branch
  addBranchChain(
    w + 25,
    canopyH * 0.24,
    [Math.PI - 0.5, Math.PI - 0.72, Math.PI - 0.88, Math.PI - 0.65],
    [w * 0.085, w * 0.075, canopyH * 0.22, canopyH * 0.18],
    8.5,
    "front"
  );

  return { segments, blossoms };
}

/**
 * 100% procedural, living HTML5 Canvas cherry blossom canopy over a spring blue sky.
 * Every branch segment and flower cluster sways independently with cumulative wind physics.
 */
export function SakuraBranches() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Pre-bake high-craft backlit flower & bud sprites once
    const frontWarmFlower = createFlowerSprite(0.8, false);
    const frontCoolFlower = createFlowerSprite(0.2, false);
    const backFlower = createFlowerSprite(0.5, true);
    const frontBud = createBudSprite(false);
    const backBud = createBudSprite(true);

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let canopy = buildCanopy(width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canopy = buildCanopy(width, height);
    };
    resize();

    window.addEventListener("resize", resize);

    let rafId = 0;
    const startTime = performance.now();

    const drawLayer = (layer: "back" | "front", t: number) => {
      const { segments, blossoms } = canopy;

      // 1. Update hierarchical branch kinematics with travelling spring breeze
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (seg.layer !== layer) continue;

        if (seg.parentIdx === -1) {
          seg.wx0 = seg.x0;
          seg.wy0 = seg.y0;
        } else {
          const parent = segments[seg.parentIdx];
          seg.wx0 = parent.wx1;
          seg.wy0 = parent.wy1;
        }

        // Travelling wind wave across screen + higher flexibility toward branch tips
        const flex = 0.018 + seg.depth * 0.014;
        const gust =
          Math.sin(t * 1.05 + seg.wx0 * 0.004 + seg.phase * 0.4) * flex +
          Math.sin(t * 2.1 + seg.phase) * (flex * 0.35);

        const parentDelta =
          seg.parentIdx === -1
            ? 0
            : segments[seg.parentIdx].curAngle -
              segments[seg.parentIdx].baseAngle;

        seg.curAngle = seg.baseAngle + parentDelta * 0.85 + gust;
        seg.wx1 = seg.wx0 + Math.cos(seg.curAngle) * seg.len;
        seg.wy1 = seg.wy0 + Math.sin(seg.curAngle) * seg.len;
      }

      // 2. Draw organic tapered cherry-wood branches
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (seg.layer !== layer) continue;

        const midX = (seg.wx0 + seg.wx1) * 0.5;
        const midY = (seg.wy0 + seg.wy1) * 0.5 + 4;

        ctx.strokeStyle =
          layer === "back" ? "rgba(44, 24, 34, 0.58)" : "#2c171e";
        ctx.lineWidth = seg.thickness;
        ctx.beginPath();
        ctx.moveTo(seg.wx0, seg.wy0);
        ctx.quadraticCurveTo(midX, midY, seg.wx1, seg.wy1);
        ctx.stroke();

        // Subtle warm backlit rim along upper edge of foreground wood
        if (layer === "front" && seg.thickness > 2.5) {
          ctx.strokeStyle = "rgba(150, 86, 88, 0.38)";
          ctx.lineWidth = seg.thickness * 0.28;
          ctx.beginPath();
          ctx.moveTo(seg.wx0, seg.wy0 - 1);
          ctx.quadraticCurveTo(midX, midY - 1, seg.wx1, seg.wy1 - 1);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Draw individually swaying blossoms & buds attached to their live segments
      for (let i = 0; i < blossoms.length; i++) {
        const b = blossoms[i];
        if (b.layer !== layer) continue;
        const seg = segments[b.segIdx];

        const ax = seg.wx0 + (seg.wx1 - seg.wx0) * b.t;
        const ay = seg.wy0 + (seg.wy1 - seg.wy0) * b.t;
        const microSway = Math.sin(t * 2.2 + b.swayPhase) * 0.08;
        const a = seg.curAngle + b.offsetAngle + microSway;
        const bx = ax + Math.cos(a) * b.offsetDist;
        const by = ay + Math.sin(a) * b.offsetDist;

        // Delicate thin pedicel stem connecting blossom/bud to branch
        ctx.strokeStyle =
          layer === "back"
            ? "rgba(68, 34, 44, 0.45)"
            : "rgba(74, 34, 42, 0.72)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.rot + microSway * 1.4);
        ctx.scale(1, b.tilt);
        if (layer === "back") {
          ctx.globalAlpha = 0.72;
        }

        if (b.kind === "bud") {
          const d = b.radius * 2.4;
          ctx.drawImage(
            layer === "back" ? backBud : frontBud,
            -d / 2,
            -d / 2,
            d,
            d
          );
        } else {
          const sprite =
            layer === "back"
              ? backFlower
              : b.warmth > 0.5
                ? frontWarmFlower
                : frontCoolFlower;
          const d = b.radius * 2.4;
          ctx.drawImage(sprite, -d / 2, -d / 2, d, d);
        }
        ctx.restore();
      }
    };

    const render = (now: number) => {
      const t = (now - startTime) * 0.001;

      // Exact dreamy spring cobalt-to-periwinkle sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#2f4785");
      sky.addColorStop(0.45, "#4662a2");
      sky.addColorStop(1, "#627cb8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      drawLayer("back", t);
      drawLayer("front", t);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full select-none"
    />
  );
}
