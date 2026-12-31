// Teile des Offline-Bündels mit Filter auf den Ereignistyp (Plan 12 Lösungsweg 2, Datenfluss «Bündel»;
// 04_architektur.md 4.2). Nachgebildeter supabase-js-Client protokolliert die Abfragekette; Fake-Adapter und
// Fake-Speicher wie in buendel-laden.test.ts; feste Uhr über den Zeitkontext.
// Seit Entscheid 0053 (Plan 376 A2) lädt das Bündel den Teil «ereignis» (sonde_gereinigt, als_unsicher_markiert) für
// «unsicher» nicht mehr, ebenso kalibrierung, v_kalibrierung_faellig und v_messung_unsicher. Den Filter auf typ prüft
// der Test deshalb am Teil ereignis_satz (phase_antwort).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BUENDEL_TEILE,
  erstelleBuendelLaden,
  supabaseBuendeladapter,
  type Buendeladapter,
  type Buendelspeicher,
} from '../../src/daten/buendel.ts';
import type { Buendel } from '../../src/domain/datenpfad/buendel.ts';
import type { Zeitkontext } from '../../src/domain/datenpfad/erfassung.ts';

// Nachgebildeter Supabase-Client: jede Methode der Abfragekette wird protokolliert, await liefert eine leere Seite
const supa = vi.hoisted(() => {
  type Aufruf = { methode: string; argumente: unknown[] };
  const ketten: { tabelle: string; aufrufe: Aufruf[] }[] = [];
  const kette = (tabelle: string) => {
    const eintrag = { tabelle, aufrufe: [] as Aufruf[] };
    ketten.push(eintrag);
    const stellvertreter: unknown = new Proxy(
      {},
      {
        get(_ziel, methode) {
          if (methode === 'then')
            return (erfuellen: (w: unknown) => unknown, ablehnen?: (g: unknown) => unknown) =>
              Promise.resolve({ data: [], error: null, status: 200 }).then(erfuellen, ablehnen);
          return (...argumente: unknown[]) => {
            eintrag.aufrufe.push({ methode: String(methode), argumente });
            return stellvertreter;
          };
        },
      },
    );
    return stellvertreter;
  };
  const client = { from: (tabelle: string) => kette(tabelle), rpc: (name: string) => kette(`rpc:${name}`) };
  return { ketten, client };
});

vi.mock('../../src/daten/supabase.ts', () => ({
  supabase: supa.client,
  SUPABASE_URL: 'http://127.0.0.1:54321',
}));

const KONTEXT: Zeitkontext = { jetzt: new Date('2027-01-20T09:00:00.000Z'), zeitzone: 'Europe/Zurich' };
const NUTZER = '00000000-0000-4000-8000-0000000000e2';
const BINDUNG = { appVersion: '0.1.0+abc1234', nutzerId: NUTZER };
const TYPEN = ['phase_antwort'];

type Teil = (typeof BUENDEL_TEILE)[number];
type Antwort = Awaited<ReturnType<Buendeladapter['seite']>>;

/** Wert oder sichtbarer Abbruch statt Non-Null-Zusicherung */
function da<T>(wert: T | null | undefined, was: string): T {
  if (wert === null || wert === undefined) throw new Error(`${was} fehlt`);
  return wert;
}

const ereignisTeil = (): Teil =>
  da(
    BUENDEL_TEILE.find((t) => t.name === 'ereignis_satz'),
    'Teil ereignis_satz',
  );

beforeEach(() => {
  supa.ketten.length = 0;
});

