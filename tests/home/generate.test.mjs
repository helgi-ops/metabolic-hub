// Próf fyrir ferðaæfingasmiðinn (src/lib/home/generate.ts).
// Keyrt með: npm run test:home   (node --test, engin aukapakki)
//
// Bankinn er lesinn úr docs/heimaaefing-merkingar.csv. Línur merktar „já“ í
// taka_med teljast samþykktar; „?“ og „nei“ teljast ósamþykktar. Þegar bankinn
// er kominn í home_exercises má skipta yfir í útflutning þaðan.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  availableMachines,
  chooseFormat,
  displayName,
  eligibleFormats,
  equipmentCounts,
  formatsFor,
  generateTravelWorkout,
  isPowerRole,
  lightWeightsFormat,
  matchingOption,
  nextFormat,
  PULL_NOTICE,
  structureName,
  WAVE_SCHEMES,
  swapExercise,
  workoutExercises,
} from "../../src/lib/home/generate.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

import { loadBank } from "./bank.mjs";

const BANK = loadBank();
const BY_ID = new Map(BANK.map((e) => [e.id, e]));

// ------------------------------------------------------------------ prófunarbúnaður

const ALL_KEYS = [
  "kettlebell", "dumbbell", "barbell", "resistance_band", "mini_band", "medicine_ball", "suspension",
  "valslide", "bench", "pull_up_bar", "chair", "cable", "airbike", "rower", "bike", "ski", "treadmill",
];

const EQUIPMENT = {
  enginn: [],
  "ein ketilbjalla": [{ key: "kettlebell", count: 1, weights_kg: [16] }],
  "tvö handlóð": [{ key: "dumbbell", count: 2, weights_kg: [12, 12] }],
  teygja: [{ key: "resistance_band", count: 1 }],
  "mini teygjur": [{ key: "mini_band", count: 2 }],
  "handlóð + bekkur": [
    { key: "dumbbell", count: 2 },
    { key: "bench", count: 1 },
  ],
  allt: ALL_KEYS.map((key) => ({ key, count: 2 })),
  hótelsalur: [
    { key: "dumbbell", count: 2 },
    { key: "bench", count: 1 },
    { key: "treadmill", count: 1 },
  ],
  hótelherbergi: [{ key: "chair", count: 1 }],
};

const LEVELS = ["MB1", "MB2", "MB3"];
const MINUTES = [15, 25, 35];
const RESTS = [null, "legs", "upper"];
const SEEDS = ["a", "b", "c"];
const RESTED = {
  legs: new Set(["power_lower", "squat", "lunge", "hinge", "cardio"]),
  upper: new Set(["power_upper", "push_h", "push_v", "pull_h", "pull_v"]),
};
const EXPECTED_TOTAL = {
  wave: { 25: 23, 35: 33 },
  base_burn: { 15: 13, 25: 27 },
  base_strength: { 15: 13, 25: 27 },
  on_the_min: { 15: 15, 25: 23, 35: 33 },
  density: { 15: 15, 25: 25, 35: 34 },
  duplus: { 25: 22.5, 35: 32 },
  timed: { 15: 15.5, 25: 24.5, 35: 31.5 },
  endurance: { 25: 23, 35: 32 },
};
const REPS_FORMATS = ["wave", "base_burn", "base_strength", "density", "duplus"];
const TIMED_FORMATS = ["on_the_min", "timed", "endurance"];

function* combinations() {
  for (const [eqName, equipment] of Object.entries(EQUIPMENT))
    for (const level of LEVELS)
      for (const minutes of MINUTES)
        for (const format of [undefined, ...formatsFor(minutes)])
          for (const quiet of [false, true])
            for (const rest of RESTS)
              for (const seed of SEEDS)
                yield { eqName, input: { equipment, level, minutes, format, quiet, rest, exercises: BANK, recentIds: [], seed } };
}

function label({ eqName, input }) {
  return `${eqName} · ${input.level} · ${input.minutes} mín · ${input.format ?? "sjálfvirkt"} · ${input.quiet ? "hljóðlátt" : "venjulegt"} · hvíla=${input.rest ?? "-"} · ${input.seed}`;
}

