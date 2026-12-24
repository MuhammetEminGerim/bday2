"use client";

import Image from "next/image";

/**
 * Full-bleed photorealistic sunlit cherry blossom canopy over a spring blue sky,
 * with a gentle continuous breeze sway and seamless gradient continuation below.
 */
export function SakuraBranches() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-gradient-to-b from-[#3e649c] via-[#557cb4] to-[#6d92c7]"
    >
      <div
        className="sakura-canopy-breeze relative h-[78vh] min-h-[420px] w-full sm:h-[92vh]"
        style={{
          maskImage: "linear-gradient(to bottom, black 72%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 72%, transparent 100%)",
        }}
      >
        <Image
          src="/sakura-sky.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      </div>
    </div>
  );
}
