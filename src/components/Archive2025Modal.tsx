"use client";

import Image from "next/image";
import { X, ExternalLink } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/birthday";

export function Archive2025Modal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-2025-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2e2026]/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[#e6d3d8] bg-[#fffdfb] p-6 text-[#2e2026] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#6c545d] transition-colors hover:bg-[#f9eff2] hover:text-[#2e2026]"
        >
          <X className="h-5 w-5" />
        </button>

        <h3
          id="archive-2025-title"
          className="font-serif text-2xl text-[#b85d76] pr-8"
        >
          {BIRTHDAY_CONFIG.archive2025.headline}
        </h3>
        <p className="mt-2 text-sm text-[#6c545d] leading-relaxed">
          {BIRTHDAY_CONFIG.archive2025.caption}
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border border-[#ead9dd] bg-[#fdf9f6] p-2 shadow-sm">
          <Image
            src={BIRTHDAY_CONFIG.archive2025.imagePath}
            alt="Geçen seneki Hürriyet gazetesi hatırası"
            width={700}
            height={520}
            className="h-auto w-full rounded-lg object-cover"
          />
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[#6c545d]">
          <span>2025 Doğum Günü Arşivi</span>
          <a
            href={BIRTHDAY_CONFIG.archive2025.siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#b85d76] font-medium hover:underline"
          >
            <span>Geçen seneki siteyi aç</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