// ------------------------------------------------------------------ allar samsetningar

test("allar samsetningar: búnaður, stig, samþykki, hljóð, hvíld og röð", () => {
  let count = 0;
  for (const combo of combinations()) {
    const { input } = combo;
    const w = generateTravelWorkout(input);
    const where = label(combo);
    const counts = equipmentCounts(input.equipment);
    count++;

    assert.ok(formatsFor(input.minutes).includes(w.format), `${where}: tegund ekki í boði`);
    if (input.format) assert.equal(w.format, input.format, `${where}: hunsaði valda tegund`);
    assert.equal(w.totalMin, EXPECTED_TOTAL[w.format][input.minutes], `${where}: tími`);
    assert.equal(w.warmupMin, input.minutes === 15 ? 3 : 5, `${where}: upphitun`);

    const exs = workoutExercises(w);
    const ids = exs.map((e) => e.exerciseId);
    assert.equal(new Set(ids).size, ids.length, `${where}: sama æfing tvisvar`);

    for (const e of exs) {
      const ex = BY_ID.get(e.exerciseId);
      assert.ok(ex, `${where}: óþekkt æfing ${e.name}`);
      assert.ok(ex.approved, `${where}: ósamþykkt ${ex.name}`);
      assert.ok(ex.levels.includes(input.level), `${where}: ${ex.name} er yfir stigi`);
      assert.ok(matchingOption(ex, counts), `${where}: ${ex.name} krefst búnaðar sem vantar`);
      assert.deepEqual(matchingOption(ex, counts), e.uses, `${where}: rangur búnaðarkostur`);
      if (input.quiet) assert.ok(!ex.noisy, `${where}: ${ex.name} er hávaðasöm`);
      if (input.rest) assert.ok(!RESTED[input.rest].has(ex.role), `${where}: ${ex.name} reynir á hvíldan hluta`);
    }

    // Vélar: aðeins staðfest tæki.
    const machines = new Set(availableMachines(counts));
    for (const b of w.blocks) {
      if (b.base?.kind === "machine") assert.ok(machines.has(b.base.machine), `${where}: tæki vantar`);
      for (const m of b.machines ?? []) assert.ok(machines.has(m), `${where}: tæki vantar`);
    }

    // Smíð hverrar uppsetningar.
    for (const b of w.blocks) {
      if (b.kind === "emom") {
        const n = (b.stations ?? []).reduce((a, st) => a + st.count, 0);
        assert.equal(n, b.exercises.length, `${where}: stöðvar og æfingar passa ekki`);
        assert.equal(b.minutes, (b.stations ?? []).length * b.rounds, `${where}: On The Min tími`);
      }
      if (b.kind === "duplus") assert.ok(b.exercises.every((e) => e.reps === "3-6-12-24" || /sek/.test(e.reps)), `${where}: Duplus reps`);
      if (b.kind === "timed") {
        assert.equal(b.exercises.length, 1, `${where}: Timed ein æfing á blokk`);
        assert.deepEqual([b.rounds, b.intervals[0].workSec, b.intervals[0].restSec], [4, 20, 10], `${where}: Timed 20/10 × 4`);
      }
      if (b.kind === "density") assert.equal(b.capSec, 120, `${where}: Density 2 mín`);
      if (w.format === "base_strength") assert.equal(b.base?.kind, "exercise", `${where}: Base Strength án grunns`);
    }
    assert.ok(w.name && w.description, `${where}: heiti eða lýsing vantar`);
    assert.equal(w.name, structureName(w.format, input.equipment, input.quiet), `${where}: heiti á valskjá passar ekki`);

    // On The Min Strength: power aðeins á fyrstu stöð (power alltaf fyrst).
    if (w.name === "On The Min Strength" && w.blocks[0].stations) {
      const first = w.blocks[0].stations[0].count;
      w.blocks[0].exercises.slice(first).forEach((e) => assert.ok(!isPowerRole(e.requestedRole), `${where}: power eftir styrk`));
    }

    // Power alltaf fremst í Wave: fyrsta þrísett biður um power og power kemur aldrei síðar.
    if (w.format === "wave") {
      const [first, ...later] = w.blocks;
      assert.ok(first.exercises.every((e) => isPowerRole(e.requestedRole)), `${where}: fyrsta þrísett er ekki power`);
      for (const b of later)
        for (const e of b.exercises) assert.ok(!isPowerRole(e.role), `${where}: power eftir styrk (${e.name})`);
    }
  }
  assert.ok(count > 8000, `aðeins ${count} samsetningar`);
});

