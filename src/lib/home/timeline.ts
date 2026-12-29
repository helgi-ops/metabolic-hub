// Ferðaæfing: tímalína fyrir innbyggða interval-teljarann. Hreint fall, aðeins
// tegundir fluttar inn (keyrir beint í Node-prófum).
//
// Tvær leiðir (notandinn velur):
//  - "reps":  hver blokk er einn tímarammi (8 mín Wave, 10 mín Base Burn) og
//             reps eins og í æfingunni; teljarinn telur niður rammann og hvíldina.
//  - "timed": hver æfing er gerð í ákveðinn tíma með stuttri hvíld, í hring,
//             innan sama tímaramma, svo heildartíminn breytist ekki.*
// Endurance er alltaf á tíma (30/45/60 sek).
// * Sjálfgefið 30 sek vinna / 10 sek hvíld (Helgi getur breytt TIMED_*).

import type { GeneratedWorkout, WorkoutBlock, WorkoutExercise } from "./types";

export type SetMode = "reps" | "timed";

/** Tímasett sett: 30 sek vinna / 10 sek hvíld á stöð.* */
export const TIMED_WORK_SEC = 30;
export const TIMED_REST_SEC = 10;

/**
 * Fjöldi hringja svo tímaramminn haldist: Wave 3 stöðvar → 4 hringir (8 mín),
 * Base Burn 5 stöðvar (grunnur + 4) → 3 hringir (10 mín).
 */
export function timedRounds(b: WorkoutBlock): number {
  const n = stationCount(b);
  if (n === 0) return 0;
  return Math.max(1, Math.round((b.minutes * 60) / (n * (TIMED_WORK_SEC + TIMED_REST_SEC))));
}

function stationCount(b: WorkoutBlock): number {
  return b.exercises.length + (b.base ? 1 : 0);
}

export type SegmentKind = "warmup" | "work" | "rest" | "block_rest" | "cap";

export type Segment = {
  kind: SegmentKind;
  seconds: number;
  /** Stór texti: heiti æfingar, tækis eða „Hvíld“. */
  title: string;
  /** Smærri texti, t.d. reps, markmið eða „á hvora hlið“. */
  detail?: string;
  /** Í „cap“: allar æfingar rammans með reps. */
  list?: string[];
  blockTitle?: string;
  round?: number;
  rounds?: number;
  /** Næsta vinnulota (sýnd í hvíld). */
  next?: string;
  videoId?: string | null;
};

const MACHINE_IS: Record<string, string> = {
  airbike: "Airbike",
  rower: "Róðravél",
  ski: "Skíðavél",
  bike: "Hjól",
  treadmill: "Hlaupabretti",
};

function sideNote(e: WorkoutExercise, mode: SetMode): string | undefined {
  if (!e.perSide) return undefined;
  return mode === "timed" ? `${TIMED_WORK_SEC / 2} sek á hvora hlið` : "á hvora hlið";
}

/** Stöðvar blokkar í röð (Base Burn: grunnurinn fyrst). */
function stations(b: WorkoutBlock, mode: SetMode): { title: string; detail?: string; e?: WorkoutExercise }[] {
  const out: { title: string; detail?: string; e?: WorkoutExercise }[] = [];
  if (b.base?.kind === "machine")
    out.push({
      title: MACHINE_IS[b.base.machine] ?? b.base.machine,
      detail: mode === "timed" ? "Hratt tempó" : b.base.target,
    });
  if (b.base?.kind === "exercise") out.push({ title: b.base.exercise.name, e: b.base.exercise });
  for (const e of b.exercises) out.push({ title: e.name, e });
  return out;
}

export function buildTimeline(w: GeneratedWorkout, mode: SetMode): Segment[] {
  const segs: Segment[] = [];
  segs.push({
    kind: "warmup",
    seconds: w.warmupMin * 60,
    title: "Upphitun",
    list: w.warmup,
  });

  w.blocks.forEach((b, bi) => {
    if (b.kind === "endurance") {
      const rounds = b.rounds ?? 1;
      const intervals = b.intervals ?? [];
      for (let r = 0; r < rounds; r++) {
        intervals.forEach((iv, i) => {
          const machine = b.machines?.[r];
          const e = b.exercises[i % Math.max(1, b.exercises.length)];
          const title = machine ? MACHINE_IS[machine] ?? machine : e?.name ?? "Vinna";
          const nextIv = intervals[i + 1];
          const nextTitle = nextIv
            ? machine
              ? title
              : b.exercises[(i + 1) % Math.max(1, b.exercises.length)]?.name
            : r + 1 < rounds
              ? b.machines?.[r + 1]
                ? MACHINE_IS[b.machines[r + 1]]
                : b.exercises[0]?.name
              : undefined;
          segs.push({
            kind: "work",
            seconds: iv.workSec,
            title,
            detail: iv.target,
            blockTitle: b.title,
            round: r + 1,
            rounds,
            videoId: machine ? null : e?.videoId ?? null,
          });
          segs.push({
            kind: "rest",
            seconds: iv.restSec,
            title: "Hvíld",
            blockTitle: b.title,
            round: r + 1,
            rounds,
            next: nextTitle,
          });
        });
      }
    } else if (mode === "timed") {
      const plan = { workSec: TIMED_WORK_SEC, restSec: TIMED_REST_SEC, rounds: timedRounds(b) };
      const st = stations(b, mode);
      for (let r = 0; r < plan.rounds; r++) {
        st.forEach((s, i) => {
          const next = st[i + 1] ?? (r + 1 < plan.rounds ? st[0] : undefined);
          segs.push({
            kind: "work",
            seconds: plan.workSec,
            title: s.title,
            detail: s.e ? sideNote(s.e, mode) : s.detail,
            blockTitle: b.title,
            round: r + 1,
            rounds: plan.rounds,
            videoId: s.e?.videoId ?? null,
          });
          segs.push({
            kind: "rest",
            seconds: plan.restSec,
            title: "Hvíld",
            blockTitle: b.title,
            round: r + 1,
            rounds: plan.rounds,
            next: next?.title,
          });
        });
      }
    } else {
      const st = stations(b, mode);
      segs.push({
        kind: "cap",
        seconds: b.minutes * 60,
        title: b.title,
        detail: `${b.minutes} mín tímarammi`,
        blockTitle: b.title,
        list: st.map((s) =>
          s.e
            ? `${s.e.name}: ${s.e.reps}${s.e.perSide ? " á hvora hlið" : ""}`
            : `${s.title}${s.detail ? `: ${s.detail}` : ""}`,
        ),
      });
    }

    if (b.restAfterSec > 0) {
      const nb = w.blocks[bi + 1];
      segs.push({
        kind: "block_rest",
        seconds: b.restAfterSec,
        title: "Hvíld",
        detail: `${b.restAfterSec / 60} mín á milli blokka`,
        next: nb?.title,
      });
    }
  });
  return segs;
}

export function totalSeconds(segs: readonly Segment[]): number {
  return segs.reduce((n, s) => n + s.seconds, 0);
}

/** Texti fyrir æfingalistann í tímasettri leið. */
export function timedLabel(b: WorkoutBlock): string | null {
  if (b.kind === "endurance") return null;
  return `${timedRounds(b)} hringir · ${TIMED_WORK_SEC} sek vinna / ${TIMED_REST_SEC} sek hvíld`;
}
