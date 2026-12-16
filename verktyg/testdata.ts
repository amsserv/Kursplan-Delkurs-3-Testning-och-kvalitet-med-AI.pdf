/**
 * Syntetisk testdatagenerator för Matkassen.
 *
 * Kör:  npm run testdata -- --seed 42 --kunder 200 --bestallningar 300
 *       npm run testdata -- --seed 42 --granska      (kör datan mot koden)
 *
 * - Deterministisk: samma seed ger exakt samma data varje gång.
 * - Minst 5 % kantfall, blandat med "normala" rader.
 * - Inga riktiga personuppgifter. Allt är påhittat och härleds ur seedet.
 *   Produktionsutdraget i prod-utdrag/ används ALDRIG som källa.
 */
import {
  FRI_FRAKT_FRAN_ORE,
  KASSAR,
  MOMS_PROCENT,
  hittaKasse,
  summera,
} from '../src/pris';
import { Kundregister, arILeveransomrade, etikett, type NyKund } from '../src/kunder';

// ---- seedbar slump (mulberry32): ett tal in, samma ström ut ----
function slumpkalla(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- påhittade pooler (aldrig riktiga personer) ----
const FORNAMN = ['Alva', 'Bo', 'Celine', 'Dag', 'Ebba', 'Frank', 'Gun', 'Hugo', 'Iris', 'Jens'];
const EFTERNAMN = ['Ek', 'Berg', 'Holm', 'Lind', 'Sjö', 'Vall', 'Ström', 'Dahl', 'Nyberg', 'Falk'];
const ENNAMN = ['Madonna', 'Prince', 'Cher', 'Zlatan']; // kantfall: kund med bara ett namn
const ALLERGIER = ['gluten', 'laktos', 'nötter', 'ägg', 'skaldjur', 'soja'];
const VECKOR = ['2026-W46', '2026-W47', '2026-W48', '2026-W49'];

type Rad = { kund: NyKund; kantfall: string | null };

// Andel av de slumpade raderna som görs till kantfall (utöver de garanterade).
// Håller totalen tryggt över kravets 5 %.
const KANTFALL_ANDEL = 0.08;

function valj<T>(slump: () => number, lista: T[]): T {
  return lista[Math.floor(slump() * lista.length)];
}

/** En slumpad kantfallskund (unik e-post). */
function kantfallKund(slump: () => number, n: number, anvandEpost: Set<string>): Rad {
  let epost = `kant${n}@example.test`;
  while (anvandEpost.has(epost)) epost = `kant${n}-${Math.floor(slump() * 1000)}@example.test`;
  anvandEpost.add(epost);
  const typ = valj(slump, ['ett-namn', 'postnr-10000', 'postnr-19999', 'postnr-utanfor', 'postnr-format']);
  switch (typ) {
    case 'ett-namn':
      return { kund: { namn: valj(slump, ENNAMN), epost, postnummer: '11455', allergier: [] }, kantfall: 'ett-namn' };
    case 'postnr-10000':
      return { kund: { namn: 'Kant Ettusen', epost, postnummer: '10000', allergier: [] }, kantfall: 'postnr-10000' };
    case 'postnr-19999':
      return { kund: { namn: 'Kant Högst', epost, postnummer: '19999', allergier: [] }, kantfall: 'postnr-19999' };
    case 'postnr-utanfor':
      return { kund: { namn: 'Kant Utanför', epost, postnummer: slump() < 0.5 ? '09999' : '20000', allergier: [] }, kantfall: 'postnr-utanfor' };
    default:
      return { kund: { namn: 'Kant Format', epost, postnummer: '1145', allergier: [] }, kantfall: 'postnr-format' };
  }
}

/** Ett postnummer i leveransområdet 10–19 (giltigt), som text med fem siffror. */
function postnummerIOmrade(slump: () => number): string {
  const forsta = 10 + Math.floor(slump() * 10); // 10..19
  const rest = String(Math.floor(slump() * 1000)).padStart(3, '0');
  return `${forsta}${rest}`;
}

function genereraKunder(slump: () => number, antal: number): Rad[] {
  const rader: Rad[] = [];
  const anvandEpost = new Set<string>();

  // Garanterade kantfall (finns alltid med, oavsett seed) ----------------
  // K1: kund med bara ett namn -> etikett() kraschar.
  rader.push({
    kund: { namn: valj(slump, ENNAMN), epost: `ennamn@example.test`, postnummer: '11455', allergier: [] },
    kantfall: 'ett-namn',
  });
  // K2: postnummer på nedre gränsen (10000, i området).
  rader.push({ kund: { namn: 'Gräns Lägst', epost: 'g1@example.test', postnummer: '10000', allergier: [] }, kantfall: 'postnr-10000' });
  // K3: postnummer på övre gränsen (19999, i området).
  rader.push({ kund: { namn: 'Gräns Högst', epost: 'g2@example.test', postnummer: '19999', allergier: [] }, kantfall: 'postnr-19999' });
  // K4: postnummer precis utanför (09999 / 20000).
  rader.push({ kund: { namn: 'Utan För', epost: 'g3@example.test', postnummer: '09999', allergier: [] }, kantfall: 'postnr-utanfor' });
  rader.push({ kund: { namn: 'Över Kant', epost: 'g4@example.test', postnummer: '20000', allergier: [] }, kantfall: 'postnr-utanfor' });
  // K5: fyrsiffrigt postnummer (ogiltigt format).
  rader.push({ kund: { namn: 'Kort Nummer', epost: 'g5@example.test', postnummer: '1145', allergier: [] }, kantfall: 'postnr-format' });
  // K6: dubblett-e-post (samma som en tidigare, versaler + mellanslag).
  rader.push({ kund: { namn: 'Dubbel Post', epost: '  ENNAMN@EXAMPLE.TEST ', postnummer: '11455', allergier: [] }, kantfall: 'dubblett-epost' });
  // K7: namn med flera mellanslag + känslig allergi (hälsouppgift).
  rader.push({ kund: { namn: 'Eva Marie von Trapp', epost: 'vt@example.test', postnummer: '12630', allergier: ['nötter'] }, kantfall: 'flera-namn' });

  for (const r of rader) anvandEpost.add(r.kund.epost.trim().toLowerCase());

  // Normala rader resten av vägen, med inströdda kantfall ----------------
  let n = 0;
  while (rader.length < antal) {
    n++;
    if (slump() < KANTFALL_ANDEL) {
      rader.push(kantfallKund(slump, n, anvandEpost));
      continue;
    }
    const fornamn = valj(slump, FORNAMN);
    const efternamn = valj(slump, EFTERNAMN);
    let epost = `${fornamn}.${efternamn}.${n}@example.test`.toLowerCase();
    while (anvandEpost.has(epost)) epost = `${fornamn}.${efternamn}.${n}x@example.test`.toLowerCase();
    anvandEpost.add(epost);
    // ~20 % har en allergi (varav en del känsliga hälsouppgifter)
    const allergier = slump() < 0.2 ? [valj(slump, ALLERGIER)] : [];
    rader.push({
      kund: { namn: `${fornamn} ${efternamn}`, epost, postnummer: postnummerIOmrade(slump), allergier },
      kantfall: null,
    });
  }
  return rader;
}

type Best = { kundIndex: number; kasse: string; antal: number; vecka: string; kantfall: string | null };

function genereraBestallningar(slump: () => number, antalKunder: number, antal: number): Best[] {
  const best: Best[] = [];
  // Garanterat kantfall: 2 snabbkassar = exakt 80000 öre (800 kr) -> fri-frakt-gränsen.
  best.push({ kundIndex: 0, kasse: 'snabb', antal: 2, vecka: '2026-W46', kantfall: 'frakt-gräns-800' });
  // Garanterat kantfall: antal utanför 1–3.
  best.push({ kundIndex: 1, kasse: 'vego', antal: 0, vecka: '2026-W46', kantfall: 'antal-0' });
  best.push({ kundIndex: 1, kasse: 'vego', antal: 4, vecka: '2026-W47', kantfall: 'antal-4' });

  while (best.length < antal) {
    if (slump() < KANTFALL_ANDEL) {
      const typ = valj(slump, ['frakt-gräns-800', 'antal-0', 'antal-4']);
      const kundIndex = Math.floor(slump() * antalKunder);
      const vecka = valj(slump, VECKOR);
      if (typ === 'frakt-gräns-800') best.push({ kundIndex, kasse: 'snabb', antal: 2, vecka, kantfall: 'frakt-gräns-800' });
      else if (typ === 'antal-0') best.push({ kundIndex, kasse: 'vego', antal: 0, vecka, kantfall: 'antal-0' });
      else best.push({ kundIndex, kasse: 'familj', antal: 4, vecka, kantfall: 'antal-4' });
      continue;
    }
    // Enkel fördelning mellan kassarna
    const kasse = slump() < 0.5 ? 'vego' : slump() < 0.6 ? 'familj' : 'snabb';
    best.push({
      kundIndex: Math.floor(slump() * antalKunder),
      kasse,
      antal: 1 + Math.floor(slump() * 3), // 1..3
      vecka: valj(slump, VECKOR),
      kantfall: null,
    });
  }
  return best;
}

// ---- argument ----
function arg(namn: string, fallback: number): number {
  const i = process.argv.indexOf(`--${namn}`);
  return i > -1 && process.argv[i + 1] ? Number(process.argv[i + 1]) : fallback;
}
const seed = arg('seed', 42);
const antalKunder = arg('kunder', 200);
const antalBest = arg('bestallningar', 300);
const granska = process.argv.includes('--granska');

const slump = slumpkalla(seed);
const kunder = genereraKunder(slump, antalKunder);
const bestallningar = genereraBestallningar(slump, kunder.length, antalBest);

const antalKantfall = kunder.filter((k) => k.kantfall).length + bestallningar.filter((b) => b.kantfall).length;
const totalt = kunder.length + bestallningar.length;
const andelKantfall = ((antalKantfall / totalt) * 100).toFixed(1);

console.log(`Seed ${seed}  ·  ${kunder.length} kunder  ·  ${bestallningar.length} beställningar`);
console.log(`Kantfall: ${antalKantfall} av ${totalt} rader (${andelKantfall} %)`);

// Fördelning av kassar (relation: varje beställning pekar på en kund)
const perKasse: Record<string, number> = {};
for (const b of bestallningar) perKasse[b.kasse] = (perKasse[b.kasse] ?? 0) + 1;
console.log('Kassefördelning:', perKasse);

// Enkel determinism-stämpel: samma seed -> samma summa.
const stampel = kunder.reduce((s, k) => s + k.kund.namn.length + k.kund.postnummer.length, 0);
console.log(`Determinism-stämpel: ${stampel} (samma seed ger samma värde)`);

if (granska) {
  console.log('\n--- Granskning: datan körd mot koden ---');
  const fel: string[] = [];
  const register = new Kundregister();

  kunder.forEach((rad, i) => {
    try {
      // Registrera bara rader som ska vara giltiga (hoppa kända ogiltiga kantfall).
      const giltigtFormat = /^\d{5}$/.test(rad.kund.postnummer) && arILeveransomrade(rad.kund.postnummer);
      if (giltigtFormat && rad.kantfall !== 'dubblett-epost') {
        const kund = register.registrera(rad.kund);
        etikett(kund); // kan krascha för ett-namns-kunder
      }
    } catch (e) {
      fel.push(`Kund rad ${i} (${rad.kantfall ?? 'normal'}, namn "${rad.kund.namn}"): ${(e as Error).name} – ${(e as Error).message}`);
    }
  });

  // Frakt- och momskontroll mot kraven (US-2).
  bestallningar.forEach((b, i) => {
    if (b.antal < 1 || b.antal > 3) return; // ogiltigt antal, hoppas
    const kasse = hittaKasse(b.kasse);
    const s = summera(kasse, b.antal, 0);
    const summaEfterRabatt = s.delsummaOre - s.rabattOre;
    // Krav US-2 AK5: summa 800 kr eller mer -> fri frakt.
    if (summaEfterRabatt >= FRI_FRAKT_FRAN_ORE && s.fraktOre !== 0) {
      fel.push(`Beställning rad ${i} (${b.kantfall ?? 'normal'}): ${b.antal}×${b.kasse} = ${summaEfterRabatt} öre ≥ 80000, men frakt blev ${s.fraktOre} (ska vara 0 enligt US-2 AK5).`);
    }
    // Krav US-2: priserna är inkl. 12 % moms -> momsandel = belopp·12/112.
    const rattMoms = Math.round((s.attBetalaOre * MOMS_PROCENT) / (100 + MOMS_PROCENT));
    if (s.momsOre !== rattMoms && i < 3) {
      fel.push(`Beställning rad ${i}: moms blev ${s.momsOre} öre, men inkl. 12 % moms ska den vara ${rattMoms} öre (belopp ${s.attBetalaOre}).`);
    }
  });

  if (fel.length === 0) {
    console.log('Inga fel hittades.');
  } else {
    console.log(`${fel.length} fel som datan hittade:\n`);
    for (const f of fel) console.log(' •', f);
  }
}