test("sama seed gefur alltaf sömu æfingu, óháð röð bankans", () => {
  const input = { equipment: EQUIPMENT.hótelsalur, level: "MB2", minutes: 35, quiet: false, exercises: BANK, seed: "x1" };
  const a = generateTravelWorkout(input);
  const b = generateTravelWorkout({ ...input, exercises: [...BANK].reverse() });
  assert.deepEqual(a, b);
  const c = generateTravelWorkout({ ...input, seed: "x2" });
  assert.notDeepEqual(workoutExercises(a).map((e) => e.exerciseId), workoutExercises(c).map((e) => e.exerciseId));
});

// ------------------------------------------------------------------ búnaður

test("fjöldi skiptir máli: {kettlebell: 2} krefst tveggja bjalla", () => {
  const twoKb = { equipment_options: [{ kettlebell: 2 }] };
  assert.equal(matchingOption(twoKb, equipmentCounts([{ key: "kettlebell", count: 1 }])), null);
  assert.deepEqual(matchingOption(twoKb, equipmentCounts([{ key: "kettlebell", count: 2 }])), { kettlebell: 2 });
  assert.deepEqual(matchingOption(twoKb, equipmentCounts([{ key: "kettlebell", count: 1 }, { key: "kettlebell", count: 1 }])), { kettlebell: 2 });
  assert.deepEqual(matchingOption({ equipment_options: [{}] }, {}), {});
});

test("óþekktir lyklar og fjöldi ≤ 0 eru hunsaðir", () => {
  assert.deepEqual(equipmentCounts([{ key: "laser", count: 3 }, { key: "dumbbell", count: 0 }, { key: "bench", count: 1 }]), { bench: 1 });
});

test("kapalvél hefur engin áhrif fyrr en kapalæfingar eru merktar", () => {
  const input = { level: "MB2", minutes: 25, quiet: false, exercises: BANK, seed: "k" };
  const without = generateTravelWorkout({ ...input, equipment: EQUIPMENT["tvö handlóð"] });
  const withCable = generateTravelWorkout({ ...input, equipment: [...EQUIPMENT["tvö handlóð"], { key: "cable", count: 1 }] });
  assert.deepEqual(withCable, without);
});

// ------------------------------------------------------------------ tegund

test("uppsetning passar búnaðinum: Wave/Base Strength aðeins með lóðum, Endurance ekki með lóðum", () => {
  for (const m of MINUTES) {
    for (const [name, eq] of Object.entries(EQUIPMENT)) {
      const pool = eligibleFormats(eq, m);
      assert.ok(pool.length > 0, `${name} ${m}: ekkert í boði`);
      assert.ok(pool.every((f) => formatsFor(m).includes(f)), `${name} ${m}: uppsetning ekki til fyrir tímann`);
      const load = eq.some((it) => ["kettlebell", "dumbbell", "barbell"].includes(it.key));
      if (!load) assert.ok(!pool.includes("wave") && !pool.includes("base_strength"), `${name} ${m}: lóðauppsetning án lóða`);
      if (load) assert.ok(!pool.includes("endurance"), `${name} ${m}: Endurance með lóðum`);
    }
  }
  assert.deepEqual(eligibleFormats([{ key: "rower", count: 1 }], 25).sort(), ["base_burn", "endurance", "on_the_min"]);
  assert.deepEqual(eligibleFormats([{ key: "treadmill", count: 1 }, { key: "chair", count: 1 }], 35).sort(), ["endurance", "on_the_min"]);
  assert.ok(eligibleFormats(EQUIPMENT["tvö handlóð"], 25).includes("wave"));
});

