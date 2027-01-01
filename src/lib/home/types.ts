// Ferðaæfing: tegundir sem smiðurinn (generate.ts), API-leiðin og viðmótið deila.
// Aðeins tegundir hér (engin keyrslugildi), svo hægt sé að flytja þær inn hvar sem er.

export type EquipmentKey =
  | "kettlebell"
  | "dumbbell"
  | "barbell"
  | "resistance_band"
  | "mini_band"
  | "medicine_ball"
  | "suspension"
  | "valslide"
  | "bench"
  | "pull_up_bar"
  | "chair"
  | "cable"
  | "airbike"
  | "rower"
  | "bike"
  | "ski"
  | "treadmill";

/** Staðfestur búnaður. Þyngdir eru aldrei giskaðar; tómt fylki ef óþekkt. */
export type EquipmentItem = {
  key: EquipmentKey;
  count: number;
  weights_kg?: number[];
};

/** Búnaður sem myndgreining fann. Notandinn staðfestir alltaf áður en æfing er búin til. */
export type DetectedItem = {
  key: EquipmentKey;
  count: number;
  weights_kg: number[];
  /** false ef líkanið var í vafa um tegund eða fjölda („Er þetta rétt?“). */
  certain: boolean;
};

export type Level = "MB1" | "MB2" | "MB3";
/**
 * Uppsetningar Metabolic (supabase/data/structures.json), aðlagaðar að ferðaæfingu.
 * Sjá docs/heimaaefing-lysing.md, kafla 8.
 */
export type Format =
  | "wave"
  | "base_burn"
  | "base_strength"
  | "on_the_min"
  | "density"
  | "duplus"
  | "timed"
  | "endurance";

/** „Endurtekningar“ = tímarammar með reps; „Á tíma“ = klukkan stýrir hverju setti. */
export type Style = "mix" | "reps" | "timed";
export type Minutes = 15 | 25 | 35;
export type RestArea = "legs" | "upper";

export type Role =
  | "power_lower"
  | "power_upper"
  | "squat"
  | "lunge"
  | "hinge"
  | "push_h"
  | "push_v"
  | "pull_h"
  | "pull_v"
  | "core"
  | "cardio"
  /** Rassæfingar með mini teygju: upphitun og core-sæti. */
  | "glute";

/** Einn kostur þarf að passa að fullu, líka fjöldinn. `{}` = enginn búnaður. */
export type EquipmentOption = Partial<Record<EquipmentKey, number>>;

/** Lína úr `home_exercises`. */
export type HomeExercise = {
  id: string;
  name: string;
  role: Role;
  levels: Level[];
  equipment_options: EquipmentOption[];
  needs_load: boolean;
  per_side: boolean;
  noisy: boolean;
  cue: string | null;
  video_id: string | null;
  approved: boolean;
};

export type CardioMachine = "airbike" | "rower" | "ski" | "bike" | "treadmill";

export type GenerateInput = {
  equipment: EquipmentItem[];
  level: Level;
  minutes: Minutes;
  /** Valfrjálst. Annars velur `chooseFormat`. Ógilt val fyrir tímann víkur líka fyrir `chooseFormat`. */
  format?: Format;
  /** Óskir notandans um tegund uppsetninga; „mix“ ef ekkert. */
  style?: Style;
  /** Tegundir síðustu æfinga; forðast ef annað er í boði. */
  avoidFormats?: Format[];
  quiet: boolean;
  rest?: RestArea | null;
  exercises: HomeExercise[];
  /** Æfingar úr síðustu þremur æfingum notandans; forðast ef hægt er. */
  recentIds?: string[];
  seed: string;
};

export type WorkoutExercise = {
  exerciseId: string;
  name: string;
  /** Hlutverkið sem æfingin fyllir í raun. */
  role: Role;
  /** Hlutverkið sem uppsetningin bað um (getur verið annað ef varaleið var notuð). */
  requestedRole: Role;
  reps: string;
  perSide: boolean;
  cue: string | null;
  videoId: string | null;
  /** Búnaðarkosturinn sem passaði. */
  uses: EquipmentOption;
  /** Myndbandið sýnir annan búnað en notaður er (t.d. ketilbjöllu í stað handlóðs). */
  videoNote?: string;
};

export type CardioBase =
  | { kind: "machine"; machine: CardioMachine; target: string }
  | { kind: "exercise"; exercise: WorkoutExercise; target: string };

export type WorkoutBlock = {
  kind: "triset" | "base_burn" | "endurance" | "emom" | "density" | "duplus" | "timed";
  title: string;
  /** Tímarammi blokkar í mínútum. */
  minutes: number;
  /** Hvíld eftir blokkina í sekúndum (0 eftir síðustu). */
  restAfterSec: number;
  /** Base Burn: cardio-grunnur í upphafi hvers hrings. */
  base?: CardioBase;
  exercises: WorkoutExercise[];
  /** Stutt lýsing á framkvæmd, eins og á æfingablöðum Metabolic. */
  info?: string;
  /**
   * On The Min: stöðvarnar í röð, ein á hverri mínútu. `count` æfingar úr
   * `exercises` (í röð), eða þoltæki með markmiði (count 0).
   */
  stations?: { machine?: CardioMachine; target?: string; count: number }[];
  /** Density: tímarammi hvers hrings í sek. */
  capSec?: number;
  /** Endurance/Density/On The Min/Timed: hringir (sett). Endurance/Timed: bil (vinna/hvíld í sek). */
  rounds?: number;
  intervals?: { workSec: number; restSec: number; target: string }[];
  /** Endurance með tæki: hvaða tæki í hverjum hring. */
  machines?: CardioMachine[];
};

export type GeneratedWorkout = {
  version: 1 | 2;
  format: Format;
  /** v2: heiti uppsetningar, t.d. „On The Min Strength“. */
  name?: string;
  /** v2: ein lína um hvernig uppsetningin virkar. */
  description?: string;
  level: Level;
  minutes: Minutes;
  quiet: boolean;
  rest: RestArea | null;
  warmupMin: number;
  mainMin: number;
  totalMin: number;
  warmup: string[];
  /** Rassvirkjun í upphitun (þegar mini teygja er til). */
  warmupExercises?: WorkoutExercise[];
  blocks: WorkoutBlock[];
  /** Skilaboð til notandans, t.d. um varaleið í togi. */
  notices: string[];
  seed: string;
};
