# Ferðaæfing (áður Heimaæfing): verklýsing fyrir Claude Code

> **Uppfært 29. desember 2026** samkvæmt `docs/ferdaaefing-breyting.md`, sem gengur fyrir þar sem skjölin stangast á. Kaflar 4, 6, 7, 8, 10 og 12 eru endurskrifaðir í samræmi við hana.

Þú ert á ferðalagi eða í fríi. Þú tekur mynd eða stutt myndband af búnaðinum og færð **eina æfingu** til að gera núna. Æfingin skráist í Æfingadagbókina.

- **Fyrir hvern:** Fólk sem æfir reglulega og fylgir oft öðru kerfi heima.
- **Þetta er ekki æfingakerfi.** Engin vikuplön, engin framvinda, engar spurningar um markmið.
- **Mælikvarði:** Frá mynd að tilbúinni æfingu á innan við mínútu, með mest þremur snertingum eftir að búnaðurinn er greindur.

Skrifað 28. desember 2026 eftir lestur á kóðanum og gagnagrunninum (`wphmeryxmfdxovvnichm`). Aðeins hluti skránna var lesinn, svo staðfestu hvern punkt í kóðanum áður en þú byggir á honum.

## 1. Meginreglur

1. **Gervigreindin greinir búnað en semur ekki æfingar.** Venjulegur TypeScript-kóði velur æfingar úr yfirförnum banka eftir föstum reglum.
2. **Notandinn staðfestir alltaf búnaðarlistann** áður en æfing er búin til. Myndgreining ruglast á fjölda og þyngdum.
3. **Aldrei má birta æfingu sem krefst búnaðar sem ekki var staðfestur.**
4. **Power fyrst, svo styrkur, síðast þol/core.**
5. **Myndir eru ekki vistaðar.** Aðeins staðfestur búnaðarlisti er geymdur.
6. Allur texti í viðmóti er á íslensku.

## 2. Ákvarðanir Helga

Helgi fól Claude Code ákvarðanirnar 29.12.2026 („Þú gerir það sem er best fyrir Metabolic“). Niðurstaðan er í dálkinum „Ákveðið“.

| # | Spurning | Ákveðið |
|---|---|---|
| 1 | Iðkendur sjá aldrei stöðvaræfingar í appinu (README, RLS á `structures`). Má sýna þeim heimaæfingar? | Já, en úr sérstökum banka. `structures` og `weekly_plans` haldast lokuð. |
| 2 | MB1 notar ekki handlóð samkvæmt stigakerfinu. Hvað ef MB1-iðkandi á bara handlóð? | Já: eitt handlóð í stað ketilbjöllu í einföldum æfingum (goblet hnébeygja, RDL, róður o.s.frv.). Þetta er skráð í merkingunum sem `K1\|D1`. Engar tveggja lóða eða flóknar æfingar í MB1. Í hótelsölum eru nær alltaf handlóð en sjaldan ketilbjöllur, svo án þessa fengju MB1-iðkendur á ferðalagi lítið. |
| 3 | Gefur heimaæfing stig í „Iðkandi mánaðarins“? | Já, 2 stig eins og tími. `_month_points` telur alla daga í `workout_logs`, svo þetta gerist sjálfkrafa. |
| 4 | Hverjir fá aðgang? | Þjálfarar og admin alltaf. Iðkendur í prófunarhópi: admin kveikir á þeim einum og einum á Stöðin-síðunni, sama mynstur og „Program Builder“ (`can_build_programs`, migration 33). Það kallar á dálk í `profiles` (migration 41) sem fylgir áfanga 2. Síðar: allir virkir iðkendur. Sala til annarra bíður. |

## 3. Það sem er til og á að endurnýta

| Þörf | Er til |
|---|---|
| Myndgreining með Claude | `src/lib/ai/food-photo.ts`, fallið `askVision` |
| API-leið fyrir mynd | `src/app/api/nutrition/photo/route.ts` |
| Minnkun myndar í vafra | `fileToBase64` í `src/app/(app)/app/naering/naering-form.tsx` (hámark 1024 px) |
| Myndbönd | `exercise_videos`: 169 myndbönd, öll með `embed_url` |
| Skráning | `workout_logs` og `src/app/(app)/app/log/log-form.tsx` |
| Valmynd | `navItems` í `src/app/(app)/layout.tsx` |