test("„Endurtekningar“ / „Á tíma“ sía uppsetningar", () => {
  for (const m of MINUTES)
    for (const eq of Object.values(EQUIPMENT)) {
      for (const f of eligibleFormats(eq, m, "reps")) if (eligibleFormats(eq, m).some((x) => REPS_FORMATS.includes(x))) assert.ok(REPS_FORMATS.includes(f));
      for (const f of eligibleFormats(eq, m, "timed")) if (eligibleFormats(eq, m).some((x) => TIMED_FORMATS.includes(x))) assert.ok(TIMED_FORMATS.includes(f));
    }
  const w = generateTravelWorkout({ equipment: EQUIPMENT["tvö handlóð"], level: "MB2", minutes: 25, style: "timed", quiet: false, exercises: BANK, seed: "t" });
  assert.ok(TIMED_FORMATS.includes(w.format));
});

test("sjálfvirkt val: ákvarðað af seed, dreifist og forðast síðustu uppsetningar", () => {
  const eq = EQUIPMENT["tvö handlóð"];
  assert.equal(chooseFormat(eq, 25, "mix", [], "x"), chooseFormat(eq, 25, "mix", [], "x"));
  const seen = new Set(Array.from({ length: 60 }, (_, i) => chooseFormat(eq, 25, "mix", [], `s${i}`)));
  assert.ok(seen.size >= 5, `aðeins ${[...seen]}`);
  for (let i = 0; i < 40; i++) {
    const f = chooseFormat(eq, 25, "mix", ["wave", "density"], `a${i}`);
    assert.ok(f !== "wave" && f !== "density");
  }
});

test("„Fá aðra æfingu“ skiptir um uppsetningu þegar hægt er", () => {
  for (const m of MINUTES)
    for (const eq of Object.values(EQUIPMENT))
      for (const cur of eligibleFormats(eq, m)) {
        const next = nextFormat(cur, eq, m, "mix", "n");
        assert.ok(eligibleFormats(eq, m).includes(next));
        if (eligibleFormats(eq, m).length > 1) assert.notEqual(next, cur);
      }
});

test("„Lóðin eru of létt“: Density (fleiri reps), eða Timed ef „Á tíma“", () => {
  for (const m of MINUTES) {
    assert.equal(lightWeightsFormat(m), "density");
    assert.equal(lightWeightsFormat(m, "timed"), "timed");
    assert.ok(formatsFor(m).includes(lightWeightsFormat(m)));
  }
});

test("ógild uppsetning fyrir tímann víkur fyrir sjálfvirku vali", () => {
  const w = generateTravelWorkout({ equipment: EQUIPMENT.allt, level: "MB2", minutes: 15, format: "wave", quiet: false, exercises: BANK, seed: "s" });
  assert.ok(eligibleFormats(EQUIPMENT.allt, 15).includes(w.format));
});

test("handlóð eingöngu: handlóðaæfingar, aldrei ketilbjöllunafn", () => {
  const eq = [{ key: "dumbbell", count: 10, weights_kg: [7.5, 10, 12.5] }];
  let renamed = 0;
  for (const level of LEVELS)
    for (const minutes of MINUTES)
      for (const format of eligibleFormats(eq, minutes))
        for (const seed of SEEDS) {
          const w = generateTravelWorkout({ equipment: eq, level, minutes, format, quiet: false, exercises: BANK, seed });
          for (const e of workoutExercises(w)) {
            assert.ok(!/kettlebell|\bKB\b/i.test(e.name), `${format} ${level}: ${e.name}`);
            if (e.videoNote) renamed++;
          }
        }
  assert.ok(renamed < 40, `of margar ketilbjölluæfingar með handlóði (${renamed})`);
});

