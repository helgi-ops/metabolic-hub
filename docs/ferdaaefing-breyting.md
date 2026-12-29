# Ferðaæfing: breyting á verklýsingu

Frá Helga, 29. desember 2026. Gengur fyrir `docs/heimaaefing-lysing.md` þar sem skjölin stangast á. Allt annað þar gildir áfram.

## Kjarninn

Þú ert á ferðalagi eða í fríi. Þú tekur mynd eða stutt myndband af búnaðinum og færð **eina æfingu** til að gera núna.

- **Fyrir hvern:** Fólk sem æfir reglulega og fylgir oft öðru kerfi heima. Það nennir ekki að semja æfingu í fríinu eða vill brjóta upp rútínuna.
- **Þetta er ekki æfingakerfi.** Engin vikuplön, engin framvinda, engar spurningar um markmið.
- **Mælikvarði:** Frá mynd að tilbúinni æfingu á innan við mínútu, með mest þremur snertingum eftir að búnaðurinn er greindur.

## Það sem helst óbreytt

- Töflurnar sem eru komnar í gagnagrunninn. **Engin ný migration þarf.** Þetta flæði vistar `home_workouts.place = 'travel'`.
- Merkingarnar í `heimaaefing-merkingar.csv` og myndbandatillögurnar.
- Gervigreindin greinir búnað, notandinn staðfestir og kóðinn velur úr samþykktum banka.
- Power fyrst, svo styrkur, síðast þol/core.

## Nýtt notendaflæði (kemur í stað kafla 4)

Heiti í valmynd: **Ferðaæfing**. Slóð: `/app/ferd`. Líka hnappur á Yfirliti.

1. **Mynd.** Einn stór hnappur: „Sýndu mér hvað þú hefur“. Tekur 1–3 myndir eða myndband upp að 20 sek. Minni hlekkir undir: „Velja af lista“ og „Enginn búnaður“.
2. **Staðfesting, einn skjár.** Búnaðurinn birtist sem merki sem má eyða, breyta og bæta við. Óvissir hlutir eru merktir „Er þetta rétt?“. Á sama skjá er tíminn: **15, 25 eða 35 mín** (25 sjálfgefið). Svo „Búa til æfingu“.
3. **Æfingin.** Upphitun, blokkir, reps, hvíld og myndband við hverja æfingu. „Skipta“ er við hverja æfingu og „Fá aðra æfingu“ býr til nýja í heild.
4. **Búið.** „Klára og skrá“ með RPE. Má sleppa.

**Appið velur sjálft:**
- **Stig:** síðasta stig í `workout_logs`. Ef ekkert er til er spurt einu sinni: byrjandi (MB1), vanur (MB2) eða mjög vanur (MB3).
- **Tegund:** sjá næsta kafla.

**Falið undir „Fleiri valkostir“:**
- „Hljóðlátt“: engin hopp eða slams, fyrir hótelherbergi.
- „Hvíla í dag: fætur / efri hluti“: fyrir þá sem eru þreyttir eftir eigið kerfi. Smiðurinn sleppir þá hlutverkum þess líkamshluta og fyllir með hinum og `core`.

**Fellur út:** vistaðir staðir (`home_locations` bíður ónotuð), spurningin um létt/miðlungs/þungt og val um „stutt eða venjuleg“.

## Tími og tegund (kemur í stað töflunnar í kafla 8)

Tíminn er með upphitun: 3 mín í 15 mín æfingu, annars 5 mín. Stjörnumerkt eru tillögur sem Helgi þarf að samþykkja.

| Tegund | 15 mín | 25 mín | 35 mín |
|---|---|---|---|
| Wave | ekki í boði | 2 þrísett (18 mín)* | 3 þrísett (28 mín) |
| Base Burn | 1 blokk (10 mín)* | 2 blokkir (22 mín, alls 27) | ekki í boði |
| Endurance | ekki í boði | 4 hringir (18 mín)* | 6 hringir (27 mín) |

**Sjálfvirkt val***
- 15 mín: alltaf Base Burn.
- Ketilbjöllur, handlóð eða stöng: Wave.
- Aðeins þoltæki: Endurance.
- Annars, t.d. enginn búnaður eða bara teygja: Base Burn í 25 mín, Endurance í 35 mín.
- „Fá aðra æfingu“ má skipta um tegund, svo tilbreytingin verði raunveruleg.

**Létt lóð:** hnappurinn „Lóðin eru of létt“ í Wave býr til Base Burn með sama búnaði, eða Endurance í 35 mín.*

## Myndband (bætist við kafla 7)

- Líkanið tekur aðeins við myndum. Vafrinn klippir því 6–8 ramma jafnt úr myndbandinu (`<video>` + `<canvas>`), um 1024 px, og sendir þá. Myndbandið sjálft fer aldrei á þjóninn.
- `images` tekur þá mest 8 myndir, og öll beiðnin er áfram undir 4 MB. Eitt myndband telst ein greining í dagskvótanum.
- Bæta í kerfisfyrirmælin: „Myndirnar geta verið rammar úr sama myndbandi. Sami hlutur telst einu sinni.“
- Prófa sérstaklega á iPhone (HEVC). Ef ekki tekst að lesa myndbandið: „Þetta tókst ekki. Taktu frekar mynd.“
- Byrja á myndum og bæta myndbandi við þegar þær virka.

## Búnaður

Bæta við lyklinum `cable` (kapalvél), sem er algeng í hótelsölum. Kapalæfingar þurfa merkingu og samþykki Helga áður en lykillinn hefur áhrif á val. Önnur tæki, t.d. fótapressa, bíða.

## Aðgangur

Prófað fyrst á Metabolic-iðkendum. `generate.ts` og greiningin á búnaði eiga ekki að vita af aðild, innskráningu eða gagnagrunni. Aðgangsathugun er í API-leiðinni. Þá má opna þetta öllum síðar án þess að endurskrifa.

## Prófun

- Bæta við prófunarbúnaði fyrir `generate.ts`: hótelsalur (handlóð, bekkur, hlaupabretti) og hótelherbergi (stóll, „Hljóðlátt“). Prófa alla þrjá tímana og „Hvíla“.
- Myndgreining: a.m.k. 20 myndir og 10 myndbönd, þar af mörg úr hótelsölum.
- Prófunarhópur: 10–20 manns á leið í ferðalag eða frí.
- Mæla: tíma frá mynd að æfingu, hve margir gera æfinguna og hve margir nota þetta aftur í sömu eða næstu ferð.

## Skipun í Claude Code

```text
Lestu docs/ferdaaefing-breyting.md. Hún gengur fyrir docs/heimaaefing-lysing.md.
Segðu mér stuttlega hvað er þegar búið, hverju þetta breytir í því og hvort
eitthvað stangast á. Uppfærðu svo heimaaefing-lysing.md til samræmis og haltu
áfram með generate.ts og próf. Ekki breyta gagnagrunninum.
```
