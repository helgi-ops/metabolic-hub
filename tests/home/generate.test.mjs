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
  equipmentCounts,
  formatsFor,
  generateTravelWorkout,
  isPowerRole,
  lightWeightsFormat,
  matchingOption,
  nextFormat,
  PULL_NOTICE,
  swapExercise,
  workoutExercises,
} from "../../src/lib/home/generate.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// ------------------------------------------------------------------ bankinn

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ";") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

function loadBank({ includeUncertain = false } = {}) {
  const text = fs.readFileSync(path.join(root, "docs/heimaaefing-merkingar.csv"), "utf8").replace(/^\uFEFF/, "");
  return parseCsv(text).map((r) => ({
    id: r.video_id || `novideo:${r.heiti}`,
    name: r.heiti,
    role: r.hlutverk,
    levels: r.stig.split(" "),
    equipment_options: JSON.parse(r.bunadur_json),
    needs_load: r.thyngd_skrad === "já",
    per_side: r.a_hlid === "já",
    noisy: r.havadi === "já",
    cue: r.cue || null,
    video_id: r.video_id || null,
    approved: r.taka_med === "já" || (includeUncertain && r.taka_med === "?"),
  }));
}

const BANK = loadBank();
const BY_ID = new Map(BANK.map((e) => [e.id, e]));

// ------------------------------------------------------------------ prófunarbúnaður

const ALL_KEYS = [
  "kettlebell", "dumbbell", "barbell", "resistance_band", "medicine_ball", "suspension",
  "valslide", "bench", "pull_up_bar", "chair", "cable", "airbike", "rower", "bike", "ski", "treadmill",
];

const EQUIPMENT = {
  enginn: [],
  "ein ketilbjalla": [{ key: "kettlebell", count: 1, weights_kg: [16] }],
  "tvö handlóð": [{ key: "dumbbell", count: 2, weights_kg: [12, 12] }],
  teygja: [{ key: "resistance_band", count: 1 }],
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
  endurance: { 25: 23, 35: 32 },
};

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

    // Power alltaf fremst í Wave: fyrsta þrísett biður um power og power kemur aldrei síðar.
    if (w.format === "wave") {
      const [first, ...later] = w.blocks;
      assert.ok(first.exercises.every((e) => isPowerRole(e.requestedRole)), `${where}: fyrsta þrísett er ekki power`);
      for (const b of later)
        for (const e of b.exercises) assert.ok(!isPowerRole(e.role), `${where}: power eftir styrk (${e.name})`);
    }
  }
  assert.ok(count > 3000, `aðeins ${count} samsetningar`);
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

test("sjálfvirkt val á tegund", () => {
  assert.equal(chooseFormat(EQUIPMENT.allt, 15), "base_burn");
  assert.equal(chooseFormat(EQUIPMENT["ein ketilbjalla"], 25), "wave");
  assert.equal(chooseFormat(EQUIPMENT.hótelsalur, 35), "wave");
  assert.equal(chooseFormat([{ key: "barbell", count: 1 }], 35), "wave");
  assert.equal(chooseFormat([{ key: "rower", count: 1 }], 25), "endurance");
  assert.equal(chooseFormat([{ key: "treadmill", count: 1 }, { key: "chair", count: 1 }], 25), "endurance");
  assert.equal(chooseFormat([], 25), "base_burn");
  assert.equal(chooseFormat([], 35), "endurance");
  assert.equal(chooseFormat(EQUIPMENT.teygja, 25), "base_burn");
  assert.equal(chooseFormat(EQUIPMENT.hótelherbergi, 35), "endurance");
});

test("„Fá aðra æfingu“ skiptir um tegund þegar hægt er, en aldrei í Wave án lóða", () => {
  assert.equal(nextFormat("base_burn", EQUIPMENT.allt, 15), "base_burn");
  assert.notEqual(nextFormat("wave", EQUIPMENT.hótelsalur, 25), "wave");
  assert.equal(nextFormat("base_burn", EQUIPMENT.hótelsalur, 25), "wave");
  assert.equal(nextFormat("base_burn", [], 25), "endurance");
  assert.equal(nextFormat("endurance", [], 25), "base_burn");
  assert.equal(nextFormat("endurance", [], 35), "endurance");
});

test("„Lóðin eru of létt“: Base Burn, eða Endurance í 35 mín", () => {
  assert.equal(lightWeightsFormat(25), "base_burn");
  assert.equal(lightWeightsFormat(35), "endurance");
  for (const m of [25, 35]) assert.ok(formatsFor(m).includes(lightWeightsFormat(m)));
});

test("ógild tegund fyrir tímann víkur fyrir sjálfvirku vali", () => {
  const w = generateTravelWorkout({ equipment: EQUIPMENT.allt, level: "MB2", minutes: 15, format: "wave", quiet: false, exercises: BANK, seed: "s" });
  assert.equal(w.format, "base_burn");
});

// ------------------------------------------------------------------ varaleiðir og skilaboð

test("tog án búnaðar: varaleið og skilaboð til notandans", () => {
  // 25 mín Wave biður um pull_h; án búnaðar er ekkert tog í bankanum.
  const w = generateTravelWorkout({ equipment: [], level: "MB2", minutes: 25, format: "wave", quiet: false, exercises: BANK, seed: "p" });
  const pullSlot = w.blocks[1].exercises.find((e) => e.requestedRole === "pull_h");
  assert.ok(pullSlot, "tog-sæti vantar");
  assert.notEqual(pullSlot.role, "pull_h");
  assert.ok(w.notices.includes(PULL_NOTICE));
  // Með teygju er tog til og engin skilaboð.
  const band = generateTravelWorkout({ equipment: EQUIPMENT.teygja, level: "MB2", minutes: 25, format: "wave", quiet: false, exercises: BANK, seed: "p" });
  assert.ok(!band.notices.includes(PULL_NOTICE));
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

test("hótelsalur (handlóð, bekkur, hlaupabretti): Wave í 25/35, hlaupabretti í Base Burn", () => {
  for (const minutes of [25, 35]) {
    const w = generateTravelWorkout({ equipment: EQUIPMENT.hótelsalur, level: "MB2", minutes, quiet: false, exercises: BANK, seed: "gym" });
    assert.equal(w.format, "wave");
  }
  const bb = generateTravelWorkout({ equipment: EQUIPMENT.hótelsalur, level: "MB2", minutes: 15, quiet: false, exercises: BANK, seed: "gym" });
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
