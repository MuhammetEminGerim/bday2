"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import { Lock } from "lucide-react";

export interface PublicCapsuleState {
  sealed: boolean;
  sealedAt: string;
  unlockDate: string;
  wishText: string | null;
}

export function TimeCapsuleSection({
  capsule,
  onSealed,
}: {
  capsule: PublicCapsuleState | null;
  onSealed: (next: PublicCapsuleState) => void;
}) {
  const [wishText, setWishText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishText.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/capsule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishText }),
      });
      const json = (await res.json()) as {
        capsule?: PublicCapsuleState;
        error?: string;
      };
      if (!res.ok || !json.capsule) {
        setError(json.error || "Not kaydedilemedi.");
        return;
      }

      onSealed(json.capsule);

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (!prefersReduced) {
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.75 },
          colors: ["#f4b8c8", "#d97a96", "#e6c38d"],
        });
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  if (capsule?.sealed) {
    const sealedDate = new Date(capsule.sealedAt).toLocaleString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return (
      <div className="relative rounded-2xl border border-[#e6cfd5] bg-[#fffdfb] p-8 md:p-10 text-center shadow-sm space-y-4">
        {/* Delicate stationery corner brackets */}
        <span className="pointer-events-none absolute left-4 top-4 h-5 w-5 border-l border-t border-[#e0b8c4]" />
        <span className="pointer-events-none absolute right-4 top-4 h-5 w-5 border-r border-t border-[#e0b8c4]" />
        <span className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 border-b border-l border-[#e0b8c4]" />
        <span className="pointer-events-none absolute bottom-4 right-4 h-5 w-5 border-b border-r border-[#e0b8c4]" />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#e3b9c5] bg-[#fdf2f5] text-[#b85d76]">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="font-serif text-3xl text-[#2e2026]">
          25 Aralık 2027&apos;ye Kadar Mühürlendi
        </h3>
        <p className="mx-auto max-w-md text-sm text-[#6c545d] leading-relaxed">
          Bıraktığın not burada güvenle saklandı. Seneye bugün yeniden
          açıldığında ilk satırların seni bekliyor olacak.
        </p>
        <p className="text-xs text-[#876d76] tabular-nums">
          Mühürlenme zamanı: {sealedDate}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSeal}
      className="relative rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-4 sm:p-8 shadow-sm space-y-4 sm:space-y-5"
    >
      <span className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 border-l border-t border-[#e5c2cc] sm:left-4 sm:top-4 sm:h-5 sm:w-5" />
      <span className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 border-r border-t border-[#e5c2cc] sm:right-4 sm:top-4 sm:h-5 sm:w-5" />
      <span className="pointer-events-none absolute bottom-3.5 left-3.5 h-4 w-4 border-b border-l border-[#e5c2cc] sm:bottom-4 sm:left-4 sm:h-5 sm:w-5" />
      <span className="pointer-events-none absolute bottom-3.5 right-3.5 h-4 w-4 border-b border-r border-[#e5c2cc] sm:bottom-4 sm:right-4 sm:h-5 sm:w-5" />

      <div>
        <label
          htmlFor="capsule-wish"
          className="block font-serif text-xl text-[#2e2026] sm:text-2xl"
        >
          Seneye Bugüne Küçük Bir Not
        </label>
        <p className="mt-1 text-[13px] leading-relaxed text-[#6c545d] sm:mt-1.5 sm:text-sm">
          Kendine ufak bir dilek, bir hatırlatma ya da sadece bugün içinden
          geçen bir cümle yazabilirsin.
        </p>
      </div>

      <div>
        <textarea
          id="capsule-wish"
          rows={4}
          maxLength={600}
          required
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          placeholder="Sevgili 23 yaşındaki ben..."
          className="w-full rounded-xl border border-[#e5cfd5] bg-[#fdf9f6] p-4 text-base text-[#2e2026] placeholder:text-[#a28b93] focus:border-[#b85d76] focus:outline-none leading-relaxed sm:text-sm"
        />
        <span className="mt-1.5 block text-right text-xs text-[#876d76] tabular-nums">
          {wishText.length} / 600
        </span>
      </div>

      {error && <p className="text-sm text-[#b84a5e]">{error}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || !wishText.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-6 py-3 text-sm font-medium text-[#fffdfb] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Lock className="h-4 w-4" />
          <span>{submitting ? "Mühürleniyor..." : "Kapsülü Mühürle"}</span>
        </button>
      </div>
    </form>
  );
}
