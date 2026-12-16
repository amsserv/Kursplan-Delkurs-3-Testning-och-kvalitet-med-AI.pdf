import { describe, expect, test } from 'vitest';

import { arForeBryttid } from '../../src/leverans';

// Regressionstest för incidenten 2026-11-09 (betalda kassar saknades hos köket).
// Grundorsak: bryttiden räknades i UTC (måndag 00:00 UTC = 01:00 svensk tid),
// medan plocklistan frystes måndag 00:00 svensk tid (23:00 UTC). Ordrar i det
// 1-timmesglappet accepterades och betalades men missade plocklistan.
// Lägsta nivå (enhet): bryttidsregeln kontrolleras direkt. Se docs/incident.md.

describe('incident 2026-11-09: bryttid i svensk tid', () => {
  test('order måndag 00:30 svensk tid (23:30 UTC) tas inte emot', () => {
    expect(arForeBryttid(new Date('2026-11-08T23:30:00Z'), '2026-W46')).toBe(false);
  });

  test('order söndag 23:30 svensk tid (22:30 UTC) går fortfarande igenom', () => {
    expect(arForeBryttid(new Date('2026-11-08T22:30:00Z'), '2026-W46')).toBe(true);
  });
});
