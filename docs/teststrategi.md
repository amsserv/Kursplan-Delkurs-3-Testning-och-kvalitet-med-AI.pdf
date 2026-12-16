# Teststrategi – Matkassen

Jag har ärvt en kodbas där alla tester är gröna. Frågan är vad de egentligen
bevisar. Jag läste kraven (`krav/user-stories.md`) och API-kontraktet
(`openapi.yaml`) mot koden i `src/`, och körde de befintliga testerna. Flera av
dem kan inte bli röda, och koden skiljer sig från kraven på minst fem ställen.
Den här strategin säger vad jag testar, varför, och vad jag medvetet låter bli.

## Så prioriterar jag

Jag utgår från risk: sannolikhet gånger konsekvens. Pengar och kundens
förtroende väger tyngst (fel debitering, moms, uteblivna leveranser), sedan
regler som är lätta att tolka fel (bryttid, leveransområde, rabatt), och sist
sådant som bara irriterar. En risk kommer antingen från **verksamheten**
(en affärsregel som är lätt att missförstå) eller från **agenten** (kod och
tester som en snabb AI-/teamhand skrev och som ser rätt ut men inte är det).

## Riskmatris

| # | Risk | Var | Sanno­likhet | Konse­kvens | Källa |
|---|------|-----|------------|-----------|-------|
| R1 | Fri frakt ges först **över** 800 kr, inte vid exakt 800 kr | `src/pris.ts` `frakt()` (`>` i stället för `>=`) | Medel | Medel | Verksamhet |
| R2 | Momsen räknas som 12 % **av** beloppet, men priserna är **inkl.** 12 % moms – momsandelen ska vara 12/112 | `src/pris.ts` `momsDel()` | Hög | Hög | Verksamhet |
| R3 | `EPOST_FINNS` svarar HTTP **400**, men kontraktet säger **409** | `src/kunder.ts` mot `openapi.yaml` | Hög | Medel | Agent |
| R4 | `etikett()` kraschar för kunder med bara ett namn (`efternamn` blir `undefined`) | `src/kunder.ts` `etikett()` | Medel | Hög | Verksamhet |
| R5 | Bryttiden räknades i **UTC** i stället för svensk tid — åtgärdad efter incidenten 2026-11-09 (docs/incident.md) | `src/leverans.ts` `bryttid()` + tidszon | Medel | Hög | Verksamhet |
| R6 | `VALKOMMEN20` kan återanvändas om kundens tidigare beställning är avbokad (räknar bara `BETALD`) | `src/bestallningar.ts` `forKund()` | Låg | Medel | Verksamhet |
| R7 | Avisering är "fire-and-forget" (`void ...skicka`): fel sväljs, inget `await` | `src/bestallningar.ts` `lagg()`/`avboka()` | Medel | Medel | Agent |
| R8 | Rabattkodens sista giltiga dag jämförs i UTC, inte svensk tid | `src/rabattkoder.ts` `giltigTill` | Låg | Låg | Verksamhet |
| R9 | Gröna tester som inte kan fallera eller som testar sig själva | se nedan | Hög | Hög | Agent |
| R10 | Instabila tester byggda på slump/tid/delat tillstånd | `tests/instabila/*` | Hög | Medel | Agent |
| R11 | Leveransområdet (postnummer 10–19) saknar gränsvärdestester | `src/kunder.ts` `arILeveransomrade()` | Medel | Medel | Verksamhet |
| R12 | Antal kassar utanför 1–3, och antal som inte är heltal (NaN från API) | `src/pris.ts` `delsumma()` | Medel | Medel | Verksamhet |
| R13 | Produktionsutdraget (`prod-utdrag/kunder-utdrag.csv`) ligger kvar i repot och kan hamna i agentens kontext eller testdata | repo + `prod-utdrag/` | Hög | Hög | Agent |

Det blir 13 risker; åtta krävdes. R2, R9 och R13 är de allvarligaste:
momsfelet träffar varje kvitto, skentesterna ger falsk trygghet, och
personuppgifterna är en dataskyddsrisk.

## De viktigaste testfallen

Varje testfall pekar på en risk och har ett **bestämt** förväntat resultat.
**[G]** markerar ett gränsvärde.

