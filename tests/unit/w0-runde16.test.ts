// W16-AK1 und W16-AK4 [Unit] (Issue #295, W0 Runde 16: Prüfaufträge des Nüsslisalats; Plan docs/plaene/295.md,
// Konzept 9.3, 9.4 und 9.6, R1.4, 03_import_w0.md Abschnitt 7, V1 bis V13): Der Validator über die echten Dateien in
// data/ (wie npm run w0:pruefen) meldet keinen Verstoss; die in Runde 16 freigegebene Zeile
// pw.valerianella_locusta.wachstum.wassertemp (16/20/25, Klasse A, hortsci-valerianella-wurzeltemperatur-2011,
// freigegeben_am 2026-11-28; Bericht data/wissensbasis/kandidaten/berichte/lead_entscheide_runde-16.md) steht auf
// Ebene Art in freigegeben/profilwert.csv, ihre Quelle in freigegeben/quelle.csv; alle übrigen Zeilen der fünf
// freigegebenen Dateien entsprechen dem Stand vor der Runde (origin/main 7492e36, Zeilenzahl und Prüfsumme als
// Konstante); die drei Lücken ohne Quelle (anzucht.bbch, anzucht.wechselmerkmal, wachstum.bbch) erzeugen keine Zeile
// auf Ebene Art; in kandidaten/ ist wassertemp#3 freigegeben, wachstum.bbch#3 verworfen mit «keine Zeile».
// W16-AK4: docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von scripts/w0/passungsmatrix.ts; der
// Nüsslisalat im Wachstum zeigt die Wassertemperatur «16 bis 25».
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commits 9ae0af8, e6bad9d), die Tests sind deshalb sofort grün.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pruefen } from '../../src/domain/w0/validator.ts';
import { csvLesen } from '../../src/domain/w0/csv.ts';
import { repository } from './w0-fixture.ts';
import { PFAD, tabelle, type Zeile } from './w0-hilfen.ts';
import { vor0056 } from './w0-stand-vor-0056.ts';

type W0Dateien = Parameters<typeof pruefen>[0];

const DATUM = '2026-11-28';
const WURZEL = fileURLToPath(new URL('../..', import.meta.url));

const ART_ID = 'valerianella_locusta';
const WASSERTEMP = 'pw.valerianella_locusta.wachstum.wassertemp';
const QUELLE = 'hortsci-valerianella-wurzeltemperatur-2011';

/** Prüfaufträge ohne geprüften Kandidaten: bleiben Kulturgruppe (Klasse D), keine Zeile auf Ebene Art */
const LUECKEN = [
  'pw.valerianella_locusta.anzucht.bbch',
  'pw.valerianella_locusta.anzucht.wechselmerkmal',
  'pw.valerianella_locusta.wachstum.bbch',
];

/**
 * Stand vor Runde 16: Dateien auf origin/main 7492e36 (28.11.2026, nach Entscheid 0036 #292). Zeilenzahl und
 * Prüfsumme einmalig am 28.11.2026 aus `git show 7492e36:<datei>` mit pruefsumme() unten berechnet (dieselbe Funktion
 * wie in w0-runde15.test.ts und w0-entscheid-0036.test.ts), jeweils über alle Zeilen der Datei. Der Test braucht so
 * keine Git-Historie (Job unit checkt flach aus).
 */
const AUSGANGSCOMMIT = '7492e36';
const AUSGANGSSTAND: Record<string, { zeilen: number; pruefsumme: string }> = {
  [PFAD.art]: { zeilen: 192, pruefsumme: '10155aea5153b1' },
  [PFAD.profilwert]: { zeilen: 381, pruefsumme: 'f4d7acc634efa' },
  [PFAD.quelle]: { zeilen: 138, pruefsumme: 'b0bb6c869f393' },
  [PFAD.kulturgruppe]: { zeilen: 6, pruefsumme: '136f279f3faf77' },
  [PFAD.saatempfehlung]: { zeilen: 17, pruefsumme: '744523c0c062e' },
};

/** neu in Runde 16 je Datei (im Vergleich mit dem Stand vor der Runde ausgenommen) */
const NEU_RUNDE16: Record<string, string[]> = {
  [PFAD.profilwert]: [WASSERTEMP],
  [PFAD.quelle]: [QUELLE],
};

/**
 * #294 (Düngerschema und Wissenskarten, nach 7492e36 auf main und in diesen Zweig geführt): zwei neue Quellen in
 * quelle.csv, nicht aus Runde 16. Der Ausgangsstand bleibt 7492e36 (Stand vor der Runde, Prüfsummen von dort);
 * die zwei Quellen sind im Vergleich ausgenommen wie die Zeilen der Runde.
 */
const QUELLEN_294 = ['terra-aquatica-tripart-2022', 'duengeplan-tripart-v1-6'];
const NEU_ANDERE: Record<string, string[]> = {
  [PFAD.quelle]: QUELLEN_294,
};

