// Ferðaæfing: tímalína teljarans og hreinsun á svari myndgreiningar.
// Keyrt með `npm run test:home`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateTravelWorkout, parseDetectedEquipment } from "../../src/lib/home/generate.ts";
import { buildTimeline, totalSeconds } from "../../src/lib/home/timeline.ts";
import { eligibleFormats } from "../../src/lib/home/generate.ts";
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
  "mini teygjur": [{ key: "mini_band", count: 2 }],
  "róðravél + skíðavél": [
    { key: "rower", count: 1 },
    { key: "ski", count: 1 },
  ],
};

function* workouts() {
  for (const [name, equipment] of Object.entries(EQUIPMENT))
    for (const level of ["MB1", "MB2", "MB3"])
      for (const minutes of [15, 25, 35])
        for (const format of eligibleFormats(equipment, minutes))
          for (const quiet of [false, true]) {
            const w = generateTravelWorkout({ equipment, level, minutes, format, quiet, exercises: BANK, seed: `${name}-${level}-${minutes}-${quiet}` });
            yield { name, level, minutes, quiet, w };
          }
}

test("tímalínan er nákvæmlega jafnlöng æfingunni, í öllum uppsetningum", () => {
  let n = 0;
  const formats = new Set();
  for (const { name, level, minutes, w } of workouts()) {
    const segs = buildTimeline(w);
    const label = `${name} ${level} ${minutes} ${w.name}`;
    assert.equal(totalSeconds(segs), Math.round(w.totalMin * 60), label);
    assert.ok(segs.every((s) => s.seconds > 0 && s.title), `${label}: tómt bil`);
    assert.equal(segs[0].kind, "warmup", label);
    assert.notEqual(segs.at(-1).kind, "block_rest", `${label}: endar á hvíld milli blokka`);
    formats.add(w.format);
    n++;
  }
  assert.ok(n > 200);
  assert.equal(formats.size, 8, [...formats].join(","));
});

test("On The Min: ein mínúta á stöð, stöðvar í röð í hverri umferð", () => {
  for (const { w } of workouts()) {
    if (w.format !== "on_the_min") continue;
    const b = w.blocks[0];
    const mins = buildTimeline(w).filter((s) => s.blockTitle?.startsWith("Mínúta"));
    assert.equal(mins.length, b.rounds * b.stations.length);
    assert.ok(mins.every((s) => s.seconds === 60 && s.list.length > 0));
    assert.equal(mins[0].title, mins[b.stations.length].title);
  }
});

test("Timed Rest-Pause: 20/10 × 4 á hverja æfingu, 90 sek á milli", () => {
  for (const { w } of workouts()) {
    if (w.format !== "timed") continue;
    const segs = buildTimeline(w);
    for (const b of w.blocks) {
      const mine = segs.filter((s) => s.blockTitle === b.title);
      assert.deepEqual(mine.map((s) => s.seconds), [20, 10, 20, 10, 20, 10, 20, 10]);
      assert.ok(mine.filter((s) => s.kind === "work").every((s) => s.title === b.exercises[0].name));
    }
    assert.ok(segs.filter((s) => s.kind === "block_rest").every((s) => s.seconds === 90));
  }
});

test("Density: 2 mín tímarammi á hverja umferð", () => {
  for (const { w } of workouts()) {
    if (w.format !== "density") continue;
    for (const b of w.blocks) {
      const caps = buildTimeline(w).filter((s) => s.kind === "cap" && s.blockTitle === b.title);
      assert.equal(caps.length, b.rounds);
      assert.ok(caps.every((s) => s.seconds === 120));
    }
  }
});

test("Wave, Base og Duplus: einn tímarammi á blokk með öllum æfingunum", () => {
  for (const { w } of workouts()) {
    if (!["wave", "base_burn", "base_strength", "duplus"].includes(w.format)) continue;
    for (const b of w.blocks) {
      const cap = buildTimeline(w).filter((s) => s.kind === "cap" && s.blockTitle === b.title);
      assert.equal(cap.length, 1);
      assert.equal(cap[0].seconds, b.minutes * 60);
      assert.equal(cap[0].list.length, b.exercises.length + (b.base ? 1 : 0));
    }
  }
});

test("Endurance: 30, 45 og 60 sek vinna", () => {
  for (const { w } of workouts()) {
    if (w.format !== "endurance") continue;
    const work = buildTimeline(w).filter((s) => s.kind === "work").map((s) => s.seconds);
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

test("myndbönd í teljaranum: ein klippa á línu, næsta æfing í hvíld", () => {
  let seen = 0;
  for (const { w, name: label, level, minutes } of workouts()) {
    const segs = buildTimeline(w);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.list && s.clips && s.clips.length > 1) assert.equal(s.clips.length, s.list.length, `${label}: ${s.title}`);
      if (s.kind === "work" && s.clips?.[0]) seen++;
      if (s.kind === "rest" && s.next && s.nextClip) {
        const nxt = segs.slice(i + 1).find((x) => x.kind === "work" || x.kind === "cap");
        assert.ok(nxt?.clips?.includes(s.nextClip), `${label} ${level} ${minutes}: næsta klippa í hvíld passar ekki`);
      }
    }
    const ids = new Set(segs.flatMap((s) => [...(s.clips ?? []), s.nextClip]).filter(Boolean));
    for (const e of [...(w.warmupExercises ?? []), ...w.blocks.flatMap((b) => b.exercises)])
      if (e.videoId) assert.ok(ids.has(e.videoId), `${label}: ${e.name} vantar í teljarann`);
  }
  assert.ok(seen > 0);
});
