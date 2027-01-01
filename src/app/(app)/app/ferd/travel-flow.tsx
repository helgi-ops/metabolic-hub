"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import type {
  DetectedItem,
  EquipmentKey,
  Format,
  Level,
  Minutes,
  RestArea,
  Style,
  WorkoutBlock,
  WorkoutExercise,
} from "@/lib/home/types";
import {
  anotherTravelWorkout,
  createTravelWorkout,
  lighterTravelWorkout,
  logTravelWorkout,
  swapTravelExercise,
  type TravelRequest,
  type TravelResult,
} from "./actions";
import { IntervalTimer } from "./interval-timer";
import { buildTimeline, emomStations } from "@/lib/home/timeline";
import { eligibleFormats, formatsFor, structureName } from "@/lib/home/generate";
import { STRUCTURE_GUIDE } from "@/lib/home/structures";
import { fileToJpegBase64 } from "@/lib/image-resize";
import { videoToJpegFrames } from "@/lib/video-frames";

// ------------------------------------------------------------------ texti

type Item = { key: EquipmentKey; label: string; counted?: boolean };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Lóð",
    items: [
      { key: "dumbbell", label: "Handlóð", counted: true },
      { key: "kettlebell", label: "Ketilbjalla", counted: true },
      { key: "medicine_ball", label: "Þyngdarbolti", counted: true },
      { key: "barbell", label: "Stöng" },
    ],
  },
  {
    title: "Annað",
    items: [
      { key: "bench", label: "Bekkur" },
      { key: "chair", label: "Stóll / rúm" },
      { key: "resistance_band", label: "Teygja (löng)", counted: true },
      { key: "mini_band", label: "Mini teygja (lykkja)", counted: true },
      { key: "suspension", label: "Jungle Gym / TRX" },
      { key: "pull_up_bar", label: "Upphífingastöng" },
      { key: "valslide", label: "Valslide" },
      { key: "cable", label: "Kapalvél" },
    ],
  },
  {
    title: "Þoltæki",
    items: [
      { key: "treadmill", label: "Hlaupabretti" },
      { key: "bike", label: "Hjól" },
      { key: "rower", label: "Róðravél" },
      { key: "airbike", label: "Airbike" },
      { key: "ski", label: "Skíðavél" },
    ],
  },
];
const ITEMS = new Map(GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));

const FORMAT_LABEL: Record<Format, string> = {
  wave: "Wave Power/Strength",
  base_burn: "Base Burn",
  base_strength: "Base Strength",
  on_the_min: "On The Min",
  density: "Density",
  duplus: "Duplus Strength",
  timed: "Timed Rest-Pause Strength",
  endurance: "Endurance",
};

const HEAVY: readonly Format[] = ["wave", "on_the_min", "base_strength"];
const LOAD_KEYS: readonly EquipmentKey[] = ["kettlebell", "dumbbell", "barbell"];

type Choice = Style | "pick";

const STYLE_HELP: Record<Choice, string> = {
  mix: "Appið velur uppsetningu Metabolic sem passar búnaðinum.",
  reps: "Wave, Base, Density eða Duplus: reps innan tímaramma.",
  timed: "On The Min, Timed Rest-Pause eða Endurance: klukkan stýrir hverju setti.",
  pick: "Veldu uppsetninguna sjálf/ur. Ýttu á „Hvernig?“ til að sjá hvernig hún virkar.",
};

const ALL_FORMATS: Format[] = ["wave", "base_strength", "base_burn", "on_the_min", "density", "duplus", "timed", "endurance"];

/** Merking æfingar eins og á æfingablöðum Metabolic (1a, 1b …). */
function labelsFor(b: WorkoutBlock, bi: number): string[] {
  const letters = "abcdefgh";
  if (b.kind === "emom") {
    const out: string[] = [];
    (b.stations ?? []).forEach((st, si) => {
      for (let k = 0; k < st.count; k++) out.push(st.count > 1 ? `${si + 1}${letters[k]}` : `${si + 1}`);
    });
    return out;
  }
  if (b.kind === "timed") return [`${bi + 1}`];
  if (b.kind === "base_burn") return b.exercises.map((_, i) => `${i + 1}`);
  return b.exercises.map((_, i) => `${bi + 1}${letters[i]}`);
}

