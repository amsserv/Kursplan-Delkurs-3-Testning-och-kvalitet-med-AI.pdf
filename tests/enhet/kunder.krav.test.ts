import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { Kundregister, etikett } from '../../src/kunder';

// Enhetstester ur kraven för kund och etikett.

describe('kunder ur kraven', () => {
  test('etikett för en kund med för- och efternamn', () => {
    const r = new Kundregister();
    const k = r.registrera({ namn: 'Anna Svensson', epost: 'a@example.com', postnummer: '11455' });
    expect(etikett(k)).toBe('A. SVENSSON, 11455');
  });

  // Kantfall: en kund med bara ett namn ska inte krascha etiketten.
  test('etikett för en kund med bara ett namn kraschar inte', () => {
    const r = new Kundregister();
    const k = r.registrera({ namn: 'Cher', epost: 'c@example.com', postnummer: '11455' });
    expect(() => etikett(k)).not.toThrow();
    expect(typeof etikett(k)).toBe('string');
  });

  // Leveransområdet är postnummer som börjar på 10–19 (gränsvärden).
  test('postnummer på och utanför leveransområdet', () => {
    const r = new Kundregister();
    expect(r.registrera({ namn: 'A B', epost: 'p1@example.com', postnummer: '10000' }).postnummer).toBe('10000');
    expect(r.registrera({ namn: 'A B', epost: 'p2@example.com', postnummer: '19999' }).postnummer).toBe('19999');
    expect(() => r.registrera({ namn: 'A B', epost: 'p3@example.com', postnummer: '09999' })).toThrow(Fel);
    expect(() => r.registrera({ namn: 'A B', epost: 'p4@example.com', postnummer: '20000' })).toThrow(Fel);
    expect(() => r.registrera({ namn: 'A B', epost: 'p5@example.com', postnummer: '1145' })).toThrow(Fel);
  });

  test('e-post normaliseras och dubbletter nekas', () => {
    const r = new Kundregister();
    r.registrera({ namn: 'A B', epost: 'Anna@Example.com', postnummer: '11455' });
    expect(r.hittaViaEpost('  anna@example.com ')?.epost).toBe('anna@example.com');
    expect(() => r.registrera({ namn: 'C D', epost: 'ANNA@EXAMPLE.COM', postnummer: '12630' })).toThrow(Fel);
  });
});