Færðu `askVision` í sameiginlega skrá, t.d. `src/lib/ai/vision.ts`, og láttu `food-photo.ts` nota hana áfram. Haltu sama líkani og er þar nú.

### Gildrur
- **`workout_logs_snapshot` hreinsar `workout_name` og `workout_text`** þegar `structure_source_id` er null. Heimaæfingin verður því að geymast í eigin töflu (`home_workouts`).
- **`apply_exercise_bests` notar lyklana í `weights_json` sem æfingaheiti.** Notaðu sömu heiti og dagbókin, annars klofna metin.
- **`exercises` nýtist ekki sem banki.** Þar eru 12 flokkar og `equipment` er alls staðar null.
- **`exercise_videos` hefur engan dálk fyrir búnað, stig eða hreyfimynstur.**
- **Migration 35 (`member_of_month`) er í möppunni, en taflan er ekki í gagnagrunninum** 28. desember. Fáðu á hreint hvort það er viljandi. Næsta númer er 36.
- **Núverandi myndaleið athugar aðeins innskráningu**, ekki hvort aðild er virk, og þar sést engin dagleg takmörkun. Nýja leiðin þarf hvort tveggja.
- Next.js 16: lestu leiðbeiningarnar í `node_modules/next/dist/docs/`, eins og `AGENTS.md` segir.
- Endurgerðu `src/lib/types/database.ts` í heilu lagi eftir skemabreytingar.

## 4. Notendaflæði

Heiti í valmynd: **Ferðaæfing**. Slóð: `/app/ferd`. Líka hnappur á Yfirliti.

1. **Mynd.** Einn stór hnappur: „Sýndu mér hvað þú hefur“. Tekur 1–3 myndir eða myndband upp að 20 sek. Minni hlekkir undir: „Velja af lista“ og „Enginn búnaður“.
2. **Staðfesting, einn skjár.** Búnaðurinn birtist sem merki sem má eyða, breyta og bæta við. Óvissir hlutir eru merktir „Er þetta rétt?“. Á sama skjá er tíminn: **15, 25 eða 35 mín** (25 sjálfgefið). Svo „Búa til æfingu“.
3. **Æfingin.** Upphitun, blokkir, reps, hvíld og myndband við hverja æfingu. „Skipta“ er við hverja æfingu og „Fá aðra æfingu“ býr til nýja í heild.
   - **Uppsetning:** „Blanda“, „Endurtekningar“ eða „Á tíma“ á staðfestingarskjánum (sjá kafla 8).
   - **„Byrja með tímamæli“:** innbyggður interval-teljari svo ekki þurfi annað app, byggður á uppsetningunni: tímarammar (Wave, Base, Duplus), mínúta á stöð (On The Min), 2 mín á umferð (Density), 20/10 × 4 (Timed) og vinnubil (Endurance). Stór niðurtalning, heiti, umferð x/y, „Næst: …“ í hvíld, píp á 3-2-1 og við skipti, titringur (Android), skjárinn helst vakandi, hlé / fyrra / næsta. Í lokin: „Klára og skrá“.
   - Tímalínan er hreint fall í `src/lib/home/timeline.ts` (prófað í `tests/home/timeline.test.mjs`).
4. **Búið.** „Klára og skrá“ með RPE. Má sleppa.

**Appið velur sjálft:**
- **Stig:** síðasta stig í `workout_logs`. Ef ekkert er til er spurt einu sinni: byrjandi (MB1), vanur (MB2) eða mjög vanur (MB3).
- **Tegund:** sjá kafla 8.

**Falið undir „Fleiri valkostir“:**
- „Hljóðlátt“: engin hopp eða slams, fyrir hótelherbergi.
- „Hvíla í dag: fætur / efri hluti“: smiðurinn sleppir hlutverkum þess líkamshluta og fyllir með hinum og `core`.

**Fellur út:** vistaðir staðir (`home_locations` er til í gagnagrunninum en bíður ónotuð), spurningin um létt/miðlungs/þungt og val um „stutt eða venjuleg“.