test("nafn eftir búnaði: KB ↔ DB", () => {
  assert.equal(displayName("Kettlebell Swing", { dumbbell: 1 }).name, "DB Swing");
  assert.equal(displayName("2 KB 1-1/2 Front Squat", { dumbbell: 2 }).name, "2 DB 1-1/2 Front Squat");
  assert.equal(displayName("DB Bent Over Row", { kettlebell: 1 }).name, "KB Bent Over Row");
  assert.equal(displayName("Kettlebell Swing", { kettlebell: 1 }).name, "Kettlebell Swing");
  assert.equal(displayName("Kettlebell Swing", { kettlebell: 1 }).videoNote, undefined);
  assert.ok(displayName("Kettlebell Swing", { dumbbell: 1 }).videoNote);
});

// ------------------------------------------------------------------ varaleiðir og skilaboð

test("tog án búnaðar: varaleið og skilaboð til notandans", () => {
  // 25 mín Wave biður um pull_h. Bankinn án togæfinga sem þurfa engan búnað:
  const noPull = BANK.filter((e) => !(e.role.startsWith("pull") && e.equipment_options.some((o) => Object.keys(o).length === 0)));
  const w = generateTravelWorkout({ equipment: [], level: "MB2", minutes: 25, format: "wave", quiet: false, exercises: noPull, seed: "p" });
  const pullSlot = w.blocks[1].exercises.find((e) => e.requestedRole === "pull_h");
  assert.ok(pullSlot, "tog-sæti vantar");
  assert.notEqual(pullSlot.role, "pull_h");
  assert.ok(w.notices.includes(PULL_NOTICE));
  // Með teygju er tog til og engin skilaboð.
  const band = generateTravelWorkout({ equipment: EQUIPMENT.teygja, level: "MB2", minutes: 25, format: "wave", quiet: false, exercises: BANK, seed: "p" });
  assert.ok(!band.notices.includes(PULL_NOTICE));
  // Með öllum bankanum fylla T/Y-axlalyftur togið án búnaðar.
  const full = generateTravelWorkout({ equipment: [], level: "MB2", minutes: 25, format: "wave", quiet: false, exercises: BANK, seed: "p" });
  assert.equal(full.blocks[1].exercises.find((e) => e.requestedRole === "pull_h")?.role, "pull_h");
  assert.ok(!full.notices.includes(PULL_NOTICE));
});

test("„Hvíla efri hluta“ gefur ekki tog-skilaboð (það er val, ekki skortur)", () => {
  const w = generateTravelWorkout({ equipment: [], level: "MB2", minutes: 25, format: "wave", quiet: false, rest: "upper", exercises: BANK, seed: "p" });
  assert.ok(!w.notices.includes(PULL_NOTICE));
});

test("fer aldrei upp um stig: MB1 fær aðeins MB1-æfingar þótt bankinn sé þunnur", () => {
  for (const seed of SEEDS) {
    const w = generateTravelWorkout({ equipment: [], level: "MB1", minutes: 35, format: "wave", quiet: true, exercises: BANK, seed });
    for (const e of workoutExercises(w)) assert.ok(BY_ID.get(e.exerciseId).levels.includes("MB1"), e.name);
  }
});

test("forðast æfingar úr síðustu æfingum þegar hægt er", () => {
  const input = { equipment: EQUIPMENT.allt, level: "MB3", minutes: 35, format: "wave", quiet: false, exercises: BANK, seed: "r" };
  const first = generateTravelWorkout(input);
  const recentIds = workoutExercises(first).map((e) => e.exerciseId);
  const second = generateTravelWorkout({ ...input, recentIds });
  const overlap = workoutExercises(second).filter((e) => recentIds.includes(e.exerciseId));
  assert.equal(overlap.length, 0);
});

// ------------------------------------------------------------------ Skipta

