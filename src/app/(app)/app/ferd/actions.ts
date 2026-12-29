"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canUseTravel } from "@/lib/home/access";
import {
  EQUIPMENT_KEYS,
  generateTravelWorkout,
  lightWeightsFormat,
  nextFormat,
  swapExercise,
  workoutExercises,
} from "@/lib/home/generate";
import type {
  EquipmentItem,
  EquipmentKey,
  Format,
  GeneratedWorkout,
  HomeExercise,
  Level,
  Minutes,
  RestArea,
  Style,
} from "@/lib/home/types";
import type { Json } from "@/lib/types/database";

type JsonValue = NonNullable<Json>;

export type TravelRequest = {
  equipment: EquipmentItem[];
  level: Level;
  minutes: Minutes;
  quiet: boolean;
  rest: RestArea | null;
  /** „Blanda“, „Endurtekningar“ eða „Á tíma“. */
  style?: Style;
  /** „Velja sjálf/ur“: uppsetningin sem iðkandinn valdi. */
  format?: Format;
};

export type TravelResult =
  | { ok: true; id: string; workout: GeneratedWorkout; videos: Record<string, string> }
  | { ok: false; message: string };

type Supa = Awaited<ReturnType<typeof createClient>>;

const LEVELS: readonly Level[] = ["MB1", "MB2", "MB3"];
const MINUTES: readonly Minutes[] = [15, 25, 35];
const FORMATS: readonly Format[] = [
  "wave",
  "base_burn",
  "base_strength",
  "on_the_min",
  "density",
  "duplus",
  "timed",
  "endurance",
];
const STYLES: readonly Style[] = ["mix", "reps", "timed"];

// ------------------------------------------------------------------ aðgangur og inntak

async function requireAccess(): Promise<{ supabase: Supa; userId: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Ekki innskráð/ur." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, can_use_travel")
    .eq("id", user.id)
    .single();
  if (!canUseTravel(profile)) return { error: "Þú hefur ekki aðgang að Ferðaæfingu enn." };
  return { supabase, userId: user.id };
}

/** Hreinsar búnaðarlista frá vafranum: þekktir lyklar, heil tala 1–10, sameinað. */
function cleanEquipment(raw: unknown): EquipmentItem[] {
  if (!Array.isArray(raw)) return [];
  const counts = new Map<EquipmentKey, number>();
  const weights = new Map<EquipmentKey, number[]>();
  for (const it of raw.slice(0, 40)) {
    if (!it || typeof it !== "object") continue;
    const key = (it as { key?: unknown }).key;
    const count = Number((it as { count?: unknown }).count ?? 1);
    if (typeof key !== "string" || !EQUIPMENT_KEYS.includes(key as EquipmentKey)) continue;
    if (!Number.isFinite(count) || count < 1) continue;
    const k = key as EquipmentKey;
    counts.set(k, Math.min(10, (counts.get(k) ?? 0) + Math.floor(count)));
    const w = (it as { weights_kg?: unknown }).weights_kg;
    if (Array.isArray(w)) {
      const ok = w.map(Number).filter((n) => Number.isFinite(n) && n >= 0.5 && n <= 200);
      weights.set(k, [...(weights.get(k) ?? []), ...ok].slice(0, 10));
    }
  }
  return [...counts].map(([key, count]) => {
    const w = weights.get(key);
    return w && w.length ? { key, count, weights_kg: w } : { key, count };
  });
}

function cleanRequest(r: TravelRequest): TravelRequest | null {
  if (!r || typeof r !== "object") return null;
  if (!LEVELS.includes(r.level)) return null;
  if (!MINUTES.includes(r.minutes)) return null;
  const rest = r.rest === "legs" || r.rest === "upper" ? r.rest : null;
  return {
    equipment: cleanEquipment(r.equipment),
    level: r.level,
    minutes: r.minutes,
    quiet: r.quiet === true,
    rest,
    style: STYLES.includes(r.style as Style) ? r.style : "mix",
    format: FORMATS.includes(r.format as Format) ? r.format : undefined,
  };
}

// ------------------------------------------------------------------ gögn

