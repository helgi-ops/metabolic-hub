// Ferðaæfing: smiðurinn. Hreint fall án gervigreindar, gagnagrunns, innskráningar
// og aðildar (sjá docs/heimaaefing-lysing.md, kafla 8). Sama seed → sama æfing.
//
// Skráin flytur aðeins inn tegundir, svo hún keyrir líka beint í Node
// (`node --test tests/home`) án þýðingar.

import type {
  CardioBase,
  DetectedItem,
  CardioMachine,
  EquipmentItem,
  EquipmentKey,
  EquipmentOption,
  Format,
  GenerateInput,
  GeneratedWorkout,
  HomeExercise,
  Level,
  Minutes,
  RestArea,
  Role,
  WorkoutBlock,
  WorkoutExercise,
} from "./types";

// ------------------------------------------------------------------ fastar

export const EQUIPMENT_KEYS: readonly EquipmentKey[] = [
  "kettlebell",
  "dumbbell",
  "barbell",
  "resistance_band",
  "medicine_ball",
  "suspension",
  "valslide",
  "bench",
  "pull_up_bar",
  "chair",
  "cable",
  "airbike",
  "rower",
  "bike",
  "ski",
  "treadmill",
];

/** Þoltæki í forgangsröð fyrir cardio-grunn og Endurance. */
export const CARDIO_MACHINES: readonly CardioMachine[] = [
  "airbike",
  "rower",
  "ski",
  "bike",
  "treadmill",
];

export const MACHINE_NAME_IS: Record<CardioMachine, string> = {
  airbike: "airbike",
  rower: "róðravél",
  ski: "skíðavél",
  bike: "hjól",
  treadmill: "hlaupabretti",
};

const LOAD_KEYS: readonly EquipmentKey[] = ["kettlebell", "dumbbell", "barbell"];

/** Búnaður sem telst ekki „búnaður“ þegar tegund er valin sjálfkrafa. */
const NEUTRAL_KEYS: readonly EquipmentKey[] = ["chair"];

export const PULL_NOTICE = "Enginn búnaður fyrir tog, svo bakið fær minna í dag.";

/** Tímar hverrar tegundar (aðalhluti, án upphitunar). Kafli 8. */
const PLAN: Record<Format, Partial<Record<Minutes, number>>> = {
  wave: { 25: 2, 35: 3 }, // þrísett
  base_burn: { 15: 1, 25: 2 }, // blokkir
  endurance: { 25: 4, 35: 6 }, // hringir
};

const ENDURANCE_INTERVALS = [30, 45, 60] as const;

const BASE_BURN_KCAL: Record<Level, string> = {
  MB1: "4–6 kcal",
  MB2: "8–10 kcal",
  MB3: "10–12 kcal",
};

const AIRBIKE_WATTS: Record<Level, [string, string, string]> = {
  MB1: ["350+ W", "300+ W", "250+ W"],
  MB2: ["400+ W", "350+ W", "300+ W"],
  MB3: ["450+ W", "400+ W", "350+ W"],
};

const ROWER_PACE: Record<Level, string> = {
  MB1: "1:55–2:15 /500 m",
  MB2: "1:45–2:05 /500 m",
  MB3: "1:35–1:55 /500 m",
};

/** Varaleiðir (kafli 8, regla 4). `core` er síðasta úrræði. */
const FALLBACK: Record<Role, Role[]> = {
  pull_v: ["pull_h", "hinge"],
  pull_h: ["hinge"],
  push_v: ["push_h"],
  power_lower: ["power_upper", "cardio"],
  power_upper: ["power_lower", "cardio"],
  lunge: ["squat"],
  squat: ["lunge"],
  hinge: [],
  push_h: [],
  core: [],
  cardio: [],
};

const RESTED_ROLES: Record<RestArea, ReadonlySet<Role>> = {
  // Cardio-æfingar án tækis (hopp, burpees) reyna mest á fætur. Þoltæki eru
  // ekki valin í gegnum hlutverk og haldast því.
  legs: new Set<Role>(["power_lower", "squat", "lunge", "hinge", "cardio"]),
  upper: new Set<Role>(["power_upper", "push_h", "push_v", "pull_h", "pull_v"]),
};

/** „Hvíla í dag“: staðgenglar úr hinum líkamshlutanum. */
const REST_SWAP: Record<RestArea, Partial<Record<Role, Role>>> = {
  legs: { power_lower: "power_upper", squat: "pull_h", lunge: "push_v", hinge: "pull_h", cardio: "core" },
  upper: { power_upper: "power_lower", push_h: "lunge", push_v: "squat", pull_h: "hinge", pull_v: "hinge" },
};

