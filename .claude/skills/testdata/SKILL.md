---
name: testdata
description: Generera syntetisk, seedad testdata för Matkassen med kantfall. Använd alltid detta i stället för produktionsutdraget.
---

# Syntetisk testdata

Använd den här generatorn när du behöver testdata för Matkassen. Använd **aldrig**
`prod-utdrag/` — den innehåller personuppgifter (se `docs/dataskydd.md`).

## Kör

    npm run testdata -- --seed 42 --kunder 200 --bestallningar 300
    npm run testdata -- --seed 42 --granska          # kör datan mot koden

Koden ligger i `verktyg/testdata.ts`.

## Regler generatorn följer

- **Seed in, samma data ut.** Samma `--seed` ger exakt samma rader (determinism-stämpeln visar det). Byt seed för en ny uppsättning.
- **Fält:** kund = namn, e-post, postnummer, allergier. Beställning = kund, kasse, antal, vecka.
- **Fördelningar:** kassarna snabb/vego/familj enligt en enkel fördelning; ca 20 % av kunderna har en allergi.
- **Relationer som måste hålla:** varje beställning pekar på en kund som finns; e-post är unik (utom det avsiktliga dubblett-kantfallet); postnummer är fem siffror.
- **Minst 5 % kantfall** (ligger runt 10 %): enamnskund (kraschar etiketten), postnummer på gränsen 10000/19999 och utanför 09999/20000, fyrsiffrigt postnummer, dubblett-e-post, antal 0 och 4, samt en order på exakt 800 kr (fri-frakt-gränsen).
- **Inga riktiga personuppgifter.** Namn och adresser är påhittade och härleds ur seedet.

## Varför en egen generator och inte faker

`faker` finns i projektet men ger inte garanterade kantfall eller samma data
varje gång utan extra arbete. En liten egen seedad generator ger full kontroll
över fördelningar, relationer och exakt vilka kantfall som alltid är med — vilket
är själva poängen med den här uppgiften.