async function loadBank(supabase: Supa): Promise<{ exercises: HomeExercise[]; videos: Map<string, string> }> {
  const { data } = await supabase
    .from("home_exercises")
    .select(
      "id, name, role, levels, equipment_options, needs_load, per_side, noisy, cue, video_id, approved, video:exercise_videos(embed_url)",
    )
    .eq("approved", true);
  const videos = new Map<string, string>();
  const exercises: HomeExercise[] = (data ?? []).map((r) => {
    const embed = (r.video as { embed_url: string | null } | null)?.embed_url;
    if (r.video_id && embed) videos.set(r.video_id, embed);
    return {
      id: r.id,
      name: r.name,
      role: r.role as HomeExercise["role"],
      levels: r.levels as Level[],
      equipment_options: r.equipment_options as HomeExercise["equipment_options"],
      needs_load: r.needs_load,
      per_side: r.per_side,
      noisy: r.noisy,
      cue: r.cue,
      video_id: r.video_id,
      approved: r.approved,
    };
  });
  return { exercises, videos };
}

/** Æfingar og uppsetningar úr síðustu þremur ferðaæfingum (forðast endurtekningu). */
async function recentWorkouts(
  supabase: Supa,
  userId: string,
  excludeId?: string,
): Promise<{ ids: string[]; formats: Format[] }> {
  let q = supabase
    .from("home_workouts")
    .select("id, format, workout")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(4);
  if (excludeId) q = q.neq("id", excludeId);
  const { data } = await q;
  const ids: string[] = [];
  const formats: Format[] = [];
  for (const row of (data ?? []).slice(0, 3)) {
    const w = row.workout as unknown as GeneratedWorkout;
    if (w?.blocks) for (const e of workoutExercises(w)) ids.push(e.exerciseId);
    if (FORMATS.includes(row.format as Format) && formats.length < 2) formats.push(row.format as Format);
  }
  return { ids, formats };
}

function videosFor(workout: GeneratedWorkout, all: Map<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of workoutExercises(workout)) {
    if (e.videoId && all.has(e.videoId)) out[e.videoId] = all.get(e.videoId)!;
  }
  return out;
}

