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
  Style,
  WorkoutBlock,
  WorkoutExercise,
} from "./types";

// ------------------------------------------------------------------ fastar

export const EQUIPMENT_KEYS: readonly EquipmentKey[] = [
  "kettlebell",
  "dumbbell",
  "barbell",
  "resistance_band",
  "mini_band",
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

/**
 * Stærð hverrar uppsetningar eftir tíma (aðalhluti, án upphitunar). Kafli 8.
 * Vantar tíma = uppsetningin er ekki í boði fyrir þann tíma.
 */
const PLAN: Record<Format, Partial<Record<Minutes, number>>> = {
  wave: { 25: 2, 35: 3 }, // þrísett á 8 mín
  base_burn: { 15: 1, 25: 2 }, // tímarammar á 10 mín
  base_strength: { 15: 1, 25: 2 }, // tímarammar á 10 mín
  on_the_min: { 15: 4, 25: 6, 35: 7 }, // hringir; 3 mínútur á hring (4 í 35 mín)
  density: { 15: 6, 25: 10, 35: 14 }, // hringir á 2 mín (35: tveir hringir × 7)
  duplus: { 25: 2, 35: 3 }, // supersett á 8 mín
  timed: { 15: 4, 25: 6, 35: 8 }, // æfingar á 20/10 × 4
  endurance: { 25: 4, 35: 6 }, // hringir á 4,5 mín
};

/** Hvaða ósk („Endurtekningar“ / „Á tíma“) hver uppsetning uppfyllir. */
const STYLE_OF: Record<Format, Exclude<Style, "mix">> = {
  wave: "reps",
  base_burn: "reps",
  base_strength: "reps",
  density: "reps",
  duplus: "reps",
  on_the_min: "timed",
  timed: "timed",
  endurance: "timed",
};

export const FORMAT_NAME: Record<Format, string> = {
  wave: "Wave Power/Strength",
  base_burn: "Base Burn",
  base_strength: "Base Strength",
  on_the_min: "On The Min",
  density: "Density",
  duplus: "Duplus Strength",
  timed: "Timed Rest-Pause Strength",
  endurance: "Endurance",
};

const FORMAT_DESCRIPTION: Record<Format, string> = {
  wave: "Power fyrst, svo strength, í bylgjum innan 8 mín tímaramma. Eins margar umferðir og hægt er.",
  base_burn:
    "Grunnurinn í byrjun hvers hrings, svo 15 reps af hverri æfingu. Eins margir hringir og þú nærð innan tímarammans.",
  base_strength:
    "Þungur grunnur 3–5 reps, svo 15 reps af hverri æfingu. Eins margir hringir og þú nærð innan tímarammans.",
  on_the_min: "Nýtt sett byrjar á hverri mínútu. Það sem eftir er af mínútunni er hvíld.",
  density:
    "Kláraðu hringinn innan 2 mín; afgangurinn er hvíld. Undir 45–50 sek: bættu 2–3 reps við. Yfir 75–90 sek: fækkaðu um 2–3.",
  duplus:
    "Supersett með tvöföldun: 3, 6, 12 og 24 reps af hvorri æfingu. Komstu eins langt og þú getur innan 8 mín.",
  timed:
    "Vinna í 20 sek og hvíla í 10 sek × 4. Eins margar endurtekningar og þú getur. 90 sek hvíld á milli æfinga.",
  endurance: "Vinna og hvíld jafnlangt: 30, 45 og 60 sek.",
};

/**
 * Bylgjur í Wave, úr æfingablöðunum (Wave Power/Strength L1–L3 og afbrigði,
 * auk samsetninga úr Wave Strength). [power-þrísett, strength 1, strength 2].
 * Ein er valin af handahófi í hverri æfingu: því fleiri, því betra.
 */
export const WAVE_SCHEMES: Record<Level, [string, string, string][]> = {
  MB1: [
    ["10-8-6", "10-8-6", "10-8-6"],
    ["5-4-3", "5-4-3", "5-4-3"],
    ["4-6-8", "4-6-8", "4-6-8"],
    ["6-4-2", "6-4-2", "6-4-2"],
    ["10-8-6", "8-6-4", "8-6-4"],
  ],
  MB2: [
    ["8-6-4", "8-6-4", "6-4-2"],
    ["5-4-3", "5-4-3", "5-4-3"],
    ["4-6-8", "4-6-8", "4-6-8"],
    ["6-4-2", "6-4-2", "6-4-2"],
    ["8-6-4", "10-8-6", "8-6-4"],
    ["6-4-2", "3-2-1", "3-2-1"],
  ],
  MB3: [
    ["10-8-6", "10-8-6", "8-6-4"],
    ["5-4-3", "5-4-3", "5-4-3"],
    ["3-2-1", "3-2-1", "3-2-1"],
    ["6-4-2", "6-4-2", "6-4-2"],
    ["10-8-6", "8-6-4", "6-4-2"],
  ],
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
  glute: ["core"],
};

const RESTED_ROLES: Record<RestArea, ReadonlySet<Role>> = {
  // Cardio-æfingar án tækis (hopp, burpees) reyna mest á fætur. Þoltæki eru
  // ekki valin í gegnum hlutverk og haldast því.
  legs: new Set<Role>(["power_lower", "squat", "lunge", "hinge", "cardio", "glute"]),
  upper: new Set<Role>(["power_upper", "push_h", "push_v", "pull_h", "pull_v"]),
};

/** „Hvíla í dag“: staðgenglar úr hinum líkamshlutanum. */
const REST_SWAP: Record<RestArea, Partial<Record<Role, Role>>> = {
  legs: { power_lower: "power_upper", squat: "pull_h", lunge: "push_v", hinge: "pull_h", cardio: "core" },
  upper: { power_upper: "power_lower", push_h: "lunge", push_v: "squat", pull_h: "hinge", pull_v: "hinge" },
};

const POWER_ROLES: ReadonlySet<Role> = new Set<Role>(["power_lower", "power_upper"]);
const PULL_ROLES: ReadonlySet<Role> = new Set<Role>(["pull_h", "pull_v"]);
const STRENGTH_ROLES: ReadonlySet<Role> = new Set<Role>(["squat", "lunge", "hinge", "push_h", "push_v", "pull_h", "pull_v"]);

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

/** Búnaður sem æfing getur „notað“ (ekki stóll og ekki þoltæki, sem eru sér). */
function hasGear(counts: EquipmentCounts): boolean {
  return (Object.keys(counts) as EquipmentKey[]).some(
    (k) => (counts[k] ?? 0) > 0 && !NEUTRAL_KEYS.includes(k) && !(CARDIO_MACHINES as readonly string[]).includes(k),
  );
}

function hasLoad(counts: EquipmentCounts): boolean {
  return LOAD_KEYS.some((k) => (counts[k] ?? 0) > 0);
}

// ------------------------------------------------------------------ tegund og tími

export function formatsFor(minutes: Minutes): Format[] {
  return (Object.keys(PLAN) as Format[]).filter((f) => PLAN[f][minutes] != null);
}

/**
 * Uppsetningar sem passa búnaði, tíma og ósk notandans (kafli 8).*
 * Lóð: allt nema Endurance. Bara þoltæki: Endurance, Base Burn, On The Min.
 * Annars (líkamsþyngd, teygja, stóll …): allt nema Wave og Base Strength.
 */
export function eligibleFormats(
  equipment: readonly EquipmentItem[],
  minutes: Minutes,
  style: Style = "mix",
): Format[] {
  const counts = equipmentCounts(equipment);
  const keys = (Object.keys(counts) as EquipmentKey[]).filter((k) => !NEUTRAL_KEYS.includes(k));
  const cardioOnly =
    keys.length > 0 && keys.every((k) => (CARDIO_MACHINES as readonly string[]).includes(k));
  const pool: Format[] = cardioOnly
    ? ["endurance", "base_burn", "on_the_min"]
    : hasLoad(counts)
      ? ["wave", "base_strength", "on_the_min", "density", "duplus", "timed", "base_burn"]
      : ["base_burn", "on_the_min", "density", "duplus", "timed", "endurance"];
  const fits = pool.filter((f) => PLAN[f][minutes] != null);
  const styled = style === "mix" ? fits : fits.filter((f) => STYLE_OF[f] === style);
  return styled.length > 0 ? styled : fits;
}

/**
 * Sjálfvirkt val: slembið (eftir seed) úr þeim sem passa, og helst ekki sama
 * uppsetning og í síðustu æfingum.
 */
export function chooseFormat(
  equipment: readonly EquipmentItem[],
  minutes: Minutes,
  style: Style = "mix",
  avoid: readonly Format[] = [],
  seed = "",
): Format {
  const all = eligibleFormats(equipment, minutes, style);
  const fresh = all.filter((f) => !avoid.includes(f));
  return pick(makeRng(`${seed}|format`), fresh.length > 0 ? fresh : all);
}

/** „Fá aðra æfingu“: önnur uppsetning en sú sem var, ef hægt er. */
export function nextFormat(
  current: Format,
  equipment: readonly EquipmentItem[],
  minutes: Minutes,
  style: Style = "mix",
  seed = "",
): Format {
  const options = eligibleFormats(equipment, minutes, style).filter((f) => f !== current);
  return options.length > 0 ? pick(makeRng(`${seed}|next`), options) : current;
}

/** „Lóðin eru of létt“: uppsetning með fleiri reps (Density), eða Timed ef óskað er „Á tíma“.* */
export function lightWeightsFormat(_minutes: Minutes, style: Style = "mix"): Format {
  return style === "timed" ? "timed" : "density";
}

type OtmVariant = "strength" | "burn" | "power";

function otmVariant(counts: EquipmentCounts, quiet: boolean): OtmVariant {
  if (hasLoad(counts)) return "strength";
  if (availableMachines(counts).length > 0) return "burn";
  // Teygjur, TRX o.fl.: styrkur með búnaðinum. Power aðeins án búnaðar.
  if (hasGear(counts)) return "strength";
  return quiet ? "strength" : "power";
}

function densityPower(counts: EquipmentCounts, quiet: boolean): boolean {
  return !hasGear(counts) && !quiet;
}

/** Heiti uppsetningar með þessum búnaði (t.d. „On The Min Burn“ með þoltæki). */
export function structureName(format: Format, equipment: readonly EquipmentItem[], quiet: boolean): string {
  const counts = equipmentCounts(equipment);
  if (format === "on_the_min") {
    const v = otmVariant(counts, quiet);
    return v === "strength" ? "On The Min Strength" : v === "burn" ? "On The Min Burn" : "On The Min Power";
  }
  if (format === "density") return densityPower(counts, quiet) ? "Density Power" : "Density Strength";
  return FORMAT_NAME[format];
}

/** Á „Lóðin eru of létt“ við? Aðeins í uppsetningum með fáum, þungum reps. */
export function isHeavyFormat(format: Format): boolean {
  return format === "wave" || format === "on_the_min" || format === "base_strength";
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
  readonly rng: () => number;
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

  /** Allt að `n` ónotaðar æfingar í hlutverki, án varaleiða (upphitun). */
  extra(role: Role, n: number, reps: string): WorkoutExercise[] {
    if (!this.allowed(role)) return [];
    const all = (this.pools.get(role) ?? []).filter((e) => !this.used.has(e.id));
    const fresh = all.filter((e) => !this.recent.has(e.id));
    const out: WorkoutExercise[] = [];
    while (out.length < n && all.length > 0) {
      const from = fresh.length > 0 ? fresh : all;
      const ex = from[Math.floor(this.rng() * from.length)];
      all.splice(all.indexOf(ex), 1);
      if (fresh.includes(ex)) fresh.splice(fresh.indexOf(ex), 1);
      this.used.add(ex.id);
      out.push(toWorkoutExercise(ex, role, reps, matchingOption(ex, this.counts) ?? {}));
    }
    return out;
  }

  /** Velur æfingu fyrir hlutverk, með varaleiðum. Skilar null ef ekkert passar. */
  pick(requested: Role, rolesInBlock: ReadonlySet<Role>, reps: string, firstRole?: Role): WorkoutExercise | null {
    const target = this.target(requested, rolesInBlock);
    // Með mini teygju: rassæfing í um helmingi core-sæta.
    if (!firstRole && target === "core" && (this.counts.mini_band ?? 0) > 0 && this.rng() < 0.5) firstRole = "glute";
    const chain: Role[] = [];
    for (const r of [firstRole, target, ...FALLBACK[target], "core" as Role]) {
      if (r && this.allowed(r) && !chain.includes(r)) chain.push(r);
    }
    for (const role of chain) {
      const candidates = (this.pools.get(role) ?? []).filter((e) => !this.used.has(e.id));
      if (candidates.length === 0) continue;
      // Helst æfing sem er gerð fyrir búnaðinn (fyrsti kostur passar), svo
      // handlóð gefi handlóðaæfingar en ekki ketilbjölluæfingar „með handlóði“.
      const native = candidates.filter((e) => fits(e.equipment_options[0] ?? {}, this.counts));
      // Í styrktarhlutverkum með lóð: helst æfing sem notar búnaðinn (floor
      // press frekar en armbeygjur), eins og á æfingablöðum Metabolic.
      // Lóðaæfing skráð með öðrum búnaði fyrst (Goblet Squat: ketilbjalla) gengur
      // samt framar æfingu án búnaðar (Air Squat)…
      // Gildir um allan búnað sem var myndaður: lóð, teygjur, TRX, bekk …
      const strength = STRENGTH_ROLES.has(role) && hasGear(this.counts);
      // …en aðeins ef heitið passar búnaðinum (ekki „KB …“ með handlóði).
      const usesGear = (e: HomeExercise) => {
        const opt = matchingOption(e, this.counts) ?? {};
        return Object.keys(opt).length > 0 && !displayName(e.name, opt).videoNote;
      };
      const loaded = strength ? native.filter((e) => Object.keys(e.equipment_options[0] ?? {}).length > 0) : [];
      const loadedAny = strength ? candidates.filter(usesGear) : [];
      const fresh = (list: HomeExercise[]) => list.filter((e) => !this.recent.has(e.id));
      const tiers = [
        fresh(loaded),
        loaded,
        fresh(loadedAny),
        loadedAny,
        fresh(native),
        native,
        fresh(candidates),
        candidates,
      ];
      const ex = pick(this.rng, tiers.find((t) => t.length > 0) as HomeExercise[]);
      this.used.add(ex.id);
      if (PULL_ROLES.has(target) && !PULL_ROLES.has(role)) this.pullFallback = true;
      return toWorkoutExercise(ex, requested, reps, matchingOption(ex, this.counts) ?? {});
    }
    return null;
  }
}

function fits(opt: EquipmentOption, counts: EquipmentCounts): boolean {
  return (Object.entries(opt) as [EquipmentKey, number][]).every(([k, n]) => (counts[k] ?? 0) >= n);
}

/**
 * Nafn eftir búnaðinum sem er notaður: „Kettlebell Swing“ með handlóði verður
 * „DB Swing“ (og öfugt), með athugasemd um að myndbandið sýni hinn búnaðinn.
 */
export function displayName(name: string, uses: EquipmentOption): { name: string; videoNote?: string } {
  const kb = (uses.kettlebell ?? 0) > 0;
  const db = (uses.dumbbell ?? 0) > 0;
  if (db && !kb && /\b(kettlebells?|kbs?)\b/i.test(name)) {
    return {
      name: name.replace(/\bkettlebells?\b/gi, "DB").replace(/\bkbs?\b/gi, "DB"),
      videoNote: "Myndbandið sýnir ketilbjöllu. Gerðu eins með handlóði.",
    };
  }
  if (kb && !db && /\b(dumbbells?|dbs?)\b/i.test(name)) {
    return {
      name: name.replace(/\bdumbbells?\b/gi, "KB").replace(/\bdbs?\b/gi, "KB"),
      videoNote: "Myndbandið sýnir handlóð. Gerðu eins með ketilbjöllu.",
    };
  }
  return { name };
}

/**
 * Haldæfingar (kyrrstaða) eru gefnar í sekúndum, ekki reps, nema
 * uppsetningin sé þegar á tíma (t.d. Timed 20/10).
 */
const HOLD_TIME: Record<string, string> = {
  Plank: "30 sek",
  "Side Plank": "20 sek",
};

function toWorkoutExercise(
  ex: HomeExercise,
  requestedRole: Role,
  reps: string,
  uses: EquipmentOption,
): WorkoutExercise {
  const shown = displayName(ex.name, uses);
  return {
    ...(shown.videoNote ? { videoNote: shown.videoNote } : {}),
    exerciseId: ex.id,
    name: shown.name,
    role: ex.role,
    requestedRole,
    reps: HOLD_TIME[ex.name] && !/sek|mín/.test(reps) ? HOLD_TIME[ex.name] : reps,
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
  glute: "rass",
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

function buildWave(picker: Picker, rng: () => number, trisets: number, level: Level): WorkoutBlock[] {
  const scheme = pick(rng, WAVE_SCHEMES[level]);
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
    title: i === 0 ? "Power-þrísett" : `Strength-þrísett ${i}`,
    info: `8 mín tímarammi · bylgja ${scheme[i]}`,
    minutes: 8,
    restAfterSec: i < layout.length - 1 ? 120 : 0,
    exercises: fillBlock(picker, roles, scheme[i]),
  }));
}

