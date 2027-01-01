#!/usr/bin/env node
/*
 * Les docs/heimaaefing-merkingar.csv inn í home_exercises (Ferðaæfing).
 *
 * CSV-skráin er frumgögnin. Aðeins línur sem Helgi merkti „já“ í taka_med
 * eru lesnar inn, og þær fá approved = true. „?“ og „nei“ eru ekki lesnar inn;
 * breyttu þeim í „já“ eða „nei“ fyrst. Línur sem eru þegar í töflunni en ekki
 * lengur „já“ í skránni fá approved = false (aldrei eytt, því home_workouts
 * geymir æfingar sem notendur hafa séð).
 *
 * Lykill: heiti (name er unique), sama heiti og dagbókin notar.
 *
 * Notkun:
 *   node scripts/import-home-exercises.mjs            # prufukeyrsla, skrifar ekkert
 *   node scripts/import-home-exercises.mjs --apply    # skrifar í gagnagrunninn
 *
 * --apply þarf NEXT_PUBLIC_SUPABASE_URL og SUPABASE_SERVICE_ROLE_KEY í
 * .env.local (eða skrá sem MB_ENV_FILE vísar á).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const apply = process.argv.includes("--apply");
const csvPath = path.join(here, "..", "docs", "heimaaefing-merkingar.csv");

const ROLES = new Set([
  "power_lower", "power_upper", "squat", "lunge", "hinge",
  "push_h", "push_v", "pull_h", "pull_v", "core", "cardio", "glute",
]);
const LEVELS = new Set(["MB1", "MB2", "MB3"]);
const KEYS = new Set([
  "kettlebell", "dumbbell", "barbell", "resistance_band", "mini_band", "medicine_ball", "suspension",
  "valslide", "bench", "pull_up_bar", "chair", "cable", "airbike", "rower", "bike", "ski", "treadmill",
]);

// ------------------------------------------------------------------ CSV

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ";") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r, i) => ({ line: i + 2, ...Object.fromEntries(header.map((h, j) => [h, (r[j] ?? "").trim()])) }));
}

const all = parseCsv(fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, ""));
const errors = [];
const err = (r, msg) => errors.push(`lína ${r.line} (${r.heiti || "?"}): ${msg}`);

const counts = { "já": 0, "?": 0, nei: 0 };
for (const r of all) {
  if (!(r.taka_med in counts)) err(r, `taka_med verður að vera já, ? eða nei (er „${r.taka_med}“)`);
  else counts[r.taka_med]++;
}

// ------------------------------------------------------------------ sannprófun

const rows = [];
for (const r of all.filter((x) => x.taka_med === "já")) {
  if (!r.heiti) err(r, "heiti vantar");
  if (!ROLES.has(r.hlutverk)) err(r, `óþekkt hlutverk „${r.hlutverk}“`);
  const levels = r.stig.split(/\s+/).filter(Boolean);
  if (levels.length === 0 || levels.some((l) => !LEVELS.has(l))) err(r, `ógilt stig „${r.stig}“`);
  let options;
  try {
    options = JSON.parse(r.bunadur_json);
    if (!Array.isArray(options) || options.length === 0) throw new Error("tómt");
    for (const o of options) {
      if (typeof o !== "object" || o === null || Array.isArray(o)) throw new Error("kostur er ekki hlutur");
      for (const [k, n] of Object.entries(o)) {
        if (!KEYS.has(k)) throw new Error(`óþekktur búnaðarlykill „${k}“`);
        if (!Number.isInteger(n) || n < 1 || n > 4) throw new Error(`ógildur fjöldi ${k}: ${n}`);
      }
    }
  } catch (e) {
    err(r, `bunadur_json: ${e.message}`);
    continue;
  }
  if (r.video_id && !/^[0-9a-f-]{36}$/.test(r.video_id)) err(r, `ógilt video_id „${r.video_id}“`);
  rows.push({
    name: r.heiti,
    video_id: r.video_id || null,
    role: r.hlutverk,
    levels,
    equipment_options: options,
    needs_load: r.thyngd_skrad === "já",
    per_side: r.a_hlid === "já",
    noisy: r.havadi === "já",
    cue: r.cue || null,
    approved: true,
  });
}

const seen = new Map();
for (const r of rows) {
  if (seen.has(r.name)) errors.push(`heitið „${r.name}“ er tvisvar merkt „já“ (name er unique). Merktu annað „nei“ eða gefðu því annað heiti.`);
  seen.set(r.name, r);
}

// ------------------------------------------------------------------ yfirlit

const byRole = {};
for (const r of rows) for (const l of r.levels) {
  byRole[l] ??= {};
  byRole[l][r.role] = (byRole[l][r.role] ?? 0) + 1;
}
console.log(`CSV: ${all.length} línur. já: ${counts["já"]}, ?: ${counts["?"]}, nei: ${counts.nei}`);
console.log(`Verður lesið inn (approved = true): ${rows.length}, þar af án myndbands: ${rows.filter((r) => !r.video_id).length}`);
for (const l of ["MB1", "MB2", "MB3"]) console.log(`  ${l}:`, JSON.stringify(byRole[l] ?? {}));
if (counts["?"] > 0) console.log(`Ath: ${counts["?"]} línur merktar „?“ eru ekki lesnar inn fyrr en þær verða „já“ eða „nei“.`);

if (errors.length) {
  console.error(`\n${errors.length} villur, ekkert skrifað:`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

if (!apply) {
  console.log("\nPrufukeyrsla: ekkert skrifað. Keyrðu með --apply til að skrifa.");
  process.exit(0);
}

// ------------------------------------------------------------------ skrifa

const envFile = process.env.MB_ENV_FILE || path.join(here, "..", ".env.local");
const env = Object.fromEntries(
  fs.readFileSync(envFile, "utf8")
    .split("\n")
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Vantar NEXT_PUBLIC_SUPABASE_URL eða SUPABASE_SERVICE_ROLE_KEY í " + envFile);
  process.exit(1);
}
const require = createRequire(
  process.env.NODE_PATH ? path.join(process.env.NODE_PATH, "x.js") : import.meta.url,
);
const { createClient } = require("@supabase/supabase-js");
const supa = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// Myndbönd verða að vera til í exercise_videos (FK).
const videoIds = [...new Set(rows.map((r) => r.video_id).filter(Boolean))];
const { data: vids, error: vErr } = await supa.from("exercise_videos").select("id").in("id", videoIds);
if (vErr) { console.error(vErr.message); process.exit(1); }
const known = new Set(vids.map((v) => v.id));
const missing = rows.filter((r) => r.video_id && !known.has(r.video_id));
if (missing.length) {
  console.error("Myndbönd sem eru ekki í exercise_videos (samstilltu við Vimeo fyrst):");
  for (const r of missing) console.error(`  - ${r.name} (${r.video_id})`);
  process.exit(1);
}

const { error: upErr } = await supa.from("home_exercises").upsert(rows, { onConflict: "name" });
if (upErr) { console.error(upErr.message); process.exit(1); }

// Línur sem eru ekki lengur „já“: approved = false, aldrei eytt.
const names = new Set(rows.map((r) => r.name));
const { data: existing, error: exErr } = await supa.from("home_exercises").select("id,name,approved");
if (exErr) { console.error(exErr.message); process.exit(1); }
const stale = existing.filter((e) => e.approved && !names.has(e.name));
for (const e of stale) {
  const { error } = await supa.from("home_exercises").update({ approved: false }).eq("id", e.id);
  if (error) { console.error(error.message); process.exit(1); }
}
console.log(`\nSkrifað: ${rows.length} samþykktar æfingar. Teknar úr samþykki: ${stale.length}.`);
