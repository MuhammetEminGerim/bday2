"use client";

import { useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { BRANCH_NOTES, BranchNote } from "@/config/birthday";

export function SakuraWishBranch({
  onProgress,
}: {
  onProgress?: (opened: number) => void;
}) {
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [active, setActive] = useState<BranchNote | null>(null);

  const allOpened = openedIds.length === BRANCH_NOTES.length;

  const handleSelect = (
    note: BranchNote,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const isFirstTime = !openedIds.includes(note.id);
    const nextOpened = isFirstTime ? [...openedIds, note.id] : openedIds;
    setOpenedIds(nextOpened);
    setActive(note);
    onProgress?.(nextOpened.length);

    if (
      isFirstTime &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: nextOpened.length === BRANCH_NOTES.length ? 48 : 18,
        spread: nextOpened.length === BRANCH_NOTES.length ? 72 : 48,
        startVelocity: 22,
        origin: { x, y },
        colors: ["#f6c4d2", "#e89ab0", "#fce6ec", "#d9b47c"],
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative mx-auto w-full max-w-4xl select-none">
        <div
          className="relative aspect-video w-full overflow-hidden rounded-3xl"
          style={{
            maskImage:
              "radial-gradient(ellipse 92% 88% at 45% 52%, black 78%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 92% 88% at 45% 52%, black 78%, transparent 100%)",
          }}
        >
          <Image
            src="/sakura-branch.jpg"
            alt="Suluboya sakura dalı"
            fill
            sizes="(max-width:1024px) 100vw, 896px"
            className="object-cover mix-blend-multiply"
          />

          {BRANCH_NOTES.map((note, idx) => {
            const isOpened = openedIds.includes(note.id);
            const isActive = active?.id === note.id;

            return (
              <button
                key={note.id}
                type="button"
                onClick={(e) => handleSelect(note, e)}
                aria-label={`${idx + 1}. dileği aç`}
                style={{
                  left: `${note.xPercent}%`,
                  top: `${note.yPercent}%`,
                }}
                className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b85d76]"
              >
                {!isOpened && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-1 rounded-full bg-[#e89ab0]/35 animate-ping"
                    style={{ animationDuration: "2.8s" }}
                  />
                )}

                <span
                  className={`relative flex h-7 w-7 items-center justify-center rounded-full border text-xs font-medium transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? "scale-110 border-[#b85d76] bg-[#b85d76] text-[#fffdfb] shadow-md"
                      : "border-[#b85d76]/75 bg-[#fffdfb]/92 text-[#b85d76] shadow-xs"
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-xl rounded-2xl border border-[#ead9dd] bg-[#fffdfb]/92 px-6 py-6 text-center shadow-xs">
        {active ? (
          <div className="space-y-2">
            <p className="font-serif text-2xl italic leading-snug text-[#2e2026]">
              &ldquo;{active.text}&rdquo;
            </p>
            <p className="text-xs text-[#876d76] tabular-nums">
              {allOpened
                ? "Beşi de açıldı. İyi ki doğdun."
                : `${openedIds.length} / ${BRANCH_NOTES.length} dilek açıldı`}
            </p>
          </div>
        ) : (
          <p className="text-sm text-[#6c545d]">
            Çiçeklere tek tek dokun, her birinde senin için bir dilek var.
          </p>
        )}
      </div>
    </div>
  );
}
