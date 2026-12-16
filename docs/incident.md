# Incidentrapport – betalda kassar saknades hos köket (2026-11-09)

## Sammanfattning
Natten mot måndag 9 november skapade sju kunder betalda beställningar till vecka
46 som inte kom med på kökets plocklista. Grundorsak: bryttiden för att ta emot
beställningar räknades i UTC, medan plocklistan frystes i svensk tid. Det gav ett
en timme långt glapp där beställningar togs emot och betalades men missade
plocklistan.

## Tidslinje (UTC)
| Tid | Tjänst | Händelse |
|---|---|---|
| 22:41:07 | order | Version 2.14.1 driftsatt ("Snabbare utskrift av plocklistan") |
| 22:59:13 | order | Sista beställningen som kom med: `b-7457` (k-2499) |
| 23:00:00 | order | `plocklista_skapad` v46, 44 beställningar, sista `b-7457`, schema "måndag 00:00 Europe/Stockholm" |
| 23:00:00 | order | `plocklista_skickad_till_kok` |
| 23:03–23:57 | order | Sju nya W46-beställningar skapas och betalas: `b-7458` (k-2118) … `b-7467` (k-2615) |
| 09:12 mån | — | Kundtjänst larmar: sju betalda kunder saknas hos köket |

Alla sju bryttidskontroller loggade `bryttid: 2026-11-09T00:00:00.000Z` och
`resultat: fore_bryttid`.

## Hypoteser
**H1 – Tidszonsglapp mellan bryttid och plocklista (BEKRÄFTAD).**
Plocklistan fryses måndag 00:00 Europe/Stockholm = 23:00 UTC. Bryttidskontrollen
använder måndag 00:00 **UTC** = 01:00 svensk tid. Beställningar mellan 23:00 och
00:00 UTC tas emot men kommer efter plocklistan.
*Bekräftas av:* de sju saknade skapades 23:03–23:57 UTC, efter `plocklista_skapad`
23:00; sista i listan (`b-7457`) var 22:59.

**H2 – Nya plocklista-versionen 2.14.1 tappade beställningar (AVFÄRDAD).**
*Avfärdas av:* driftsättningen skedde 22:41, före glappet; plocklistan skapades
felfritt med 44 ordrar och sista `b-7457`, inga fel i jobbet. De saknade kom alla
efter att listan var klar.

**H3 – Betalningen misslyckades eller dubbeldebiterade (AVFÄRDAD).**
*Avfärdas av:* de sju har var sin lyckad debitering (en referens var, t.ex.
`bet-30597`) och fick bekräftelse. Felet är inte betalningen, utan att ordern kom
efter plocklistan.

## Grundorsak och hur den återskapades
`src/leverans.ts` `bryttid()` returnerade `mandagIVecka(vecka)`, dvs. måndag 00:00
**UTC**, i stället för måndag 00:00 svensk tid. Glappet (en timme) är exakt
tidszonsskillnaden (UTC+1 i november).

Återskapat på enhetsnivå: ett test med en beställning 23:30 UTC (= måndag 00:30
svensk tid) visade att `arForeBryttid` felaktigt gav `true`. Testet blev rött mot
den gamla koden.

## Åtgärd och regressionstest
- **Åtgärd:** `bryttid()` räknar nu måndag 00:00 i Europe/Stockholm (hanterar även
  sommartid), samma stund som plocklistan fryses.
- **Regressionstest:** `tests/enhet/incident.test.ts`. **Nivå: enhet** – felet
  sitter i en ren funktion (`arForeBryttid`/`bryttid`), så det testas snabbast och
  mest exakt där, utan server eller webbläsare. Grönt efter åtgärden.

## Ändring i riskmatrisen
R5 (bryttid i fel tidszon) går från öppen risk till **åtgärdad med regressionstest**
(se docs/teststrategi.md).

## Utan skuld
Buggen var en rimlig miss: koden räknar konsekvent i UTC överallt annars, och
tidszonen syns inte i tester som också körs i UTC. Ingen enskild gjorde fel – det
som saknades var ett test som band bryttiden till svensk tid.

## Var i repot
`src/leverans.ts` (åtgärd), `tests/enhet/incident.test.ts` (regressionstest),
denna fil. Commit: arbete 5.
