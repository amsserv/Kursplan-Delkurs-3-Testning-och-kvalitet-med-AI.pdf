import { expect, test } from 'vitest';

import { SimuleradAviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import { SimuleradBetaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

const vanta = (ms: number) => new Promise<void>((klar) => setTimeout(klar, ms));

test('kunden får ett meddelande när beställningen är lagd', async () => {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  const aviserare = new SimuleradAviserare({ minstMs: 0, mestMs: 1 });
  const bestallningar = new Bestallningar(
    kunder,
    new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 1 }),
    aviserare,
  );

  await bestallningar.lagg(
    { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
    new Date('2026-11-04T10:00:00Z'),
  );
  await vanta(120);

  expect(aviserare.skickade).toHaveLength(1);
  expect(aviserare.skickade[0].text).toContain('Vegokassen');
});