const MACHINE_LABEL: Record<string, string> = {
  airbike: "Airbike",
  rower: "Róðravél",
  ski: "Skíðavél",
  bike: "Hjól",
  treadmill: "Hlaupabretti",
};

const LEVEL_CHOICES: { level: Level; label: string }[] = [
  { level: "MB1", label: "Byrjandi" },
  { level: "MB2", label: "Vön/vanur" },
  { level: "MB3", label: "Mjög vön/vanur" },
];

function localDate(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ------------------------------------------------------------------ smáhlutar

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        active
          ? "border-accent bg-accent/15 text-foreground"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
            value === o.value
              ? "border-accent bg-accent/15 text-foreground"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ aðalhluti

type Step = "start" | "confirm" | "workout" | "finish" | "done";

export function TravelFlow({ initialLevel }: { initialLevel: Level | null }) {
  const [step, setStep] = useState<Step>("start");
  const [equipment, setEquipment] = useState<Partial<Record<EquipmentKey, number>>>({});
  const [minutes, setMinutes] = useState<Minutes>(25);
  const [quiet, setQuiet] = useState(false);
  const [rest, setRest] = useState<RestArea | null>(null);
  const [level, setLevel] = useState<Level | null>(initialLevel);
  const [showMore, setShowMore] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [result, setResult] = useState<Extract<TravelResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [video, setVideo] = useState<{ name: string; url: string } | null>(null);
  const [rpe, setRpe] = useState<number | null>(null);

  // Myndgreining
  const fileRef = useRef<HTMLInputElement>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState<Set<EquipmentKey>>(new Set());
  const [weights, setWeights] = useState<Partial<Record<EquipmentKey, number[]>>>({});

  // Ósk um tegund uppsetningar + teljari
  const [choice, setChoice] = useState<Choice>("mix");
  const [chosen, setChosen] = useState<Format | null>(null);
  const [guideOpen, setGuideOpen] = useState<Format | null>(null);
  const [howOpen, setHowOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);

  const selected = (Object.entries(equipment) as [EquipmentKey, number][]).filter(([, n]) => n > 0);

  const equipmentItems = selected.map(([key, count]) => ({ key, count }));
  const available = eligibleFormats(equipmentItems, minutes);
  const pickedFormat = choice === "pick" && chosen && available.includes(chosen) ? chosen : undefined;

  function request(): TravelRequest | null {
    if (!level) return null;
    if (choice === "pick" && !pickedFormat) return null;
    return {
      equipment: selected.map(([key, count]) =>
        weights[key]?.length ? { key, count, weights_kg: weights[key] } : { key, count },
      ),
      level,
      minutes,
      quiet,
      rest,
      style: choice === "pick" ? "mix" : choice,
      format: pickedFormat,
    };
  }

  function run(key: string, fn: () => Promise<TravelResult>) {
    setError(null);
    setBusyKey(key);
    startTransition(async () => {
      const r = await fn();
      setBusyKey(null);
      if (r.ok) {
        setResult(r);
        setStep("workout");
        if (key !== "swap") window.scrollTo({ top: 0, behavior: "smooth" });
      } else setError(r.message);
    });
  }

  function toggleItem(key: EquipmentKey) {
    setEquipment((e) => ({ ...e, [key]: e[key] ? 0 : ITEMS.get(key)?.counted ? 2 : 1 }));
  }

  function changeCount(key: EquipmentKey, delta: number) {
    setEquipment((e) => ({ ...e, [key]: Math.max(0, Math.min(10, (e[key] ?? 0) + delta)) }));
  }

  async function onFiles(list: FileList | null) {
    const files = list ? Array.from(list) : [];
    if (fileRef.current) fileRef.current.value = "";
    if (files.length === 0) return;
    setError(null);
    setScanBusy(true);
    try {
      const vid = files.find((f) => f.type.startsWith("video/"));
      const images = vid
        ? await videoToJpegFrames(vid, 6)
        : await Promise.all(
            files
              .filter((f) => f.type.startsWith("image/") || f.type === "")
              .slice(0, 3)
              .map((f) => fileToJpegBase64(f, 1568, 0.8)),
          );
      if (images.length === 0) throw new Error("Engin mynd fannst.");
      const res = await fetch("/api/home/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      });
      const body = (await res.json().catch(() => ({}))) as { items?: DetectedItem[]; error?: string };
      if (!res.ok || !body.items) {
        setError(body.error ?? "Þetta tókst ekki. Reyndu aftur eða veldu búnað af lista.");
        return;
      }
      const eq: Partial<Record<EquipmentKey, number>> = {};
      const w: Partial<Record<EquipmentKey, number[]>> = {};
      const unsure = new Set<EquipmentKey>();
      for (const it of body.items) {
        eq[it.key] = it.count;
        if (it.weights_kg.length) w[it.key] = it.weights_kg;
        if (!it.certain) unsure.add(it.key);
      }
      setEquipment(eq);
      setWeights(w);
      setUncertain(unsure);
      setScanNote(
        body.items.length === 0
          ? "Ég sá engan æfingabúnað. Bættu við af lista, eða haltu áfram með líkamsþyngd."
          : "Þetta sá ég. Lagaðu ef eitthvað er rangt.",
      );
      setShowAdd(body.items.length === 0);
      setStep("confirm");
    } catch {
      setError("Gat ekki lesið myndina. Reyndu aftur eða veldu búnað af lista.");
    } finally {
      setScanBusy(false);
    }
  }

  function forget(key: EquipmentKey) {
    setUncertain((u) => {
      const n = new Set(u);
      n.delete(key);
      return n;
    });
  }

  function reset() {
    setResult(null);
    setRpe(null);
    setError(null);
    setStep("confirm");
  }

  // ---------------------------------------------------------------- 1. byrjun
  if (step === "start") {
    return (
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={scanBusy}
          onClick={() => fileRef.current?.click()}
          className="w-full rounded-2xl border border-accent bg-accent/15 px-5 py-7 text-left transition hover:bg-accent/25 disabled:opacity-70"
        >
          <span className="block text-lg font-bold">
            {scanBusy ? "Skoða búnaðinn …" : "📷 Sýndu mér hvað þú hefur"}
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {scanBusy
              ? "Þetta tekur nokkrar sekúndur."
              : "Taktu 1–3 myndir eða stutt myndband af búnaðinum. Myndirnar eru ekki vistaðar."}
          </span>
        </button>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <button
            type="button"
            disabled={scanBusy}
            onClick={() => {
              setUncertain(new Set());
              setScanNote(null);
              setShowAdd(true);
              setStep("confirm");
            }}
            className="text-accent hover:underline"
          >
            Velja af lista
          </button>
          <button
            type="button"
            disabled={scanBusy}
            onClick={() => {
              setEquipment({});
              setWeights({});
              setUncertain(new Set());
              setScanNote(null);
              setShowAdd(false);
              setStep("confirm");
            }}
            className="text-accent hover:underline"
          >
            Enginn búnaður
          </button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Hættu ef þú finnur verk. Ef þú ert með meiðsli, talaðu við þjálfara eða heilbrigðisstarfsmann áður en
          þú byrjar.
        </p>
      </div>
    );
  }

  // ---------------------------------------------------------------- 2. staðfesting
  if (step === "confirm") {
    const req = request();
    return (
      <div className="space-y-6">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Búnaðurinn þinn</h2>
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="text-sm text-accent hover:underline"
            >
              {showAdd ? "Loka lista" : "+ Bæta við"}
            </button>
          </div>
          {scanNote && <p className="mb-2 text-sm text-muted-foreground">{scanNote}</p>}
          {selected.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
              Enginn búnaður. Æfingin notar líkamsþyngd.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {selected.map(([key, n]) => {
                const item = ITEMS.get(key);
                const unsure = uncertain.has(key);
                const kg = weights[key];
                return (
                  <li
                    key={key}
                    className={`flex flex-wrap items-center gap-1.5 rounded-full border py-1 pr-1 pl-3 text-sm ${
                      unsure ? "border-amber-400/70 bg-amber-400/10" : "border-accent/50 bg-accent/10"
                    }`}
                  >
                    <span>
                      {item?.label ?? key}
                      {kg?.length ? (
                        <span className="text-muted-foreground"> · {kg.map((n) => String(n).replace(".", ",")).join("/")} kg</span>
                      ) : null}
                    </span>
                    {unsure && (
                      <button
                        type="button"
                        onClick={() => forget(key)}
                        className="rounded-full border border-amber-400/70 px-2 py-0.5 text-xs"
                        title="Já, þetta er rétt"
                      >
                        Er þetta rétt? ✓
                      </button>
                    )}
                    {item?.counted && (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Færri"
                          onClick={() => changeCount(key, -1)}
                          className="h-6 w-6 rounded-full border border-border text-xs"
                        >
                          −
                        </button>
                        <span className="w-4 text-center font-mono text-xs">{n}</span>
                        <button
                          type="button"
                          aria-label="Fleiri"
                          onClick={() => changeCount(key, 1)}
                          className="h-6 w-6 rounded-full border border-border text-xs"
                        >
                          +
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Fjarlægja ${item?.label ?? key}`}
                      onClick={() => {
                        setEquipment((e) => ({ ...e, [key]: 0 }));
                        forget(key);
                      }}
                      className="h-6 w-6 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {showAdd && (
            <div className="mt-3 space-y-3 rounded-2xl border border-border bg-muted p-4">
              {GROUPS.map((g) => (
                <div key={g.title}>
                  <div className="mb-1.5 text-xs tracking-wide text-muted-foreground uppercase">{g.title}</div>
                  <div className="flex flex-wrap gap-2">
                    {g.items.map((i) => (
                      <Chip
                        key={i.key}
                        active={!!equipment[i.key]}
                        onClick={() => {
                          toggleItem(i.key);
                          forget(i.key);
                        }}
                      >
                        {i.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">Tími</h2>
          <Segmented<Minutes>
            value={minutes}
            onChange={setMinutes}
            options={[
              { value: 15, label: "15 mín" },
              { value: 25, label: "25 mín" },
              { value: 35, label: "35 mín" },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">Uppsetning</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ["mix", "Blanda"],
                ["reps", "Endurtekningar"],
                ["timed", "Á tíma"],
                ["pick", "Velja sjálf/ur"],
              ] as [Choice, string][]
            ).map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => setChoice(v)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  choice === v
                    ? "border-accent bg-accent/15 text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{STYLE_HELP[choice]}</p>
          {choice === "pick" && (
            <ul className="mt-3 space-y-2">
              {ALL_FORMATS.map((f) => {
                const ok = available.includes(f);
                const why = !formatsFor(minutes).includes(f)
                  ? `Ekki í boði í ${minutes} mín`
                  : "Passar ekki þessum búnaði";
                const guide = STRUCTURE_GUIDE[f];
                const active = pickedFormat === f;
                return (
                  <li
                    key={f}
                    className={`rounded-2xl border p-3 transition ${
                      active ? "border-accent bg-accent/10" : ok ? "border-border" : "border-border opacity-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        disabled={!ok}
                        onClick={() => setChosen(f)}
                        className="min-w-0 flex-1 text-left disabled:cursor-not-allowed"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <span
                            className={`inline-block h-4 w-4 shrink-0 rounded-full border ${
                              active ? "border-accent bg-accent" : "border-border"
                            }`}
                          />
                          {structureName(f, equipmentItems, quiet)}
                        </span>
                        <span className="mt-0.5 block pl-6 text-sm text-muted-foreground">
                          {ok ? guide.tagline : why}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuideOpen(guideOpen === f ? null : f)}
                        className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                        aria-expanded={guideOpen === f}
                      >
                        {guideOpen === f ? "Loka" : "Hvernig?"}
                      </button>
                    </div>
                    {guideOpen === f && (
                      <ol className="mt-2 list-decimal space-y-1 pl-10 text-sm">
                        {guide.how.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ol>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {!initialLevel && (
          <section>
            <h2 className="mb-2 text-sm font-semibold">Hversu vön/vanur ertu?</h2>
            <Segmented<Level>
              value={level}
              onChange={setLevel}
              options={LEVEL_CHOICES.map((c) => ({ value: c.level, label: c.label }))}
            />
          </section>
        )}

        <section>
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {showMore ? "▾" : "▸"} Fleiri valkostir
          </button>
          {showMore && (
            <div className="mt-3 space-y-4 rounded-2xl border border-border p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={quiet}
                  onChange={(e) => setQuiet(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-accent"
                />
                <span>
                  <span className="block text-sm font-medium">Hljóðlátt</span>
                  <span className="block text-xs text-muted-foreground">
                    Engin hopp eða slams, t.d. á hótelherbergi.
                  </span>
                </span>
              </label>
              <div>
                <div className="mb-1.5 text-sm font-medium">Hvíla í dag</div>
                <Segmented<"none" | RestArea>
                  value={rest ?? "none"}
                  onChange={(v) => setRest(v === "none" ? null : v)}
                  options={[
                    { value: "none", label: "Ekkert" },
                    { value: "legs", label: "Fætur" },
                    { value: "upper", label: "Efri hluta" },
                  ]}
                />
              </div>
              {initialLevel && (
                <div>
                  <div className="mb-1.5 text-sm font-medium">Stig</div>
                  <Segmented<Level>
                    value={level}
                    onChange={setLevel}
                    options={(["MB1", "MB2", "MB3"] as Level[]).map((l) => ({ value: l, label: l }))}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {choice === "pick" && !pickedFormat && (
          <p className="text-sm text-amber-400/90">Veldu uppsetningu hér að ofan.</p>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setStep("start")}
            className="rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
          >
            Til baka
          </button>
          <button
            type="button"
            disabled={!req || pending}
            onClick={() => req && run("create", () => createTravelWorkout(req))}
            className="flex-1 rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground hover:opacity-90 transition disabled:opacity-50"
          >
            {busyKey === "create" ? "Bý til æfingu …" : "Búa til æfingu"}
          </button>
        </div>
      </div>
    );
  }

  if (!result) return null;
  const w = result.workout;
  const req = request();

  // ---------------------------------------------------------------- 4–5. skráning
  if (step === "finish" || step === "done") {
    return (
      <div className="space-y-5">
        {step === "done" ? (
          <div className="rounded-2xl border border-accent/40 bg-accent/10 p-5">
            <div className="text-lg font-bold">Vel gert! Æfingin er skráð.</div>
            <p className="mt-1 text-sm text-muted-foreground">
              {w.name ?? FORMAT_LABEL[w.format]} · {w.totalMin} mín er komin í Æfingadagbókina.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/app/log" className="rounded-xl border border-border px-4 py-2 text-sm hover:border-accent">
                Opna dagbók
              </Link>
              <button
                type="button"
                onClick={reset}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:border-accent"
              >
                Ný æfing
              </button>
            </div>
          </div>
        ) : (
          <>
            <div>
              <h2 className="text-lg font-bold">Hversu erfitt var þetta?</h2>
              <p className="text-sm text-muted-foreground">RPE 1–10. Má sleppa.</p>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRpe(rpe === n ? null : n)}
                  className={`rounded-xl border py-3 font-mono text-sm transition ${
                    rpe === n ? "border-accent bg-accent/15" : "border-border text-muted-foreground"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep("workout")}
                className="rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
              >
                Til baka
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setError(null);
                  startTransition(async () => {
                    const r = await logTravelWorkout(result.id, rpe, localDate());
                    if (r.ok) setStep("done");
                    else setError(r.message);
                  });
                }}
                className="flex-1 rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground hover:opacity-90 transition disabled:opacity-50"
              >
                {pending ? "Skrái …" : "Skrá æfinguna"}
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------- 3. æfingin
  const needsAnchor = selected.some(([k]) => k === "resistance_band" || k === "suspension");
  const canLighter = HEAVY.includes(w.format) && selected.some(([k]) => LOAD_KEYS.includes(k));

  function exerciseRow(e: WorkoutExercise, bi: number, ei: number | null, label?: string) {
    const url = e.videoId ? result!.videos[e.videoId] : undefined;
    const key = `${bi}:${ei}`;
    return (
      <li key={`${e.exerciseId}-${key}`} className="flex items-start justify-between gap-3 py-2.5">
        <div className="min-w-0">
          <div className="font-medium">
            {label && <span className="mr-1.5 font-mono text-xs text-accent">{label}</span>}
            {e.name}
          </div>
          <div className="text-xs text-muted-foreground">
            {e.reps}
            {e.reps.endsWith("reps") || /[a-zá-þ]/i.test(e.reps) ? "" : " reps"}
            {e.perSide ? " · á hvora hlið" : ""}
          </div>
          {e.cue && <div className="mt-1 text-xs text-muted-foreground">{e.cue}</div>}
          {e.videoNote && <div className="mt-1 text-xs text-amber-400/90">{e.videoNote}</div>}
        </div>
        <div className="flex shrink-0 gap-1.5">
          {url && (
            <button
              type="button"
              onClick={() => setVideo({ name: e.name, url })}
              className="rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent"
              aria-label={`Myndband: ${e.name}`}
            >
              ▶
            </button>
          )}
          {ei != null && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run("swap", () => swapTravelExercise(result!.id, bi, ei))}
              className="rounded-lg border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              {busyKey === "swap" ? "…" : "Skipta"}
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">{w.name ?? FORMAT_LABEL[w.format]}</h2>
        <span className="text-sm text-muted-foreground">
          {w.totalMin} mín · {w.level}
          {w.quiet ? " · hljóðlátt" : ""}
        </span>
      </header>
      {w.description && <p className="-mt-3 text-sm text-muted-foreground">{w.description}</p>}
      <div className="-mt-2">
        <button
          type="button"
          onClick={() => setHowOpen((o) => !o)}
          className="text-sm text-accent hover:underline"
          aria-expanded={howOpen}
        >
          {howOpen ? "▾" : "▸"} Hvernig virkar {w.name ?? FORMAT_LABEL[w.format]}?
        </button>
        {howOpen && (
          <ol className="mt-2 list-decimal space-y-1 rounded-xl border border-border bg-muted px-4 py-3 pl-8 text-sm">
            {STRUCTURE_GUIDE[w.format].how.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        )}
      </div>
      <button
        type="button"
        onClick={() => setTimerOpen(true)}
        className="w-full rounded-xl bg-accent px-4 py-3.5 text-lg font-semibold text-accent-foreground hover:opacity-90"
      >
        ▶ Byrja með tímamæli
      </button>

      {w.notices.length > 0 && (
        <ul className="space-y-1 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm">
          {w.notices.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {needsAnchor && (
        <p className="rounded-xl border border-border px-4 py-3 text-xs text-muted-foreground">
          Festu teygjuna eða JG/TRX á örugga festingu, t.d. lokaða hurð sem opnast frá þér. Aldrei á
          húsgögn sem geta færst.
        </p>
      )}

      <section className="rounded-2xl border border-border bg-muted p-4">
        <div className="text-xs tracking-wide text-muted-foreground uppercase">Upphitun · {w.warmupMin} mín</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {w.warmup.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {w.warmupExercises && w.warmupExercises.length > 0 && (
          <ul className="mt-2 divide-y divide-border">
            {w.warmupExercises.map((e) => exerciseRow(e, -1, null))}
          </ul>
        )}
      </section>

      {w.blocks.map((b, bi) => {
        const labels = labelsFor(b, bi);
        return (
          <section key={bi} className="rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{b.title}</h3>
              {b.info && <span className="text-xs text-muted-foreground">{b.info}</span>}
            </div>

            {b.base?.kind === "machine" && (
              <p className="mt-2 text-sm">
                <span className="mr-1.5 font-mono text-xs text-accent">Base</span>
                <span className="font-medium">{MACHINE_LABEL[b.base.machine]}</span> · {b.base.target}
              </p>
            )}
            {b.base?.kind === "exercise" && (
              <ul className="mt-1">{exerciseRow(b.base.exercise, bi, null, "Base")}</ul>
            )}

            {b.kind === "endurance" && b.intervals && (
              <div className="mt-2 text-sm">
                {b.machines && b.machines.length > 0 && (
                  <p>
                    Á {[...new Set(b.machines)].map((m) => MACHINE_LABEL[m]).join(" og ")}, {b.rounds} hringir.
                  </p>
                )}
                <ul className="mt-1 grid grid-cols-3 gap-2 text-center text-xs">
                  {b.intervals.map((iv) => (
                    <li key={iv.workSec} className="rounded-lg border border-border px-2 py-1.5">
                      <div className="font-mono">{iv.workSec} sek</div>
                      <div className="text-muted-foreground">{iv.target}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {b.kind === "emom" ? (
              <div className="mt-1 divide-y divide-border">
                {emomStations(b).map((st, si) => {
                  const start = (b.stations ?? []).slice(0, si).reduce((n, x) => n + x.count, 0);
                  return (
                    <div key={si} className="py-1">
                      <div className="pt-1.5 text-xs text-muted-foreground">Mínúta {si + 1}</div>
                      {st.exercises.length === 0 ? (
                        <p className="py-2 text-sm">
                          <span className="mr-1.5 font-mono text-xs text-accent">{si + 1}</span>
                          {st.list[0]}
                        </p>
                      ) : (
                        <ul>{st.exercises.map((e, k) => exerciseRow(e, bi, start + k, labels[start + k]))}</ul>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              b.exercises.length > 0 && (
                <ul className="mt-1 divide-y divide-border">
                  {b.exercises.map((e, ei) => exerciseRow(e, bi, ei, b.kind === "endurance" ? undefined : labels[ei]))}
                </ul>
              )
            )}
            {b.restAfterSec > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Hvíld {b.restAfterSec >= 60 ? `${b.restAfterSec / 60} mín` : `${b.restAfterSec} sek`} á eftir
              </p>
            )}
          </section>
        );
      })}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setStep("finish")}
          className="w-full rounded-xl border border-accent px-4 py-3 font-semibold text-foreground hover:bg-accent/10"
        >
          Klára og skrá
        </button>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!req || pending}
            onClick={() => req && run("another", () => anotherTravelWorkout(req, w.format))}
            className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm hover:border-accent disabled:opacity-50"
          >
            {busyKey === "another" ? "Augnablik …" : pickedFormat ? "Aðrar æfingar" : "Fá aðra æfingu"}
          </button>
          {canLighter && (
            <button
              type="button"
              disabled={!req || pending}
              onClick={() => req && run("lighter", () => lighterTravelWorkout(req))}
              className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm hover:border-accent disabled:opacity-50"
            >
              {busyKey === "lighter" ? "Augnablik …" : "Lóðin eru of létt"}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="w-full text-sm text-muted-foreground hover:text-foreground"
        >
          Breyta búnaði eða tíma
        </button>
      </div>

      {timerOpen && (
        <IntervalTimer
          segments={buildTimeline(w)}
          videos={result!.videos}
          onClose={() => setTimerOpen(false)}
          onFinish={() => {
            setTimerOpen(false);
            setStep("finish");
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {video && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setVideo(null)}
        >
          <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold text-white">{video.name}</h2>
              <button onClick={() => setVideo(null)} className="text-sm text-white/70 hover:text-white">
                Loka ✕
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
              {/\.mp4($|\?)/.test(video.url) ? (
                <video src={video.url} autoPlay loop muted playsInline controls className="h-full w-full object-contain" />
              ) : (
                <iframe
                  src={video.url}
                  title={video.name}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