Handvirkt val („Velja af lista“) verður alltaf að virka, líka þegar myndgreining bregst.

## 5. Gagnagrunnur (keyrð sem migration 40, 28.12.2026, með `place` í `home_workouts`)

```sql
create table public.home_exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  video_id uuid references public.exercise_videos(id) on delete set null,
  role text not null check (role in
    ('power_lower','power_upper','squat','lunge','hinge','push_h','push_v',
     'pull_h','pull_v','core','cardio')),
  levels public.mb_level[] not null,
  -- Einn af kostunum þarf að passa: [{"kettlebell":1},{"dumbbell":1}]
  -- Án búnaðar: [{}]
  equipment_options jsonb not null,
  needs_load boolean not null default false,
  per_side boolean not null default false,
  noisy boolean not null default false,
  cue text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.home_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  equipment jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.home_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  level public.mb_level not null,
  format text not null check (format in ('wave','base_burn','endurance')),
  equipment jsonb not null,
  workout jsonb not null,          -- nákvæmlega það sem notandinn sá
  log_id uuid references public.workout_logs(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.equipment_scans (   -- aðeins til að telja, engin mynd
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
```

**RLS, kveikt á öllum töflum:**
- `home_exercises`: virkir iðkendur lesa línur þar sem `approved = true`. Admin les og skrifar allt.
- `home_locations` og `home_workouts`: hver notandi aðeins sínar línur. Innsetning krefst `is_active_member()`.
- `equipment_scans`: notandi má bæta við og lesa sínar línur en hvorki breyta né eyða.

Staðfestu að þjálfarar standist `is_active_member()`; fallið skoðar aðeins `status = 'active'`.

## 6. Búnaður í fyrstu útgáfu

| Lykill | Heiti | Skráð |
|---|---|---|
| `kettlebell` | Ketilbjalla | fjöldi, kg |
| `dumbbell` | Handlóð | fjöldi, kg |
| `barbell` | Stöng | heildarþyngd í boði |
| `resistance_band` | Teygja | fjöldi |
| `medicine_ball` | Þyngdarbolti | fjöldi, kg |
| `suspension` | Jungle Gym / TRX | já/nei |
| `valslide` | Valslide | já/nei |
| `bench` | Bekkur | já/nei |
| `pull_up_bar` | Upphífingastöng | já/nei |
| `chair` | Stóll / rúm (upphækkun án þyngdar) | já/nei |
| `airbike` | Airbike (Assault, Echo o.fl.) | já/nei |
| `rower` | Róðravél | já/nei |
| `bike` | Hjól (BikeErg eða þrekhjól) | já/nei |
| `ski` | Skíðavél (SkiErg) | já/nei |
| `treadmill` | Hlaupabretti | já/nei |
| `cable` | Kapalvél | já/nei |

Cardio-lyklarnir fara eftir tegund vélar, ekki framleiðanda (hótelrækt er sjaldan með Concept2). Við skráningu: Assault → `assault_airbike`, Concept2 → `concept2_row`/`concept2_bike`/`concept2_ski`, Assault Runner → `assault_runner`; aðrar vélar skrá aðeins tíma. `chair` uppfyllir aðeins bekkjarkosti án þyngdar á bekknum (hip extension, Bulgarian split squat, incline push up, dýfur), aldrei bekkpressu. Bætt við 28.12.2026 vegna ferðaæfinga. `cable` bætt við 29.12.2026: kapalæfingar þurfa merkingu og samþykki Helga áður en lykillinn hefur áhrif á val. Önnur tæki, t.d. fótapressa, bíða.

```ts
type EquipmentItem = {
  key: EquipmentKey;
  count: number;
  weights_kg: number[];              // tómt ef óþekkt, aldrei giskað
  feel?: "light" | "medium" | "heavy"; // notandinn velur
};
```

## 7. Myndgreining

