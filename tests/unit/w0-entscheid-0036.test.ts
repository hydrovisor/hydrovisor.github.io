// W36-AK1 [Unit] (Issue #292, W0 nach Tims Antworten zur Passungsmatrix; Entscheid 0036, Plan docs/plaene/292.md,
// Konzept 7.2 R3.2 und R3.3, 9.3, 9.4, 03_import_w0.md Abschnitt 7, V1 bis V13): Der Validator über die echten Dateien
// in data/ (wie npm run w0:pruefen) meldet keinen Verstoss; ak.petroselinum_crispum.dauerkultur_blatt.entspitzen und
// ak.allium_schoenoprasum.dauerkultur_blatt.entspitzen stehen mit «ja» und freigegeben_am 2026-11-28 in
// freigegeben/art.csv (Fundstelle mit Verweis auf Tims Entscheid), alle übrigen Zeilen der fünf freigegebenen Dateien
// entsprechen dem Stand vor dem Paket (origin/main e49f78d, Zeilenzahl und Prüfsumme als Konstante); die zwei
// EC-Kandidaten der Tomate im Wachstum (pw.solanum_lycopersicum.wachstum.ec#9 und #11, K-tomate-21) sind in kandidaten/
// verworfen mit Verweis auf Tims Entscheid, freigegeben bleibt 1.2 bis 1.4; docs/plaene/passungsmatrix_runde1.md ist
// die Ausgabe von scripts/w0/passungsmatrix.ts, 2.2 ist nicht mehr «zu hoch», Petersilie am Umsetztag «Empfohlen»,
// Nüsslisalat in 3.1 und Pak Choi in 2.1 bleiben «zu hoch».
// Nachführung nach Prüfer Runde 1 (Befund 2): kein Kandidat mit konflikt_id ist mehr offen (nur freigegeben oder
// verworfen, in allen Kandidatendateien); die vier Lichtstunden-Kandidaten aus K-basilikum-09, K-petersilie-04 und
// K-petersilie-09 sind verworfen mit Verweis auf Entscheid 0036, ohne freigegebene Zeile.
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commit 8a328ca), die Tests sind deshalb sofort grün.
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

/** die zwei neuen Zeilen nach Entscheid 0036 Punkt 3 (geschnittene Kulturen von der Höhenregel ausgenommen) */
const NEU_0036: Record<string, { artId: string; quelleId: string }> = {
  'ak.petroselinum_crispum.dauerkultur_blatt.entspitzen': {
    artId: 'petroselinum_crispum',
    quelleId: 'fshs-kraeuter-vertikal-2001',
  },
  'ak.allium_schoenoprasum.dauerkultur_blatt.entspitzen': {
    artId: 'allium_schoenoprasum',
    quelleId: 'agrowtronics-schnittlauch-2021',
  },
};

/**
 * Stand vor dem Paket: Dateien auf origin/main e49f78d (28.11.2026, nach W0 Runde 15 #290). Zeilenzahl und Prüfsumme
 * einmalig am 28.11.2026 aus `git show e49f78d:<datei>` mit pruefsumme() unten berechnet (dieselbe Funktion wie in
 * w0-runde15.test.ts), jeweils über alle Zeilen der Datei. Der Test braucht so keine Git-Historie (Job unit checkt
 * flach aus).
 */
const AUSGANGSCOMMIT = 'e49f78d';
const AUSGANGSSTAND: Record<string, { zeilen: number; pruefsumme: string }> = {
  [PFAD.art]: { zeilen: 190, pruefsumme: 'd15b27254e4b6' },
  [PFAD.profilwert]: { zeilen: 381, pruefsumme: 'f4d7acc634efa' },
  [PFAD.quelle]: { zeilen: 138, pruefsumme: 'b0bb6c869f393' },
  [PFAD.kulturgruppe]: { zeilen: 6, pruefsumme: '136f279f3faf77' },
  [PFAD.saatempfehlung]: { zeilen: 17, pruefsumme: '744523c0c062e' },
};

