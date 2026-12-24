"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Heart,
  History,
  Music,
  PawPrint,
  Play,
  Power,
  RotateCcw,
  Sparkles,
  TreePine,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BIRTHDAY_CONFIG, DONATION_CAUSES } from "@/config/birthday";
import type { DonationRecord } from "@/lib/storage";
import { playChannelSwitchSound, playTvPowerOnSound } from "@/lib/tvAudio";
import { Archive2025Modal } from "./Archive2025Modal";
import { AudioPlayer, AudioPlayerHandle } from "./AudioPlayer";
import { SakuraBranches } from "./SakuraBranches";
import { SakuraCanvas } from "./SakuraCanvas";
import { PublicCapsuleState, TimeCapsuleSection } from "./TimeCapsuleSection";

type ChannelId = 1 | 2 | 3 | 4;

const CHANNELS: Array<{
  id: ChannelId;
  code: string;
  label: string;
  shortLabel: string;
}> = [
  { id: 1, code: "01", label: "2004 Haber", shortLabel: "Haber" },
  { id: 2, code: "02", label: "Mektup", shortLabel: "Mektup" },
  { id: 3, code: "03", label: "Ufak Bir İz", shortLabel: "Ufak Bir İz" },
  { id: 4, code: "04", label: "2027 Notu", shortLabel: "2027" },
];

const TICKER_TEXT =
  "AKDAŞ AİLESİNİN MUTLU GÜNÜ · DÜNYANIN EN GÜZEL KIZI BUGÜN DOĞDU · ANNE VE BEBEK SAĞLIKLI, BEBEĞE PETEK İSMİ VERİLDİ · ";