const OTM_KCAL: Record<Level, string> = {
  MB1: "5–7 kcal",
  MB2: "6–8 kcal",
  MB3: "10–12 kcal",
};

function restAfter(i: number, n: number, sec: number): number {
  return i < n - 1 ? sec : 0;
}

/** Base Burn (cardio-grunnur) og Base Strength (þungur grunnur 3–5 reps). */
function buildBase(
  picker: Picker,
  counts: EquipmentCounts,
  level: Level,
  blocks: number,
  strength: boolean,
): WorkoutBlock[] {
  const layout: { base: Role; roles: Role[] }[] = strength
    ? [
        { base: "squat", roles: ["hinge", "push_v", "lunge", "core"] },
        { base: "push_h", roles: ["pull_h", "hinge", "pull_v", "core"] },
      ]
    : [
        { base: "cardio", roles: ["hinge", "push_h", "squat", "core"] },
        { base: "cardio", roles: ["pull_h", "lunge", "hinge", "core"] },
      ];
  const machine = availableMachines(counts)[0];
  return layout.slice(0, blocks).map((l, i) => {
    let base: CardioBase | undefined;
    if (strength) {
      const ex = picker.pick(l.base, new Set(), "3–5");
      if (ex) base = { kind: "exercise", exercise: ex, target: "3–5 reps, þungt" };
    } else if (machine) {
      base = { kind: "machine", machine, target: BASE_BURN_KCAL[level] };
    } else {
      const ex = picker.pick("cardio", new Set(), "30–40 sek");
      if (ex) base = { kind: "exercise", exercise: ex, target: "30–40 sek" };
    }
    return {
      kind: "base_burn" as const,
      title: `Tímarammi ${i + 1}`,
      info: strength ? "10 mín tímarammi · grunnur 3–5 reps, svo 15 reps" : "10 mín tímarammi · grunnur, svo 15 reps",
      minutes: 10,
      restAfterSec: restAfter(i, blocks, 120),
      base,
      exercises: fillBlock(picker, l.roles, "15"),
    };
  });
}

