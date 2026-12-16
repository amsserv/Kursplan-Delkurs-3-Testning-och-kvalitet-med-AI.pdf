# Dataskyddsbedömning – testdata i Matkassen

Den här bedömningen gäller vilka uppgifter Matkassen hanterar, varför testerna
använder syntetisk data i stället för riktiga kunder, och hur agenten hindras
från att läsa produktionsutdraget.

## Vilka uppgifter systemet hanterar, och vilka som är känsliga

| Uppgift | Var | Personuppgift? | Känslig (GDPR art. 9)? |
|---|---|---|---|
| Namn | kund | Ja | Nej |
| E-post | kund | Ja | Nej |
| Postnummer | kund | Ja (indirekt) | Nej |
| **Allergier** | kund | Ja | **Ja – uppgift om hälsa** |
| Telefon, gatuadress | `prod-utdrag/` | Ja | Nej |
| Beställningar, belopp | beställning | Kopplat till kund | Nej |

Allergier är det känsliga: en allergi är en **hälsouppgift** och tillhör en
särskild kategori enligt dataskyddsförordningens artikel 9, med strängare krav.
Postnummer är i sig trubbigt, men tillsammans med namn och e-post blir kunden
identifierbar.

## Varför syntetisk data, och vad jag valde bort

Att testa mot riktiga kunduppgifter strider mot **uppgiftsminimering**
(art. 5.1.c) och **inbyggt dataskydd / dataskydd som standard** (art. 25):
testning behöver inte en enda riktig person. Syntetisk data som härleds ur ett
seed är inte kopplad till någon fysisk person och är därför inte en
personuppgift — den faller utanför förordningen.

Jag valde bort två alternativ:
- **Kopiera och maska produktionsdata.** Maskning/pseudonymisering tar inte bort
  risken: data är ofta återidentifierbar, och man släpar ändå runt på ett utdrag
  som ska skyddas. Pseudonymisering är fortfarande personuppgifter (art. 4.5).
- **faker utan seed.** Ger ingen reproducerbarhet och inga garanterade kantfall.

Jag valde en egen **seedad generator** (`verktyg/testdata.ts`, skill i
`.claude/skills/testdata/`): samma seed ger samma data, med fördelningar,
relationer och minst 5 % kantfall.

## Vem och vad som kommer åt testdatan

- **Syntetisk testdata:** utvecklare, CI och agenten får läsa den fritt — den är
  inte en personuppgift.
- **Produktionsutdraget (`prod-utdrag/`):** ingen i det här arbetet. Särskilt
  inte agenten — det som hamnar i en LLM-kontext kan loggas eller läcka vidare.

## Hur länge den sparas, och hur den tas bort

- Syntetisk data **sparas inte** i repot. Den genereras på nytt ur seedet när den
  behövs och kastas efter körningen.
- Produktionsutdraget ligger kvar sedan en felsökning "i våras" och bryter mot
  **lagringsminimering** (art. 5.1.e). Rekommendation: radera `prod-utdrag/` ur
  repot (och ur git-historiken), eftersom det inte behövs för övningen. Tills det
  är gjort skyddas det av hooken nedan.

## Agentens behörighet: regeln och beviset

**Regeln.** En `PreToolUse`-hook, `.claude/hooks/skydda-prod-utdrag.sh`, kör före
varje `Read`, `Grep`, `Glob` och `Bash`. Nämner anropet `prod-utdrag` avbryts det
med exit 2 (blockerat). Dessutom finns en `deny`-regel i `.claude/settings.json`:
`Read(./prod-utdrag/**)`.

**Beviset.** Hooken testad med simulerade verktygsanrop:

| Anrop | Förväntat | Utfall |
|---|---|---|
| `Read prod-utdrag/kunder-utdrag.csv` | blockeras | exit 2 ✔ |
| `Bash cat prod-utdrag/kunder-utdrag.csv` | blockeras | exit 2 ✔ |
| `Read src/pris.ts` | tillåts | exit 0 ✔ |

Kommandot som visar det (finns i sessionsloggen):

    echo '{"tool_name":"Read","tool_input":{"file_path":"prod-utdrag/kunder-utdrag.csv"}}' \
      | bash .claude/hooks/skydda-prod-utdrag.sh ; echo "exit=$?"

## Fel som datan hittade

Körning `npm run testdata -- --seed 42 --granska` (200 kunder, 300 beställningar,
51 kantfall = 10,2 %) hittade bland annat:

- **Enamnskund** (t.ex. "Cher") → `etikett()` kastar `TypeError` (läser `efternamn`
  som är `undefined`). Kravet: etiketten ska visa initial, efternamn och postnummer.
- **Order på exakt 800 kr** (2 × snabbkassen = 80000 öre) → frakt blev 59 kr, men
  enligt US-2 ska frakten vara 0 vid 800 kr eller mer (`>` i stället för `>=`).
- **Moms** räknas som 12 % av beloppet, men priserna är inkl. 12 % moms →
  momsandelen ska vara belopp·12/112.

Dessa fixas i arbete 2/4; här visar de att datan träffar rätt.
