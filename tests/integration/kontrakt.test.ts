import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { SimuleradBetaltjanst } from '../../src/betalning';
import { startaTestserver, type Testserver } from './hjalp';

// Integrationstester skrivna ur API-kontraktet (openapi.yaml).
// Deterministiskt: fast klocka och en betaltjänst som alltid svarar.

const klocka = () => new Date('2026-11-04T10:00:00Z');

describe('API mot kontraktet', () => {
  let server: Testserver;
  beforeAll(async () => {
    server = await startaTestserver({
      klocka,
      betaltjanst: new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 0 }),
    });
  });
  afterAll(() => server.stang());

  const nyKund = (epost: string) =>
    server.anropa('POST', '/kunder', { namn: 'Bo Lind', epost, postnummer: '12630' });

  // Kontraktet: POST /kunder svarar 409 EPOST_FINNS vid dubblett.
  test('dubblett-e-post ger 409 EPOST_FINNS', async () => {
    await nyKund('dup@example.com');
    const { status, svar } = await nyKund('dup@example.com');
    expect(status).toBe(409);
    expect(svar.fel).toBe('EPOST_FINNS');
  });

  test('okänd kasse ger 400 OKAND_KASSE', async () => {
    const kund = await nyKund('k1@example.com');
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'lyx',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('OKAND_KASSE');
  });

  test('antal 4 ger 400 OGILTIGT_ANTAL', async () => {
    const kund = await nyKund('k2@example.com');
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'vego',
      antal: 4,
      vecka: '2026-W46',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('OGILTIGT_ANTAL');
  });

  test('okänd kund ger 404 KUND_SAKNAS', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: 'k-9999',
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(status).toBe(404);
    expect(svar.fel).toBe('KUND_SAKNAS');
  });

  // En beställning på exakt 800 kr (2 snabbkassar) ska ge fri frakt och rätt moms.
  test('800 kr ger fri frakt och moms inkl. 12 %', async () => {
    const kund = await nyKund('k3@example.com');
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'snabb',
      antal: 2,
      vecka: '2026-W46',
    });
    expect(status).toBe(201);
    expect(svar.fraktOre).toBe(0);
    expect(svar.attBetalaOre).toBe(80000);
    expect(svar.momsOre).toBe(8571);
  });
});