const POWER_ROLES: ReadonlySet<Role> = new Set<Role>(["power_lower", "power_upper"]);
const PULL_ROLES: ReadonlySet<Role> = new Set<Role>(["pull_h", "pull_v"]);

// ------------------------------------------------------------------ slembitölur

/** FNV-1a 32 bita: strengur → upphafsgildi. */
function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: lítill, ákvarðaður PRNG. */
function makeRng(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

// ------------------------------------------------------------------ búnaður

export type EquipmentCounts = Partial<Record<EquipmentKey, number>>;

/** Leggur saman fjölda eftir lykli; hunsar óþekkta lykla og fjölda ≤ 0. */
export function equipmentCounts(items: readonly EquipmentItem[]): EquipmentCounts {
  const counts: EquipmentCounts = {};
  for (const it of items) {
    if (!EQUIPMENT_KEYS.includes(it.key)) continue;
    const n = Number.isFinite(it.count) ? Math.floor(it.count) : 1;
    if (n <= 0) continue;
    counts[it.key] = (counts[it.key] ?? 0) + n;
  }
  return counts;
}

/** Fyrsti búnaðarkostur sem passar að fullu (líka fjöldi), annars null. */
export function matchingOption(
  ex: Pick<HomeExercise, "equipment_options">,
  counts: EquipmentCounts,
): EquipmentOption | null {
  for (const opt of ex.equipment_options) {
    let ok = true;
    for (const [key, need] of Object.entries(opt) as [EquipmentKey, number][]) {
      if ((counts[key] ?? 0) < need) {
        ok = false;
        break;
      }
    }
    if (ok) return opt;
  }
  return null;
}

export function availableMachines(counts: EquipmentCounts): CardioMachine[] {
  return CARDIO_MACHINES.filter((m) => (counts[m] ?? 0) > 0);
}

function hasLoad(counts: EquipmentCounts): boolean {
  return LOAD_KEYS.some((k) => (counts[k] ?? 0) > 0);
}

// ------------------------------------------------------------------ tegund og tími

export function formatsFor(minutes: Minutes): Format[] {
  return (Object.keys(PLAN) as Format[]).filter((f) => PLAN[f][minutes] != null);
}

/** Sjálfvirkt val á tegund (kafli 8).* */
export function chooseFormat(equipment: readonly EquipmentItem[], minutes: Minutes): Format {
  if (minutes === 15) return "base_burn";
  const counts = equipmentCounts(equipment);
  if (hasLoad(counts)) return "wave";
  const keys = (Object.keys(counts) as EquipmentKey[]).filter((k) => !NEUTRAL_KEYS.includes(k));
  if (keys.length > 0 && keys.every((k) => (CARDIO_MACHINES as readonly string[]).includes(k))) {
    return "endurance";
  }
  return minutes === 35 ? "endurance" : "base_burn";
}

/**
 * „Fá aðra æfingu“: önnur tegund en sú sem var, ef hægt er.
 * Wave kemur aðeins til greina ef til eru lóð (5-4-3 án þyngdar gefur lítið).
 */
export function nextFormat(
  current: Format,
  equipment: readonly EquipmentItem[],
  minutes: Minutes,
): Format {
  const counts = equipmentCounts(equipment);
  const auto = chooseFormat(equipment, minutes);
  const order = [auto, ...formatsFor(minutes).filter((f) => f !== auto)];
  const options = order.filter((f) => f !== current && (f !== "wave" || hasLoad(counts)));
  return options[0] ?? current;
}

/** „Lóðin eru of létt“ í Wave: Base Burn, eða Endurance í 35 mín.* */
export function lightWeightsFormat(minutes: Minutes): Format {
  return minutes === 35 ? "endurance" : "base_burn";
}

function warmupMinutes(minutes: Minutes): number {
  return minutes === 15 ? 3 : 5;
}

// ------------------------------------------------------------------ val á æfingum

type Pools = Map<Role, HomeExercise[]>;

function buildPools(input: GenerateInput, counts: EquipmentCounts): Pools {
  const pools: Pools = new Map();
  const sorted = [...input.exercises].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const ex of sorted) {
    if (!ex.approved) continue;
    if (!ex.levels.includes(input.level)) continue;
    if (input.quiet && ex.noisy) continue;
    if (!matchingOption(ex, counts)) continue;
    const list = pools.get(ex.role) ?? [];
    list.push(ex);
    pools.set(ex.role, list);
  }
  return pools;
}

