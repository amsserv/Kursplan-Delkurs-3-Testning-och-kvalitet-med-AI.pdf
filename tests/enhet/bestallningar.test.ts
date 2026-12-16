import { describe, expect, test } from 'vitest';

import { SimuleradAviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import { SimuleradBetaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

// Omskriven: tidigare skapade testet en mock och kontrollerade att mocken
// anropades – det testade mocken, inte Bestallningar. Nu körs riktig kod.

function bygg() {
  const kunder = new Kundregister();
  const kund = kunder.registrera({ namn: 'Bo Lind', epost: 'bo@example.com', postnummer: '12630' });
  const bestallningar = new Bestallningar(
    kunder,
    new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 0 }),
    new SimuleradAviserare({ minstMs: 0, mestMs: 0 }),
  );
  return { kund, bestallningar };
}

describe('beställningar', () => {
  test('en lagd beställning blir betald med rätt belopp', async () => {
    const { kund, bestallningar } = bygg();
    const b = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 2, vecka: '2026-W46' },
      new Date('2026-11-04T10:00:00Z'),
    );
    expect(b.status).toBe('BETALD');
    expect(b.attBetalaOre).toBe(109800);
    expect(b.betalningsreferens).toMatch(/^bet-\d+$/);
  });

  test('en beställning till en okänd kund nekas', async () => {
    const { bestallningar } = bygg();
    await expect(
      bestallningar.lagg(
        { kundId: 'k-0000', kasse: 'vego', antal: 1, vecka: '2026-W46' },
        new Date('2026-11-04T10:00:00Z'),
      ),
    ).rejects.toThrow();
  });
});