export function RetroTvExperience({
  initialDonation,
  initialCapsule,
}: {
  initialDonation: DonationRecord | null;
  initialCapsule: PublicCapsuleState | null;
}) {
  const [poweredOn, setPoweredOn] = useState(false);
  const [channel, setChannel] = useState<ChannelId>(1);
  const [switching, setSwitching] = useState(false);
  const [hasVideoFile, setHasVideoFile] = useState<boolean>(true);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [videoNeedsTap, setVideoNeedsTap] = useState(false);

  const [donation, setDonation] = useState<DonationRecord | null>(
    initialDonation
  );
  const [capsule, setCapsule] = useState<PublicCapsuleState | null>(
    initialCapsule
  );
  const [archiveOpen, setArchiveOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<AudioPlayerHandle | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const sessionIdRef = useRef<string>("");
  const visitorIdRef = useRef<string>("");
  const ignoreTrackingRef = useRef<boolean>(false);
  const activeSecondsRef = useRef<number>(0);
  const visibleSinceRef = useRef<number | null>(null);

  const reportVisit = (
    step?: string,
    useBeacon = false,
    type: "page_open" | "visit_ping" = "visit_ping"
  ) => {
    if (!sessionIdRef.current || ignoreTrackingRef.current) return;
    const now = Date.now();
    if (visibleSinceRef.current !== null && !document.hidden) {
      activeSecondsRef.current += Math.max(
        0,
        (now - visibleSinceRef.current) / 1000
      );
      visibleSinceRef.current = now;
    }

    const payload = JSON.stringify({
      type,
      detail: "Petek 25.12 TV sayfasını açtı",
      sessionId: sessionIdRef.current,
      visitorId: visitorIdRef.current || undefined,
      durationSeconds: Math.round(activeSecondsRef.current),
      step,
    });

    if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/track",
        new Blob([payload], { type: "application/json" })
      );
      return;
    }

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  };

  useEffect(() => {
    try {
      ignoreTrackingRef.current =
        window.localStorage.getItem("petek_ignore_owner_visits") === "1";
      let vid = window.localStorage.getItem("petek_vid") || "";
      if (!vid) {
        vid =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID().slice(0, 12)
            : `u-${Date.now().toString(36)}`;
        window.localStorage.setItem("petek_vid", vid);
      }
      visitorIdRef.current = vid;
    } catch {
      // Safari Private Mode may block localStorage; server-side IP grouping still works
    }

    sessionIdRef.current =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().slice(0, 12)
        : `v-${Date.now().toString(36)}`;
    visibleSinceRef.current = document.hidden ? null : Date.now();

    reportVisit("Sayfayı açtı", false, "page_open");

    // Check if public/haber-2004.mp4 has been added
    fetch("/haber-2004.mp4", { method: "HEAD" })
      .then((res) => setHasVideoFile(res.ok))
      .catch(() => setHasVideoFile(false));

    const heartbeat = window.setInterval(() => {
      if (!document.hidden) {
        reportVisit();
      }
    }, 20000);

    const handleVisibility = () => {
      if (document.hidden) {
        if (videoRef.current) {
          videoRef.current.pause();
        }
        reportVisit(undefined, true);
        visibleSinceRef.current = null;
      } else {
        visibleSinceRef.current = Date.now();
      }
    };

    const handlePageHide = () => {
      reportVisit(undefined, true);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  const startNewsVideoSync = () => {
    const v = videoRef.current;
    if (!v || !hasVideoFile) return;
    setVideoEnded(false);
    v.muted = videoMuted;
    v.playbackRate = 0.88;
    try {
      v.currentTime = 0;
    } catch {
      // Ignore if metadata hasn't finished loading yet on slow mobile connection
    }
    const p = v.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        setVideoNeedsTap(false);
      }).catch(() => {
        setVideoNeedsTap(true);
      });
    }
  };

  const triggerStatic = (nextChannel: ChannelId) => {
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    setSwitching(true);
    playChannelSwitchSound(240);
    setChannel(nextChannel);
    setVideoEnded(false);

    const chMeta = CHANNELS.find((c) => c.id === nextChannel);
    if (chMeta) {
      reportVisit(`CH ${chMeta.code} ${chMeta.shortLabel}`);
    }

    // Trigger media playback SYNCHRONOUSLY inside tap handler for iOS Safari
    if (nextChannel === 1) {
      audioRef.current?.pauseIfPlaying();
      startNewsVideoSync();
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
      }
      if (nextChannel === 2) {
        audioRef.current?.startIfPaused();
      }
    }

    switchTimerRef.current = window.setTimeout(() => {
      setSwitching(false);
    }, 260);
  };

  const handlePowerToggle = () => {
    if (!poweredOn) {
      setPoweredOn(true);
      playTvPowerOnSound();
      triggerStatic(1);
    } else {
      playChannelSwitchSound(120);
      if (videoRef.current) videoRef.current.pause();
      audioRef.current?.pauseIfPlaying();
      setPoweredOn(false);
    }
  };

  const handleChannelClick = (id: ChannelId) => {
    if (!poweredOn) {
      setPoweredOn(true);
      playTvPowerOnSound();
      triggerStatic(id);
      return;
    }
    if (id === channel) return;
    triggerStatic(id);
  };

  const handleKnobTurn = () => {
    const next = ((channel % 4) + 1) as ChannelId;
    handleChannelClick(next);
  };

  const handleReplayVideo = () => {
    startNewsVideoSync();
  };

  const knobRotation = (channel - 1) * 42 - 63;

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[radial-gradient(ellipse_at_top,#fdf8f2_0%,#f5ece1_68%,#ede0d2_100%)] text-[#2e2026]">
      {/* Live gently swaying sakura branches behind TV */}
      <SakuraBranches />

      <SakuraCanvas />

      {/* Top-right keepsake controls: in-flow on mobile so they never overlap scrolled text, fixed on desktop */}
      <div className="relative z-40 flex w-full justify-end gap-2 px-4 pt-4 sm:fixed sm:right-4 sm:top-4 sm:w-auto sm:p-0">
        <button
          type="button"
          onClick={() => {
            setArchiveOpen(true);
            reportVisit("2004 Gazetesi");
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd0c2] bg-[#fffdfb]/90 px-3.5 py-1.5 text-xs text-[#6c545d] shadow-xs backdrop-blur-sm transition-colors hover:border-[#b85d76] hover:text-[#2e2026]"
        >
          <History className="h-3.5 w-3.5 text-[#b85d76]" />
          <span>2004 Gazetesi</span>
        </button>
        <AudioPlayer ref={audioRef} />
      </div>

      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-56px)] max-w-5xl flex-col items-center justify-center px-3 pb-12 pt-4 sm:min-h-dvh sm:px-6 sm:py-20">
        {/* Subtle broadcast title above TV */}
        <div className="mb-4 text-center sm:mb-6">
          <p className="text-[11px] tracking-[0.2em] text-[#8d7468] uppercase sm:text-xs">
            25 Aralık 2026 · Özel Yayın
          </p>
          <h1
            className="mt-1 font-serif font-medium italic leading-tight text-[#2e2026]"
            style={{ fontSize: "clamp(2.1rem, 5vw, 3.5rem)" }}
          >
            {BIRTHDAY_CONFIG.recipientHonorific}&apos;a
          </h1>
        </div>

        {/* Retro 2004 Cream Mini Television Chassis */}
        <section
          aria-label="Nostaljik 25.12 Televizyonu"
          className="w-full max-w-[920px] rounded-[26px] border-2 border-[#d8c4ae] bg-gradient-to-b from-[#f5ebde] via-[#ecdecb] to-[#dfccb5] p-3 shadow-[0_36px_80px_-28px_rgba(88,58,42,0.42),inset_0_2px_0_rgba(255,255,255,0.75)] sm:rounded-[30px] sm:p-6"
        >
          {/* Mobile / Tablet compact top channel strip (always reachable above tall channels) */}
          <div
            role="tablist"
            aria-label="Mobil TV Kanalları"
            className="mb-3 grid grid-cols-4 gap-1.5 lg:hidden"
          >
            {CHANNELS.map((ch) => {
              const active = poweredOn && channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleChannelClick(ch.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                    active
                      ? "border-[#b85d76] bg-[#b85d76] text-[#fffdfb] shadow-xs"
                      : "border-[#d4bfa9] bg-[#f8f1e8]/95 text-[#55423d] hover:border-[#b85d76]/60"
                  }`}
                >
                  <span
                    className={`tabular-nums text-[10px] leading-none ${
                      active ? "text-[#fde2ea]" : "text-[#9c8276]"
                    }`}
                  >
                    {ch.code}
                  </span>
                  <span className="mt-1 whitespace-nowrap text-[10.5px] font-medium leading-none tracking-tight sm:text-xs">
                    {ch.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_200px] lg:items-stretch lg:gap-5">
            {/* Recessed CRT Screen Bezel */}
            <div
              className={`relative overflow-hidden rounded-[22px] border-[5px] border-[#42383a] shadow-[inset_0_6px_18px_rgba(0,0,0,0.75)] ${
                !poweredOn || channel === 1
                  ? "bg-[#1a1618]"
                  : channel === 2
                    ? "bg-[#fffdfb]"
                    : "bg-[#fdf9f6]"
              }`}
            >
              {/* Screen interior */}
              <div
                className={`relative w-full transition-[min-height] duration-300 ${
                  !poweredOn || channel === 1
                    ? "aspect-video min-h-[260px] sm:min-h-[380px]"
                    : "flex min-h-[260px] flex-col sm:min-h-[420px]"
                }`}
              >
                {/* Static snow flash between channels */}
                {switching && (
                  <div
                    aria-hidden="true"
                    className="tv-static-snow absolute inset-0 z-30 flex items-center justify-center"
                  >
                    <span className="rounded bg-black/65 px-3 py-1 font-mono text-xs tracking-widest text-[#e8f5e9]">
                      CH 0{channel}
                    </span>
                  </div>
                )}

                {/* Standby screen */}
                {!poweredOn && (
                  <div className="crt-vignette relative z-20 flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#2d2529_0%,#181417_80%)] px-6 py-10 text-center text-[#f5ede4]">
                    <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-60" />
                    <p className="relative text-xs tracking-[0.24em] text-[#d9b89c] uppercase">
                      PTK TV · 25.12.2004 — 2026
                    </p>
                    <h2 className="relative mt-3 font-serif text-3xl italic text-[#fff9f2] sm:text-4xl">
                      Sana özel bir yayın var
                    </h2>
                    <p className="relative mt-2 max-w-sm text-sm text-[#cfc2ba]">
                      Televizyonu açtığında 25 Aralık 2004 bülteni başlayacak.
                    </p>
                    <button
                      type="button"
                      onClick={handlePowerToggle}
                      className="relative mt-7 inline-flex items-center gap-2.5 rounded-full bg-[#b85d76] px-6 py-3 text-sm font-medium text-[#fffdfb] shadow-[0_0_28px_rgba(184,93,118,0.55)] transition-transform duration-200 hover:scale-105"
                    >
                      <Power className="h-4 w-4" />
                      <span>Yayını Aç</span>
                    </button>
                  </div>
                )}

                {/* CH 01: Always kept out of display:none so iOS Safari allows synchronous play() on first tap */}
                <div
                  aria-hidden={!(poweredOn && channel === 1)}
                  className={
                    poweredOn && channel === 1
                      ? "relative z-10 h-full w-full overflow-hidden bg-[#121015]"
                      : "pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden opacity-0"
                  }
                >
                  {hasVideoFile ? (
                    <video
                      ref={videoRef}
                      src="/haber-2004.mp4"
                      preload="auto"
                      playsInline
                      disablePictureInPicture
                      muted={videoMuted}
                      onLoadedMetadata={(e) => {
                        e.currentTarget.playbackRate = 0.88;
                      }}
                      onPlay={(e) => {
                        e.currentTarget.playbackRate = 0.88;
                        setVideoNeedsTap(false);
                      }}
                      onEnded={() => {
                        setVideoEnded(true);
                        reportVisit("Haberi bitirdi");
                      }}
                      onError={() => setHasVideoFile(false)}
                      className="crt-flicker h-full w-full object-cover contrast-[1.12] saturate-[0.82] sepia-[0.16] brightness-[0.95]"
                    />
                  ) : (
                    /* Nostalgic 2004 broadcast preview slate until public/haber-2004.mp4 is dropped in */
                    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_30%_30%,#273252_0%,#151a2e_68%,#0d101c_100%)] px-4 pb-12 pt-12 text-center text-[#f7f0e8]">
                      <div className="relative mx-auto flex max-w-md flex-col items-center gap-2">
                        <div className="overflow-hidden rounded-lg border-2 border-[#e5c8a0]/60 bg-white/95 p-1 shadow-xl">
                          <Image
                            src="/archive-2025.jpg"
                            alt="25 Aralık 2004 Ana Haber Önizleme"
                            width={200}
                            height={140}
                            className="h-auto w-[125px] rounded sm:w-[175px]"
                          />
                        </div>
                        <p className="font-serif text-base italic text-[#ffe8cc] sm:text-xl">
                          &ldquo;Dünyanın en güzel kızı bugün doğdu...&rdquo;
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Top-right authentic 2004 TRT 1 broadcast logo */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-3 z-10 select-none opacity-85"
                  >
                    <Image
                      src="/trt1-2004.png"
                      alt=""
                      width={96}
                      height={44}
                      className="h-auto w-[56px] saturate-[0.88] brightness-[0.96] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] sm:w-[68px]"
                    />
                  </div>

                  {/* Fallback tap-to-play button if iOS Low Power Mode ever pauses autoplay */}
                  {hasVideoFile && videoNeedsTap && !videoEnded && !switching && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
                      <button
                        type="button"
                        onClick={startNewsVideoSync}
                        className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-5 py-2.5 text-xs font-medium text-white shadow-lg transition-transform hover:scale-105"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>Haberi Başlat</span>
                      </button>
                    </div>
                  )}

                  {/* Replay / next overlay when video finishes */}
                  {hasVideoFile && videoEnded && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/55 p-4 backdrop-blur-[2px]">
                      <p className="font-serif text-2xl italic text-[#fff8f0]">
                        İyi ki doğdun, Petek.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleReplayVideo}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/25"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Tekrar izle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChannelClick(2)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#b85d76] px-5 py-2 text-xs font-medium text-white hover:opacity-95"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Kanal 2: Mektubun</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Authentic 2004 Slim Lower-Third News Bar with Compact Date & Time */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-7 items-center overflow-hidden border-t border-white/15 bg-[#111726]/88 text-[11px] shadow-[0_-4px_12px_rgba(0,0,0,0.45)]">
                    <span className="flex h-full shrink-0 items-center gap-1 border-r border-white/15 bg-[#1b294d]/95 px-2 font-sans text-[10px] font-semibold tracking-tight text-[#f5efe6] tabular-nums">
                      <span>25.12.04</span>
                      <span className="text-white/45">·</span>
                      <span>20:00</span>
                    </span>
                    <div className="relative min-w-0 flex-1 overflow-hidden">
                      <div className="tv-ticker-track whitespace-nowrap font-medium tracking-wide text-[#f0eae2]">
                        <span className="pr-8">{TICKER_TEXT}</span>
                        <span className="pr-8">{TICKER_TEXT}</span>
                      </div>
                    </div>
                  </div>

                  {/* Authentic CRT effects: scanlines + RGB grille, analog grain, rolling refresh bar, curved glass sheen */}
                  <div className="crt-grain pointer-events-none absolute inset-0 z-10" />
                  <div className="crt-roll-bar pointer-events-none absolute inset-x-0 top-0 z-10 h-20" />
                  <div className="crt-scanlines crt-vignette crt-glass-sheen pointer-events-none absolute inset-0 z-10" />
                </div>

                {/* CH 02: Mektup */}
                {poweredOn && channel === 2 && (
                  <div className="relative z-10 flex w-full flex-1 flex-col">
                    <LetterChannel onNext={() => handleChannelClick(3)} />
                  </div>
                )}

                {/* CH 03: Ufak Bir İz */}
                {poweredOn && channel === 3 && (
                  <div className="relative z-10 flex w-full flex-1 flex-col">
                    <GiftChannel
                      donation={donation}
                      onChosen={(d) => setDonation(d)}
                      onNext={() => handleChannelClick(4)}
                    />
                  </div>
                )}

                {/* CH 04: 2027 Zaman Kapsülü */}
                {poweredOn && channel === 4 && (
                  <div className="stage-in relative z-10 flex w-full flex-1 flex-col bg-[#fdf9f6] p-4 sm:p-8">
                    <div className="mb-3.5 flex items-center justify-between border-b border-[#eedee2] pb-2.5 sm:mb-4 sm:pb-3">
                      <span className="text-xs font-medium tracking-wider text-[#b85d76] uppercase">
                        CH 04 · 2027 Notu
                      </span>
                      <span className="text-xs text-[#876d76]">
                        Seneye bugün açılacak
                      </span>
                    </div>
                    <TimeCapsuleSection
                      capsule={capsule}
                      onSealed={(c) => setCapsule(c)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Mobile / Tablet sleek single-row TV chin */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#d6c2ab] bg-[#e9d9c5]/90 px-3.5 py-2.5 shadow-[inset_0_1px_4px_rgba(120,85,60,0.1)] lg:hidden">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    poweredOn
                      ? "bg-[#5da87a] shadow-[0_0_8px_#5da87a]"
                      : "bg-[#c96268] shadow-[0_0_6px_rgba(201,98,104,0.6)]"
                  }`}
                />
                <span className="font-serif text-sm font-semibold tracking-wider text-[#4d3c36]">
                  25.12 TV
                </span>
              </div>

              <div className="flex items-center gap-2">
                {poweredOn && channel === 1 && hasVideoFile && (
                  <button
                    type="button"
                    onClick={() => setVideoMuted((m) => !m)}
                    aria-label={videoMuted ? "Sesi aç" : "Sesi kapat"}
                    className="inline-flex items-center justify-center rounded-lg border border-[#c9b29c] bg-[#f6eee4] p-1.5 text-[#55423d]"
                  >
                    {videoMuted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#b85d76]" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePowerToggle}
                  aria-label={poweredOn ? "Televizyonu kapat" : "Televizyonu aç"}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    poweredOn
                      ? "border-[#c9b29c] bg-[#f6eee4] text-[#55423d]"
                      : "border-[#b85d76] bg-[#b85d76] text-white"
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{poweredOn ? "Kapat" : "Aç"}</span>
                </button>
              </div>
            </div>

            {/* Desktop Physical Retro TV Control Deck */}
            <aside className="hidden flex-col justify-between gap-5 rounded-[20px] border border-[#d6c2ab] bg-[#e9d9c5]/90 p-4 shadow-[inset_0_2px_6px_rgba(120,85,60,0.12)] lg:flex">
              {/* Top brand + LED + Rotary Dial */}
              <div className="flex items-center justify-between lg:flex-col lg:items-center lg:gap-4">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 rounded-full transition-colors ${
                      poweredOn
                        ? "bg-[#5da87a] shadow-[0_0_8px_#5da87a]"
                        : "bg-[#c96268] shadow-[0_0_6px_rgba(201,98,104,0.6)]"
                    }`}
                  />
                  <span className="font-serif text-base font-semibold tracking-wider text-[#4d3c36]">
                    25.12 TV
                  </span>
                </div>

                {/* Tactile Rotary Channel Knob */}
                <button
                  type="button"
                  onClick={handleKnobTurn}
                  aria-label="Sonraki kanala çevir"
                  title="Kanalı çevir"
                  className="group relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#bfa892] bg-gradient-to-br from-[#f8f0e6] to-[#d6c0a8] shadow-[0_6px_14px_-4px_rgba(88,58,42,0.4),inset_0_1px_2px_rgba(255,255,255,0.8)] transition-transform active:scale-95"
                >
                  <span
                    className="flex h-11 w-11 items-start justify-center rounded-full border border-[#c8b29b] bg-[#efe3d4] pt-1.5 transition-transform duration-300 ease-out"
                    style={{ transform: `rotate(${knobRotation}deg)` }}
                  >
                    <span className="h-3 w-1 rounded-full bg-[#b85d76]" />
                  </span>
                </button>
              </div>

              {/* 4 Channel Push-Buttons */}
              <div
                role="tablist"
                aria-label="TV Kanalları"
                className="grid grid-cols-2 gap-2 lg:grid-cols-1"
              >
                {CHANNELS.map((ch) => {
                  const active = poweredOn && channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleChannelClick(ch.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? "border-[#b85d76] bg-[#b85d76] text-[#fffdfb] shadow-sm"
                          : "border-[#d4bfa9] bg-[#f8f1e8] text-[#55423d] hover:border-[#b85d76]/60 hover:bg-[#fffaf4]"
                      }`}
                    >
                      <span>{ch.label}</span>
                      <span
                        className={`tabular-nums text-[11px] ${
                          active ? "text-[#fde2ea]" : "text-[#9c8276]"
                        }`}
                      >
                        {ch.code}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Speaker Grille + Power / Video Mute */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handlePowerToggle}
                    aria-label={poweredOn ? "Televizyonu kapat" : "Televizyonu aç"}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      poweredOn
                        ? "border-[#c9b29c] bg-[#f6eee4] text-[#55423d] hover:border-[#b85d76]"
                        : "border-[#b85d76] bg-[#b85d76] text-white"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{poweredOn ? "Kapat" : "Aç"}</span>
                  </button>

                  {poweredOn && channel === 1 && hasVideoFile && (
                    <button
                      type="button"
                      onClick={() => setVideoMuted((m) => !m)}
                      aria-label={videoMuted ? "Sesi aç" : "Sesi kapat"}
                      className="inline-flex items-center justify-center rounded-lg border border-[#c9b29c] bg-[#f6eee4] p-1.5 text-[#55423d] hover:border-[#b85d76]"
                    >
                      {videoMuted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[#b85d76]" />
                      )}
                    </button>
                  )}
                </div>

                {/* Classic vintage speaker slots */}
                <div aria-hidden="true" className="hidden space-y-1.5 px-1 lg:block">
                  <div className="h-1 rounded-full bg-[#bfa892]/60" />
                  <div className="h-1 rounded-full bg-[#bfa892]/60" />
                  <div className="h-1 rounded-full bg-[#bfa892]/60" />
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Subtle hint below TV */}
        <p className="mt-5 text-center text-xs text-[#8d7468]">
          Kanallar arasında geçmek için düğmeleri veya çevirmeli tuşu
          kullanabilirsin.
        </p>
      </main>

      <Archive2025Modal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
      />
    </div>
  );
}

/* ---------------- CH 02: Typewriter Letter ---------------- */
function LetterChannel({ onNext }: { onNext: () => void }) {
  const paragraphs = BIRTHDAY_CONFIG.letterParagraphs;
  const total = useMemo(
    () => paragraphs.reduce((n, p) => n + p.length, 0),
    [paragraphs]
  );
  const [typed, setTyped] = useState(0);
  const done = typed >= total;

  useEffect(() => {
    const id = window.setInterval(() => {
      setTyped((t) => {
        if (t >= total) {
          window.clearInterval(id);
          return t;
        }
        return t + 1;
      });
    }, 28);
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
    <div
      onClick={() => setTyped(total)}
      className="stage-in relative flex w-full flex-1 cursor-default flex-col justify-between bg-[#fffdfb] p-4 text-left sm:p-9"
    >
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e2e6] pb-2.5 sm:mb-5 sm:pb-3">
          <span className="text-xs font-medium tracking-wider text-[#b85d76] uppercase">
            CH 02 · Özel Mektup
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#b85d76]">
              <Music className="h-3 w-3" />
              <span>Müzik eşliğinde</span>
            </span>
            {!done && (
              <span className="hidden text-[11px] text-[#9b848c] sm:inline">
                Hızlandırmak için dokun
              </span>
            )}
          </div>
        </div>

        <h2 className="font-serif text-2xl text-[#b85d76] sm:text-3xl">
          Sevgili {BIRTHDAY_CONFIG.recipientHonorific},
        </h2>

        <div className="mt-3.5 space-y-3 font-serif text-[16.5px] leading-relaxed text-[#3d2d34] sm:mt-4 sm:space-y-3.5 sm:text-xl">
          {paragraphs.map((p, i) => {
            const shown = Math.max(0, Math.min(p.length, typed - starts[i]));
            if (shown === 0) return null;
            const isTypingHere = !done && shown < p.length;
            return (
              <p key={i}>
                {p.slice(0, shown)}
                {isTypingHere && (
                  <span className="caret ml-0.5 text-[#b85d76]">|</span>
                )}
              </p>
            );
          })}
        </div>
      </div>

      {done && (
        <div className="stage-in mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#f0e2e6] pt-4 sm:mt-6">
          <span className="font-serif text-2xl italic text-[#b85d76]">
            {BIRTHDAY_CONFIG.senderName}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-5 py-2 text-xs font-medium text-[#fffdfb] hover:opacity-95"
          >
            <span>Kanal 3: Ufak Bir İz</span>
          </button>
        </div>
      )}
    </div>
  );
}

const CAUSE_VISUALS: Record<
  string,
  { bg: string; icon: "tree" | "heart" | "book" | "paw" }
> = {
  "tema-fidan": { bg: "#ebf5ef", icon: "tree" },
  "losev-umut": { bg: "#fdf0f4", icon: "heart" },
  "egitim-isigi": { bg: "#eef3fa", icon: "book" },
  "patili-dostlar": { bg: "#fbf1ee", icon: "paw" },
};

function CauseIcon({
  kind,
  color,
}: {
  kind: "tree" | "heart" | "book" | "paw";
  color: string;
}) {
  const cls = "h-4 w-4 sm:h-5 sm:w-5";
  if (kind === "tree") return <TreePine className={cls} style={{ color }} />;
  if (kind === "book") return <BookOpen className={cls} style={{ color }} />;
  if (kind === "paw") return <PawPrint className={cls} style={{ color }} />;
  return <Sparkles className={cls} style={{ color }} />;
}

/* ---------------- CH 03: Donation Gift ---------------- */
function GiftChannel({
  donation,
  onChosen,
  onNext,
}: {
  donation: DonationRecord | null;
  onChosen: (d: DonationRecord) => void;
  onNext: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [noteFromHer, setNoteFromHer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/choose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ causeId: selectedId, noteFromHer }),
      });
      const json = (await res.json()) as {
        donation?: DonationRecord;
        error?: string;
      };
      if (!res.ok || !json.donation) {
        setError(json.error || "Bir sorun oluştu, tekrar dener misin?");
        return;
      }
      setEditing(false);
      onChosen(json.donation);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#f6c4d2", "#e89ab0", "#fce6ec", "#d9b47c"],
        });
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCause = useMemo(
    () => DONATION_CAUSES.find((c) => c.id === selectedId) ?? null,
    [selectedId]
  );

  if (donation && !editing) {
    const fulfilled = donation.status === "fulfilled";
    return (
      <div className="stage-in flex w-full flex-1 flex-col justify-between bg-[#fdf9f6] p-4 sm:p-8">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eedee2] pb-3">
            <span className="text-xs font-medium tracking-wider text-[#b85d76] uppercase">
              CH 03 · Ufak Bir İz
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6c545d]">
              {fulfilled ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#487a60]" />
                  <span className="text-[#487a60]">Tamamlandı</span>
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-[#b85d76]" />
                  <span>Seçimin iletildi</span>
                </>
              )}
            </span>
          </div>

          <div className="relative mt-6 rounded-2xl border border-[#e6cfd6] bg-[#fffdfb] p-6 text-center shadow-xs space-y-4">
            <span className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 border-l border-t border-[#e3b9c5]" />
            <span className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 border-r border-t border-[#e3b9c5]" />
            <span className="pointer-events-none absolute bottom-3.5 left-3.5 h-4 w-4 border-b border-l border-[#e3b9c5]" />
            <span className="pointer-events-none absolute bottom-3.5 right-3.5 h-4 w-4 border-b border-r border-[#e3b9c5]" />

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf2f5] text-[#b85d76]">
              {fulfilled ? (
                <CheckCircle2 className="h-6 w-6 text-[#487a60]" />
              ) : (
                <Heart className="h-5 w-5 fill-[#b85d76]" />
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-wide text-[#b85d76]">
                {donation.organization}
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[#2e2026] sm:text-3xl">
                {donation.causeTitle}
              </h3>
            </div>

            <p className="mx-auto max-w-md text-sm leading-relaxed text-[#6c545d]">
              {fulfilled
                ? "Senin adına tamamlandı. Kurumun hatıra belgesi aşağıda."
                : "Seçimin bana ulaştı. En kısa sürede senin adına tamamlayıp hatırasını buraya bırakacağım."}
            </p>

            {/* Clean two-step real status indicator */}
            <div className="mx-auto flex max-w-sm items-center justify-center gap-3 pt-1 text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-[#487a60]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Seçimin ulaştı</span>
              </span>
              <span className="h-px w-6 bg-[#e5cfd5]" />
              <span
                className={`inline-flex items-center gap-1 ${
                  fulfilled
                    ? "font-medium text-[#487a60]"
                    : "text-[#8d747d]"
                }`}
              >
                {fulfilled ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                <span>Hatırası eklenecek</span>
              </span>
            </div>

            {donation.noteFromHer && (
              <p className="mx-auto max-w-md border-t border-[#f2e4e8] pt-3 text-sm italic text-[#6c545d]">
                &ldquo;{donation.noteFromHer}&rdquo;
              </p>
            )}
          </div>

          {fulfilled && (donation.receiptNote || donation.receiptImageData) && (
            <div className="mt-4 space-y-3 rounded-2xl border border-[#ead9dd] bg-[#fffdfb] p-4">
              {donation.receiptNote && (
                <p className="text-sm text-[#2e2026]">{donation.receiptNote}</p>
              )}
              {donation.receiptImageData && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={donation.receiptImageData}
                  alt="Bağış belgesi"
                  className="max-h-72 w-full rounded-xl object-contain"
                />
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e2e6] pt-4">
          {!fulfilled ? (
            <button
              type="button"
              onClick={() => {
                setSelectedId(donation.causeId);
                setNoteFromHer(donation.noteFromHer || "");
                setEditing(true);
              }}
              className="text-xs text-[#8d747d] underline-offset-4 hover:text-[#b85d76] hover:underline"
            >
              Seçimi değiştir
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-full bg-[#b85d76] px-5 py-2 text-xs font-medium text-[#fffdfb] hover:opacity-95"
          >
            <span>Kanal 4: 2027 Notu</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stage-in flex w-full flex-1 flex-col justify-between space-y-3.5 bg-[#fdf9f6] p-4 sm:space-y-5 sm:p-7">
      <div className="border-b border-[#eedee2] pb-2.5 sm:pb-3">
        <span className="text-xs font-medium tracking-wider text-[#b85d76] uppercase">
          CH 03 · Ufak Bir İz
        </span>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#6c545d] sm:text-sm">
          Bir hediye kabul etmeyeceğini tahmin ettiğim için, yeni yaşın
          vesilesiyle senin adına ufak bir iyilik yapmak istedim. Hangisi içine
          sinerse seçebilirsin.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Bağış seçenekleri"
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5"
      >
        {DONATION_CAUSES.map((cause) => {
          const active = selectedId === cause.id;
          const visual = CAUSE_VISUALS[cause.id] || {
            bg: "#fdf0f4",
            icon: "heart" as const,
          };
          return (
            <button
              key={cause.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelectedId(cause.id)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-[transform,border-color,box-shadow,background-color] duration-200 sm:p-4 ${
                active
                  ? "-translate-y-0.5 border-[#b85d76] bg-[#fff8fa] shadow-[0_12px_26px_-16px_rgba(184,93,118,0.55)]"
                  : "border-[#ead9dd] bg-[#fffdfb] hover:-translate-y-0.5 hover:border-[#d8b3bf] hover:shadow-xs"
              }`}
            >
              {/* Mobile compact tile header; Desktop horizontal layout */}
              <div className="flex items-start justify-between gap-2 sm:justify-start sm:gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10"
                  style={{ backgroundColor: visual.bg }}
                >
                  <CauseIcon kind={visual.icon} color={cause.accentColor} />
                </div>

                {/* Desktop org + title + check */}
                <div className="hidden min-w-0 flex-1 sm:block">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-semibold tracking-wide"
                      style={{ color: cause.accentColor }}
                    >
                      {cause.organization}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? "border-[#b85d76] bg-[#b85d76] text-white"
                          : "border-[#dcc5cc] bg-transparent"
                      }`}
                    >
                      {active && <Heart className="h-2.5 w-2.5 fill-current" />}
                    </span>
                  </div>
                  <span className="mt-0.5 block font-serif text-lg leading-snug text-[#2e2026]">
                    {cause.title}
                  </span>
                </div>

                {/* Mobile radio indicator */}
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors sm:hidden ${
                    active
                      ? "border-[#b85d76] bg-[#b85d76] text-white"
                      : "border-[#dcc5cc] bg-transparent"
                  }`}
                >
                  {active && <Heart className="h-2.5 w-2.5 fill-current" />}
                </span>
              </div>

              {/* Mobile org + title below icon */}
              <div className="mt-2.5 sm:hidden">
                <span
                  className="block text-[10px] font-semibold tracking-wide"
                  style={{ color: cause.accentColor }}
                >
                  {cause.organization}
                </span>
                <span className="mt-0.5 block font-serif text-[15px] leading-snug text-[#2e2026]">
                  {cause.title}
                </span>
              </div>

              {/* Desktop inline description */}
              <p className="mt-2.5 hidden border-t border-dashed border-[#efe0e4] pt-2.5 text-xs leading-relaxed text-[#6c545d] sm:block">
                {cause.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Mobile full-width description preview for the selected card */}
      {selectedCause && (
        <div className="rounded-xl border border-[#ebd7dd] bg-[#fffdfb] px-3.5 py-2.5 text-xs leading-relaxed text-[#5c454e] sm:hidden">
          <span
            className="font-semibold"
            style={{ color: selectedCause.accentColor }}
          >
            {selectedCause.organization}:{" "}
          </span>
          <span>{selectedCause.description}</span>
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
        <input
          type="text"
          maxLength={240}
          value={noteFromHer}
          onChange={(e) => setNoteFromHer(e.target.value)}
          placeholder="İstersen ufak bir not bırakabilirsin..."
          className="flex-1 rounded-xl border border-[#e5cfd5] bg-[#fffdfb] px-3.5 py-2.5 text-base text-[#2e2026] placeholder:text-[#a28b93] focus:border-[#b85d76] focus:outline-none sm:text-xs"
        />
        <button
          type="button"
          disabled={submitting || !selectedId}
          onClick={confirm}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#b85d76] px-5 py-2.5 text-xs font-medium text-[#fffdfb] transition-opacity hover:opacity-95 disabled:opacity-45"
        >
          {submitting ? "Kaydediliyor..." : "Bunu seçtim"}
        </button>
      </div>

      {error && <p className="text-xs text-[#b84a5e]">{error}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="text-xs text-[#8d747d] underline-offset-4 hover:text-[#b85d76] hover:underline"
        >
          İstersen seçmeden geç
        </button>
      </div>
    </div>
  );
}