class Picker {
  readonly used = new Set<string>();
  readonly notices = new Set<string>();
  /** Tog var beðið um en varaleið notuð (skilaboð ráðast af lokaútgáfunni). */
  pullFallback = false;
  // Engin „parameter properties“: Node keyrir skrána beint með type stripping.
  private readonly pools: Pools;
  private readonly counts: EquipmentCounts;
  private readonly rest: RestArea | null;
  private readonly rng: () => number;
  private readonly recent: Set<string>;

  constructor(
    pools: Pools,
    counts: EquipmentCounts,
    rest: RestArea | null,
    rng: () => number,
    recentIds: readonly string[],
  ) {
    this.pools = pools;
    this.counts = counts;
    this.rest = rest;
    this.rng = rng;
    this.recent = new Set(recentIds);
  }

  private allowed(role: Role): boolean {
    return !this.rest || !RESTED_ROLES[this.rest].has(role);
  }

  /** Hlutverkið eftir „Hvíla í dag“. Tvítekið hlutverk í blokk verður `core`. */
  target(requested: Role, rolesInBlock: ReadonlySet<Role>): Role {
    if (!this.rest) return requested;
    const swapped = REST_SWAP[this.rest][requested];
    if (!swapped) return requested;
    return rolesInBlock.has(swapped) && swapped !== "core" ? "core" : swapped;
  }

  /** Velur æfingu fyrir hlutverk, með varaleiðum. Skilar null ef ekkert passar. */
  pick(requested: Role, rolesInBlock: ReadonlySet<Role>, reps: string, firstRole?: Role): WorkoutExercise | null {
    const target = this.target(requested, rolesInBlock);
    const chain: Role[] = [];
    for (const r of [firstRole, target, ...FALLBACK[target], "core" as Role]) {
      if (r && this.allowed(r) && !chain.includes(r)) chain.push(r);
    }
    for (const role of chain) {
      const candidates = (this.pools.get(role) ?? []).filter((e) => !this.used.has(e.id));
      if (candidates.length === 0) continue;
      const fresh = candidates.filter((e) => !this.recent.has(e.id));
      const ex = pick(this.rng, fresh.length > 0 ? fresh : candidates);
      this.used.add(ex.id);
      if (PULL_ROLES.has(target) && !PULL_ROLES.has(role)) this.pullFallback = true;
      return toWorkoutExercise(ex, requested, reps, matchingOption(ex, this.counts) ?? {});
    }
    return null;
  }
}

function toWorkoutExercise(
  ex: HomeExercise,
  requestedRole: Role,
  reps: string,
  uses: EquipmentOption,
): WorkoutExercise {
  return {
    exerciseId: ex.id,
    name: ex.name,
    role: ex.role,
    requestedRole,
    reps,
    perSide: ex.per_side,
    cue: ex.cue,
    videoId: ex.video_id,
    uses,
  };
}

const ROLE_NAME_IS: Record<Role, string> = {
  power_lower: "power (fætur)",
  power_upper: "power (efri hluti)",
  squat: "hnébeygju",
  lunge: "framstig",
  hinge: "mjaðmir",
  push_h: "lárétta pressu",
  push_v: "lóðrétta pressu",
  pull_h: "lárétt tog",
  pull_v: "lóðrétt tog",
  core: "kvið",
  cardio: "þol",
};

/** Fyllir blokk í röð; sleppir hlutverki sem ekkert passar í og lætur vita. */
function fillBlock(picker: Picker, roles: readonly Role[], reps: string): WorkoutExercise[] {
  const out: WorkoutExercise[] = [];
  const inBlock = new Set<Role>();
  for (const requested of roles) {
    const ex = picker.pick(requested, inBlock, reps);
    if (ex) {
      out.push(ex);
      inBlock.add(picker.target(requested, inBlock));
      inBlock.add(ex.role);
    } else {
      picker.notices.add(`Engin æfing fannst fyrir ${ROLE_NAME_IS[requested]} með þessum búnaði.`);
    }
  }
  return out;
}

// ------------------------------------------------------------------ tegundirnar

function buildWave(picker: Picker, rng: () => number, trisets: number): WorkoutBlock[] {
  const reps = "5-4-3";
  const power: Role[] = ["power_lower", "power_upper", pick(rng, ["power_lower", "power_upper"] as Role[])];
  const layout: Role[][] =
    trisets === 2
      ? [power, [pick(rng, ["squat", "hinge"] as Role[]), "push_h", "pull_h"]]
      : [
          power,
          [pick(rng, ["squat", "lunge"] as Role[]), "push_h", "core"],
          ["hinge", pick(rng, ["pull_h", "push_v"] as Role[]), "core"],
        ];
  return layout.map((roles, i) => ({
    kind: "triset" as const,
    title: `Þrísett ${i + 1}`,
    minutes: 8,
    restAfterSec: i < layout.length - 1 ? 120 : 0,
    exercises: fillBlock(picker, roles, reps),
  }));
}

