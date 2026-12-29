// Ferðaæfing: útskýringar á uppsetningum Metabolic fyrir iðkendur, byggðar á
// æfingablöðunum (supabase/data/structures.json). Hrein gögn; notað bæði á
// staðfestingarskjánum („Velja sjálf/ur“) og við æfinguna („Hvernig virkar þetta?“).

import type { Format } from "./types";

export type StructureGuide = {
  /** Ein lína: kjarninn í uppsetningunni. */
  tagline: string;
  /** Hvernig hún virkar, skref fyrir skref. */
  how: string[];
};

export const STRUCTURE_GUIDE: Record<Format, StructureGuide> = {
  wave: {
    tagline: "Power fyrst, svo styrkur, í bylgjum.",
    how: [
      "Þrísett í 8 mín tímaramma. Fyrsta þrísettið er alltaf power (sprengikraftur).",
      "Bylgjan segir reps í hverri umferð, t.d. 10-8-6: 10 reps af hverri æfingu, svo 8, svo 6. Byrjaðu aftur á bylgjunni ef tími er eftir.",
      "Bylgjurnar eru mismunandi (10-8-6, 8-6-4, 6-4-2, 5-4-3, 4-6-8, 3-2-1). Í lækkandi bylgju þyngirðu þegar reps fækkar; í 4-6-8 léttirðu þegar þeim fjölgar.",
      "Farðu eins margar umferðir og þú getur. 2 mín hvíld á milli tímaramma.",
    ],
  },
  base_burn: {
    tagline: "Cardio-grunnur og fjórar æfingar í hring.",
    how: [
      "10 mín tímarammi.",
      "Hver hringur byrjar á grunninum: kcal á þoltæki eða 30–40 sek af cardio-æfingu.",
      "Svo 15 reps af hverri af fjórum æfingum.",
      "Eins margir hringir og þú nærð. 2 mín hvíld á milli tímaramma.",
    ],
  },
  base_strength: {
    tagline: "Þungur grunnur og fjórar æfingar í hring.",
    how: [
      "10 mín tímarammi.",
      "Hver hringur byrjar á grunninum: 3–5 reps, þungt.",
      "Svo 15 reps af hverri af fjórum æfingum.",
      "Eins margir hringir og þú nærð. 2 mín hvíld á milli tímaramma.",
    ],
  },
  on_the_min: {
    tagline: "Nýtt sett á hverri mínútu.",
    how: [
      "Þegar ný mínúta byrjar gerirðu settið á stöðinni, oftast supersett (1a og 1b).",
      "Það sem eftir er af mínútunni er hvíld: því hraðar sem þú klárar, því lengri hvíld.",
      "Á næstu mínútu tekur næsta stöð við og svo byrjar hringurinn aftur.",
      "Teljarinn byrjar hverja mínútu fyrir þig.",
    ],
  },
  density: {
    tagline: "Kláraðu hringinn innan 2 mín.",
    how: [
      "2 mín tímarammi á hverja umferð.",
      "Gerðu allar æfingarnar í hringnum. Það sem eftir er af 2 mín er hvíld.",
      "Klárarðu á undir 45–50 sek? Bættu 2–3 reps við. Tekur það yfir 75–90 sek? Fækkaðu um 2–3.",
      "Haltu sama flæði allar umferðirnar.",
    ],
  },
  duplus: {
    tagline: "Tvöföldun: 3, 6, 12 og 24 reps.",
    how: [
      "Supersett í 8 mín tímaramma.",
      "Gerðu 3 reps af hvorri æfingu, svo 6, svo 12 og svo 24.",
      "Komstu eins langt og þú getur áður en tíminn er búinn.",
      "90 sek hvíld á milli tímaramma.",
    ],
  },
  timed: {
    tagline: "20 sek vinna, 10 sek hvíld, fjórum sinnum.",
    how: [
      "Ein æfing í einu: vinna í 20 sek og hvíla í 10 sek, fjórum sinnum.",
      "Gerðu eins margar endurtekningar og þú getur í hverri lotu.",
      "Svo 90 sek hvíld og næsta æfing.",
      "Teljarinn segir þér hvenær á að byrja og hætta.",
    ],
  },
  endurance: {
    tagline: "Vinna og hvíld jafnlangt.",
    how: [
      "Í hverjum hring: 30 sek vinna og 30 sek hvíld, svo 45/45 og 60/60.",
      "Á þoltæki með markmiði (wött, hraði eða kcal), annars cardio-æfingar.",
      "Haltu sama krafti í öllum hringjum.",
    ],
  },
};
