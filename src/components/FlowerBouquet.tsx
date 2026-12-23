"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { BouquetFallback } from "./BouquetFallback";

const FlowerBouquetScene = dynamic(
  () => import("./FlowerBouquetScene").then((m) => m.FlowerBouquetScene),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-serif italic text-lg text-[#b85d76]/80">
          Buket hazırlanıyor…
        </span>
      </div>
    ),
  }
);

const subscribeNoop = () => () => {};

let cachedWebglSupport: boolean | null = null;
function detectWebglSupport(): boolean {
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const probe = document.createElement("canvas");
    // three.js r163+ requires WebGL 2; older browsers get the painted bouquet
    const gl = probe.getContext("webgl2") as WebGL2RenderingContext | null;
    if (gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cachedWebglSupport = true;
    } else {
      cachedWebglSupport = false;
    }
  } catch {
    cachedWebglSupport = false;
  }
  return cachedWebglSupport;
}

export function FlowerBouquet({ onBloom }: { onBloom?: () => void }) {
  const supportsWebgl = useSyncExternalStore(
    subscribeNoop,
    detectWebglSupport,
    () => true
  );
  const [started, setStarted] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bloomReported = useRef(false);
  const bloomStarted = started;

  // Unfurl the bouquet the first time it scrolls into view
  useEffect(() => {
    if (!supportsWebgl) return;
    const el = stageRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setStarted(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.28 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [supportsWebgl]);

  useEffect(() => {
    if (!bloomStarted || bloomReported.current) return;
    bloomReported.current = true;
    onBloom?.();
  }, [bloomStarted, onBloom]);

  if (!supportsWebgl) {
    return <BouquetFallback />;
  }

  return (
    <div className="relative mx-auto w-full max-w-4xl select-none">
      <div
        ref={stageRef}
        className="relative aspect-square sm:aspect-[16/10] w-full overflow-hidden rounded-[2rem] border border-[#edd5dc] bg-[radial-gradient(ellipse_75%_68%_at_50%_44%,#fffaf7_0%,#fcecef_46%,#f8dfe7_100%)] shadow-[0_30px_70px_-40px_rgba(184,93,118,0.5),inset_0_1px_0_rgba(255,255,255,0.85)]"
      >
        {/* Soft watercolor atmosphere behind the WebGL canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[#f8c8d8]/55 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-10 h-72 w-72 rounded-full bg-[#f3d3b8]/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[46%] aspect-square h-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0)_66%)]"
        />

        <FlowerBouquetScene started={bloomStarted} />

        {/* Editorial label */}
        <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3 py-1 text-[11px] font-medium tracking-wide text-[#9f4a63] backdrop-blur-sm sm:left-5 sm:top-5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#d7aab7]" />
          Çiçek Buketi · 3B
        </div>

        {/* Gentle hint */}
        <div className="pointer-events-none absolute bottom-4 right-4 flex sm:bottom-5 sm:right-5">
          <span className="rounded-full border border-white/60 bg-[#fffdfb]/70 px-3 py-1.5 text-[10px] text-[#876d76] backdrop-blur-sm sm:px-3.5 sm:text-[11px]">
            {bloomStarted ? (
              <>
                <span className="sm:hidden">Sürükle döndür</span>
                <span className="hidden sm:inline">
                  Sürükle döndür · dokununca yaprak dökülür
                </span>
              </>
            ) : (
              "Buket tomurcuklarında…"
            )}
          </span>
        </div>
      </div>
      <p className="sr-only">
        Çiçek buketini fareyle veya parmağınla sürükleyerek döndürebilir,
        dokunarak yaprak dökmesini izleyebilirsin. Klavyeyle yön tuşları
        döndürür, boşluk tuşu yaprak döker.
      </p>
    </div>
  );
}