/** Konflikt K-tomate-21 (Entscheid 0036 Punkt 1: «lassen») */
const EC_TOMATE = 'pw.solanum_lycopersicum.wachstum.ec';
const EC_KANDIDATEN = [`${EC_TOMATE}#9`, `${EC_TOMATE}#11`];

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
  art: 'data/wissensbasis/kandidaten/art.csv',
  artTeil: 'data/wissensbasis/kandidaten/teile/kraut_ausdauernd/art.csv',
  profilwertOffen: 'data/wissensbasis/kandidaten/profilwert_offen.csv',
  profilwertOffenTeil: 'data/wissensbasis/kandidaten/teile/fruchtgemuese/profilwert_offen.csv',
} as const;

const KANDIDATEN_ROH = import.meta.glob<string>(
  [
    '/data/wissensbasis/kandidaten/art.csv',
    '/data/wissensbasis/kandidaten/teile/kraut_ausdauernd/art.csv',
    '/data/wissensbasis/kandidaten/profilwert_offen.csv',
    '/data/wissensbasis/kandidaten/teile/fruchtgemuese/profilwert_offen.csv',
  ],
  { query: '?raw', import: 'default', eager: true },
);

function kandidaten(pfad: string): Zeile[] {
  const text = KANDIDATEN_ROH[`/${pfad}`] ?? ALLE_KANDIDATEN_ROH[`/${pfad}`];
  if (text === undefined) throw new Error(`${pfad} fehlt`);
  const t = csvLesen(pfad, text);
  if (Array.isArray(t)) throw new Error(`${pfad} nicht lesbar: ${JSON.stringify(t)}`);
  return (t as unknown as { zeilen: Zeile[] }).zeilen;
}

