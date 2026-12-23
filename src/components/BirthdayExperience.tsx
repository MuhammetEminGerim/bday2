"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { ArrowRight, CheckCircle2, Clock, Heart, History, RotateCcw } from "lucide-react";
import { BIRTHDAY_CONFIG, DONATION_CAUSES } from "@/config/birthday";
import type { DonationRecord } from "@/lib/storage";
import { Archive2025Modal } from "./Archive2025Modal";
import { AudioPlayer, AudioPlayerHandle } from "./AudioPlayer";
import { CertificateCard } from "./CertificateCard";
import { SakuraCanvas } from "./SakuraCanvas";
import { SakuraWishBranch } from "./SakuraWishBranch";
import { PublicCapsuleState, TimeCapsuleSection } from "./TimeCapsuleSection";

type Stage = "seal" | "letter" | "branch" | "gift" | "certificate" | "capsule" | "end";
const STEPS: Stage[] = ["letter", "branch", "gift", "certificate", "capsule", "end"];
const VALID_STAGES = new Set<Stage>(["seal", ...STEPS]);
const STAGE_STORAGE_KEY = "petek-stage";

function burst(y = 0.6, count = 40) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti({
    particleCount: count,
    spread: 70,
    startVelocity: 24,
    origin: { y },
    colors: ["#f6c4d2", "#e89ab0", "#fce6ec", "#d9b47c"],
  });
}

function NextButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-6 py-3 text-sm font-medium text-[#fffdfb] shadow-[0_10px_24px_-10px_rgba(163,72,98,0.6)] transition-[opacity,transform] duration-200 hover:-translate-y-0.5 hover:opacity-95"
    >
      <span>{children}</span>
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}