test("„Skipta“ gefur aðra gilda æfingu í sama hlutverki", () => {
  const input = { equipment: EQUIPMENT.hótelsalur, level: "MB2", minutes: 35, format: "wave", quiet: false, exercises: BANK, seed: "sw" };
  const w = generateTravelWorkout(input);
  const counts = equipmentCounts(input.equipment);
  for (let bi = 0; bi < w.blocks.length; bi++) {
    for (let ei = 0; ei < w.blocks[bi].exercises.length; ei++) {
      const before = w.blocks[bi].exercises[ei];
      const swapped = swapExercise(w, input, bi, ei, "1");
      if (!swapped) continue; // ekkert annað til
      const after = swapped.blocks[bi].exercises[ei];
      assert.notEqual(after.exerciseId, before.exerciseId);
      assert.equal(after.requestedRole, before.requestedRole);
      const ex = BY_ID.get(after.exerciseId);
      assert.ok(ex.approved && ex.levels.includes("MB2") && matchingOption(ex, counts));
      const ids = workoutExercises(swapped).map((e) => e.exerciseId);
      assert.equal(new Set(ids).size, ids.length);
    }
  }
});

// ------------------------------------------------------------------ ferðatilvik

test("hótelherbergi (stóll, hljóðlátt): allir þrír tímar og „Hvíla“", () => {
  for (const minutes of MINUTES)
    for (const rest of RESTS)
      for (const level of LEVELS) {
        const w = generateTravelWorkout({ equipment: EQUIPMENT.hótelherbergi, level, minutes, quiet: true, rest, exercises: BANK, seed: "room" });
        assert.ok(workoutExercises(w).length > 0, `${level} ${minutes} ${rest}: tóm æfing`);
        for (const e of workoutExercises(w)) {
          const ex = BY_ID.get(e.exerciseId);
          assert.ok(!ex.noisy);
          for (const opt of [e.uses]) for (const k of Object.keys(opt)) assert.equal(k, "chair");
        }
      }
});

test("hótelsalur (handlóð, bekkur, hlaupabretti): lóðauppsetningar, hlaupabretti í Base Burn", () => {
  for (const minutes of [25, 35]) assert.ok(eligibleFormats(EQUIPMENT.hótelsalur, minutes).includes("wave"));
  const bb = generateTravelWorkout({ equipment: EQUIPMENT.hótelsalur, level: "MB2", minutes: 15, format: "base_burn", quiet: false, exercises: BANK, seed: "gym" });
  assert.equal(bb.format, "base_burn");
  assert.deepEqual(bb.blocks[0].base, { kind: "machine", machine: "treadmill", target: "8–10 kcal" });
});

// ------------------------------------------------------------------ yfirlit fyrir Helga (fellur ekki)

test("yfirlit: hlutverk sem fundu enga æfingu (samþykkt eingöngu / með „?“)", (t) => {
  for (const [labelText, bank] of [["samþykkt", BANK], ["með ?", loadBank({ includeUncertain: true })]]) {
    const gaps = new Map();
    for (const combo of combinations()) {
      const w = generateTravelWorkout({ ...combo.input, exercises: bank });
      for (const n of w.notices) {
        if (n === PULL_NOTICE) continue;
        const key = `${combo.eqName} · ${combo.input.level}${combo.input.quiet ? " · hljóðlátt" : ""} · ${n}`;
        gaps.set(key, (gaps.get(key) ?? 0) + 1);
      }
    }
    t.diagnostic(`${labelText}: ${gaps.size} tegundir gata`);
    for (const [k, v] of [...gaps].sort()) t.diagnostic(`  ${k} (${v}×)`);
  }
});

test("útskýring er til fyrir hverja uppsetningu", async () => {
  const { STRUCTURE_GUIDE } = await import("../../src/lib/home/structures.ts");
  for (const f of formatsFor(35).concat(formatsFor(15), formatsFor(25))) {
    assert.ok(STRUCTURE_GUIDE[f]?.tagline && STRUCTURE_GUIDE[f].how.length >= 3, f);
  }
});

test("valin uppsetning er notuð þegar hún passar", () => {
  for (const m of MINUTES)
    for (const eq of Object.values(EQUIPMENT))
      for (const f of eligibleFormats(eq, m)) {
        const w = generateTravelWorkout({ equipment: eq, level: "MB2", minutes: m, format: f, quiet: false, exercises: BANK, seed: "p" });
        assert.equal(w.format, f);
      }
});