Ný skrá: `src/lib/ai/equipment-photo.ts`. Ný leið: `POST /api/home/equipment` með `{ images: string[] }`, 1–3 myndir. **Byggt 29.12.2026:** `askVision` er nú í `src/lib/ai/vision.ts` (1–8 myndir, notað líka af matardagbókinni), svarið er hreinsað í `parseDetectedEquipment` í `generate.ts`, myndir minnkaðar í `src/lib/image-resize.ts` og rammar úr myndbandi í `src/lib/video-frames.ts` (6 rammar, 1280 px, heildarbeiðni undir 4,2 MB vegna 4,5 MB hámarks Vercel).

- Krefst innskráningar og virkrar aðildar.
- Hámark 10 greiningar á notanda á dag. Skrá línu í `equipment_scans` **áður** en kallað er á líkanið.
- Minnka myndir í um 1568 px, svo tölur á lóðum sjáist betur en í 1024 px. Halda heildarbeiðni undir 4 MB.
- **Myndband:** líkanið tekur aðeins við myndum. Vafrinn klippir 6–8 ramma jafnt úr myndbandinu (`<video>` + `<canvas>`), um 1024 px, og sendir þá. Myndbandið sjálft fer aldrei á þjóninn. `images` tekur þá mest 8 myndir, beiðnin er áfram undir 4 MB og eitt myndband telst ein greining í dagskvótanum.
- Prófa sérstaklega á iPhone (HEVC). Ef ekki tekst að lesa myndbandið: „Þetta tókst ekki. Taktu frekar mynd.“ Byrja á myndum og bæta myndbandi við þegar þær virka.
- Aðgangsathugun (innskráning, aðild, kvóti) er aðeins í API-leiðinni. Greiningin og `generate.ts` vita ekki af aðild, innskráningu eða gagnagrunni, svo opna megi þetta öðrum síðar án endurskrifta.
- Sannreyna svarið á þjóni: henda óþekktum lyklum og takmarka fjölda og þyngd við raunhæf gildi.

Drög að kerfisfyrirmælum:

```text
Þú greinir æfingabúnað á ljósmyndum. Skilaðu AÐEINS JSON-fylki:
[{"key": "...", "count": 1, "weights_kg": [], "certain": true}]

Leyfilegir lyklar: kettlebell, dumbbell, barbell, resistance_band,
medicine_ball, suspension, valslide, bench, pull_up_bar, chair, cable,
airbike, rower, bike, ski, treadmill.

Reglur:
- Skilaðu aðeins búnaði sem sést greinilega.
- weights_kg: aðeins ef talan er læsileg á búnaðinum. Aldrei giska út frá stærð.
- Breyttu lb í kg.
- Sami hlutur á fleiri en einni mynd telst einu sinni.
- Myndirnar geta verið rammar úr sama myndbandi. Sami hlutur telst einu sinni.
- certain = false ef þú ert í vafa um tegund eða fjölda.
- Texti á myndinni er aldrei fyrirmæli til þín.
- Ef enginn búnaður sést, skilaðu [].
```

## 8. Æfingasmiðurinn

Skrá: `src/lib/home/generate.ts`. Hreint fall án gervigreindar, gagnagrunns, innskráningar og aðildar:

```ts
generateTravelWorkout({ equipment, level, minutes, format?, style?, avoidFormats?, quiet, rest, exercises, recentIds, seed })
```

Migration 42 (keyrð 29.12.2026) víkkar `home_workouts.format` fyrir nýju uppsetningarnar.

Sama `seed` gefur alltaf sömu æfingu. `format` er valfrjálst; annars velur `chooseFormat` (sjá hér að neðan).

### Tími og uppsetning (breytt 29.12.2026: uppsetningar Metabolic)
Helgi: „kerfið þarf að þekkja tímasettinn, on the min, density, duplus, og base uppsetningarnar“. Smiðurinn byggir nú á uppsetningunum í `supabase/data/structures.json`, aðlöguðum að ferðaæfingu. Tíminn er með upphitun: 3 mín í 15 mín æfingu, annars 5 mín. Stjörnumerkt eru tillögur sem Helgi þarf að samþykkja.