export function BirthdayExperience({
  initialDonation,
  initialCapsule,
}: {
  initialDonation: DonationRecord | null;
  initialCapsule: PublicCapsuleState | null;
}) {
  const [stage, setStage] = useState<Stage>("seal");
  const [branchOpened, setBranchOpened] = useState(0);
  const [donation, setDonation] = useState<DonationRecord | null>(initialDonation);
  const [capsule, setCapsule] = useState<PublicCapsuleState | null>(initialCapsule);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const audioRef = useRef<AudioPlayerHandle | null>(null);

  useEffect(() => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "page_open", detail: "Petek 25 Aralık sayfasını açtı" }),
    }).catch(() => undefined);

    const saved = window.sessionStorage.getItem(STAGE_STORAGE_KEY) as Stage | null;
    if (saved && VALID_STAGES.has(saved) && saved !== "seal") {
      const target: Stage = saved === "certificate" && !initialDonation ? "gift" : saved;
      const timer = window.setTimeout(() => setStage(target), 0);
      return () => window.clearTimeout(timer);
    }
  }, [initialDonation]);

  const go = (next: Stage) => {
    if (next === "seal" || next === "branch") setBranchOpened(0);
    setStage(next);
    try {
      window.sessionStorage.setItem(STAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const stepIndex = STEPS.indexOf(stage);

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#fdf9f6]">
      {/* Watercolor branches, fixed behind every scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 flex justify-center"
        style={{
          maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
        }}
      >
        <Image
          src="/sakura-hero.jpg"
          alt=""
          width={1440}
          height={810}
          priority
          className="h-auto w-[170%] max-w-none mix-blend-multiply opacity-90 sm:w-full sm:max-w-[1600px]"
        />
      </div>

      <SakuraCanvas />

      {/* Minimal top controls */}
      <div className="fixed right-4 top-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setArchiveOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#e5cfd5] bg-[#fffdfb]/90 px-3.5 py-1.5 text-xs text-[#6c545d] backdrop-blur-sm transition-colors hover:border-[#b85d76] hover:text-[#2e2026]"
        >
          <History className="h-3.5 w-3.5 text-[#b85d76]" />
          <span>Geçen sene</span>
        </button>
        <AudioPlayer ref={audioRef} />
      </div>

      <main className="relative z-10 mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center px-5 py-24">
        <div key={stage} className="stage-in w-full">
          {stage === "seal" && (
            <SealScene
              onOpen={() => {
                audioRef.current?.startIfPaused();
                setTimeout(() => go("letter"), 1150);
              }}
            />
          )}
          {stage === "letter" && <LetterScene onNext={() => go("branch")} />}
          {stage === "branch" && (
            <div className="space-y-8 text-center">
              <div className="mx-auto max-w-xl space-y-3">
                <h2 className="font-serif text-4xl text-[#2e2026] sm:text-5xl">Beş küçük dilek</h2>
                <p className="text-base text-[#6c545d]">
                  Dalın üzerindeki çiçeklere dokun, her birinde senin için bir dilek var.
                </p>
              </div>
              <SakuraWishBranch onProgress={setBranchOpened} />
              <div
                className={`transition-opacity duration-500 ${
                  branchOpened >= 1 ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              >
                <NextButton onClick={() => go(donation ? "certificate" : "gift")}>Devam et</NextButton>
              </div>
            </div>
          )}
          {stage === "gift" && (
            <GiftScene
              onChosen={(d) => {
                setDonation(d);
                burst(0.55, 70);
                go("certificate");
              }}
            />
          )}
          {stage === "certificate" && donation && (
            <CertificateScene donation={donation} onNext={() => go("capsule")} />
          )}
          {stage === "capsule" && (
            <div className="mx-auto max-w-2xl space-y-8 text-center">
              <div className="space-y-3">
                <h2 className="font-serif text-4xl text-[#2e2026] sm:text-5xl">Son bir şey</h2>
                <p className="text-base text-[#6c545d]">
                  Seneye bugün açılmak üzere kendine kısa bir not bırakır mısın?
                </p>
              </div>
              <div className="text-left">
                <TimeCapsuleSection capsule={capsule} onSealed={(c) => setCapsule(c)} />
              </div>
              {capsule?.sealed ? (
                <NextButton onClick={() => { burst(0.5, 60); go("end"); }}>Bitir</NextButton>
              ) : (
                <button
                  type="button"
                  onClick={() => go("end")}
                  className="text-sm text-[#876d76] underline-offset-4 hover:underline"
                >
                  Şimdilik geç
                </button>
              )}
            </div>
          )}
          {stage === "end" && (
            <div className="mx-auto max-w-2xl space-y-8 text-center">
              <h1
                className="font-serif font-medium leading-[0.95] tracking-[-0.03em] text-[#2e2026]"
                style={{ fontSize: "clamp(3.2rem, 9vw, 6.5rem)" }}
              >
                İyi ki doğdun, {BIRTHDAY_CONFIG.recipientName}.
              </h1>
              <p className="font-serif text-2xl italic text-[#b85d76]">{BIRTHDAY_CONFIG.senderName}</p>
              <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => setArchiveOpen(true)}
                  className="inline-flex items-center gap-2 text-sm text-[#6c545d] hover:text-[#b85d76]"
                >
                  <History className="h-4 w-4" />
                  <span>Geçen seneyi hatırla</span>
                </button>
                <button
                  type="button"
                  onClick={() => go("seal")}
                  className="inline-flex items-center gap-2 text-sm text-[#6c545d] hover:text-[#b85d76]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Baştan izle</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Progress dots */}
      {stepIndex >= 0 && (
        <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center gap-2" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                i === stepIndex ? "w-6 bg-[#b85d76]" : i < stepIndex ? "w-1.5 bg-[#d99aae]" : "w-1.5 bg-[#ead6dc]"
              }`}
            />
          ))}
        </div>
      )}

      <Archive2025Modal open={archiveOpen} onClose={() => setArchiveOpen(false)} />
    </div>
  );
}

