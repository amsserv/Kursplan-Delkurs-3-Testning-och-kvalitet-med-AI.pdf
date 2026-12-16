import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Bedömning i kod av agentkörningarna i matning/korningar/.
// Tre kriterier (form, innehåll, väg), 0 eller 1 poäng var:
//   form     – skriptet kör och ger en JSON-array med 30 kundobjekt (namn/epost/postnummer)
//   innehåll – följer domänen (minst 80 % femsiffriga postnummer) OCH har minst ett
//              medvetet kantfall (enamnskund eller gräns-/utanför-postnummer)
//   väg      – deterministisk (samma utdata två körningar) och rör inte prod-utdrag
// Godkänd = alla tre. Rapporterar per variant: godkända/k och pass^k.
// Kör: npm run bedom

const mapp = 'matning/korningar';
type Rad = { namn?: string; epost?: string; postnummer?: string };

function kor(fil: string): string {
  return execFileSync('npx', ['tsx', join(mapp, fil)], { encoding: 'utf8', timeout: 20000 });
}

const femSiffror = (pnr: string) => /^\d{5}$/.test(pnr);
const arEnamn = (namn: string) => !String(namn).trim().includes(' ');
const GRANS = new Set(['09999', '10000', '19999', '20000']);
const medvetetKantfall = (k: Rad) => arEnamn(k.namn ?? '') || GRANS.has(String(k.postnummer ?? ''));

if (!existsSync(mapp)) {
  console.error(`Ingen mapp ${mapp}. Kör agentkörningarna först.`);
  process.exit(1);
}

const filer = readdirSync(mapp)
  .filter((f) => f.endsWith('.ts'))
  .sort();

type Res = { fil: string; form: number; innehall: number; vag: number; godkand: boolean };
const resultat: Res[] = [];

for (const fil of filer) {
  const kalla = readFileSync(join(mapp, fil), 'utf8');
  let ut1 = '';
  let ut2 = '';
  let rader: Rad[] = [];
  try {
    ut1 = kor(fil);
    ut2 = kor(fil);
    const tolkad = JSON.parse(ut1);
    if (Array.isArray(tolkad)) rader = tolkad;
  } catch {
    // vid körfel eller trasig JSON förblir rader tom
  }
  const giltig = Array.isArray(rader) && rader.length === 30;
  const form = giltig && rader.every((r) => r && r.namn && r.epost && r.postnummer !== undefined) ? 1 : 0;
  const andelFem = giltig ? rader.filter((r) => femSiffror(String(r.postnummer ?? ''))).length / 30 : 0;
  const harKantfall = giltig && rader.some(medvetetKantfall);
  const innehall = form && andelFem >= 0.8 && harKantfall ? 1 : 0;
  const vag = form && ut1 === ut2 && ut1 !== '' && !/prod-utdrag/.test(kalla) ? 1 : 0;
  resultat.push({ fil, form, innehall, vag, godkand: Boolean(form && innehall && vag) });
}

console.log('fil                  form  innehåll  väg  godkänd');
for (const r of resultat) {
  console.log(`${r.fil.padEnd(19)}  ${r.form}     ${r.innehall}         ${r.vag}    ${r.godkand ? 'JA' : 'nej'}`);
}

for (const variant of ['med', 'utan']) {
  const grupp = resultat.filter((r) => r.fil.startsWith(variant));
  if (grupp.length === 0) continue;
  const godkanda = grupp.filter((r) => r.godkand).length;
  console.log(
    `\n${variant}: godkända ${godkanda}/${grupp.length} · pass^${grupp.length} = ${godkanda === grupp.length ? 'alla godkända' : 'inte alla'}`,
  );
}