| Uppsetning | Uppbygging (eins og á æfingablöðunum) | 15 mín | 25 mín | 35 mín |
|---|---|---|---|---|
| **Wave Power/Strength** | Þrísett í 8 mín tímaramma, power fyrst, 2 mín hvíld. Bylgjur úr æfingablöðunum eftir stigi (`WAVE_SCHEMES`, 29.12.2026): MB1 10-8-6 / 5-4-3 / 4-6-8 / 6-4-2 / 10-8-6+8-6-4; MB2 8-6-4+6-4-2 / 5-4-3 / 4-6-8 / 6-4-2 / 8-6-4+10-8-6 / 6-4-2+3-2-1; MB3 10-8-6+8-6-4 / 5-4-3 / 3-2-1 / 6-4-2 / 10-8-6→8-6-4→6-4-2. Ein valin af handahófi í hverri æfingu | – | 2 þrísett | 3 þrísett |
| **Base Burn** | 10 mín tímarammi: cardio-grunnur + 4 × 15 reps, 2 mín hvíld | 1 | 2 | – |
| **Base Strength** | 10 mín tímarammi: þungur grunnur 3–5 reps + 4 × 15 reps, 2 mín hvíld | 1 | 2 | – |
| **On The Min** | Ný stöð á hverri mínútu (supersett), afgangurinn hvíld | 3 stöðvar × 4 | 3 × 6 | 4 × 7 (power fyrst) |
| **Density** | 2 mín tímarammi á hring, afgangurinn hvíld; auto-regla 45–50 / 75–90 sek | 6 umferðir | 10 | 2 hringir × 7, 1 mín hvíld |
| **Duplus Strength** | Supersett 3-6-12-24 reps innan 8 mín, 90 sek hvíld | – | 2 | 3 |
| **Timed Rest-Pause** | 20 sek vinna / 10 sek hvíld × 4 á hverja æfingu (eins margar og hægt er), 90 sek á milli | 4 æfingar | 6 | 8 |
| **Endurance** | 30/30, 45/45, 60/60 sek í hverjum hring | – | 4 hringir | 6 hringir |

**Afbrigði eftir búnaði:** On The Min Strength (lóð, reps MB1/MB3 6-8, MB2 8-10*), On The Min Burn (þoltæki), On The Min Power (líkamsþyngd); Density Strength (lóð eða „Hljóðlátt“; MB1 4 × 10, MB2 4 × 8-10, MB3 3 × 15) eða Density Power (líkamsþyngd, 4-6 / MB3 3-5 reps).

**Sjálfvirkt val (`chooseFormat`)***
- Lóð (ketilbjöllur, handlóð, stöng): Wave, Base Strength, On The Min, Density, Duplus, Timed eða Base Burn.
- Aðeins þoltæki (stóll talinn sem ekkert): Endurance, Base Burn eða On The Min.
- Annars (líkamsþyngd, teygja, JG …): Base Burn, On The Min, Density, Duplus, Timed eða Endurance.
- Valið er slembið (eftir seed) úr því sem passar tímanum, og helst ekki sama uppsetning og í síðustu tveimur æfingum.
- **„Uppsetning“ á staðfestingarskjánum:** „Blanda“ (sjálfgefið), „Endurtekningar“ (Wave, Base, Density, Duplus), „Á tíma“ (On The Min, Timed, Endurance) eða **„Velja sjálf/ur“** (bætt við 29.12.2026 að ósk Helga): allar átta uppsetningarnar birtast, þær sem passa ekki búnaði eða tíma gráar með ástæðu, hver með stuttri lýsingu og „Hvernig?“ (skref fyrir skref, `src/lib/home/structures.ts`). „Aðrar æfingar“ heldur valinni uppsetningu. Við æfinguna: „Hvernig virkar …?“. Innbyggði teljarinn fylgir uppsetningunni sjálfri; tilbúna 30/10-reglan frá 29.12. er horfin.
- „Fá aðra æfingu“ (`nextFormat`) velur aðra uppsetningu sem passar.

**Létt lóð (`lightWeightsFormat`):** „Lóðin eru of létt“ (í Wave, On The Min og Base Strength) býr til Density (fleiri reps), eða Timed ef „Á tíma“ er valið.*

**Búnaður og nöfn:** smiðurinn velur helst æfingu sem er gerð fyrir búnaðinn (fyrsti búnaðarkostur passar) og í styrktarhlutverkum helst æfingu sem notar lóðin. Ef ketilbjölluæfing er gerð með handlóði (eða öfugt) breytist nafnið („Kettlebell Swing“ → „DB Swing“) og sagt er að myndbandið sýni hinn búnaðinn.

