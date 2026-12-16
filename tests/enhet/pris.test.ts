import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { delsumma, frakt, hittaKasse, momsDel, rabatt, summera } from '../../src/pris';

const vego = hittaKasse('vego');

describe('pris', () => {
  test('hittaKasse ger kassens uppgifter', () => {
    expect(hittaKasse('familj').namn).toBe('Familjekassen');
    expect(hittaKasse('familj').prisOre).toBe(69900);
    expect(hittaKasse('snabb').prisOre).toBe(40000);
  });

  test('okänd kasse ger OKAND_KASSE', () => {
    expect(() => hittaKasse('lyx')).toThrow(Fel);
  });

  test('två vegokassar kostar 1 098 kr', () => {
    expect(delsumma(vego, 2)).toBe(109800);
  });

  // Omskriven: tidigare låg assertionen i ett tomt catch och kunde aldrig bli röd.
  test('noll kassar går inte att beställa', () => {
    expect(() => delsumma(vego, 0)).toThrow(Fel);
  });

  test('20 procent rabatt på en vegokasse är 109,80 kr', () => {
    expect(rabatt(54900, 20)).toBe(10980);
  });

  test('rabatt utanför 0–100 procent ger fel', () => {
    expect(() => rabatt(54900, -1)).toThrow(Fel);
    expect(() => rabatt(54900, 101)).toThrow(Fel);
  });

  test('momsandelen räknas på ett pris inklusive 12 % moms', () => {
    expect(momsDel(54900)).toBe(5882);
  });

  test('frakten är 59 kr för små beställningar och fri för stora', () => {
    expect(frakt(50000)).toBe(5900);
    expect(frakt(100000)).toBe(0);
  });

  // Omskriven: tidigare kollade testet bara att resultatet var definierat.
  test('summera räknar fram hela kvittot', () => {
    const s = summera(vego, 1, 0);
    expect(s.delsummaOre).toBe(54900);
    expect(s.fraktOre).toBe(5900);
    expect(s.attBetalaOre).toBe(60800);
    expect(s.momsOre).toBe(6514);
  });
});
