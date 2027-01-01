"use client";

// Ferðaæfing: innbyggður interval-teljari svo ekki þurfi annað app.
// Tímalínan kemur úr src/lib/home/timeline.ts. Tíminn er reiknaður út frá
// klukkunni (ekki talningu), svo hann skekkist ekki þótt síminn hægi á síðunni.

import { useEffect, useRef, useState } from "react";
import { totalSeconds, type Segment } from "@/lib/home/timeline";
import { ExerciseClip } from "./exercise-clip";

type Props = {
  segments: Segment[];
  /** videoId → slóð myndbands (úr æfingunni). */
  videos?: Record<string, string>;
  onClose: () => void;
  onFinish: () => void;
};

/**
 * Þögul WAV-lykkja. Á iPhone þaggar hljóðrofinn Web Audio, en ekki miðla
 * (<audio>). Meðan þessi lykkja spilar er hljóðið í flokki miðla og pípin
 * heyrast þótt síminn sé á hljóðlausu.
 */
function silentWavUrl(): string {
  const rate = 8000;
  const samples = rate / 2;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const str = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  str(36, "data");
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const TONE: Record<Segment["kind"], string> = {
  warmup: "bg-muted",
  work: "bg-accent/25",
  cap: "bg-accent/25",
  rest: "bg-sky-500/15",
  block_rest: "bg-sky-500/15",
};

const LABEL: Record<Segment["kind"], string> = {
  warmup: "Upphitun",
  work: "Vinna",
  cap: "Tímarammi",
  rest: "Hvíld",
  block_rest: "Hvíld",
};

const CLIPS_KEY = "ferd-timer-clips";

export function IntervalTimer({ segments, videos = {}, onClose, onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(segments[0]?.seconds * 1000 || 0);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState(true);
  /** Niðurtalning 3-2-1 áður en klukkan fer af stað (eða heldur áfram). */
  const [lead, setLead] = useState<number | null>(null);
  /** Lína sem notandinn valdi til að sjá myndband af (í þessum hluta). */
  const [pick, setPick] = useState<{ seg: number; row: number } | null>(null);
  // Teljarinn opnast aðeins eftir smell (aldrei í server-render), svo localStorage er til.
  const [showClips, setShowClips] = useState(
    () => typeof window === "undefined" || localStorage.getItem(CLIPS_KEY) !== "0",
  );
  function toggleClips() {
    const on = !showClips;
    localStorage.setItem(CLIPS_KEY, on ? "1" : "0");
    setShowClips(on);
  }

  const indexRef = useRef(0);
  const endRef = useRef(0);
  const leftRef = useRef(left);
  const beepRef = useRef("");
  const soundRef = useRef(true);
  const audioRef = useRef<AudioContext | null>(null);
  const lockRef = useRef<WakeLockSentinel | null>(null);
  const keepAliveRef = useRef<HTMLAudioElement | null>(null);
  const leadTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const total = totalSeconds(segments) * 1000;
  const doneBefore = segments.slice(0, index).reduce((n, s) => n + s.seconds * 1000, 0);
  const seg = segments[index];
  const elapsed = doneBefore + (seg ? seg.seconds * 1000 - left : 0);

  // ------------------------------------------------------------ hljóð, titringur, skjár
  function tone(freq: number, dur: number) {
    const ctx = audioRef.current;
    if (!ctx || !soundRef.current) return;
    if (ctx.state !== "running") void ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = freq;
    const t = ctx.currentTime + 0.02;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.01);
    g.gain.setValueAtTime(0.9, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Stutt píp í niðurtalningu (3, 2, 1). */
  const tick = () => {
    tone(784, 0.15);
    if (soundRef.current) navigator.vibrate?.(60);
  };

  function cue(s: Segment | undefined) {
    if (!s) return;
    const work = s.kind === "work" || s.kind === "cap";
    tone(work ? 1175 : 587, work ? 0.6 : 0.5);
    if (soundRef.current) navigator.vibrate?.(work ? [180, 80, 180] : 250);
  }

  /** Verður að gerast í smelli (iOS/Chrome leyfa ekki hljóð annars). */
  function unlockAudio() {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    try {
      if (nav.audioSession) nav.audioSession.type = "playback";
    } catch {
      /* eldri vafrar */
    }
    if (!audioRef.current) {
      const AC =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) audioRef.current = new AC();
    }
    const ctx = audioRef.current;
    if (ctx) {
      void ctx.resume();
      // Þögult hljóð strax í smellinum opnar fyrir hljóð á iOS.
      const b = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
    }
    if (!keepAliveRef.current) {
      const a = new Audio(silentWavUrl());
      a.loop = true;
      a.setAttribute("playsinline", "");
      keepAliveRef.current = a;
    }
    void keepAliveRef.current.play().catch(() => undefined);
  }

  function clearLead() {
    leadTimers.current.forEach(clearTimeout);
    leadTimers.current = [];
    setLead(null);
  }

  async function lockScreen() {
    try {
      lockRef.current = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      lockRef.current = null;
    }
  }

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && running) void lockScreen();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [running]);

  useEffect(
    () => () => {
      leadTimers.current.forEach(clearTimeout);
      void lockRef.current?.release().catch(() => undefined);
      void audioRef.current?.close().catch(() => undefined);
      if (keepAliveRef.current) {
        keepAliveRef.current.pause();
        URL.revokeObjectURL(keepAliveRef.current.src);
      }
    },
    [],
  );

  // ------------------------------------------------------------ klukkan
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      let rem = endRef.current - Date.now();
      let i = indexRef.current;
      while (rem <= 0) {
        i += 1;
        if (i >= segments.length) {
          setRunning(false);
          setFinished(true);
          setLeft(0);
          tone(660, 0.25);
          setTimeout(() => tone(880, 0.25), 280);
          setTimeout(() => tone(1100, 0.6), 560);
          void lockRef.current?.release().catch(() => undefined);
          return;
        }
        endRef.current += segments[i].seconds * 1000;
        rem = endRef.current - Date.now();
        indexRef.current = i;
        setIndex(i);
        cue(segments[i]);
      }
      const sec = Math.ceil(rem / 1000);
      const key = `${i}:${sec}`;
      if (sec >= 1 && sec <= 3 && beepRef.current !== key && segments[i].seconds > 3) {
        beepRef.current = key;
        tick();
      }
      leftRef.current = rem;
      setLeft(rem);
    }, 200);
    return () => clearInterval(t);
    // tone/cue lesa aðeins refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, segments]);

  // ------------------------------------------------------------ stjórnun
  /** „Byrja“ / „Halda áfram“: 3-2-1 með pípi, svo fer klukkan af stað. */
  function start() {
    unlockAudio();
    void lockScreen();
    clearLead();
    setStarted(true);
    setLead(3);
    tick();
    leadTimers.current = [
      setTimeout(() => {
        setLead(2);
        tick();
      }, 1000),
      setTimeout(() => {
        setLead(1);
        tick();
      }, 2000),
      setTimeout(() => {
        setLead(null);
        endRef.current = Date.now() + leftRef.current;
        cue(segments[indexRef.current]);
        setRunning(true);
      }, 3000),
    ];
  }

  function pause() {
    clearLead();
    if (running) {
      leftRef.current = Math.max(0, endRef.current - Date.now());
      setLeft(leftRef.current);
    }
    setRunning(false);
  }

  function jump(to: number) {
    if (to < 0 || to >= segments.length) return;
    const ms = segments[to].seconds * 1000;
    indexRef.current = to;
    leftRef.current = ms;
    endRef.current = Date.now() + ms;
    setIndex(to);
    setLeft(ms);
    setFinished(false);
  }

  function toggleSound() {
    soundRef.current = !soundRef.current;
    setSound(soundRef.current);
    if (soundRef.current) {
      unlockAudio();
      tick();
    }
  }

  const next = segments[index + 1];

  // Myndband: í hvíld næsta æfing; annars valin lína (fyrsta með myndbandi).
  const rowClips = seg?.clips && seg.list && seg.clips.length === seg.list.length ? seg.clips : null;
  const firstRow = rowClips
    ? Math.max(
        0,
        rowClips.findIndex((c) => c != null && videos[c] != null),
      )
    : 0;
  const row = pick?.seg === index && pick.row != null ? pick.row : firstRow;
  const resting = seg?.kind === "rest" || seg?.kind === "block_rest";
  const clipId = !seg ? null : resting ? (seg.nextClip ?? null) : rowClips ? rowClips[row] : (seg.clips?.[0] ?? null);
  const clipUrl = clipId ? videos[clipId] : undefined;
  const clipLabel = resting ? `Næst: ${seg?.next ?? ""}` : rowClips ? (seg?.list?.[row] ?? "") : (seg?.title ?? "");
  const hasAnyClip = segments.some((s) => [...(s.clips ?? []), s.nextClip].some((c) => c != null && videos[c] != null));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className={`flex flex-1 flex-col ${finished ? "bg-accent/15" : seg ? TONE[seg.kind] : ""}`}>
        {/* Efsta lína */}
        <div className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-2 text-sm">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-muted-foreground hover:text-foreground"
          >
            ✕ Loka
          </button>
          <span className="font-mono text-xs text-muted-foreground">
            {mmss(elapsed)} / {mmss(total)}
          </span>
          <span className="flex items-center gap-1">
            {hasAnyClip && (
              <button
                type="button"
                onClick={toggleClips}
                className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                aria-label={showClips ? "Fela myndbönd" : "Sýna myndbönd"}
              >
                {showClips ? "🎬 Fela" : "🎬 Sýna"}
              </button>
            )}
            <button
              type="button"
              onClick={toggleSound}
              className="rounded-lg px-2 py-1 text-muted-foreground hover:text-foreground"
              aria-label={sound ? "Slökkva á hljóði" : "Kveikja á hljóði"}
            >
              {sound ? "🔊" : "🔇"}
            </button>
          </span>
        </div>
        <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-accent transition-[width]"
            style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }}
          />
        </div>

        {/* Miðja */}
        {finished ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="text-4xl font-bold">Æfingu lokið!</div>
            <p className="text-muted-foreground">Vel gert. Skráðu æfinguna í dagbókina.</p>
            <button
              type="button"
              onClick={onFinish}
              className="mt-2 rounded-xl bg-accent px-6 py-3 font-semibold text-accent-foreground hover:opacity-90"
            >
              Klára og skrá
            </button>
          </div>
        ) : seg ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex min-h-full flex-col items-center justify-center px-6 py-3 text-center">
              <div className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                {LABEL[seg.kind]}
                {seg.blockTitle ? ` · ${seg.blockTitle}` : ""}
                {seg.round && seg.rounds ? ` · hringur ${seg.round}/${seg.rounds}` : ""}
              </div>
              <div className="mt-3 text-3xl leading-tight font-bold sm:text-4xl">{seg.title}</div>
              {seg.detail && <div className="mt-1 text-lg text-muted-foreground">{seg.detail}</div>}
              {lead != null ? (
                <div className="my-6">
                  <div className="text-sm text-muted-foreground">Byrjar eftir</div>
                  <div
                    key={lead}
                    className="animate-pulse font-mono text-[9rem] leading-none font-bold text-accent tabular-nums"
                  >
                    {lead}
                  </div>
                </div>
              ) : running && left > 0 && left <= 3000 && seg.seconds > 3 ? (
                <div
                  key={Math.ceil(left / 1000)}
                  className="my-6 animate-pulse font-mono text-[9rem] leading-none font-bold text-accent tabular-nums"
                >
                  {Math.ceil(left / 1000)}
                </div>
              ) : (
                <div
                  className={`font-mono leading-none font-bold tabular-nums ${
                    showClips && clipUrl ? "my-3 text-[4.5rem] sm:text-[6rem]" : "my-6 text-[6rem] sm:text-[8rem]"
                  }`}
                >
                  {mmss(left)}
                </div>
              )}
              {showClips && clipUrl && (
                <div className="mb-3 w-full max-w-md">
                  {resting && (
                    <div className="mb-1 text-left text-xs text-muted-foreground">Næst: {seg.next ?? next?.title}</div>
                  )}
                  <ExerciseClip url={clipUrl} label={clipLabel} />
                </div>
              )}
              {seg.list && seg.list.length > 0 && (
                <ul className="w-full max-w-md space-y-1.5 text-left text-base">
                  {seg.list.map((t, i) => {
                    const c = rowClips?.[i];
                    const playable = showClips && c != null && videos[c] != null;
                    const active = playable && !resting && i === row;
                    return (
                      <li key={`${i}-${t}`}>
                        {playable ? (
                          <button
                            type="button"
                            onClick={() => setPick({ seg: index, row: i })}
                            className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left ${
                              active ? "border-accent bg-accent/10" : "border-border bg-background/60"
                            }`}
                          >
                            <span className={`text-xs ${active ? "text-accent" : "text-muted-foreground"}`}>▶</span>
                            <span>{t}</span>
                          </button>
                        ) : (
                          <div className="rounded-lg border border-border bg-background/60 px-3 py-2">{t}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {(seg.next || next) && (seg.kind === "rest" || seg.kind === "block_rest" || seg.kind === "warmup") && (
                <div className="mt-4 text-sm text-muted-foreground">
                  Næst: <span className="font-medium text-foreground">{seg.next ?? next?.title}</span>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Takkar */}
        {!finished && (
          <div className="grid grid-cols-[1fr_2fr_1fr] items-center gap-3 px-4 pt-2 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            <button
              type="button"
              onClick={() => jump(index - 1)}
              disabled={index === 0}
              className="rounded-xl border border-border py-3 text-sm disabled:opacity-40"
            >
              ⏮ Fyrra
            </button>
            {running || lead != null ? (
              <button
                type="button"
                onClick={pause}
                className="rounded-xl border border-border bg-background py-4 text-lg font-semibold"
              >
                ❚❚ Hlé
              </button>
            ) : (
              <button
                type="button"
                onClick={start}
                className="rounded-xl bg-accent py-4 text-lg font-semibold text-accent-foreground hover:opacity-90"
              >
                ▶ {started ? "Halda áfram" : "Byrja"}
              </button>
            )}
            <button
              type="button"
              onClick={() => jump(index + 1)}
              disabled={index >= segments.length - 1}
              className="rounded-xl border border-border py-3 text-sm disabled:opacity-40"
            >
              Næsta ⏭
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