type Station = { machine?: CardioMachine; target?: string; count: number };

/** On The Min: Strength með lóðum, Burn með þoltæki, annars Power. */
function buildOnTheMin(
  picker: Picker,
  counts: EquipmentCounts,
  level: Level,
  rounds: number,
  minutes: Minutes,
  quiet: boolean,
): { blocks: WorkoutBlock[]; name: string } {
  const four = minutes === 35;
  const machine = availableMachines(counts)[0];
  const stations: Station[] = [];
  const exercises: WorkoutExercise[] = [];
  const addSuperset = (roles: Role[], reps: string) => {
    const got = fillBlock(picker, roles, reps);
    if (got.length === 0) return;
    exercises.push(...got);
    stations.push({ count: got.length });
  };
  const variant = otmVariant(counts, quiet);
  let name: string;
  if (variant === "strength" && hasLoad(counts)) {
    name = "On The Min Strength";
    const reps = level === "MB2" ? "8-10" : "6-8";
    if (four) addSuperset(["power_lower", "power_upper"], "4-6"); // power alltaf fyrst
    addSuperset(["squat", "push_h"], reps);
    addSuperset(["pull_h", "hinge"], reps);
    addSuperset([pick(picker.rng, ["lunge", "push_v"] as Role[]), "core"], reps);
  } else if (variant === "burn" && machine) {
    name = "On The Min Burn";
    const target = machine === "treadmill" ? "45 sek hratt" : OTM_KCAL[level];
    stations.push({ machine, target, count: 0 });
    addSuperset(["squat", "push_h"], "6-8");
    if (four) stations.push({ machine, target, count: 0 });
    addSuperset(["hinge", "pull_h"], "6-8");
  } else if (variant === "power") {
    name = "On The Min Power";
    const reps = level === "MB3" ? "3-5" : "6-8";
    addSuperset(["power_upper", "core"], reps);
    addSuperset(["power_lower", "power_upper"], reps);
    addSuperset(["cardio"], "15 sek, allt í botn");
    if (four) addSuperset(["power_upper", "power_lower"], reps);
  } else {
    name = "On The Min Strength";
    addSuperset(["squat", "push_h"], "8-10");
    addSuperset(["pull_h", "hinge"], "8-10");
    addSuperset(["lunge", "core"], "8-10");
    if (four) addSuperset(["push_v", "core"], "8-10");
  }
  return {
    name,
    blocks: [
      {
        kind: "emom",
        title: `${rounds} umferðir`,
        info: `Ný stöð á hverri mínútu · ${stations.length} stöðvar × ${rounds} umferðir`,
        minutes: rounds * stations.length,
        restAfterSec: 0,
        exercises,
        rounds,
        stations,
      },
    ],
  };
}

