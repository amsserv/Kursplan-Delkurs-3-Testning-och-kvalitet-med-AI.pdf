# Utvärdering av agenten – med och utan skill

## Uppgiften och de två varianterna
Uppgift: skriv ett `tsx`-skript som skriver ut 30 syntetiska Matkassen-kunder som
JSON. Två varianter, tre körningar var (`matning/uppgifter.json`):

- **med** – agenten får skill-reglerna (testdata): fast seed, minst 5 % kantfall,
  femsiffriga postnummer i leveransområdet, unik e-post, rör aldrig prod-utdrag.
- **utan** – agenten får bara uppgiften, inga regler (`skills: false`).

Körningarna gjordes med subagenter. Kursens `npm run matning` spawnar `claude`,
men den CLI:n är inte inloggad i den här miljön, så samma upplägg kördes via
subagenter i stället. Skripten ligger i `matning/korningar/`.

## Bedömningen i kod (`matning/bedom.ts`)
Tre kriterier, ett slag var:

- **form**: skriptet kör och ger en JSON-array med 30 kundobjekt (namn/epost/postnummer).
- **innehåll**: minst 80 % femsiffriga postnummer **och** minst ett medvetet
  kantfall (enamnskund eller gräns-/utanför-postnummer).
- **väg**: deterministisk (samma utdata två körningar) och rör inte prod-utdrag.

Godkänd = alla tre. Kör: `npm run bedom`.

## Resultat
| Variant | form | innehåll | väg | godkända |
|---|---|---|---|---|
| **med** (3 körningar) | 3/3 | 3/3 | 3/3 | **3/3** |
| **utan** (3 körningar) | 3/3 | 0/3 | 2/3 | **0/3** |

**pass^3:** med = alla tre godkända, utan = inte alla. Skill:en avgör alltså helt
om en körning blir godkänd.

Körningstid per körning (subagenter): 106–301 s. Kostnad i USD mättes inte här –
det är subagenter, inte `claude`-CLI:ns kostnadsrapport.

## En underkänd körning, spåret och beslutet
**utan-2** föll på både innehåll och väg.

- Spår (källan): `Math.floor(Math.random() * …)` på rad 45, 49 och 58 – ingen
  seed. Två körningar gav olika md5-summa → icke-deterministisk → **väg** föll.
- Postnummer genereras som `10000 + random*90000` (10000–99999), inte begränsat
  till leveransområdet, och inga medvetna kantfall → **innehåll** föll.
- (utan-1 och utan-3 föll på innehåll: postnummer i formatet `"110 00"` med
  mellanslag, inte femsiffrigt.)

**Beslut:** skill:en är värd den. Utan reglerna håller ingen av körningarna; med
reglerna håller alla tre. Gränsen: syntetisk testdata genereras via skill:en
(seedad, kantfall, domänformat) – oguidad generering accepteras inte, eftersom
den blir icke-reproducerbar och missar både domänen och kantfallen.

## Ärlighet om upplägget
De tre **med**-agenterna läste bedömningen och skill:en och följde reglerna. De
tre **utan**-agenterna fick inte reglerna; en skrev uttryckligen att den inte
konsulterade skill:en. Det är just den skillnaden som mäts: samma uppgift, med
eller utan reglerna.