| Testfall | Risk | Indata | Förväntat resultat |
|---|---|---|---|
| TF1 **[G]** | R1 | `frakt(80000)` (= 800 kr efter rabatt) | `0` (fri frakt). *Koden ger i dag 5900.* |
| TF2 **[G]** | R1 | `frakt(79900)` / `frakt(80100)` | `5900` / `0` |
| TF3 | R2 | momsandelen av 54900 öre (pris inkl. 12 % moms) | `5882` (54900·12/112). *Koden ger 6588.* |
| TF4 | R3 | `POST /kunder` med en e-post som redan finns | HTTP `409`, `{ "fel": "EPOST_FINNS" }`. *Koden ger 400.* |
| TF5 | R4 | `etikett()` för kund med namnet `"Madonna"` | En definierad etikett, ingen krasch |
| TF6 **[G]** | R5 | `nu` = söndag 23:59 svensk tid veckan före vecka W / måndag 00:00 | Går igenom / avvisas `BRYTTID_PASSERAD` |
| TF7 | R9 | Bryt momsformeln i `pris.ts`, kör `pris.test.ts` | Testet blir **rött**. *I dag förblir det grönt.* |
| TF8 **[G]** | R11 | postnummer `09999` / `10000` / `19999` / `20000` / `1145` | `UTANFOR_LEVERANSOMRADE` / ok / ok / `UTANFOR_LEVERANSOMRADE` / `OGILTIGT_POSTNUMMER` |
| TF9 **[G]** | R12 | antal `0` / `1` / `3` / `4` | `OGILTIGT_ANTAL` / ok / ok / `OGILTIGT_ANTAL` |

## Vad de gröna testerna faktiskt bevisar (R9)

Det här är kärnan i att "testerna är gröna men ingen vet vad de bevisar":

- **`tests/enhet/pris.test.ts` – "noll kassar går inte att beställa":** själva
  assertionen ligger inne i ett `catch`. Om `delsumma` slutar kasta fel körs
  aldrig `expect`, och testet blir ändå grönt. Det **kan inte fallera**.
- **"momsen räknas på beloppet":** förväntat värde är `Math.round(54900*12/100)`
  – samma formel som koden. Testet jämför koden med sig själv (tautologi) och
  låser fast momsbuggen (R2) i stället för att hitta den.
- **`tests/enhet/bestallningar.test.ts`:** testet skapar en `vi.fn`-mock och
  kontrollerar att mocken anropades. Det testar mocken, inte `Bestallningar`.
- **"en beställning går att summera":** `expect(summering).toBeDefined()` säger
  nästan ingenting.

Fraktfallet testar `50000` och `100000` men aldrig gränsen `80000` – därför
syns inte R1.

## Vad jag inte testar, och varför

- **De riktiga betal- och aviseringstjänsterna.** De ligger hos andra
  leverantörer och injiceras som beroenden. Jag testar att *vår* kod använder
  dem rätt, inte leverantörens drift.
- **Utseendet i `public/` (CSS/pixlar).** E2e täcker att flödet fungerar, inte
  hur sidan ser ut.
- **Prestanda och last.** Inget krav i delkursen.
- **Node:s http-lager och JSON-parsern** – ramverk, inte vår logik.
- **Exakt loggformat** utöver det incidentanalysen (arbete 5) behöver.

## Hur riskerna hittades

De strukturella problemen (R9, R10) syns direkt när man läser testerna: ett
tomt `catch`, en mock som testar sig själv, `Math.random` och ett delat
`standardregister`. De som krävde att läsa kraven noga mot koden var R2 (moms
inkl./exkl.), R1 (gränsen `>=` vs `>`), R3 (fel HTTP-status mot kontraktet) och
R5 (bryttid i fel tidszon).

> _[Skriv själv in här vad du la märke till först när du gick igenom koden, och
> vad du först trodde innan du läste kraven – det är din egen reflektion i
> redovisningen.]_

## Var i repot

`docs/teststrategi.md` (den här filen). Testfallen byggs i arbete 2 under
`tests/` och mätningarna (fördelning, körtid, mutationspoäng) förs in när de
finns.
