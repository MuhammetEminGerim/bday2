"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { Volume2, VolumeX } from "lucide-react";

export interface AudioPlayerHandle {
  startIfPaused: () => void;
  pauseIfPlaying: () => void;
}

/**
 * Plays `/music.mp3` if placed in `public/music.mp3`, and falls back to a
 * gentle Web Audio sakura music-box / warm pad so audio never fails.
 */
export const AudioPlayer = forwardRef<AudioPlayerHandle>(function AudioPlayer(
  _,
  ref
) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const pauseAll = () => {
      audioRef.current?.pause();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => undefined);
        ctxRef.current = null;
      }
      setPlaying(false);
    };

    const handleVisibility = () => {
      if (document.hidden) pauseAll();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", pauseAll);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", pauseAll);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const stopSynth = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => undefined);
      ctxRef.current = null;
    }
  };

  const startMusicBoxSynth = () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    // Gentle pentatonic sakura-inspired arpeggio chords
    const chords = [
      [523.25, 659.25, 783.99, 987.77], // Cmaj7
      [440.0, 523.25, 659.25, 783.99], // Am7
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [392.0, 493.88, 587.33, 783.99], // G6
    ];
    let step = 0;

    const playArpeggio = () => {
      if (!ctxRef.current) return;
      const base = ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq, idx) => {
        const t0 = base + idx * 0.42;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0);

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.022, t0 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 2.7);
      });
    };

    playArpeggio();
    timerRef.current = window.setInterval(playArpeggio, 3400);
  };

  const startPlayback = async () => {
    if (playing) return;
    try {
      const check = await fetch("/music.mp3", { method: "HEAD" });
      if (check.ok && audioRef.current) {
        await audioRef.current.play();
        setPlaying(true);
        return;
      }
    } catch {
      // Fallback to gentle music-box synth
    }
    startMusicBoxSynth();
    setPlaying(true);
  };

  const toggleAudio = async () => {
    if (playing) {
      audioRef.current?.pause();
      stopSynth();
      setPlaying(false);
      return;
    }
    await startPlayback();
  };

  useImperativeHandle(ref, () => ({
    startIfPaused: () => {
      if (!playing) {
        void startPlayback();
      }
    },
    pauseIfPlaying: () => {
      if (playing) {
        audioRef.current?.pause();
        stopSynth();
        setPlaying(false);
      }
    },
  }));

  return (
    <div className="flex items-center">
      <audio ref={audioRef} src="/music.mp3" loop preload="none" />
      <button
        type="button"
        onClick={toggleAudio}
        aria-label={playing ? "Müziği durdur" : "Müziği başlat"}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[#273d66]/45 px-3.5 py-1.5 text-xs text-white shadow-sm backdrop-blur-md transition-colors hover:border-white/55 hover:bg-[#273d66]/65"
      >
        {playing ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[#ffd5dc]" />
            <span>Müzik açık</span>
          </>
        ) : (
          <>
            <VolumeX className="h-3.5 w-3.5 text-white/75" />
            <span>Müzik</span>
          </>
        )}
      </button>
    </div>
  );
});