async function create(req: TravelRequest, format: Format | undefined): Promise<TravelResult> {
  const access = await requireAccess();
  if ("error" in access) return { ok: false, message: access.error };
  const input = cleanRequest(req);
  if (!input) return { ok: false, message: "Ógilt val. Reyndu aftur." };
  const { supabase, userId } = access;

  const [{ exercises, videos }, recent] = await Promise.all([
    loadBank(supabase),
    recentWorkouts(supabase, userId),
  ]);
  if (exercises.length === 0) return { ok: false, message: "Æfingabankinn er tómur. Hafðu samband við þjálfara." };

  const workout = generateTravelWorkout({
    ...input,
    format,
    avoidFormats: recent.formats,
    exercises,
    recentIds: recent.ids,
    seed: crypto.randomUUID(),
  });

  const { data, error } = await supabase
    .from("home_workouts")
    .insert({
      user_id: userId,
      level: workout.level,
      format: workout.format,
      place: "travel",
      equipment: input.equipment as unknown as JsonValue,
      workout: workout as unknown as JsonValue,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: "Tókst ekki að vista æfinguna. Reyndu aftur." };

  return { ok: true, id: data.id, workout, videos: videosFor(workout, videos) };
}

// ------------------------------------------------------------------ aðgerðir

/** „Búa til æfingu“: valin uppsetning, annars sjálfvirkt eftir búnaði og tíma. */
export async function createTravelWorkout(req: TravelRequest): Promise<TravelResult> {
  const input = cleanRequest(req);
  if (!input) return { ok: false, message: "Ógilt val. Reyndu aftur." };
  return create(input, input.format);
}

/** „Fá aðra æfingu“: ný æfing, helst af annarri tegund. */
export async function anotherTravelWorkout(req: TravelRequest, current: Format): Promise<TravelResult> {
  const input = cleanRequest(req);
  if (!input || !FORMATS.includes(current)) return { ok: false, message: "Ógilt val. Reyndu aftur." };
  // Valdi iðkandinn uppsetningu: sama uppsetning, nýjar æfingar.
  if (input.format) return create(input, input.format);
  return create(input, nextFormat(current, input.equipment, input.minutes, input.style, crypto.randomUUID()));
}

/** „Lóðin eru of létt“: uppsetning með fleiri reps (Density), eða Timed ef óskað er „Á tíma“. */
export async function lighterTravelWorkout(req: TravelRequest): Promise<TravelResult> {
  const input = cleanRequest(req);
  if (!input) return { ok: false, message: "Ógilt val. Reyndu aftur." };
  return create(input, lightWeightsFormat(input.minutes, input.style));
}

/** „Skipta“: önnur æfing í sama hlutverki. Uppfærir vistuðu æfinguna. */
export async function swapTravelExercise(
  id: string,
  blockIndex: number,
  exerciseIndex: number,
): Promise<TravelResult> {
  const access = await requireAccess();
  if ("error" in access) return { ok: false, message: access.error };
  const { supabase, userId } = access;

  const { data: row } = await supabase
    .from("home_workouts")
    .select("id, level, equipment, workout, log_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return { ok: false, message: "Æfingin fannst ekki." };
  if (row.log_id) return { ok: false, message: "Æfingin hefur þegar verið skráð." };

  const workout = row.workout as unknown as GeneratedWorkout;
  const [{ exercises, videos }, recent] = await Promise.all([
    loadBank(supabase),
    recentWorkouts(supabase, userId, id),
  ]);
  const input = {
    equipment: cleanEquipment(row.equipment),
    level: row.level as Level,
    minutes: workout.minutes,
    format: workout.format,
    quiet: workout.quiet,
    rest: workout.rest,
    exercises,
    recentIds: recent.ids,
    seed: workout.seed,
  };
  const swapped = swapExercise(workout, input, blockIndex, exerciseIndex, crypto.randomUUID());
  if (!swapped) return { ok: false, message: "Engin önnur æfing passar við búnaðinn." };

  const { error } = await supabase
    .from("home_workouts")
    .update({ workout: swapped as unknown as JsonValue })
    .eq("id", id);
  if (error) return { ok: false, message: "Tókst ekki að vista breytinguna." };
  return { ok: true, id, workout: swapped, videos: videosFor(swapped, videos) };
}

/** Dagsetning frá vafranum (staðartími á ferðalagi), annars dagurinn í dag (UTC). */
function pickDate(local: string): string {
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(local)) return iso(today);
  const allowed = [-1, 0, 1].map((n) => iso(new Date(today.getTime() + n * 86_400_000)));
  return allowed.includes(local) ? local : iso(today);
}

export type LogResult = { ok: true } | { ok: false; message: string };

/**
 * „Klára og skrá“: ein lína í workout_logs. Tvísmellur býr ekki til tvær
 * skráningar: external_id = home:<id> er einkvæmt á notanda.
 */
export async function logTravelWorkout(id: string, rpe: number | null, localDate: string): Promise<LogResult> {
  const access = await requireAccess();
  if ("error" in access) return { ok: false, message: access.error };
  const { supabase, userId } = access;

  const { data: row } = await supabase
    .from("home_workouts")
    .select("id, level, workout, log_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return { ok: false, message: "Æfingin fannst ekki." };
  if (row.log_id) return { ok: true };

  const workout = row.workout as unknown as GeneratedWorkout;
  const externalId = `home:${id}`;
  const cleanRpe = rpe != null && Number.isInteger(rpe) && rpe >= 1 && rpe <= 10 ? rpe : null;

  let logId: string | null = null;
  const { data: inserted, error } = await supabase
    .from("workout_logs")
    .insert({
      user_id: userId,
      logged_on: pickDate(localDate),
      activity: "Ferðaæfing",
      source: "travel",
      external_id: externalId,
      level: row.level,
      rpe: cleanRpe,
      duration_min: workout.totalMin,
    })
    .select("id")
    .single();
  if (inserted) logId = inserted.id;
  else if (error?.code === "23505") {
    const { data: existing } = await supabase
      .from("workout_logs")
      .select("id")
      .eq("user_id", userId)
      .eq("external_id", externalId)
      .maybeSingle();
    logId = existing?.id ?? null;
  }
  if (!logId) return { ok: false, message: "Tókst ekki að skrá æfinguna. Reyndu aftur." };

  await supabase.from("home_workouts").update({ log_id: logId }).eq("id", id);
  revalidatePath("/app");
  revalidatePath("/app/log");
  return { ok: true };
}