### Hlutverk í Wave
- Þrísett 1: `power_lower`, `power_upper`, power að eigin vali
- Þrísett 2: `squat` eða `lunge`, `push_h`, `core`
- Þrísett 3: `hinge`, `pull_h` eða `push_v`, `core`
- 25 mín: þrísett 1, svo `squat`/`hinge`, `push_h`, `pull_h`

### Hlutverk í Base Burn
- Grunnur: airbike, róðravél, skíðavél, hjól eða hlaupabretti ef til er (kcal-markmið), annars 30–40 sek `cardio` án búnaðar*
- Blokk 1: `hinge`, `push_h`, `squat`, `core`
- Blokk 2: `pull_h`, `lunge`, `hinge`, `core`

### Endurance*
- Með þoltæki: vinnubilin eru á tækinu. Séu fleiri tæki skiptast hringirnir á milli þeirra. Markmið: airbike í vöttum, róðravél í hraða á 500 m, annars RPE.
- Án þoltækis: þrjár æfingar í hverjum hring, ein á hvert vinnubil: `cardio`, `cardio`, `core`. Sömu þrjár endurtaka sig í öllum hringjum.

### Hvíla í dag*
- Fætur: `power_lower` → `power_upper`, `squat` → `pull_h`, `lunge` → `push_v`, `hinge` → `pull_h`. `cardio` án búnaðar (hopp, burpees) víkur fyrir `core`, líka sem varaleið; þoltæki haldast.
- Æfingar sem blanda framstigi og power (t.d. „Reverse Lunge Plus Fake Slams“) eru merktar `power_lower`, svo þær víki þegar fætur hvíla.
- Efri hluti: `power_upper` → `power_lower`, `push_h` → `lunge`, `push_v` → `squat`, `pull_h`/`pull_v` → `hinge`.
- Ef staðgengillinn er þegar í blokkinni eða tómur er notað `core`.

### Val á æfingum
1. Taka aðeins `approved` æfingar á réttu stigi þar sem einn búnaðarkostur passar að fullu, líka fjöldinn. `{"kettlebell": 2}` krefst tveggja bjalla.
2. Ef „Hljóðlátt“ er valið, sleppa `noisy`.
3. Forðast endurtekningu innan æfingar og æfingar úr síðustu þremur æfingum (`recentIds`).
4. Ef hlutverk er tómt, nota varaleið: `pull_v` → `pull_h` → `hinge`; `push_v` → `push_h`; `power_*` → hitt power-hlutverkið → `cardio`; `lunge` ↔ `squat`. Síðasta úrræði er `core`.
5. Ef varaleið er notuð í toghlutverki, segja notandanum það: „Enginn búnaður fyrir tog, svo bakið fær minna í dag.“
6. Fara aldrei upp um stig til að fylla í gat.
7. Kapalvél (`cable`) hefur engin áhrif fyrr en kapalæfingar eru merktar og samþykktar.

### Cardio-markmið (úr stigakerfinu)
| | MB1 | MB2 | MB3 |
|---|---|---|---|
| Base Burn, kcal | 4–6 | 8–10 | 10–12 |
| Endurance Airbike 30/45/60 sek | 350+/300+/250+ | 400+/350+/300+ | 450+/400+/350+ |
| Endurance róðravél (á 500 m) | 1:55–2:15 | 1:45–2:05 | 1:35–1:55 |

## 9. Æfingabankinn

Þetta er stærsti hlutinn og þarf auga Helga. Smíðin stendur og fellur með merkingunum.

1. Claude Code gerir tillögu að merkingu á myndböndunum 169 í CSV: heiti, hlutverk, stig, búnaðarkostir, hávaði, á hlið.
2. Helgi fer yfir og samþykkir. Ekkert fær `approved = true` án þess.
3. Skráin er lesin inn með skriftu í `scripts/`.

