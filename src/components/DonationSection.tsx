"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, Clock, Sparkles } from "lucide-react";
import { DONATION_CAUSES, DonationCause } from "@/config/birthday";
import type { DonationRecord } from "@/lib/storage";
import { CertificateCard } from "./CertificateCard";

export function DonationSection({
  donation,
  onChosen,
}: {
  donation: DonationRecord | null;
  onChosen: (next: DonationRecord) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(DONATION_CAUSES[0].id);
  const [noteFromHer, setNoteFromHer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCause: DonationCause =
    DONATION_CAUSES.find((c) => c.id === selectedId) || DONATION_CAUSES[0];

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/choose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          causeId: selectedCause.id,
          noteFromHer,
        }),
      });
      const json = (await res.json()) as {
        donation?: DonationRecord;
        error?: string;
      };
      if (!res.ok || !json.donation) {
        setError(json.error || "Bir sorun oluştu, tekrar dener misin?");
        return;
      }

      onChosen(json.donation);

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (!prefersReduced) {
        confetti({
          particleCount: 60,
          spread: 75,
          origin: { y: 0.7 },
          colors: ["#f4b8c8", "#d97a96", "#e6c38d", "#fce4ec"],
        });
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  if (donation) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-[#e6d1d7] bg-[#fffdfb] p-6 md:p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-serif text-2xl text-[#2e2026]">
                {donation.organization} · {donation.causeTitle}
              </h3>
              <p className="mt-1 text-sm text-[#6c545d]">
                Sertifika kodun:{" "}
                <span className="tabular-nums text-[#b85d76] font-medium">
                  {donation.certificateCode}
                </span>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-sm">
              {donation.status === "fulfilled" ? (
                <span className="inline-flex items-center gap-2 text-[#487a60] font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Bağışın yerine ulaştı</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 text-[#b85d76] font-medium">
                  <Clock className="h-4 w-4" />
                  <span>Emin&apos;e iletildi, hazırlanıyor</span>
                </span>
              )}
            </div>
          </div>

          {donation.noteFromHer && (
            <p className="mt-4 border-l-2 border-[#e4b6c4] pl-4 text-sm italic text-[#6c545d]">
              &ldquo;{donation.noteFromHer}&rdquo;
            </p>
          )}

          {donation.status === "fulfilled" && (
            <div className="mt-6 space-y-4 border-t border-[#f0e2e6] pt-6">
              {donation.receiptNote && (
                <p className="text-sm text-[#2e2026] leading-relaxed">
                  {donation.receiptNote}
                </p>
              )}
              {donation.receiptImageData && (
                <div className="overflow-hidden rounded-xl border border-[#e6d1d7] bg-[#fdf9f6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={donation.receiptImageData}
                    alt="Bağış dekontu ve kurum sertifikası"
                    className="max-h-[480px] w-full object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <CertificateCard donation={donation} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div
        role="radiogroup"
        aria-label="Bağış seçenekleri"
        className="grid gap-4 md:grid-cols-2"
      >
        {DONATION_CAUSES.map((cause) => {
          const isSelected = cause.id === selectedId;
          return (
            <button
              key={cause.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedId(cause.id)}
              className={`group text-left rounded-2xl border p-6 transition-colors ${
                isSelected
                  ? "border-[#b85d76] bg-[#fdf2f5] shadow-sm"
                  : "border-[#ead9dd] bg-[#fffdfb]/90 hover:border-[#d9b2be] hover:bg-[#fff8fa]"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p
                    className="text-sm font-medium"
                    style={{ color: cause.accentColor }}
                  >
                    {cause.organization}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-[#2e2026]">
                    {cause.title}
                  </h3>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-4 w-4 shrink-0 rounded-full border transition-colors ${
                    isSelected
                      ? "border-[#b85d76] bg-[#b85d76]"
                      : "border-[#d8c0c7] bg-transparent"
                  }`}
                />
              </div>

              <p className="mt-3 text-sm text-[#6c545d] leading-relaxed">
                {cause.description}
              </p>

              <p className="mt-4 text-xs text-[#876d76]">
                {cause.impactDetail}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 shadow-xs space-y-4">
        <div>
          <label
            htmlFor="her-donation-note"
            className="block text-sm text-[#6c545d]"
          >
            Seçtiğin kurum:{" "}
            <span className="text-[#b85d76] font-medium">
              {selectedCause.organization}
            </span>{" "}
            · İstersen küçük bir not ekle (isteğe bağlı)
          </label>
          <input
            id="her-donation-note"
            type="text"
            maxLength={240}
            value={noteFromHer}
            onChange={(e) => setNoteFromHer(e.target.value)}
            placeholder="Örn: Fidanların adı bahar olsun..."
            className="mt-2.5 w-full rounded-xl border border-[#e5cfd5] bg-[#fdf9f6] px-4 py-3 text-sm text-[#2e2026] placeholder:text-[#a28b93] focus:border-[#b85d76] focus:outline-none"
          />
        </div>

        {error && <p className="text-sm text-[#b84a5e]">{error}</p>}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#876d76]">
            Seçtiğinde bana haber düşecek, ben de bağışı tamamlayıp sertifikanı
            buraya ekleyeceğim.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#b85d76] px-6 py-3 text-sm font-medium text-[#fffdfb] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {submitting ? "Kaydediliyor..." : "Bunu Seçtim"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