/** cyrb53: einfache, deterministische 53-Bit-Prüfsumme als Hex (kein node:crypto in den Unit-Tests) */
function cyrb53(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/** Prüfsumme über die nach zeile_id sortierten Datenzeilen, je Zeile alle Spalten in Dateireihenfolge (null als '') */
function pruefsumme(spalten: string[], zeilen: Zeile[]): string {
  const sortiert = [...zeilen].sort((a, b) => {
    const x = a['zeile_id'] ?? '';
    const y = b['zeile_id'] ?? '';
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return cyrb53(sortiert.map((z) => JSON.stringify(spalten.map((sp) => z[sp] ?? ''))).join('\n'));
}

const KANDIDATEN = {
  profilwert: 'data/wissensbasis/kandidaten/profilwert.csv',
  profilwertTeil: 'data/wissensbasis/kandidaten/teile/blattsalat/profilwert.csv',
  profilwertOffen: 'data/wissensbasis/kandidaten/profilwert_offen.csv',
  profilwertOffenTeil: 'data/wissensbasis/kandidaten/teile/blattsalat/profilwert_offen.csv',
} as const;

const KANDIDATEN_ROH = import.meta.glob<string>(
  [
    '/data/wissensbasis/kandidaten/profilwert.csv',
    '/data/wissensbasis/kandidaten/teile/blattsalat/profilwert.csv',
    '/data/wissensbasis/kandidaten/profilwert_offen.csv',
    '/data/wissensbasis/kandidaten/teile/blattsalat/profilwert_offen.csv',
  ],
  { query: '?raw', import: 'default', eager: true },
);

function kandidaten(pfad: string): Zeile[] {
  const text = KANDIDATEN_ROH[`/${pfad}`];
  if (text === undefined) throw new Error(`${pfad} fehlt`);
  const t = csvLesen(pfad, text);
  if (Array.isArray(t)) throw new Error(`${pfad} nicht lesbar: ${JSON.stringify(t)}`);
  return (t as unknown as { zeilen: Zeile[] }).zeilen;
}

describe('W16-AK1 W0 Runde 16 (Nüsslisalat) in data/wissensbasis/freigegeben', () => {
  const d = repository();
  const profilwert = tabelle(d, PFAD.profilwert).zeilen;
  const quellen = tabelle(d, PFAD.quelle).zeilen;

  it('W16-AK1 Validator V1 bis V13 über die echten Dateien meldet keinen Verstoss', () => {
    expect(Object.keys(d)).toContain(PFAD.profilwert);
    expect(pruefen(d as unknown as W0Dateien, { modus: 'freigegeben' }).verstoesse).toEqual([]);
  });

  it('W16-AK1 Nüsslisalat Wachstum Wassertemperatur steht auf Ebene Art mit 16/20/25, Klasse A und freigegeben_am 2026-11-28', () => {
    const treffer = profilwert.filter((z) => z['zeile_id'] === WASSERTEMP);
    expect(treffer).toHaveLength(1);
    expect(treffer[0]).toMatchObject({
      ebene: 'art',
      bezug: ART_ID,
      phase: 'wachstum',
      groesse: 'wassertemp',
      wert_min: '16',
      wert_typ: '20',
      wert_max: '25',
      quelle_id: QUELLE,
      evidenzklasse: 'A',
      freigegeben_am: DATUM,
    });
    // Ableitung nach Regel D3 aus dem Einzelwert 20 °C ist in der Fundstelle genannt
    expect(treffer[0]?.['fundstelle'] ?? '').toMatch(/D3/);
  });

  it('W16-AK1 die Quelle hortsci-valerianella-wurzeltemperatur-2011 steht in quelle.csv (Klasse peer_review, freigegeben_am 2026-11-28)', () => {
    const q = quellen.filter((z) => z['quelle_id'] === QUELLE);
    expect(q).toHaveLength(1);
    expect(q[0]?.['freigegeben_am']).toBe(DATUM);
    expect(q[0]?.['klasse']).toBe('peer_review');
    expect(q[0]?.['link']).toBe('doi:10.21273/HORTSCI.46.12.1619');
  });

  it('W16-AK1 Lücken ohne Quelle (anzucht.bbch, anzucht.wechselmerkmal, wachstum.bbch) erzeugen keine Zeile auf Ebene Art', () => {
    for (const id of LUECKEN)
      expect(
        profilwert.filter((z) => z['zeile_id'] === id),
        id,
      ).toEqual([]);
    // der Nüsslisalat hat auf Ebene Art für diese drei Grössen keine Zeile (auch nicht unter anderer zeile_id)
    const artZeilen = profilwert.filter(
      (z) =>
        z['ebene'] === 'art' &&
        z['bezug'] === ART_ID &&
        ((z['phase'] === 'anzucht' && ['bbch', 'wechselmerkmal'].includes(z['groesse'] ?? '')) ||
          (z['phase'] === 'wachstum' && z['groesse'] === 'bbch')),
    );
    expect(artZeilen).toEqual([]);
  });

  it('W16-AK1 alle übrigen Zeilen von art, profilwert, quelle, kulturgruppe und saatempfehlung entsprechen dem Stand 7492e36', () => {
    for (const [pfad, stand] of Object.entries(AUSGANGSSTAND)) {
      // #384: Keimart Pak Choi und ihre Quelle auf dem Stand vor Entscheid 0056
      const t = vor0056(pfad, tabelle(d, pfad));
      const neu = new Set(NEU_RUNDE16[pfad] ?? []);
      const andere = new Set(NEU_ANDERE[pfad] ?? []);
      const uebrige = t.zeilen.filter(
        (z) => !neu.has(z['zeile_id'] ?? '') && !andere.has(z['zeile_id'] ?? ''),
      );
      expect(uebrige, pfad).toHaveLength(stand.zeilen);
      expect(pruefsumme(t.spalten, uebrige), `${pfad} Stand ${AUSGANGSCOMMIT}`).toBe(stand.pruefsumme);
      // genau die neuen Zeilen der Runde (und die zwei Quellen von #294) kommen dazu
      for (const id of andere)
        expect(
          t.zeilen.some((z) => z['zeile_id'] === id),
          `${pfad} ${id}`,
        ).toBe(true);
      expect(t.zeilen, pfad).toHaveLength(stand.zeilen + neu.size + andere.size);
    }
  });

  it('W16-AK1 Kandidaten: wassertemp#3 ist freigegeben (16/20/25, 2026-11-28), #1 und #2 verworfen (Gesamtdatei und Teil)', () => {
    for (const pfad of [KANDIDATEN.profilwert, KANDIDATEN.profilwertTeil]) {
      const frei = kandidaten(pfad).filter(
        (z) => z['zeile_id'] === WASSERTEMP && z['status'] === 'freigegeben',
      );
      expect(
        frei.map((z) => z['kandidat_id']),
        pfad,
      ).toEqual([`${WASSERTEMP}#3`]);
      expect(frei[0], pfad).toMatchObject({
        wert_min: '16',
        wert_typ: '20',
        wert_max: '25',
        quelle_id: QUELLE,
        evidenzklasse: 'A',
        freigegeben_am: DATUM,
      });
    }
    for (const pfad of [KANDIDATEN.profilwertOffen, KANDIDATEN.profilwertOffenTeil]) {
      const k = kandidaten(pfad);
      for (const id of [`${WASSERTEMP}#1`, `${WASSERTEMP}#2`]) {
        const z = k.filter((x) => x['kandidat_id'] === id);
        expect(z, `${pfad} ${id}`).toHaveLength(1);
        expect(z[0]?.['status'], `${pfad} ${id}`).toBe('verworfen');
        expect(z[0]?.['freigegeben_am'] ?? '', `${pfad} ${id}`).toBe('');
      }
    }
  });

  it('W16-AK1 Kandidaten: wachstum.bbch#3 ist verworfen mit «keine Zeile», kein Kandidat der drei Lücken ist freigegeben', () => {
    for (const pfad of [KANDIDATEN.profilwertOffen, KANDIDATEN.profilwertOffenTeil]) {
      const z = kandidaten(pfad).filter(
        (x) => x['kandidat_id'] === 'pw.valerianella_locusta.wachstum.bbch#3',
      );
      expect(z, pfad).toHaveLength(1);
      expect(z[0]?.['status'], pfad).toBe('verworfen');
      expect(z[0]?.['freigegeben_am'] ?? '', pfad).toBe('');
      const notiz = z[0]?.['notiz_tim'] ?? '';
      expect(notiz, pfad).toContain('keine Zeile');
      expect(notiz, pfad).toContain('#295');
    }
    for (const pfad of Object.values(KANDIDATEN))
      expect(
        kandidaten(pfad)
          .filter((z) => LUECKEN.includes(z['zeile_id'] ?? '') && z['status'] !== 'verworfen')
          .map((z) => `${z['kandidat_id'] ?? ''} ${z['status'] ?? ''}`),
        pfad,
      ).toEqual([]);
  });
});

const MATRIX = 'docs/plaene/passungsmatrix_runde1.md';
const zeilenenden = (text: string): string => text.replace(/\r\n/g, '\n');

describe('W16-AK4 Passungsmatrix der ersten Runde nach Runde 16', () => {
  const datei = zeilenenden(readFileSync(new URL(`../../${MATRIX}`, import.meta.url), 'utf8'));

  it('W16-AK4 docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von node scripts/w0/passungsmatrix.ts', () => {
    const ausgabe = execFileSync(process.execPath, ['scripts/w0/passungsmatrix.ts'], {
      cwd: WURZEL,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    expect(zeilenenden(ausgabe)).toBe(datei);
  }, 120_000);

  it('W16-AK4 Nüsslisalat im Wachstum zeigt die Wassertemperatur «16 bis 25» (Art / Art), gerechnet aus 382 Profilwerten', () => {
    const zeile = datei.split('\n').filter((l) => /^\| Nüsslisalat \| Wachstum \|/.test(l));
    expect(zeile).toHaveLength(1);
    const zellen = (zeile[0] ?? '')
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    expect(zellen[4]).toBe('16 bis 25');
    expect(zellen[6]).toBe('Art / Art');
    expect(datei).not.toMatch(/^\| Nüsslisalat \| Wachstum \|.*22 bis 24/m);
    expect(datei).toContain('(382 Profilwerte, 11 Arten)');
  });
});