/** alle Kandidatendateien (Gesamtdateien und Teile) für die Prüfung «kein Konflikt mehr offen» (Prüfer Runde 1, Befund 2) */
const ALLE_KANDIDATEN_ROH = import.meta.glob<string>('/data/wissensbasis/kandidaten/**/*.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Nachbesserung nach Prüfer Runde 1 (Befund 1): drei ältere Lichtstunden-Konflikte, vom Lead nach Entscheid 0018 im
 * Rahmen von Entscheid 0036 entschieden; kein Kandidat gewählt, keine freigegebene Zeile.
 */
const LICHT_NACHBESSERUNG: { kandidatId: string; konfliktId: string; teil: string }[] = [
  {
    kandidatId: 'pw.ocimum_basilicum.anzucht.licht_h#1',
    konfliktId: 'K-basilikum-09',
    teil: 'data/wissensbasis/kandidaten/teile/kraut_einjaehrig/profilwert_offen.csv',
  },
  {
    kandidatId: 'pw.petroselinum_crispum.wachstum.licht_h#1',
    konfliktId: 'K-petersilie-04',
    teil: 'data/wissensbasis/kandidaten/teile/kraut_ausdauernd/profilwert_offen.csv',
  },
  {
    kandidatId: 'pw.petroselinum_crispum.wachstum.licht_h#3',
    konfliktId: 'K-petersilie-04',
    teil: 'data/wissensbasis/kandidaten/teile/kraut_ausdauernd/profilwert_offen.csv',
  },
  {
    kandidatId: 'pw.petroselinum_crispum.keimung.licht_h#1',
    konfliktId: 'K-petersilie-09',
    teil: 'data/wissensbasis/kandidaten/teile/kraut_ausdauernd/profilwert_offen.csv',
  },
];

const QUELLEN_294 = new Set(['terra-aquatica-tripart-2022', 'duengeplan-tripart-v1-6']);

/**
 * W0 Runde 16 (#295, gleiches Datum 2026-11-28, eigener Test w0-runde16.test.ts): eine neue Zeile in profilwert.csv
 * und ihre Quelle in quelle.csv; im Vergleich mit dem Stand e49f78d wie die Zeilen von 0036 ausgenommen
 */
const RUNDE16 = new Set([
  'pw.valerianella_locusta.wachstum.wassertemp',
  'hortsci-valerianella-wurzeltemperatur-2011',
]);

describe('W36-AK1 Entscheid 0036 in data/wissensbasis', () => {
  const d = repository();
  const art = tabelle(d, PFAD.art).zeilen;
  const profilwert = tabelle(d, PFAD.profilwert).zeilen;

  it('W36-AK1 Validator V1 bis V13 über die echten Dateien meldet keinen Verstoss', () => {
    expect(Object.keys(d)).toContain(PFAD.art);
    expect(pruefen(d as unknown as W0Dateien, { modus: 'freigegeben' }).verstoesse).toEqual([]);
  });

  it('W36-AK1 Petersilie und Schnittlauch (Dauerkultur Blatt) tragen entspitzen = ja mit freigegeben_am 2026-11-28', () => {
    for (const [zeileId, { artId, quelleId }] of Object.entries(NEU_0036)) {
      const treffer = art.filter((z) => z['zeile_id'] === zeileId);
      expect(treffer, zeileId).toHaveLength(1);
      const z = treffer[0];
      expect(z?.['art_id'], zeileId).toBe(artId);
      expect(z?.['kulturform'], zeileId).toBe('dauerkultur_blatt');
      expect(z?.['feld'], zeileId).toBe('entspitzen');
      expect(z?.['wert'], zeileId).toBe('ja');
      expect(z?.['freigegeben_am'], zeileId).toBe(DATUM);
      expect(z?.['quelle_id'], zeileId).toBe(quelleId);
      // Ableitung: die Quelle belegt den Schnitt, die Höhenbegrenzung stützt sich auf Tims Entscheid
      expect(z?.['fundstelle'] ?? '', zeileId).toContain('Entscheid 0036');
      expect(z?.['fundstelle'] ?? '', zeileId).toContain('Tims Entscheid');
    }
  });

  it('W36-AK1 entspitzen = ja tragen jetzt Tomate (Frucht), Basilikum, Petersilie und Schnittlauch (Dauerkultur Blatt), sonst keine Kulturform', () => {
    const mitEntspitzen = art
      .filter((z) => z['feld'] === 'entspitzen' && z['wert'] === 'ja')
      .map((z) => z['zeile_id'])
      .sort();
    expect(mitEntspitzen).toEqual(
      [
        'ak.solanum_lycopersicum.dauerkultur_frucht.entspitzen',
        'ak.ocimum_basilicum.dauerkultur_blatt.entspitzen',
        ...Object.keys(NEU_0036),
      ].sort(),
    );
    // Nüsslisalat und Pak Choi werden nicht geschnitten (Plan 292 A2): kein entspitzen
    for (const artId of ['valerianella_locusta', 'brassica_rapa_chinensis'])
      expect(
        art.filter((z) => z['art_id'] === artId && z['feld'] === 'entspitzen'),
        artId,
      ).toEqual([]);
  });

  it('W36-AK1 jede quelle_id der neuen Zeilen steht in freigegeben/quelle.csv', () => {
    const quellen = new Set(tabelle(d, PFAD.quelle).zeilen.map((z) => z['quelle_id']));
    for (const [zeileId, { quelleId }] of Object.entries(NEU_0036))
      expect(quellen.has(quelleId), zeileId).toBe(true);
  });

  it('W36-AK1 alle übrigen Zeilen von art, profilwert, quelle, kulturgruppe und saatempfehlung entsprechen dem Stand e49f78d', () => {
    for (const [pfad, stand] of Object.entries(AUSGANGSSTAND)) {
      // #384: Keimart Pak Choi und ihre Quelle auf dem Stand vor Entscheid 0056
      const t = vor0056(pfad, tabelle(d, pfad));
      // #294: die zwei Quellen von Düngerschema und Wissenskarten kamen nach e49f78d dazu; #295: ebenso Runde 16
      const uebrige = t.zeilen.filter(
        (z) =>
          NEU_0036[z['zeile_id'] ?? ''] === undefined &&
          !QUELLEN_294.has(z['zeile_id'] ?? '') &&
          !RUNDE16.has(z['zeile_id'] ?? ''),
      );
      expect(uebrige, pfad).toHaveLength(stand.zeilen);
      expect(pruefsumme(t.spalten, uebrige), `${pfad} Stand ${AUSGANGSCOMMIT}`).toBe(stand.pruefsumme);
    }
    // art.csv hat genau die zwei Zeilen mehr
    expect(art).toHaveLength((AUSGANGSSTAND[PFAD.art]?.zeilen ?? 0) + 2);
  });

  it('W36-AK1 EC der Tomate im Wachstum bleibt 1.2 bis 1.4 (Klasse A, nicht in diesem Paket freigegeben)', () => {
    const ec = profilwert.filter((z) => z['zeile_id'] === EC_TOMATE);
    expect(ec).toHaveLength(1);
    expect(ec[0]?.['wert_min']).toBe('1.2');
    expect(ec[0]?.['wert_max']).toBe('1.4');
    expect(ec[0]?.['evidenzklasse']).toBe('A');
    expect(ec[0]?.['freigegeben_am']).not.toBe(DATUM);
  });

  it('W36-AK1 Kandidaten: die zwei EC-Kandidaten der Tomate (K-tomate-21) sind verworfen mit Verweis auf Tims Entscheid', () => {
    for (const pfad of [KANDIDATEN.profilwertOffen, KANDIDATEN.profilwertOffenTeil]) {
      const k = kandidaten(pfad);
      for (const id of EC_KANDIDATEN) {
        const z = k.filter((x) => x['kandidat_id'] === id);
        expect(z, `${pfad} ${id}`).toHaveLength(1);
        expect(z[0]?.['zeile_id'], `${pfad} ${id}`).toBe(EC_TOMATE);
        expect(z[0]?.['konflikt_id'], `${pfad} ${id}`).toBe('K-tomate-21');
        expect(z[0]?.['status'], `${pfad} ${id}`).toBe('verworfen');
        expect(z[0]?.['freigegeben_am'] ?? '', `${pfad} ${id}`).toBe('');
        const notiz = z[0]?.['notiz_tim'] ?? '';
        expect(notiz, `${pfad} ${id}`).toContain('Tims Entscheid');
        expect(notiz, `${pfad} ${id}`).toContain('Entscheid 0036');
        expect(notiz, `${pfad} ${id}`).not.toContain('offen bis');
      }
      // kein Kandidat des Konflikts ist mehr offen
      const offen = k.filter(
        (x) =>
          x['konflikt_id'] === 'K-tomate-21' && x['status'] !== 'verworfen' && x['status'] !== 'freigegeben',
      );
      expect(
        offen.map((x) => x['kandidat_id']),
        pfad,
      ).toEqual([]);
      // keiner der EC-Kandidaten im Wachstum ist freigegeben (bleibt die freigegebene Zeile 1.2 bis 1.4)
      expect(
        k.filter(
          (x) =>
            x['zeile_id'] === EC_TOMATE && x['status'] === 'freigegeben' && x['freigegeben_am'] === DATUM,
        ),
        pfad,
      ).toEqual([]);
    }
  });

  it('W36-AK1 Kandidaten: je neue Zeile genau ein freigegebener Kandidat #1 mit «ja» und 2026-11-28 (Gesamtdatei und Teil)', () => {
    for (const pfad of [KANDIDATEN.art, KANDIDATEN.artTeil]) {
      const k = kandidaten(pfad);
      for (const [zeileId, { quelleId }] of Object.entries(NEU_0036)) {
        const frei = k.filter((z) => z['zeile_id'] === zeileId && z['status'] === 'freigegeben');
        expect(
          frei.map((z) => z['kandidat_id']),
          `${pfad} ${zeileId}`,
        ).toEqual([`${zeileId}#1`]);
        expect(frei[0]?.['wert'], `${pfad} ${zeileId}`).toBe('ja');
        expect(frei[0]?.['quelle_id'], `${pfad} ${zeileId}`).toBe(quelleId);
        expect(frei[0]?.['freigegeben_am'], `${pfad} ${zeileId}`).toBe(DATUM);
      }
    }
  });

  it('W36-AK1 Kandidaten: in keiner Kandidatendatei ist ein Konflikt mehr offen (jeder Kandidat mit konflikt_id ist freigegeben oder verworfen)', () => {
    const pfade = Object.keys(ALLE_KANDIDATEN_ROH)
      .map((p) => p.slice(1))
      .sort();
    // Gesamtdateien und Teile; profilwert_offen.csv mit den Lichtstunden-Kandidaten muss dabei sein
    expect(pfade).toContain(KANDIDATEN.profilwertOffen);
    expect(pfade.filter((p) => p.includes('/teile/')).length).toBeGreaterThan(0);
    let mitKonflikt = 0;
    const offen: string[] = [];
    for (const pfad of pfade) {
      for (const z of kandidaten(pfad)) {
        if ((z['konflikt_id'] ?? '') === '') continue;
        mitKonflikt++;
        if (z['status'] !== 'freigegeben' && z['status'] !== 'verworfen')
          offen.push(`${pfad} ${z['kandidat_id'] ?? ''} ${z['konflikt_id'] ?? ''} ${z['status'] ?? ''}`);
      }
    }
    expect(mitKonflikt).toBeGreaterThan(0);
    expect(offen).toEqual([]);
  });

  it('W36-AK1 Kandidaten: die vier Lichtstunden-Kandidaten (K-basilikum-09, K-petersilie-04, K-petersilie-09) sind verworfen mit Verweis auf Entscheid 0036, ohne freigegebene Zeile', () => {
    for (const { kandidatId, konfliktId, teil } of LICHT_NACHBESSERUNG) {
      for (const pfad of [KANDIDATEN.profilwertOffen, teil]) {
        const z = kandidaten(pfad).filter((x) => x['kandidat_id'] === kandidatId);
        expect(z, `${pfad} ${kandidatId}`).toHaveLength(1);
        expect(z[0]?.['konflikt_id'], `${pfad} ${kandidatId}`).toBe(konfliktId);
        expect(z[0]?.['status'], `${pfad} ${kandidatId}`).toBe('verworfen');
        expect(z[0]?.['freigegeben_am'] ?? '', `${pfad} ${kandidatId}`).toBe('');
        const notiz = z[0]?.['notiz_tim'] ?? '';
        expect(notiz, `${pfad} ${kandidatId}`).toContain('Entscheid 0036');
        expect(notiz, `${pfad} ${kandidatId}`).toContain(konfliktId);
        expect(notiz, `${pfad} ${kandidatId}`).toContain('nicht gewählt');
      }
    }
    // zu den drei zeile_id steht keine Zeile in freigegeben/profilwert.csv
    const zeilenIds = [...new Set(LICHT_NACHBESSERUNG.map((k) => k.kandidatId.replace(/#\d+$/, '')))];
    expect(zeilenIds).toHaveLength(3);
    for (const zeileId of zeilenIds)
      expect(
        profilwert.filter((z) => z['zeile_id'] === zeileId),
        zeileId,
      ).toEqual([]);
  });
});

const MATRIX = 'docs/plaene/passungsmatrix_runde1.md';
const zeilenenden = (text: string): string => text.replace(/\r\n/g, '\n');

/** Zeilen der Tabelle in Abschnitt 2 als Zellen (ohne die Randstriche) */
function abschnitt2(text: string): string[][] {
  const start = text.indexOf('## 2 ');
  const ende = text.indexOf('## 3 ');
  expect(start, 'Abschnitt 2').toBeGreaterThan(-1);
  expect(ende, 'Abschnitt 3').toBeGreaterThan(start);
  return text
    .slice(start, ende)
    .split('\n')
    .filter((l) => /^\| \d\.\d \|/.test(l))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

/** Einstufung (fett am Anfang der Zelle) */
const einstufung = (zelle: string | undefined): string => /^\*\*([^*]+)\*\*/.exec(zelle ?? '')?.[1] ?? '';

describe('W36-AK1 Passungsmatrix der ersten Runde nach Entscheid 0036', () => {
  const datei = zeilenenden(readFileSync(new URL(`../../${MATRIX}`, import.meta.url), 'utf8'));
  const zeilen = abschnitt2(datei);
  const von = (gefaess: string, kultur: RegExp): string[][] =>
    zeilen.filter((c) => c[0] === gefaess && kultur.test(c[1] ?? ''));

  it('W36-AK1 docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von node scripts/w0/passungsmatrix.ts', () => {
    const ausgabe = execFileSync(process.execPath, ['scripts/w0/passungsmatrix.ts'], {
      cwd: WURZEL,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    expect(zeilenenden(ausgabe)).toBe(datei);
  }, 120_000);

  it('W36-AK1 2.2 (Petersilie mit Schnittlauch) ist in keiner Zeile mehr «zu hoch für Ebene 2»', () => {
    const z22 = zeilen.filter((c) => c[0] === '2.2');
    expect(z22.length).toBeGreaterThanOrEqual(3);
    for (const c of z22) expect(c.join(' | ')).not.toMatch(/zu hoch/);
  });

  it('W36-AK1 Petersilie in 2.2 am Umsetztag «Empfohlen»; Schnittlauch am 4.2. «Nicht empfohlen» nur wegen der EC, im Wachstum «Empfohlen»', () => {
    const petersilie = von('2.2', /^Petersilie/).filter((c) => /^Umsetztag/.test(c[2] ?? ''));
    expect(petersilie).toHaveLength(1);
    expect(einstufung(petersilie[0]?.[3])).toBe('Empfohlen');
    const schnittlauch = von('2.2', /^Schnittlauch/);
    const umsetztag = schnittlauch.filter((c) => /^Umsetztag/.test(c[2] ?? ''));
    expect(umsetztag).toHaveLength(1);
    expect(einstufung(umsetztag[0]?.[3])).toBe('Nicht empfohlen');
    expect(umsetztag[0]?.[3]).toMatch(/EC: keine Schnittmenge/);
    const wachstum = schnittlauch.filter((c) => /^später: Wachstum/.test(c[2] ?? ''));
    expect(wachstum).toHaveLength(1);
    expect(einstufung(wachstum[0]?.[3])).toBe('Empfohlen');
  });

  it('W36-AK1 nicht ausgenommen: Nüsslisalat in 3.1 und Pak Choi in 2.1 bleiben «zu hoch» und «Nicht empfohlen»', () => {
    const nuesslisalat = von('3.1', /^Nüsslisalat/);
    expect(nuesslisalat).toHaveLength(1);
    expect(einstufung(nuesslisalat[0]?.[3])).toBe('Nicht empfohlen');
    expect(nuesslisalat[0]?.[3]).toMatch(/zu hoch für Ebene 3 \(15 cm\)/);
    const pakChoi = von('2.1', /^Pak Choi/);
    expect(pakChoi.length).toBeGreaterThanOrEqual(2);
    for (const c of pakChoi) {
      expect(einstufung(c[3]), c[2]).toBe('Nicht empfohlen');
      expect(c[3], c[2]).toMatch(/zu hoch für Ebene 2 \(20 cm\)/);
    }
  });

  it('W36-AK1 «zu hoch» meldet die Tabelle nur noch für Nüsslisalat (3.1) und Pak Choi (2.1)', () => {
    const zuHoch = zeilen.filter((c) => /zu hoch/.test(c[3] ?? '')).map((c) => `${c[0] ?? ''} ${c[1] ?? ''}`);
    expect([...new Set(zuHoch)].sort()).toEqual(['2.1 Pak Choi (3)', '3.1 Nüsslisalat (8)']);
  });
});
