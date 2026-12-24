"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { Volume2, VolumeX } from "lucide-react";

export interface AudioPlayerHandle {
  startIfPaused: () => void;
  pauseIfPlaying: () => void;
}

/**
 * Plays `/music.mp3` if present, otherwise a gentle Web Audio sakura music-box
 * pad. Keeps AudioContext creation/resume strictly synchronous inside user tap
 * handlers so iOS Safari never blocks playback.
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
    if (audioRef.current) {
      audioRef.current.volume = 0.85;
    }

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

    stopSynth();
    const ctx = new AudioCtx();
    ctxRef.current = ctx;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }

    const chords = [
      [523.25, 659.25, 783.99, 987.77], // Cmaj7
      [440.0, 523.25, 659.25, 783.99], // Am7
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [392.0, 493.88, 587.33, 783.99], // G6
    ];
    let step = 0;

    const playArpeggio = () => {
      if (!ctxRef.current) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => undefined);
      }
      const base = ctx.currentTime + 0.02;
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

  const startPlaybackSync = () => {
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      setPlaying(true);
      return;
    }
    if (playing) return;
    if (audio) {
      audio.volume = 0.85;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          startMusicBoxSynth();
          setPlaying(true);
        });
      return;
    }
    startMusicBoxSynth();
    setPlaying(true);
  };

  const pauseAllSync = () => {
    audioRef.current?.pause();
    stopSynth();
    setPlaying(false);
  };

  const toggleAudio = () => {
    if (playing || (audioRef.current && !audioRef.current.paused)) {
      pauseAllSync();
      return;
    }
    startPlaybackSync();
  };

  useImperativeHandle(ref, () => ({
    startIfPaused: () => {
      if (!playing && (!audioRef.current || audioRef.current.paused)) {
        startPlaybackSync();
      }
    },
    pauseIfPlaying: () => {
      pauseAllSync();
    },
  }));

  return (
    <div className="flex items-center">
      <audio
        ref={audioRef}
        src="/music.mp3?v=2"
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => {
          if (!ctxRef.current) setPlaying(false);
        }}
      />
      <button
        type="button"
        onClick={toggleAudio}
        aria-label={playing ? "Müziği durdur" : "Müziği başlat"}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#e5cfd5] bg-[#fffdfb]/90 px-3.5 py-1.5 text-xs text-[#2e2026] shadow-xs transition-colors hover:border-[#b85d76] hover:text-[#b85d76]"
      >
        {playing ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[#b85d76]" />
            <span>Müzik açık</span>
          </>
        ) : (
          <>
            <VolumeX className="h-3.5 w-3.5 text-[#8a7079]" />
            <span>Müzik</span>
          </>
        )}
      </button>
    </div>
  );
});
