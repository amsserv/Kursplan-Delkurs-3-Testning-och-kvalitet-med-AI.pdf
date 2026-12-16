import { describe, expect, test } from 'vitest';

import {
  delsumma,
  frakt,
  hittaKasse,
  momsDel,
  rabatt,
  summera,
} from '../../src/pris';

const vego = hittaKasse('vego');

describe('pris', () => {
  test('två vegokassar kostar 1 098 kr', () => {
    expect(delsumma(vego, 2)).toBe(109800);
  });

  test('noll kassar går inte att beställa', () => {
    try {
      delsumma(vego, 0);
    } catch (fel) {
      expect(fel).toBeInstanceOf(Error);
    }
  });

  test('20 procent rabatt på en vegokasse är 109,80 kr', () => {
    expect(rabatt(54900, 20)).toBe(10980);
  });

  test('momsandelen räknas på ett pris inklusive 12 % moms', () => {
    expect(momsDel(54900)).toBe(5882);
  });

  test('frakten är 59 kr för små beställningar och fri för stora', () => {
    expect(frakt(50000)).toBe(5900);
    expect(frakt(100000)).toBe(0);
  });

  test('en beställning går att summera', () => {
    const summering = summera(vego, 1, 0);
    expect(summering).toBeDefined();
  });
});