/* ---------- Scene 1: envelope with wax seal ---------- */
function SealScene({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);

  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-sm tracking-wide text-[#876d76]">25 Aralık 2026</p>
      <h1
        className="mt-2 font-serif font-medium italic leading-none tracking-[-0.02em] text-[#2e2026]"
        style={{ fontSize: "clamp(3rem, 8vw, 5.5rem)" }}
      >
        {BIRTHDAY_CONFIG.recipientHonorific}&apos;a
      </h1>

      <div className="relative mt-12 aspect-[3/2] w-[min(86vw,460px)] [perspective:1400px]">
        <div className="absolute inset-0 rounded-lg border border-[#ecd3d6] bg-[#f7e7e6] shadow-[0_40px_70px_-35px_rgba(120,55,80,0.5)]" />
        {/* Rising cream letter card inside the envelope */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-5 bottom-3 top-4 rounded-[4px] border border-[#ebd7dc] bg-[#fffdfb] px-6 py-5 text-left shadow-sm transition-transform duration-700 delay-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            opening ? "-translate-y-14" : "translate-y-0"
          }`}
        >
          <span className="block font-serif text-lg italic text-[#b85d76]">
            Sevgili {BIRTHDAY_CONFIG.recipientHonorific},
          </span>
          <span className="mt-2.5 block h-1.5 w-3/4 rounded-full bg-[#f1e1e5]" />
          <span className="mt-2 block h-1.5 w-1/2 rounded-full bg-[#f1e1e5]" />
        </div>
        <div className="absolute inset-0 rounded-lg bg-[#f2dcdd]" style={{ clipPath: "polygon(0 100%, 50% 50%, 100% 100%)" }} />
        <div className="absolute inset-0 rounded-lg bg-[#f5e2e2]" style={{ clipPath: "polygon(0 0, 50% 52%, 0 100%)" }} />
        <div className="absolute inset-0 rounded-lg bg-[#f5e2e2]" style={{ clipPath: "polygon(100% 0, 50% 52%, 100% 100%)" }} />
        <div
          className="absolute inset-x-0 top-0 h-[58%] origin-top bg-[#eed2d5] transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
            transform: opening ? "rotateX(180deg)" : "none",
          }}
        />
        <button
          type="button"
          disabled={opening}
          onClick={() => {
            setOpening(true);
            onOpen();
          }}
          aria-label="Mührü aç"
          className={`absolute left-1/2 top-[54%] flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#c96e87] to-[#9e4560] text-[#fffdfb] shadow-[0_12px_24px_-8px_rgba(140,55,80,0.7)] ring-4 ring-[#f3d3dc] transition-[transform,opacity] duration-300 hover:scale-105 ${
            opening ? "scale-75 opacity-0" : ""
          }`}
        >
          <Heart className="h-5 w-5 fill-current" />
          <span className="mt-0.5 text-xs font-medium">Aç</span>
        </button>
      </div>

      <p className="mt-8 text-sm text-[#876d76]">Mührü açtığında küçük bir melodi başlayacak.</p>
    </div>
  );
}

/* ---------- Scene 2: typewriter letter ---------- */
function LetterScene({ onNext }: { onNext: () => void }) {
  const paragraphs = BIRTHDAY_CONFIG.letterParagraphs;
  const total = useMemo(() => paragraphs.reduce((n, p) => n + p.length, 0), [paragraphs]);
  const [typed, setTyped] = useState(0);
  const done = typed >= total;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => {
      setTyped((t) => {
        if (t >= total) {
          window.clearInterval(id);
          return t;
        }
        return reduced ? total : t + 1;
      });
    }, 32);
    return () => window.clearInterval(id);
  }, [total]);

  const starts = useMemo(() => {
    const arr: number[] = [];
    let acc = 0;
    for (const p of paragraphs) {
      arr.push(acc);
      acc += p.length;
    }
    return arr;
  }, [paragraphs]);

  return (
    <div className="flex flex-col items-center gap-8">
      <article
        onClick={() => setTyped(total)}
        className="relative w-full max-w-xl cursor-default overflow-hidden rounded-[6px] bg-[#fffdfb] px-8 py-12 text-left shadow-[0_30px_70px_-30px_rgba(120,55,80,0.35),0_0_0_1px_rgba(225,200,206,0.7)] sm:px-14 sm:py-16"
      >
        <Image
          src="/sakura-branch.jpg"
          alt=""
          width={520}
          height={292}
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-10 hidden w-72 rotate-[14deg] mix-blend-multiply opacity-75 sm:block"
        />

        <h2 className="relative font-serif text-3xl text-[#b85d76]">Sevgili {BIRTHDAY_CONFIG.recipientHonorific},</h2>

        <div className="relative mt-6 min-h-[18rem] space-y-4 font-serif text-[1.3rem] leading-relaxed text-[#3d2d34]">
          {paragraphs.map((p, i) => {
            const shown = Math.max(0, Math.min(p.length, typed - starts[i]));
            if (shown === 0) return null;
            const isTypingHere = !done && shown < p.length;
            return (
              <p key={i}>
                {p.slice(0, shown)}
                {isTypingHere && <span className="caret ml-0.5 text-[#b85d76]">|</span>}
              </p>
            );
          })}
        </div>

        <p
          className={`relative mt-8 text-right font-serif text-3xl italic text-[#b85d76] transition-opacity duration-700 ${
            done ? "opacity-100" : "opacity-0"
          }`}
        >
          {BIRTHDAY_CONFIG.senderName}
        </p>
      </article>

      <div className={`transition-opacity duration-700 ${done ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <NextButton onClick={onNext}>Devam et</NextButton>
      </div>
      {!done && <p className="-mt-4 text-xs text-[#a28b93]">Hızlandırmak için mektuba dokunabilirsin</p>}
    </div>
  );
}

/* ---------- Scene 4: hanging gift tags ---------- */
function GiftScene({ onChosen }: { onChosen: (d: DonationRecord) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!pick) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/choose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ causeId: pick }),
      });
      const json = (await res.json()) as { donation?: DonationRecord; error?: string };
      if (!res.ok || !json.donation) {
        setError(json.error || "Bir sorun oldu, tekrar dener misin?");
        return;
      }
      onChosen(json.donation);
    } catch {
      setError("Bağlantı hatası oldu.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-10 text-center">
      <div className="mx-auto max-w-xl space-y-3">
        <h2 className="font-serif text-4xl text-[#2e2026] sm:text-5xl">Bu seneki hediyen</h2>
        <p className="text-base leading-relaxed text-[#6c545d]">
          Bu sene sana bir şey almak yerine senin adına küçük bir iyilik yapmak istedim. Hangisi olsun, sen seç.
        </p>
      </div>

      <div className="relative mx-auto max-w-4xl">
        <div aria-hidden="true" className="absolute inset-x-6 top-0 hidden h-[3px] rounded-full bg-[#8a6a58]/70 md:block" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-6">
          {DONATION_CAUSES.map((c, i) => {
            const selected = pick === c.id;
            return (
              <div key={c.id} className="tag-sway flex flex-col items-center" style={{ animationDelay: `${i * -1.3}s` }}>
                <span aria-hidden="true" className="h-8 w-px bg-[#b89a86] md:h-12" />
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPick(c.id)}
                  className={`relative w-full rounded-[20px] border bg-[#fffdfb] px-4 pb-6 pt-9 text-center transition-[transform,box-shadow,border-color] duration-200 ${
                    selected
                      ? "-translate-y-1.5 border-[#b85d76] shadow-[0_20px_36px_-18px_rgba(163,72,98,0.55)]"
                      : "border-[#ead9dd] shadow-[0_14px_28px_-20px_rgba(120,55,80,0.4)] hover:-translate-y-1"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-3.5 h-3 w-3 -translate-x-1/2 rounded-full border border-[#d6bcae] bg-[#fdf9f6]"
                  />
                  <span className="block text-sm font-medium" style={{ color: c.accentColor }}>
                    {c.organization}
                  </span>
                  <span className="mt-2 block font-serif text-xl leading-tight text-[#2e2026] sm:text-2xl">{c.title}</span>
                  <span className="mt-3 block text-sm leading-snug text-[#6c545d]">{c.tagline}</span>
                  {selected && (
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#b85d76] text-[#fffdfb] shadow">
                      <Heart className="h-3.5 w-3.5 fill-current" />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {error && <p className="text-sm text-[#b84a5e]">{error}</p>}

      <div className={`transition-opacity duration-300 ${pick ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <NextButton onClick={confirm}>{busy ? "Kaydediliyor..." : "Bunu seçiyorum"}</NextButton>
      </div>
    </div>
  );
}

/* ---------- Scene 5: certificate ---------- */
function CertificateScene({ donation, onNext }: { donation: DonationRecord; onNext: () => void }) {
  const fulfilled = donation.status === "fulfilled";
  return (
    <div className="mx-auto max-w-3xl space-y-8 text-center">
      <div className="space-y-3">
        <h2 className="font-serif text-4xl text-[#2e2026] sm:text-5xl">Hediyen hazır</h2>
        <p className="inline-flex items-center gap-2 text-base text-[#6c545d]">
          {fulfilled ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-[#487a60]" />
              <span>Bağışın senin adına yapıldı.</span>
            </>
          ) : (
            <>
              <Clock className="h-4 w-4 text-[#b85d76]" />
              <span>Seçimin bana ulaştı, bağışı senin adına yapıp belgesini buraya ekleyeceğim.</span>
            </>
          )}
        </p>
      </div>

      <div className="text-left">
        <CertificateCard donation={donation} />
      </div>

      {fulfilled && (donation.receiptNote || donation.receiptImageData) && (
        <div className="space-y-4 rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-6 text-left">
          {donation.receiptNote && <p className="text-base text-[#2e2026]">{donation.receiptNote}</p>}
          {donation.receiptImageData && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={donation.receiptImageData} alt="Bağış belgesi" className="max-h-[420px] w-full rounded-xl object-contain" />
          )}
        </div>
      )}

      <NextButton onClick={onNext}>Devam et</NextButton>
    </div>
  );
}