function buildBaseBurn(
  picker: Picker,
  counts: EquipmentCounts,
  level: Level,
  blocks: number,
): WorkoutBlock[] {
  const layout: Role[][] = [
    ["hinge", "push_h", "squat", "core"],
    ["pull_h", "lunge", "hinge", "core"],
  ].slice(0, blocks) as Role[][];
  const machine = availableMachines(counts)[0];
  return layout.map((roles, i) => {
    let base: CardioBase | undefined;
    if (machine) {
      base = { kind: "machine", machine, target: BASE_BURN_KCAL[level] };
    } else {
      const ex = picker.pick("cardio", new Set(), "30–40 sek");
      if (ex) base = { kind: "exercise", exercise: ex, target: "30–40 sek" };
    }
    return {
      kind: "base_burn" as const,
      title: `Blokk ${i + 1}`,
      minutes: 10,
      restAfterSec: i < layout.length - 1 ? 120 : 0,
      base,
      exercises: fillBlock(picker, roles, "15"),
    };
  });
}

function buildEndurance(
  picker: Picker,
  counts: EquipmentCounts,
  level: Level,
  rounds: number,
): WorkoutBlock[] {
  const machines = availableMachines(counts);
  const intervalsFor = (machine: CardioMachine | null) =>
    ENDURANCE_INTERVALS.map((sec, i) => ({
      workSec: sec,
      restSec: sec,
      target:
        machine === "airbike"
          ? AIRBIKE_WATTS[level][i]
          : machine === "rower"
            ? ROWER_PACE[level]
            : "RPE 8/10",
    }));

  if (machines.length > 0) {
    const perRound = Array.from({ length: rounds }, (_, i) => machines[i % machines.length]);
    return [
      {
        kind: "endurance",
        title: `${rounds} hringir`,
        minutes: rounds * 4.5,
        restAfterSec: 0,
        exercises: [],
        rounds,
        intervals: intervalsFor(machines[0]),
        machines: perRound,
      },
    ];
  }
  // Án þoltækis: sömu þrjár æfingar í hverjum hring, ein á hvert vinnubil.*
  const exercises = fillBlock(picker, ["cardio", "cardio", "core"], "30/45/60 sek");
  return [
    {
      kind: "endurance",
      title: `${rounds} hringir`,
      minutes: rounds * 4.5,
      restAfterSec: 0,
      exercises,
      rounds,
      intervals: intervalsFor(null),
    },
  ];
}

/** Tog-skilaboð aðeins ef varaleið var notuð og ekkert tog er í æfingunni. */
function finalNotices(
  notices: Iterable<string>,
  pullFallback: boolean,
  exercises: readonly WorkoutExercise[],
): string[] {
  const out = [...notices].filter((n) => n !== PULL_NOTICE);
  if (pullFallback && !exercises.some((e) => PULL_ROLES.has(e.role))) out.unshift(PULL_NOTICE);
  return out;
}

function mainMinutes(blocks: readonly WorkoutBlock[]): number {
  return blocks.reduce((sum, b) => sum + b.minutes + b.restAfterSec / 60, 0);
}

function warmupText(counts: EquipmentCounts, quiet: boolean, minutes: number): string[] {
  const machine = availableMachines(counts)[0];
  const first = machine
    ? `${minutes - 2} mín rólega á ${MACHINE_NAME_IS[machine]}`
    : quiet
      ? `${minutes - 2} mín: ganga á staðnum, axlahringir og mjaðmahringir`
      : `${minutes - 2} mín: létt skokk á staðnum, axlahringir og mjaðmahringir`;
  return [first, "2 umferðir af fyrstu æfingunum, létt og 6–8 reps"];
}

// ------------------------------------------------------------------ aðalföll