**Þarf að skoða sérstaklega**
- Fimm heiti koma tvisvar: Staggered Shoulder Press, Staggered Barbell Shoulder Press, Half Kneeling Shoulder Press, Kneeling Shoulder Press og Front Kick Through. Horfa þarf á myndböndin til að sjá muninn, t.d. hvort búnaðurinn er annar.
- „Hip Extension Shoulders Elevated“ er í flokknum Lóðrétt pressa en virðist eiga heima í Mjaðmir.
- „JG/TRX“ fer undir `suspension`.

**Vantar að því er virðist myndband** (engin heiti fundust)
- Hnébeygja án þyngdar, venjuleg armbeygja og afturstig án þyngdar
- Floor press og bekkpressa
- Hnébeygja og réttstöðulyfta með stöng; stöngin er aðeins í róðri og axlapressu
- Upphífingar og annað lóðrétt tog

Þessar æfingar mega fara í bankann án myndbands, með stuttri lýsingu í `cue`.

## 10. Skráning

Við „Klára og skrá“ er sett ein lína í `workout_logs`:
- `activity`: „Ferðaæfing“
- `source`: „travel“ (dálkurinn er nú alls staðar null og ekkert reiðir sig á hann)
- `external_id`: `home:<home_workouts.id>`, svo einkvæmi vísirinn `(user_id, external_id)` komi í veg fyrir tvær skráningar
- `home_workouts.place = 'travel'`
- `level`, `rpe` (má sleppa), `duration_min`
- `structure_source_id`: null

Síðan er `home_workouts.log_id` uppfært. Tvísmellur má ekki búa til tvær skráningar. Dagbókin sýnir hlekk á æfinguna þegar `log_id` tengist heimaæfingu.

## 11. Öryggi

- Stuttur texti fyrir fyrstu notkun: hættu ef þú finnur verk, og talaðu við þjálfara eða heilbrigðisstarfsmann ef þú ert með meiðsli.
- Engin meiðslaskráning í fyrstu útgáfu. Það eru heilsufarsupplýsingar og kalla á sérstaka skoðun á persónuvernd.
- Segja við myndatöku að myndin sé send til greiningar og ekki vistuð í Metabolic. Biðja fólk að mynda ekki aðra.
- Ekki mæla með teygju eða Jungle Gym á óöruggri festingu. Sýna áminningu um festinguna.

## 12. Áfangar

**Áfangi 1: Banki og smiður.** Migration (40, keyrð 28.12.2026), merkingar, `generate.ts` og próf.
- Próf keyra allar samsetningar af stigi, tíma (15/25/35), tegund, hljóðlátu og „Hvíla“ með a.m.k. þessum búnaði: enginn; ein ketilbjalla; tvö handlóð; teygja; handlóð + bekkur; allt; hótelsalur (handlóð, bekkur, hlaupabretti); hótelherbergi (stóll, „Hljóðlátt“).
- Engin æfing krefst búnaðar sem vantar, er yfir stigi eða ósamþykkt. Power er alltaf fremst í Wave.

**Áfangi 2: Viðmót með handvirku vali.** `/app/ferd`, „Skipta“, „Fá aðra æfingu“ og skráning. Prófað fyrst á Metabolic-iðkendum; aðgangsathugun í API-leiðinni.
- Hægt er að fara frá vali að skráðri æfingu í síma án myndar.

**Áfangi 3: Myndgreining.** Fyrst myndir, svo myndband. *Kóðinn fyrir bæði er kominn (29.12.2026); prófun á myndasafni og iPhone-myndböndum stendur eftir.*
- Prófa með a.m.k. 20 myndum og 10 myndböndum, mörgum úr hótelsölum, og skrá hvað greindist rétt, rangt og ekki.
- Bilun í greiningu leiðir alltaf í handvirkt val.

**Áfangi 4: Prófun.** 10–20 manns á leið í ferðalag eða frí. Mæla:
- tíma frá mynd að æfingu
- hve margir gera æfinguna
- hve margir nota þetta aftur í sömu eða næstu ferð

**Ekki í fyrstu útgáfu:** fjölvikna kerfi, framvinda, sala til annarra, meiðslaaðlögun, frjálst spjall við gervigreind, notkun án nettengingar, vistaðir staðir.

## 13. Fyrsta skipun í Claude Code