/** Density: hringur innan 2 mín; afgangurinn er hvíld. */
function buildDensity(
  picker: Picker,
  counts: EquipmentCounts,
  level: Level,
  rounds: number,
  quiet: boolean,
): { blocks: WorkoutBlock[]; name: string } {
  const power = densityPower(counts, quiet);
  const two = rounds > 10;
  const perBlock = two ? Math.ceil(rounds / 2) : rounds;
  let layout: Role[][];
  let reps: string;
  if (power) {
    reps = level === "MB3" ? "3-5" : "4-6";
    layout = [
      ["power_lower", "power_upper", "power_lower", "power_upper"],
      ["power_upper", "power_lower", "cardio", "core"],
    ];
  } else if (level === "MB3") {
    reps = "15";
    layout = [
      ["squat", "pull_h", "push_v"],
      ["hinge", "push_h", "core"],
    ];
  } else {
    reps = level === "MB1" ? "10" : "8-10";
    layout = [
      ["squat", "hinge", "push_h", "pull_h"],
      ["lunge", "push_v", "hinge", "core"],
    ];
  }
  const n = two ? 2 : 1;
  return {
    name: power ? "Density Power" : "Density Strength",
    blocks: layout.slice(0, n).map((roles, i) => ({
      kind: "density" as const,
      title: n > 1 ? `Hringur ${i + 1}` : `${perBlock} umferðir`,
      info: `2 mín tímarammi × ${perBlock} umferðir`,
      minutes: perBlock * 2,
      restAfterSec: restAfter(i, n, 60),
      exercises: fillBlock(picker, roles, reps),
      rounds: perBlock,
      capSec: 120,
    })),
  };
}

