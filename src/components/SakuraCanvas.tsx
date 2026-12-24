"use client";

import { useEffect, useRef } from "react";

interface Petal {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swaySpeed: number;
  flipPhase: number;
  flipSpeed: number;
  color: string;
  alpha: number;
}

const PETAL_COLORS = [
  "#f6c4d2",
  "#f9d6e0",
  "#eda5b9",
  "#fce6ec",
  "#e99ab1",
];

function createPetal(w: number, h: number, startTop = false): Petal {
  return {
    x: Math.random() * w,
    y: startTop ? -24 - Math.random() * 60 : Math.random() * h,
    size: 7 + Math.random() * 9,
    vx: 0.25 + Math.random() * 0.45,
    vy: 0.55 + Math.random() * 0.75,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.02,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 0.012 + Math.random() * 0.016,
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: 0.02 + Math.random() * 0.025,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    alpha: 0.42 + Math.random() * 0.42,
  };
}

function drawSakuraPetal(ctx: CanvasRenderingContext2D, p: Petal) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const scaleY = 0.55 + 0.45 * Math.cos(p.flipPhase);
  ctx.scale(1, scaleY);

  const s = p.size;
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;

  // Classic notched sakura petal Bezier silhouette
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 0.95, s * 0.35, -s * 0.85, -s * 0.75, -s * 0.18, -s * 0.88);
  ctx.lineTo(0, -s * 0.56);
  ctx.lineTo(s * 0.18, -s * 0.88);
  ctx.bezierCurveTo(s * 0.85, -s * 0.75, s * 0.95, s * 0.35, 0, s * 0.9);
  ctx.closePath();
  ctx.fill();

  // Soft vein highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.65);
  ctx.lineTo(0, -s * 0.3);
  ctx.stroke();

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

    const count = width < 640 ? 22 : 38;
    const petals: Petal[] = Array.from({ length: count }, () =>
      createPetal(width, height, false)
    );

    const pointer = { x: -9999, y: -9999, vx: 0 };
    let lastMouseX = -9999;

    const onMouseMove = (e: MouseEvent) => {
      if (lastMouseX > -9000) {
        pointer.vx = Math.max(-4, Math.min(4, (e.clientX - lastMouseX) * 0.12));
      }
      lastMouseX = e.clientX;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += p.swaySpeed;
        p.flipPhase += p.flipSpeed;
        p.angle += p.spin;

        // Gentle wind sway
        let breezeX = Math.sin(p.swayPhase) * 0.45;
        let breezeY = 0;

        // Interactive cursor breeze
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 1) {
          const force = (1 - dist / 140) * 1.4;
          breezeX += (dx / dist) * force + pointer.vx * 0.25;
          breezeY += (dy / dist) * force * 0.6;
        }

        p.x += p.vx + breezeX;
        p.y += p.vy + breezeY;

        if (p.y > height + 30 || p.x > width + 40 || p.x < -40) {
          petals[i] = createPetal(width, height, true);
        }

        drawSakuraPetal(ctx, p);
      }

      pointer.vx *= 0.92;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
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
