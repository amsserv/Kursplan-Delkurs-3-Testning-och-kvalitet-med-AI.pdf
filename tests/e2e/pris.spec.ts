import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

test('en snabbkasse kostar 400 kr plus frakt', async ({ page }) => {
  await bestall(page, { kasse: 'snabb', antal: 1 });
  await expect(kvittorad(page, 'delsumma')).toHaveText('400,00 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('459,00 kr');
});

test('en vegokasse kostar 549 kr plus frakt', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1 });
  await expect(kvittorad(page, 'delsumma')).toHaveText('549,00 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('608,00 kr');
});

test('en familjekasse kostar 699 kr plus frakt', async ({ page }) => {
  await bestall(page, { kasse: 'familj', antal: 1 });
  await expect(kvittorad(page, 'delsumma')).toHaveText('699,00 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('758,00 kr');
});

test('två vegokassar kostar 1 098 kr', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 2 });
  await expect(kvittorad(page, 'delsumma')).toHaveText('1098,00 kr');
});

test('tre familjekassar kostar 2 097 kr', async ({ page }) => {
  await bestall(page, { kasse: 'familj', antal: 3 });
  await expect(kvittorad(page, 'delsumma')).toHaveText('2097,00 kr');
});

test('frakten är fri för två vegokassar', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 2 });
  await expect(kvittorad(page, 'frakt')).toHaveText('0,00 kr');
});

test('rabattkoden VALKOMMEN20 ger 20 procent', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1, rabattkod: 'VALKOMMEN20' });
  await expect(kvittorad(page, 'rabatt')).toHaveText('109,80 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('498,20 kr');
});

test('momsen visas på kvittot', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1 });
  await expect(kvittorad(page, 'moms')).toHaveText('65,14 kr');
});