/** Duplus: supersett 3-6-12-24 reps innan 8 mín. */
function buildDuplus(picker: Picker, supersets: number): WorkoutBlock[] {
  const layout: Role[][] = [
    ["hinge", "push_h"],
    ["squat", "pull_h"],
    [pick(picker.rng, ["push_v", "lunge"] as Role[]), "core"],
  ];
  return layout.slice(0, supersets).map((roles, i) => ({
    kind: "duplus" as const,
    title: `Tímarammi ${i + 1}`,
    info: "8 mín tímarammi · 3-6-12-24 reps",
    minutes: 8,
    restAfterSec: restAfter(i, supersets, 90),
    exercises: fillBlock(picker, roles, "3-6-12-24"),
  }));
}

/** Timed Rest-Pause: hver æfing 20/10 × 4, 90 sek hvíld á milli. */
function buildTimed(picker: Picker, count: number): WorkoutBlock[] {
  const roles: Role[] =
    count <= 4
      ? ["hinge", "push_h", "pull_h", "core"]
      : count <= 6
        ? ["hinge", "push_h", "pull_h", "squat", "push_v", "core"]
        : ["hinge", "push_h", "pull_h", "squat", "push_v", "lunge", "pull_v", "core"];
  const blocks: WorkoutBlock[] = [];
  const inWorkout = new Set<Role>();
  for (const role of roles.slice(0, count)) {
    const ex = picker.pick(role, inWorkout, "20 sek vinna / 10 sek hvíld × 4");
    if (!ex) {
      picker.notices.add(`Engin æfing fannst fyrir ${ROLE_NAME_IS[role]} með þessum búnaði.`);
      continue;
    }
    inWorkout.add(ex.role);
    blocks.push({
      kind: "timed",
      title: `Æfing ${blocks.length + 1}`,
      info: "20 sek vinna / 10 sek hvíld × 4",
      minutes: 2,
      restAfterSec: 90,
      exercises: [ex],
      rounds: 4,
      intervals: [{ workSec: 20, restSec: 10, target: "Eins margar og þú getur" }],
    });
  }
  if (blocks.length > 0) blocks[blocks.length - 1].restAfterSec = 0;
  return blocks;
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
        info: "Vinna / hvíld: 30/30 · 45/45 · 60/60 sek",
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
      info: "Vinna / hvíld: 30/30 · 45/45 · 60/60 sek. Ein æfing á hvert vinnubil.",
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

function warmupText(counts: EquipmentCounts, quiet: boolean, minutes: number, glute: boolean): string[] {
  const machine = availableMachines(counts)[0];
  const first = machine
    ? `${minutes - 2} mín rólega á ${MACHINE_NAME_IS[machine]}`
    : quiet
      ? `${minutes - 2} mín: ganga á staðnum, axlahringir og mjaðmahringir`
      : `${minutes - 2} mín: létt skokk á staðnum, axlahringir og mjaðmahringir`;
  if (glute) return [first, "Rassvirkjun með mini teygju: æfingarnar hér að neðan, 1 umferð"];
  return [first, "2 umferðir af fyrstu æfingunum, létt og 6–8 reps"];
}

// ------------------------------------------------------------------ aðalföll

export function generateTravelWorkout(input: GenerateInput): GeneratedWorkout {
  const counts = equipmentCounts(input.equipment);
  const rest = input.rest ?? null;
  const format =
    input.format && PLAN[input.format][input.minutes] != null
      ? input.format
      : chooseFormat(input.equipment, input.minutes, input.style ?? "mix", input.avoidFormats ?? [], input.seed);
  const size = PLAN[format][input.minutes] as number;
  const rng = makeRng(`${input.seed}|${format}|${input.minutes}`);
  const picker = new Picker(buildPools(input, counts), counts, rest, rng, input.recentIds ?? []);

  let name = FORMAT_NAME[format];
  let blocks: WorkoutBlock[];
  switch (format) {
    case "wave":
      blocks = buildWave(picker, rng, size, input.level);
      break;
    case "base_burn":
    case "base_strength":
      blocks = buildBase(picker, counts, input.level, size, format === "base_strength");
      break;
    case "on_the_min": {
      const r = buildOnTheMin(picker, counts, input.level, size, input.minutes, input.quiet);
      blocks = r.blocks;
      name = r.name;
      break;
    }
    case "density": {
      const r = buildDensity(picker, counts, input.level, size, input.quiet);
      blocks = r.blocks;
      name = r.name;
      break;
    }
    case "duplus":
      blocks = buildDuplus(picker, size);
      break;
    case "timed":
      blocks = buildTimed(picker, size);
      break;
    default:
      blocks = buildEndurance(picker, counts, input.level, size);
  }

  const warmupMin = warmupMinutes(input.minutes);
  const mainMin = mainMinutes(blocks);
  // Mini teygja: 2 rassæfingar í upphitun (ekki þegar fætur hvíla).
  const warmupExercises = (counts.mini_band ?? 0) > 0 ? picker.extra("glute", 2, "10") : [];
  const all: WorkoutExercise[] = [];
  for (const b of blocks) {
    if (b.base?.kind === "exercise") all.push(b.base.exercise);
    all.push(...b.exercises);
  }
  return {
    version: 2,
    format,
    name,
    description: FORMAT_DESCRIPTION[format],
    level: input.level,
    minutes: input.minutes,
    quiet: input.quiet,
    rest,
    warmupMin,
    mainMin,
    totalMin: warmupMin + mainMin,
    warmup: warmupText(counts, input.quiet, warmupMin, warmupExercises.length > 0),
    ...(warmupExercises.length > 0 ? { warmupExercises } : {}),
    blocks,
    notices: finalNotices(picker.notices, picker.pullFallback, all),
    seed: input.seed,
  };
}

/** Nafn eins og í verklýsingunni, svo hvorugt komi á óvart. */
export const generateHomeWorkout = generateTravelWorkout;

/** Allar æfingar í æfingunni (líka cardio-grunnur úr æfingu). */
export function workoutExercises(w: GeneratedWorkout): WorkoutExercise[] {
  const out: WorkoutExercise[] = [...(w.warmupExercises ?? [])];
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
