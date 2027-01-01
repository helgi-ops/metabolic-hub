// Ferðaæfing: tímalína fyrir innbyggða interval-teljarann, byggð beint á
// uppsetningu æfingarinnar (Wave, Base, On The Min, Density, Duplus, Timed,
// Endurance). Hreint fall, aðeins tegundir fluttar inn (keyrir beint í Node).

import type { GeneratedWorkout, WorkoutBlock, WorkoutExercise } from "./types";

export type SegmentKind = "warmup" | "work" | "rest" | "block_rest" | "cap";

export type Segment = {
  kind: SegmentKind;
  seconds: number;
  /** Stór texti: heiti æfingar, tækis eða „Hvíld“. */
  title: string;
  /** Smærri texti, t.d. reps eða markmið. */
  detail?: string;
  /** Allar æfingar í tímaramma / mínútu, með reps. */
  list?: string[];
  blockTitle?: string;
  round?: number;
  rounds?: number;
  /** Næsta vinnulota (sýnd í hvíld). */
  next?: string;
  /**
   * Myndbönd (videoId) æfinganna sem eru gerðar: eitt á línu í `list` (null
   * ef línan er ekki æfing, t.d. þoltæki), annars eitt fyrir `title`.
   */
  clips?: (string | null)[];
  /** Myndband næstu æfingar (sýnt í hvíld). */
  nextClip?: string | null;
};

const MACHINE_IS: Record<string, string> = {
  airbike: "Airbike",
  rower: "Róðravél",
  ski: "Skíðavél",
  bike: "Hjól",
  treadmill: "Hlaupabretti",
};

function line(e: WorkoutExercise): string {
  return `${e.name}: ${e.reps}${e.perSide ? " á hvora hlið" : ""}`;
}

/** Línur tímaramma: grunnurinn fyrst (Base), svo æfingarnar. */
function blockLines(b: WorkoutBlock): string[] {
  const out: string[] = [];
  if (b.base?.kind === "machine") out.push(`Grunnur: ${MACHINE_IS[b.base.machine] ?? b.base.machine} ${b.base.target}`);
  if (b.base?.kind === "exercise") out.push(`Grunnur: ${b.base.exercise.name} ${b.base.target}`);
  for (const e of b.exercises) out.push(line(e));
  return out;
}

/** Myndbönd í sömu röð og `blockLines`. */
function blockClips(b: WorkoutBlock): (string | null)[] {
  const out: (string | null)[] = [];
  if (b.base?.kind === "machine") out.push(null);
  if (b.base?.kind === "exercise") out.push(b.base.exercise.videoId ?? null);
  for (const e of b.exercises) out.push(e.videoId ?? null);
  return out;
}

/** Myndband fyrstu æfingar blokkar (sýnt í hvíld á undan henni). */
function firstClip(b: WorkoutBlock | undefined): string | null {
  if (!b) return null;
  if (b.kind === "endurance" && b.machines?.[0]) return null;
  return blockClips(b).find((c) => c != null) ?? null;
}

/** On The Min: stöðvarnar sem heiti og línur. */
export function emomStations(b: WorkoutBlock): { title: string; list: string[]; exercises: WorkoutExercise[] }[] {
  const out: { title: string; list: string[]; exercises: WorkoutExercise[] }[] = [];
  let i = 0;
  for (const st of b.stations ?? []) {
    if (st.machine) {
      const name = MACHINE_IS[st.machine] ?? st.machine;
      out.push({
        title: name,
        list: [`${name}: ${st.target ?? ""}`.trim()],
        exercises: [],
      });
    } else {
      const ex = b.exercises.slice(i, i + st.count);
      i += st.count;
      out.push({
        title: ex.map((e) => e.name).join(" + "),
        list: ex.map(line),
        exercises: ex,
      });
    }
  }
  return out;
}

function firstTitle(b: WorkoutBlock | undefined): string | undefined {
  if (!b) return undefined;
  if (b.kind === "emom") return emomStations(b)[0]?.title;
  if (b.kind === "endurance") return b.machines?.[0] ? MACHINE_IS[b.machines[0]] : b.exercises[0]?.name;
  if (b.kind === "timed") return b.exercises[0]?.name;
  return b.title;
}