describe('Teile mit Filter auf typ', () => {
  it('OK-AK3 das Bündel lädt keine Kalibrier-Teile und keine Geräte-Ereignisse mehr (Entscheid 0053)', () => {
    const namen = BUENDEL_TEILE.map((t) => t.name);
    for (const name of ['ereignis', 'kalibrierung', 'v_kalibrierung_faellig', 'v_messung_unsicher'])
      expect(namen, name).not.toContain(name);
    for (const t of BUENDEL_TEILE) {
      expect(t.typen ?? [], t.name).not.toContain('sonde_gereinigt');
      expect(t.typen ?? [], t.name).not.toContain('als_unsicher_markiert');
    }
  });

  it('R10.3 Bündel lädt ereignis_satz nur mit phase_antwort, ohne Storno', async () => {
    const teil = ereignisTeil();
    expect([...(teil.typen ?? [])].sort()).toEqual(TYPEN);
    expect(teil.ohneStorno).toBe(true);
    expect(teil.fensterTage).toBeUndefined();

    // Adapter-Attrappe: der Supabase-Adapter setzt die Filter in der Abfrage
    await supabaseBuendeladapter.seite(teil, { von: 0, bis: 999 }, KONTEXT, new AbortController().signal);
    // ereignis_satz liest die Tabelle ereignis
    const kette = da(
      supa.ketten.find((k) => k.tabelle === 'ereignis'),
      'Abfrage auf ereignis',
    );
    const aufrufe = kette.aufrufe;
    const filterIn = aufrufe.filter((a) => a.methode === 'in');
    expect(filterIn).toHaveLength(1);
    const [spalte, werte] = da(filterIn[0], 'Filter in').argumente as [string, string[]];
    expect(spalte).toBe('typ');
    expect([...werte].sort()).toEqual(TYPEN);
    expect(aufrufe).toContainEqual({ methode: 'is', argumente: ['storniert_am', null] });
    // ohne Zeitfenster: kein Filter auf gilt_ab
    expect(aufrufe.filter((a) => a.methode === 'gte')).toEqual([]);
    expect(aufrufe).toContainEqual({ methode: 'range', argumente: [0, 999] });
  });

  it('R10.3 andere Teile erhalten keinen Filter auf typ', async () => {
    const messgeraet = da(
      BUENDEL_TEILE.find((t) => t.name === 'messgeraet'),
      'Teil messgeraet',
    );
    await supabaseBuendeladapter.seite(
      messgeraet,
      { von: 0, bis: 999 },
      KONTEXT,
      new AbortController().signal,
    );
    const kette = da(
      supa.ketten.find((k) => k.tabelle === 'messgeraet'),
      'Abfrage auf messgeraet',
    );
    expect(kette.aufrufe.filter((a) => a.methode === 'in')).toEqual([]);
  });

  it('R10.3 die Ereignisse landen im Bündel unter teile.ereignis_satz', async () => {
    const ereignisse = [
      {
        id: 'e1',
        typ: 'phase_antwort',
        satz_id: 's1',
        gilt_ab: '2027-01-10T14:00:00.000Z',
        storniert_am: null,
        daten: { datenart: 'echt' },
      },
    ];
    const seite = vi.fn(
      async (t: Teil) =>
        ({ data: t.name === 'ereignis_satz' ? ereignisse : [], error: null }) as unknown as Antwort,
    );
    const adapter = {
      istTim: vi.fn(async () => ({ data: true, error: null }) as unknown as Antwort),
      seite,
    } as unknown as Buendeladapter;
    const ersetzen = vi.fn<(buendel: Buendel) => Promise<void>>(async () => {});
    const ergebnis = await erstelleBuendelLaden(
      adapter,
      { ersetzen } as unknown as Buendelspeicher,
      BINDUNG,
    )(KONTEXT);
    expect(ergebnis.status).toBe('geladen');
    if (ergebnis.status !== 'geladen') return;
    expect(ergebnis.buendel.teile['ereignis_satz']).toEqual(ereignisse);
    expect(ergebnis.buendel.teile['ereignis']).toBeUndefined();
    const teile = seite.mock.calls.map(([t]) => t).filter((t) => t.name === 'ereignis_satz');
    expect(teile.length).toBeGreaterThan(0);
    for (const t of teile) expect([...(t.typen ?? [])].sort()).toEqual(TYPEN);
  });
});
