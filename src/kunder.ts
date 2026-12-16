import { Fel } from './fel';

export type Kund = {
  id: string;
  namn: string;
  epost: string;
  postnummer: string;
  allergier: string[];
};

export type NyKund = {
  namn: string;
  epost: string;
  postnummer: string;
  allergier?: string[];
};

const EPOSTFORMAT = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const POSTNUMMERFORMAT = /^\d{5}$/;

/** Matkassen levererar till postnummer som börjar på 10 till 19. */
export function arILeveransomrade(postnummer: string): boolean {
  const start = Number(postnummer.slice(0, 2));
  return start >= 10 && start <= 19;
}

export class Kundregister {
  private kunder = new Map<string, Kund>();
  private nastaNummer = 1001;

  registrera(ny: NyKund): Kund {
    const namn = (ny.namn ?? '').trim();
    const epost = (ny.epost ?? '').trim().toLowerCase();
    const postnummer = ny.postnummer ?? '';

    if (namn === '') throw new Fel('NAMN_SAKNAS', 400);
    if (!EPOSTFORMAT.test(epost)) throw new Fel('OGILTIG_EPOST', 400);
    if (!POSTNUMMERFORMAT.test(postnummer)) throw new Fel('OGILTIGT_POSTNUMMER', 400);
    if (!arILeveransomrade(postnummer)) throw new Fel('UTANFOR_LEVERANSOMRADE', 400);
    if (this.hittaViaEpost(epost)) throw new Fel('EPOST_FINNS', 409);

    const kund: Kund = {
      id: `k-${this.nastaNummer++}`,
      namn,
      epost,
      postnummer,
      allergier: ny.allergier ?? [],
    };
    this.kunder.set(kund.id, kund);
    return kund;
  }

  hamta(id: string): Kund {
    const kund = this.kunder.get(id);
    if (!kund) throw new Fel('KUND_SAKNAS', 404);
    return kund;
  }

  hittaViaEpost(epost: string): Kund | undefined {
    const sokt = epost.trim().toLowerCase();
    return [...this.kunder.values()].find((k) => k.epost === sokt);
  }

  antal(): number {
    return this.kunder.size;
  }
}

/** Registret som servern använder när inget annat anges. */
export const standardregister = new Kundregister();

/**
 * Texten som skrivs på kassens etikett: förnamnets initial, efternamnet
 * med stora bokstäver och postnumret. Exempel: "A. SVENSSON, 11455".
 */
export function etikett(kund: Kund): string {
  const delar = kund.namn.trim().split(/\s+/).filter(Boolean);
  const fornamn = delar[0] ?? '';
  // En kund med bara ett namn saknar efternamn; använd namnet som efternamn.
  const efternamn = delar.length > 1 ? delar[delar.length - 1] : fornamn;
  const initial = fornamn ? `${fornamn[0].toUpperCase()}. ` : '';
  return `${initial}${efternamn.toUpperCase()}, ${kund.postnummer}`;
}
