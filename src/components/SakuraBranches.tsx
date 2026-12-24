"use client";

import Image from "next/image";

/**
 * Renders the fine-art watercolor sakura branches as two independent
 * overhanging corner layers (top-left and top-right) that gently sway
 * out-of-phase like real branches in a soft breeze.
 */
export function SakuraBranches() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[360px] overflow-hidden select-none sm:h-[560px]"
      style={{
        maskImage: "linear-gradient(to bottom, black 64%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, black 64%, transparent 100%)",
      }}
    >
      {/* Left watercolor sakura branch */}
      <div
        className="sakura-sway-left absolute -left-3 -top-3 w-[145%] max-w-[1520px] sm:w-full"
        style={{ clipPath: "inset(0 50% 0 0)" }}
      >
        <Image
          src="/sakura-hero.jpg"
          alt=""
          width={1440}
          height={810}
          priority
          className="h-auto w-full mix-blend-multiply opacity-85"
        />
      </div>

      {/* Right watercolor sakura branch (independent breeze phase) */}
      <div
        className="sakura-sway-right absolute -right-3 -top-3 w-[145%] max-w-[1520px] sm:w-full"
        style={{ clipPath: "inset(0 0 0 50%)" }}
      >
        <Image
          src="/sakura-hero.jpg"
          alt=""
          width={1440}
          height={810}
          priority
          className="h-auto w-full mix-blend-multiply opacity-85"
        />
      </div>
    </div>
  );
}
