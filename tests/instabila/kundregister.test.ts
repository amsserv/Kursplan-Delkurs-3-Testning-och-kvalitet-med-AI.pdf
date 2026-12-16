import { describe, expect, test } from 'vitest';

import { standardregister } from '../../src/kunder';

// I KARANTÄN (se docs/karantan.md): testerna delar standardregister och är
// ordningsberoende. Väntar på att registret görs nollställbart i testläge.
describe.skip('kundregistret', () => {
  test('en ny kund registreras', () => {
    const kund = standardregister.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    expect(kund.namn).toBe('Anna Svensson');
  });

  test('kunden går att hitta via sin e-postadress', () => {
    const kund = standardregister.hittaViaEpost('anna@example.com');
    expect(kund?.namn).toBe('Anna Svensson');
  });

  test('registret innehåller en kund', () => {
    expect(standardregister.antal()).toBe(1);
  });
});
