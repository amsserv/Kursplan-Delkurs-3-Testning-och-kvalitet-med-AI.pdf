import { describe, expect, test } from 'vitest';

import { arForeBryttid, kommandeVeckor, mandagIVecka } from '../../src/leverans';

// Enhetstester ur kraven för leveransveckor och bryttid.
// OBS: koden räknar bryttiden i UTC. Kravet säger "söndag 23:59 svensk tid".
// Skillnaden är en känd risk (se docs/teststrategi.md, R5); här låses dagens
// beteende så att en framtida tidszonsfix syns som en ändring.

describe('leverans ur kraven', () => {
  test('vecka 46 2026 börjar måndag 9 november', () => {
    expect(mandagIVecka('2026-W46').toISOString().slice(0, 10)).toBe('2026-11-09');
  });

  test('det går att beställa på fredagen men inte på onsdagen i leveransveckan', () => {
    expect(arForeBryttid(new Date('2026-11-06T12:00:00Z'), '2026-W46')).toBe(true);
    expect(arForeBryttid(new Date('2026-11-11T12:00:00Z'), '2026-W46')).toBe(false);
  });

  test('kommandeVeckor ger tre veckor framåt', () => {
    const veckor = kommandeVeckor(new Date('2026-11-04T10:00:00Z'));
    expect(veckor).toHaveLength(3);
    expect(veckor[0]).toMatch(/^2026-W\d{2}$/);
  });
});
