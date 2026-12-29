// Sameiginlegt fyrir prófin: les bankann úr docs/heimaaefing-merkingar.csv.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

export function loadBank({ includeUncertain = false } = {}) {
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

