// Ferðaæfing: tímalína teljarans og hreinsun á svari myndgreiningar.
// Keyrt með `npm run test:home`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateTravelWorkout, parseDetectedEquipment } from "../../src/lib/home/generate.ts";
import { buildTimeline, timedRounds, totalSeconds, TIMED_WORK_SEC, TIMED_REST_SEC } from "../../src/lib/home/timeline.ts";
import { loadBank } from "./bank.mjs";

const BANK = loadBank();
const EQUIPMENT = {
  enginn: [],
  handlóð: [{ key: "dumbbell", count: 2 }],
  "handlóð + bekkur": [
    { key: "dumbbell", count: 2 },
    { key: "bench", count: 1 },
  ],
  airbike: [{ key: "airbike", count: 1 }],
  hótelsalur: [
    { key: "dumbbell", count: 2 },
    { key: "bench", count: 1 },
    { key: "treadmill", count: 1 },
  ],
  "róðravél + skíðavél": [
    { key: "rower", count: 1 },
    { key: "ski", count: 1 },
  ],
};

function* workouts() {
  for (const [name, equipment] of Object.entries(EQUIPMENT))
    for (const level of ["MB1", "MB2", "MB3"])
      for (const minutes of [15, 25, 35])
        for (const quiet of [false, true]) {
          const w = generateTravelWorkout({ equipment, level, minutes, quiet, exercises: BANK, seed: `${name}-${level}-${minutes}-${quiet}` });
          yield { name, level, minutes, quiet, w };
        }
}

test("tímalínan heldur heildartíma æfingarinnar í báðum leiðum", () => {
  let n = 0;
  for (const { name, level, minutes, w } of workouts()) {
    for (const mode of ["reps", "timed"]) {
      const segs = buildTimeline(w, mode);
      const sec = totalSeconds(segs);
      const label = `${name} ${level} ${minutes} ${w.format} ${mode}`;
      // Tímasett: námundun hringja má víkja um eina mínútu á blokk.
      const tol = mode === "timed" ? 60 * w.blocks.length : 0;
      assert.ok(Math.abs(sec - w.totalMin * 60) <= tol, `${label}: ${sec} s en æfingin er ${w.totalMin} mín`);
      assert.ok(segs.every((s) => s.seconds > 0 && s.title), `${label}: tómt bil`);
      assert.equal(segs[0].kind, "warmup", label);
      assert.notEqual(segs.at(-1).kind, "block_rest", `${label}: endar á hvíld`);
      n++;
    }
  }
  assert.ok(n > 100);
});

test("tímasett leið: 30/10 á hverri stöð og grunnurinn fyrstur í Base Burn", () => {
  for (const { w } of workouts()) {
    const segs = buildTimeline(w, "timed");
    for (const b of w.blocks) {
      const mine = segs.filter((s) => s.blockTitle === b.title);
      if (b.kind === "endurance") continue;
      const work = mine.filter((s) => s.kind === "work");
      const rest = mine.filter((s) => s.kind === "rest");
      const stations = b.exercises.length + (b.base ? 1 : 0);
      assert.equal(work.length, stations * timedRounds(b));
      assert.ok(work.every((s) => s.seconds === TIMED_WORK_SEC));
      assert.ok(rest.every((s) => s.seconds === TIMED_REST_SEC));
      if (b.base?.kind === "exercise") assert.equal(work[0].title, b.base.exercise.name);
      // Hvíld segir alltaf hvað kemur næst nema eftir síðustu stöð
      assert.ok(rest.slice(0, -1).every((s) => s.next));
    }
  }
});

test("Wave í tímasettri leið: 4 hringir, power-æfingin fyrst", () => {
  for (const { w } of workouts()) {
    if (w.format !== "wave") continue;
    for (const b of w.blocks) {
      assert.equal(timedRounds(b), 4);
      const first = buildTimeline(w, "timed").find((s) => s.blockTitle === b.title && s.kind === "work");
      assert.equal(first.title, b.exercises[0].name);
    }
  }
});

test("reps-leið: einn tímarammi á blokk með öllum æfingunum", () => {
  for (const { w } of workouts()) {
    const segs = buildTimeline(w, "reps");
    for (const b of w.blocks) {
      if (b.kind === "endurance") continue;
      const cap = segs.filter((s) => s.kind === "cap" && s.blockTitle === b.title);
      assert.equal(cap.length, 1);
      assert.equal(cap[0].seconds, b.minutes * 60);
      assert.equal(cap[0].list.length, b.exercises.length + (b.base ? 1 : 0));
    }
  }
});

test("Endurance er eins í báðum leiðum (alltaf á tíma)", () => {
  for (const { w } of workouts()) {
    if (w.format !== "endurance") continue;
    assert.deepEqual(buildTimeline(w, "reps"), buildTimeline(w, "timed"));
    const work = buildTimeline(w, "reps").filter((s) => s.kind === "work").map((s) => s.seconds);
    assert.deepEqual(work.slice(0, 3), [30, 45, 60]);
  }
});

test("myndgreining: hreinsar og sameinar svar líkansins", () => {
  const out = parseDetectedEquipment(`Hér er listinn:
  [{"key":"dumbbell","count":2,"weights_kg":[12.5,12.5],"certain":true},
   {"key":"dumbbell","count":1,"weights_kg":[300],"certain":false},
   {"key":"sofa","count":1},
   {"key":"bench","count":0,"certain":true},
   {"key":"kettlebell","count":99,"weights_kg":["16"]},
   "rusl", null]`);
  assert.deepEqual(out, [
    { key: "dumbbell", count: 3, weights_kg: [12.5, 12.5], certain: false },
    { key: "bench", count: 1, weights_kg: [], certain: true },
    { key: "kettlebell", count: 10, weights_kg: [16], certain: false },
  ]);
});

test("myndgreining: ólæsilegt svar gefur tóman lista", () => {
  for (const t of ["", "Enginn búnaður sést.", "[", "[{]", '{"key":"bench"}', "[]"]) {
    assert.deepEqual(parseDetectedEquipment(t), [], t);
  }
});
