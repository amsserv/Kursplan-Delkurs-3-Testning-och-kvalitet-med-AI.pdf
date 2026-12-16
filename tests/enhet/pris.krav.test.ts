import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { delsumma, frakt, hittaKasse, momsDel, summera } from '../../src/pris';

// Enhetstester skrivna ur kraven (krav/user-stories.md, US-2).
// Det förväntade värdet kommer ur kravet, inte ur koden.

const snabb = hittaKasse('snabb'); // 40000 öre
const vego = hittaKasse('vego'); // 54900 öre

describe('pris ur kraven (US-2)', () => {
  // US-2 AK5: en summa efter rabatt på 800 kr eller mer ger fri frakt.
  test('fri frakt vid exakt 800 kr (gränsvärde)', () => {
    expect(frakt(80000)).toBe(0);
  });
  test('frakt strax under och strax över gränsen', () => {
    expect(frakt(79900)).toBe(5900);
    expect(frakt(80100)).toBe(0);
  });

  // US-2 AK6: priserna är inkl. 12 % moms, så momsandelen är belopp·12/112.
  test('momsandel av ett pris inklusive 12 % moms', () => {
    expect(momsDel(54900)).toBe(5882); // 54900·12/112 = 5882,1
    expect(momsDel(80000)).toBe(8571); // 80000·12/112 = 8571,4
  });

  // US-1 AK2: antal kassar är 1–3.
  test('antal utanför 1–3 ger fel (gränsvärde)', () => {
    expect(() => delsumma(vego, 0)).toThrow(Fel);
    expect(delsumma(vego, 1)).toBe(54900);
    expect(delsumma(vego, 3)).toBe(164700);
    expect(() => delsumma(vego, 4)).toThrow(Fel);
  });

  // Hela kvittot: 2 snabbkassar = 800 kr -> fri frakt och rätt moms.
  test('två snabbkassar (800 kr) ger fri frakt och rätt moms', () => {
    const s = summera(snabb, 2, 0);
    expect(s.delsummaOre).toBe(80000);
    expect(s.fraktOre).toBe(0);
    expect(s.attBetalaOre).toBe(80000);
    expect(s.momsOre).toBe(8571);
  });
});