export function generateTravelWorkout(input: GenerateInput): GeneratedWorkout {
  const counts = equipmentCounts(input.equipment);
  const rest = input.rest ?? null;
  const format =
    input.format && PLAN[input.format][input.minutes] != null
      ? input.format
      : chooseFormat(input.equipment, input.minutes);
  const size = PLAN[format][input.minutes] as number;
  const rng = makeRng(`${input.seed}|${format}|${input.minutes}`);
  const picker = new Picker(buildPools(input, counts), counts, rest, rng, input.recentIds ?? []);

  const blocks =
    format === "wave"
      ? buildWave(picker, rng, size)
      : format === "base_burn"
        ? buildBaseBurn(picker, counts, input.level, size)
        : buildEndurance(picker, counts, input.level, size);

  const warmupMin = warmupMinutes(input.minutes);
  const mainMin = mainMinutes(blocks);
  const all: WorkoutExercise[] = [];
  for (const b of blocks) {
    if (b.base?.kind === "exercise") all.push(b.base.exercise);
    all.push(...b.exercises);
  }
  return {
    version: 1,
    format,
    level: input.level,
    minutes: input.minutes,
    quiet: input.quiet,
    rest,
    warmupMin,
    mainMin,
    totalMin: warmupMin + mainMin,
    warmup: warmupText(counts, input.quiet, warmupMin),
    blocks,
    notices: finalNotices(picker.notices, picker.pullFallback, all),
    seed: input.seed,
  };
}

/** Nafn eins og í verklýsingunni, svo hvorugt komi á óvart. */
export const generateHomeWorkout = generateTravelWorkout;

/** Allar æfingar í æfingunni (líka cardio-grunnur úr æfingu). */
export function workoutExercises(w: GeneratedWorkout): WorkoutExercise[] {
  const out: WorkoutExercise[] = [];
  for (const b of w.blocks) {
    if (b.base?.kind === "exercise") out.push(b.base.exercise);
    out.push(...b.exercises);
  }
  return out;
}

/**
 * „Skipta“: ný æfing í sama hlutverki (eða varaleið þess) sem er ekki þegar
 * í æfingunni. Skilar null ef engin önnur passar.
 */
export function swapExercise(
  workout: GeneratedWorkout,
  input: GenerateInput,
  blockIndex: number,
  exerciseIndex: number,
  swapSeed: string,
): GeneratedWorkout | null {
  const block = workout.blocks[blockIndex];
  const current = block?.exercises[exerciseIndex];
  if (!current) return null;
  const counts = equipmentCounts(input.equipment);
  const picker = new Picker(
    buildPools(input, counts),
    counts,
    workout.rest,
    makeRng(`${workout.seed}|swap|${swapSeed}`),
    input.recentIds ?? [],
  );
  for (const ex of workoutExercises(workout)) picker.used.add(ex.exerciseId);
  const others = new Set<Role>(block.exercises.filter((_, i) => i !== exerciseIndex).map((e) => e.role));
  const replacement = picker.pick(current.requestedRole, others, current.reps, current.role);
  if (!replacement) return null;
  const blocks = workout.blocks.map((b, bi) =>
    bi !== blockIndex
      ? b
      : { ...b, exercises: b.exercises.map((e, ei) => (ei === exerciseIndex ? replacement : e)) },
  );
  const next = { ...workout, blocks };
  const pullFallback = picker.pullFallback || workout.notices.includes(PULL_NOTICE);
  const notices = finalNotices(new Set([...workout.notices, ...picker.notices]), pullFallback, workoutExercises(next));
  return { ...next, notices };
}

/** Er hlutverkið power? (Prófin nota þetta til að staðfesta röðina.) */
export function isPowerRole(role: Role): boolean {
  return POWER_ROLES.has(role);
}

// ------------------------------------------------------------------ myndgreining

/**
 * Hreinsar svar líkansins (kafli 7): aðeins þekktir lyklar, fjöldi 1–10,
 * þyngdir 0,5–200 kg, sami lykill sameinaður. Ólæsilegt svar → tómur listi.
 */
export function parseDetectedEquipment(text: string): DetectedItem[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end <= start) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const byKey = new Map<EquipmentKey, DetectedItem>();
  for (const it of raw.slice(0, 40)) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const key = o.key;
    if (typeof key !== "string" || !EQUIPMENT_KEYS.includes(key as EquipmentKey)) continue;
    const n = Math.floor(Number(o.count ?? 1));
    const count = Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : 1;
    const weights = (Array.isArray(o.weights_kg) ? o.weights_kg : [])
      .map((w) => Math.round(Number(w) * 10) / 10)
      .filter((w) => Number.isFinite(w) && w >= 0.5 && w <= 200)
      .slice(0, 10);
    const certain = o.certain === true;
    const prev = byKey.get(key as EquipmentKey);
    if (prev) {
      prev.count = Math.min(10, prev.count + count);
      prev.weights_kg = [...prev.weights_kg, ...weights].slice(0, 10);
      prev.certain = prev.certain && certain;
    } else {
      byKey.set(key as EquipmentKey, { key: key as EquipmentKey, count, weights_kg: weights, certain });
    }
  }
  return [...byKey.values()];
}
