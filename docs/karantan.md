# Karantän – instabila tester

Tester som väntar på åtgärd. Ett instabilt test körs aldrig bara om; det
diagnostiseras och rättas eller sätts i karantän tills orsaken är borta.

| Test | Orsak | Åtgärd | Ansvarig | Senaste datum |
|---|---|---|---|---|
| `tests/instabila/kundregister.test.ts` | Testerna delar `standardregister` (en modul-global) och är ordningsberoende: "registret innehåller en kund" antar att exakt en registrering skett. Blir rött om ordningen ändras eller något annat rör registret. | I karantän (`describe.skip`). Väntar på att registret görs nollställbart i testläge, eller skrivs om med eget `new Kundregister()`. | Jacob | 2026-12-16 |

## Rättade (inte längre instabila)

- `tests/instabila/betalning.test.ts` – orsak: `new SimuleradBetaltjanst()` använde standardvärdet 15 % slumpmässiga fel. Rättad: injicerar `felandel: 0`.
- `tests/instabila/avisering.test.ts` – orsak: aviseringen är "fire-and-forget" och tog upp till 140 ms, men testet väntade bara 120 ms. Rättad: deterministisk aviserare (0–1 ms).