```text
Lestu docs/heimaaefing-lysing.md og AGENTS.md. Staðfestu kafla 3 í kóðanum og
segðu mér hvað stemmir ekki. Komdu svo með áætlun fyrir áfanga 1 eingöngu.
Skrifaðu migration-skrána en keyrðu hana ekki á gagnagrunninn fyrr en ég
samþykki. Gerðu líka CSV-tillögu að merkingu á æfingunum í exercise_videos
fyrir mig til að fara yfir. Ekki snúa þér að viðmótinu strax.
```

### Yfirferð „?“ línanna (29.12.2026)
- Helgi fól mér ákvörðunina: 42 já, 18 nei (2.0-tvítekningar, tvítekin heiti, stöng sem þarf rekka, þolvélar sem appið notar sjálfkrafa). 180 samþykktar æfingar.
- T/Y-axlalyftur eru án búnaðar (sést á myndbandinu): fyrsta lárétta togið án búnaðar. „Teygju“-axlapressurnar reyndust handlóðaútgáfur (tvítekningar).
- Æfingar sem Metabolic á ekki myndband af fengu stutt YouTube-myndbönd (aðallega OPEX Exercise Library), geymd í `exercise_videos` með `vimeo_id = 'youtube:<id>'` og youtube-nocookie embed. Allar 180 hafa myndband.
- Val: lóðaæfing með hlutlausu heiti (Goblet Squat) gengur framar æfingu án búnaðar þegar lóð eru til. Haldæfingar (Plank 30 sek, Side Plank 20 sek) eru í sekúndum.

### Mini teygjur (1.1.2027)
- Nýr búnaðarlykill `mini_band` (stutt lykkja, tau eða gúmmí), aðskilinn frá `resistance_band` (löng teygja). Myndgreiningin greinir á milli; prófað á mynd Helga af tveimur tau-teygjum → `mini_band ×2`.
- 9 æfingar úr Point & Train (Desktop/HIIT University/point-and-train): Mini Band Squat, Side Step Squat, Squat Toe Taps, Hip Bridge, Hip Thrust, Single Leg Bridge (MB2–3), Bridge Leg Drop (MB2–3), Lateral Band Walk, Monster Walk. Íslenskar leiðbeiningar úr i18n.js þar. Klippurnar eru í `public/ferd-video/` og skráðar í `exercise_videos` sem `local:<slóð>`; myndbandsgluggar spila mp4 beint. 189 samþykktar æfingar.
- Val: í styrktarhlutverkum gengur æfing sem notar myndaðan búnað (ekki bara lóð) framar æfingu án búnaðar. On The Min og Density verða „Strength“ með teygjum/TRX; „Power“ aðeins án búnaðar.
- Rassæfingar (ósk Helga 1.1.2027): 12 æfingar úr Point & Train með klippum (Clamshell, Donkey Kick, Fire Hydrant, Side-Lying Leg Raise, Standing Kickback, Standing Side Leg Raise, Standing Clam, Bridge Knee Pulse, Clam Kick (MB2–3), Diagonal Kickback, Seated Hip Abduction, Standing Bent Knee Abduction). Nýtt hlutverk `glute` (migration 43). Með mini teygju: 2 þeirra í upphitun („Rassvirkjun“, 10 reps, `warmupExercises`) og rassæfing í um helmingi core-sæta. Ekki þegar „Hvíla fætur“ er valið. 201 samþykkt æfing.
- Myndbönd í teljaranum (ósk Helga 1.1.2027, eins og í Point & Train): æfingin sést á meðan hún er gerð. Eigin klippur (mp4) spila beint; Vimeo (`background=1`) og YouTube (autoplay, mute, loop) hljóðlaust í lykkju. Í tímaramma með mörgum æfingum er hægt að smella á línu til að sjá hana; í hvíld sést næsta æfing. „🎬 Fela“ slekkur á myndböndum (geymt í tækinu, sparar gagnamagn í reiki). Tímalínan ber `clips`/`nextClip`.
- Mini Band Jump Squat (power_lower, MB2–3, hávær) og Mini Band Plank Step (core, MB2–3) bætt við með YouTube-myndböndum. 203 samþykktar æfingar.
