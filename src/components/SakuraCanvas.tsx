"use client";

import { useEffect, useRef } from "react";

interface Petal {
  x: number;
  y: number;
  z: number; // depth parallax 0.55..1.35
  size: number; // 6..14px base length
  vy: number;
  driftX: number;
  swayAmp: number;
  swayPhase: number;
  swaySpeed: number;
  rotZ: number;
  spinZ: number;
  rotX: number;
  spinX: number;
  rotY: number;
  spinY: number;
  age: number;
  fadeInSec: number;
  baseAlpha: number;
  hueShift: number; // subtle warm/cool petal variety
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smoothly shades a petal face from dusty coral-rose (shaded) to creamy shell-pink (sunlit). */
function getShadedColors(lightFactor: number, hueShift: number) {
  // lightFactor in [0, 1]
  const t = Math.max(0, Math.min(1, lightFactor));
  // Outer/tip color: shaded #c86b7a -> mid #f4a2a8 -> sunlit #fde0dc
  const r1 = Math.round(lerp(202 + hueShift, 253, t));
  const g1 = Math.round(lerp(108, 224 + hueShift * 0.5, t));
  const b1 = Math.round(lerp(124, 220, t));

  // Inner/base color: slightly deeper warm rose at attachment notch
  const r2 = Math.round(lerp(184 + hueShift, 244, t));
  const g2 = Math.round(lerp(88, 178, t));
  const b2 = Math.round(lerp(106, 186, t));

  return {
    tip: `rgb(${r1}, ${g1}, ${b1})`,
    base: `rgb(${r2}, ${g2}, ${b2})`,
  };
}

function createPetal(w: number, h: number, initialSpread: boolean): Petal {
  const z = 0.55 + Math.random() * 0.8; // depth layer
  // Spawn clustered naturally under the left & right sakura canopy zones
  const fromLeft = Math.random() < 0.5;
  const canopyX = fromLeft
    ? Math.random() * w * 0.44
    : w * 0.56 + Math.random() * w * 0.44;
  // Occasionally drift across center canopy too
  const x = Math.random() < 0.18 ? Math.random() * w : canopyX;
  const y = initialSpread
    ? Math.random() * h
    : Math.random() * Math.min(h * 0.22, 180);

  // Calm, poetic velocity (~9–14s across viewport)
  const fallSeconds = 9.5 + Math.random() * 4.5;
  const vy = (h / (fallSeconds * 60)) * (0.72 + z * 0.35);

  return {
    x,
    y,
    z,
    size: (6.5 + Math.random() * 6.5) * (0.7 + z * 0.35),
    vy,
    driftX: (0.08 + Math.random() * 0.16) * (0.7 + z * 0.3),
    swayAmp: (0.22 + Math.random() * 0.42) * z,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 0.012 + Math.random() * 0.016,
    rotZ: Math.random() * Math.PI * 2,
    spinZ: (Math.random() - 0.5) * 0.016,
    rotX: Math.random() * Math.PI * 2,
    spinX: (0.014 + Math.random() * 0.022) * (Math.random() < 0.5 ? 1 : -1),
    rotY: Math.random() * Math.PI * 2,
    spinY: (0.01 + Math.random() * 0.018) * (Math.random() < 0.5 ? 1 : -1),
    age: initialSpread ? 2 : 0,
    fadeInSec: 0.9,
    baseAlpha: 0.52 + z * 0.36,
    hueShift: (Math.random() - 0.5) * 10,
  };
}

function draw3DPetal(ctx: CanvasRenderingContext2D, p: Petal) {
  const cosX = Math.cos(p.rotX);
  const cosY = Math.cos(p.rotY);

  // 3D foreshortening: smoothly morphs between plump teardrop and thin edge-on sliver
  const scaleX = Math.max(0.18, Math.abs(cosY) * 0.85 + 0.15);
  const scaleY = Math.max(0.14, Math.abs(cosX) * 0.92 + 0.08);

  // Overhead front-left warm daylight factor based on 3D orientation
  const normalLight = 0.5 + 0.5 * (cosX * 0.65 + Math.sin(p.rotY) * 0.35);
  const { tip, base } = getShadedColors(normalLight, p.hueShift);

  const fadeIn = Math.min(1, p.age / p.fadeInSec);
  const alpha = p.baseAlpha * fadeIn;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotZ);
  ctx.scale(scaleX, scaleY);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const s = p.size;
  const grad = ctx.createLinearGradient(0, s * 0.75, 0, -s * 0.85);
  grad.addColorStop(0, base);
  grad.addColorStop(0.55, tip);
  grad.addColorStop(1, tip);
  ctx.fillStyle = grad;

  // Delicate cupped notched sakura teardrop silhouette
  ctx.beginPath();
  ctx.moveTo(0, s * 0.78);
  ctx.bezierCurveTo(
    -s * 0.68,
    s * 0.32,
    -s * 0.62,
    -s * 0.58,
    -s * 0.14,
    -s * 0.82
  );
  ctx.lineTo(0, -s * 0.58);
  ctx.lineTo(s * 0.14, -s * 0.82);
  ctx.bezierCurveTo(
    s * 0.62,
    -s * 0.58,
    s * 0.68,
    s * 0.32,
    0,
    s * 0.78
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function SakuraCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Sparse, airy canopy density (~24 on desktop, ~14 on mobile)
    const count = width < 640 ? 14 : 24;
    const petals: Petal[] = Array.from({ length: count }, () =>
      createPetal(width, height, true)
    );
    // Sort back-to-front by depth for natural parallax layering
    petals.sort((a, b) => a.z - b.z);

    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const frameScale = dt * 60;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.age += dt;
        p.swayPhase += p.swaySpeed * frameScale;
        p.rotZ += p.spinZ * frameScale;
        p.rotX += p.spinX * frameScale;
        p.rotY += p.spinY * frameScale;

        // Air-resistance sinusoidal flutter coupled gently to horizontal breeze
        const flutter = Math.sin(p.swayPhase) * p.swayAmp;
        p.x += (p.driftX + flutter) * frameScale;
        p.y += p.vy * (0.85 + 0.15 * Math.abs(Math.cos(p.rotX))) * frameScale;

        // Smooth fade-out near bottom edge before respawning in the canopy
        if (p.y > height + 24 || p.x > width + 32 || p.x < -32) {
          petals[i] = createPetal(width, height, false);
        }

        draw3DPetal(ctx, p);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