export function buildTimeline(w: GeneratedWorkout): Segment[] {
  const segs: Segment[] = [
    {
      kind: "warmup",
      seconds: w.warmupMin * 60,
      title: "Upphitun",
      list: [...w.warmup, ...(w.warmupExercises ?? []).map(line)],
      clips: [...w.warmup.map(() => null), ...(w.warmupExercises ?? []).map((e) => e.videoId ?? null)],
      next: firstTitle(w.blocks[0]),
      nextClip: firstClip(w.blocks[0]),
    },
  ];

  w.blocks.forEach((b, bi) => {
    switch (b.kind) {
      case "endurance": {
        const rounds = b.rounds ?? 1;
        const intervals = b.intervals ?? [];
        const n = Math.max(1, b.exercises.length);
        for (let r = 0; r < rounds; r++) {
          intervals.forEach((iv, i) => {
            const machine = b.machines?.[r];
            const title = machine ? (MACHINE_IS[machine] ?? machine) : (b.exercises[i % n]?.name ?? "Vinna");
            const nextMachine = i + 1 < intervals.length ? machine : b.machines?.[r + 1];
            const next =
              i + 1 < intervals.length || r + 1 < rounds
                ? nextMachine
                  ? MACHINE_IS[nextMachine]
                  : b.exercises[(i + 1) % n]?.name
                : undefined;
            const clip = machine ? null : (b.exercises[i % n]?.videoId ?? null);
            const nextClip = next && !nextMachine ? (b.exercises[(i + 1) % n]?.videoId ?? null) : null;
            segs.push({
              kind: "work",
              seconds: iv.workSec,
              title,
              detail: iv.target,
              blockTitle: b.title,
              round: r + 1,
              rounds,
              clips: [clip],
            });
            segs.push({
              kind: "rest",
              seconds: iv.restSec,
              title: "Hvíld",
              blockTitle: b.title,
              round: r + 1,
              rounds,
              next,
              nextClip,
            });
          });
        }
        break;
      }
      case "emom": {
        const rounds = b.rounds ?? 1;
        const st = emomStations(b);
        for (let r = 0; r < rounds; r++) {
          st.forEach((s, i) => {
            const nxt = st[i + 1] ?? (r + 1 < rounds ? st[0] : undefined);
            segs.push({
              kind: "cap",
              seconds: 60,
              title: s.title,
              detail: "Kláraðu settið; afgangur mínútunnar er hvíld",
              list: s.list,
              clips: s.exercises.length ? s.exercises.map((e) => e.videoId ?? null) : [null],
              blockTitle: `Mínúta ${r * st.length + i + 1}`,
              round: r + 1,
              rounds,
              next: nxt?.title,
            });
          });
        }
        break;
      }
      case "density": {
        const rounds = b.rounds ?? 1;
        for (let r = 0; r < rounds; r++) {
          segs.push({
            kind: "cap",
            seconds: b.capSec ?? 120,
            title: b.title,
            detail: "Kláraðu hringinn; afgangurinn er hvíld",
            list: blockLines(b),
            clips: blockClips(b),
            blockTitle: b.title,
            round: r + 1,
            rounds,
          });
        }
        break;
      }
      case "timed": {
        const sets = b.rounds ?? 4;
        const iv = b.intervals?.[0] ?? { workSec: 20, restSec: 10, target: "" };
        const e = b.exercises[0];
        for (let r = 0; r < sets; r++) {
          segs.push({
            kind: "work",
            seconds: iv.workSec,
            title: e?.name ?? b.title,
            detail: iv.target || undefined,
            blockTitle: b.title,
            round: r + 1,
            rounds: sets,
            clips: [e?.videoId ?? null],
          });
          segs.push({
            kind: "rest",
            seconds: iv.restSec,
            title: "Hvíld",
            blockTitle: b.title,
            round: r + 1,
            rounds: sets,
            next: r + 1 < sets ? e?.name : firstTitle(w.blocks[bi + 1]),
            nextClip: r + 1 < sets ? (e?.videoId ?? null) : firstClip(w.blocks[bi + 1]),
          });
        }
        break;
      }
      default:
        // Wave, Base, Duplus: einn tímarammi með öllum æfingunum.
        segs.push({
          kind: "cap",
          seconds: b.minutes * 60,
          title: b.title,
          detail: b.info,
          list: blockLines(b),
          clips: blockClips(b),
          blockTitle: b.title,
        });
    }

    if (b.restAfterSec > 0) {
      segs.push({
        kind: "block_rest",
        seconds: b.restAfterSec,
        title: "Hvíld",
        detail: `${b.restAfterSec >= 60 ? `${b.restAfterSec / 60} mín` : `${b.restAfterSec} sek`} á milli`,
        next: firstTitle(w.blocks[bi + 1]),
        nextClip: firstClip(w.blocks[bi + 1]),
      });
    }
  });
  return segs;
}

export function totalSeconds(segs: readonly Segment[]): number {
  return segs.reduce((n, s) => n + s.seconds, 0);
}