test("Wave: bylgjur úr æfingablöðunum, mismunandi milli æfinga", () => {
  for (const level of LEVELS) {
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      const w = generateTravelWorkout({ equipment: EQUIPMENT["tvö handlóð"], level, minutes: 35, format: "wave", quiet: false, exercises: BANK, seed: `w${i}` });
      const reps = w.blocks.map((b) => b.exercises.find((e) => !/sek/.test(e.reps))?.reps);
      assert.ok(WAVE_SCHEMES[level].some((sc) => sc.every((r, k) => r === reps[k])), `${level}: ${reps}`);
      for (const b of w.blocks) assert.ok(b.exercises.every((e) => e.reps === b.exercises[0].reps || /sek/.test(e.reps)));
      seen.add(reps.join("|"));
    }
    assert.equal(seen.size, WAVE_SCHEMES[level].length, `${level}: aðeins ${seen.size} bylgjur`);
  }
});

test("lóðaæfing gengur framar æfingu án búnaðar (Goblet Squat með handlóði, ekki Air Squat)", () => {
  for (const seed of SEEDS) {
    const w = generateTravelWorkout({ equipment: [{ key: "dumbbell", count: 2 }], level: "MB2", minutes: 35, format: "on_the_min", quiet: false, exercises: BANK, seed });
    for (const e of workoutExercises(w))
      if (["squat", "lunge", "hinge", "push_h", "push_v", "pull_h"].includes(e.role))
        assert.ok(Object.keys(e.uses).length > 0, `${seed}: ${e.name} notar ekki lóðin`);
  }
});

test("haldæfingar eru í sekúndum", () => {
  for (const seed of SEEDS)
    for (const f of ["wave", "base_burn", "density"]) {
      const w = generateTravelWorkout({ equipment: [], level: "MB1", minutes: 25, format: f, quiet: true, exercises: BANK, seed });
      for (const e of workoutExercises(w)) if (e.name === "Plank" || e.name === "Side Plank") assert.match(e.reps, /sek/);
    }
});

test("mini teygjur: æfingin notar teygjurnar (Point & Train æfingar)", () => {
  const eq = [{ key: "mini_band", count: 2 }];
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const w = generateTravelWorkout({ equipment: eq, level, minutes: 25, format: "wave", quiet: false, exercises: BANK, seed });
      const banded = workoutExercises(w).filter((e) => e.uses.mini_band);
      assert.ok(banded.length >= 1, `${level} ${seed}: engin mini teygju æfing`);
    }
});

test("rassæfingar: 2 í upphitun með mini teygju, stundum í core-sæti, aldrei án teygju", () => {
  let inCore = 0;
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const w = generateTravelWorkout({ equipment: [{ key: "mini_band", count: 1 }], level, minutes: 25, format: "density", quiet: false, exercises: BANK, seed });
      assert.equal(w.warmupExercises?.length, 2, `${level} ${seed}: upphitun`);
      assert.ok(w.warmupExercises.every((e) => e.role === "glute" && BY_ID.get(e.exerciseId).levels.includes(level)));
      const main = w.blocks.flatMap((b) => b.exercises);
      assert.ok(!main.some((e) => w.warmupExercises.some((x) => x.exerciseId === e.exerciseId)), "sama æfing í upphitun og aðalhluta");
      const otm = generateTravelWorkout({ equipment: [{ key: "mini_band", count: 1 }], level, minutes: 35, format: "on_the_min", quiet: false, exercises: BANK, seed });
      inCore += otm.blocks.flatMap((b) => b.exercises).filter((e) => e.role === "glute").length;
      const rested = generateTravelWorkout({ equipment: [{ key: "mini_band", count: 1 }], level, minutes: 25, format: "density", quiet: false, rest: "legs", exercises: BANK, seed });
      assert.ok(!workoutExercises(rested).some((e) => e.role === "glute"), "rassæfing þótt fætur hvíli");
      const none = generateTravelWorkout({ equipment: [], level, minutes: 25, format: "density", quiet: false, exercises: BANK, seed });
      assert.ok(!none.warmupExercises && !workoutExercises(none).some((e) => e.role === "glute"), "rassæfing án teygju");
    }
  assert.ok(inCore > 0, "engin rassæfing í core-sæti");
});
