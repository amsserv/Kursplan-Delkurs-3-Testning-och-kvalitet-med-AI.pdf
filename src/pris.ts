import { Fel } from './fel';

// Alla belopp räknas i hela ören. 549 kr skrivs 54900.

export const MOMS_PROCENT = 12;
export const FRAKT_ORE = 5900;
export const FRI_FRAKT_FRAN_ORE = 80000;
export const MAX_KASSAR = 3;

export type Kasse = {
  id: string;
  namn: string;
  prisOre: number;
  portioner: number;
};

export const KASSAR: Kasse[] = [
  { id: 'snabb', namn: 'Snabbkassen', prisOre: 40000, portioner: 2 },
  { id: 'vego', namn: 'Vegokassen', prisOre: 54900, portioner: 4 },
  { id: 'familj', namn: 'Familjekassen', prisOre: 69900, portioner: 4 },
];

export function hittaKasse(id: string): Kasse {
  const kasse = KASSAR.find((k) => k.id === id);
  if (!kasse) throw new Fel('OKAND_KASSE', 400);
  return kasse;
}

/** Pris för ett antal kassar av samma sort, före rabatt och frakt. */
export function delsumma(kasse: Kasse, antal: number): number {
  if (!Number.isInteger(antal) || antal < 1 || antal > MAX_KASSAR) {
    throw new Fel('OGILTIGT_ANTAL', 400);
  }
  return kasse.prisOre * antal;
}

/** Rabatt i ören för en procentsats mellan 0 och 100. */
export function rabatt(summaOre: number, procent: number): number {
  if (procent < 0 || procent > 100) {
    throw new Fel('OGILTIG_RABATT', 400);
  }
  return Math.round((summaOre * procent) / 100);
}

/** Frakt för en beställning, räknad på summan efter rabatt. */
export function frakt(summaEfterRabattOre: number): number {
  if (summaEfterRabattOre >= FRI_FRAKT_FRAN_ORE) {
    return 0;
  }
  return FRAKT_ORE;
}

/** Hur stor del av ett belopp som är moms. Priserna är INKL. moms, så
 *  momsandelen av ett bruttobelopp är belopp·12/112, inte 12 % av beloppet. */
export function momsDel(beloppOre: number): number {
  return Math.round((beloppOre * MOMS_PROCENT) / (100 + MOMS_PROCENT));
}

export type Summering = {
  delsummaOre: number;
  rabattOre: number;
  fraktOre: number;
  attBetalaOre: number;
  momsOre: number;
};

/** Räknar fram alla belopp på kvittot för en beställning. */
export function summera(kasse: Kasse, antal: number, rabattProcent: number): Summering {
  const delsummaOre = delsumma(kasse, antal);
  const rabattOre = rabatt(delsummaOre, rabattProcent);
  const fraktOre = frakt(delsummaOre - rabattOre);
  const attBetalaOre = delsummaOre - rabattOre + fraktOre;
  return {
    delsummaOre,
    rabattOre,
    fraktOre,
    attBetalaOre,
    momsOre: momsDel(attBetalaOre),
  };
}
