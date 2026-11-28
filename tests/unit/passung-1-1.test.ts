// Passungsmatrix der ersten Runde ab 1.1.2027 (#302, Konzept 14.1 v1.13, E36, Entscheid 0037).
// PM1-AK1: docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von scripts/w0/passungsmatrix.ts.
// PM1-AK2: Umsetztage der Tabelle in Abschnitt 2 nach Konzept 14.1 v1.13 (Welle 1 ab 1.1., W3 am 4.2. unverändert).
// PM1-AK3: Einstufungen in Abschnitt 2 und Matrix in Abschnitt 3 wie im Stand 337feeb (vor dem Paket).
// PM1-AK4: Befunde ohne Daten der Welle 1 ab 7.1., mit dem Fenster 11.1. bis 12.2. und Entscheid 0037.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const WURZEL = fileURLToPath(new URL('../..', import.meta.url));
const MATRIX = 'docs/plaene/passungsmatrix_runde1.md';
const zeilenenden = (text: string): string => text.replace(/\r\n/g, '\n');
const datei = zeilenenden(readFileSync(new URL(`../../${MATRIX}`, import.meta.url), 'utf8'));
/** Text von «## <nr> » bis vor «## <nr + 1> » oder bis zum Ende */
const abschnitt = (nr: number): string => {
  const start = datei.indexOf(`## ${String(nr)} `);
  const ende = datei.indexOf(`## ${String(nr + 1)} `);
  expect(start, `Abschnitt ${String(nr)}`).toBeGreaterThan(-1);
  return datei.slice(start, ende === -1 ? undefined : ende);
};

/** Zeilen der Tabelle in Abschnitt 2 als Zellen (ohne die Randstriche) */
const abschnitt2 = (): string[][] =>
  abschnitt(2)
    .split('\n')
    .filter((l) => /^\| \d\.\d \|/.test(l))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );

/** Einstufungen in Abschnitt 2 im Stand 337feeb: Gefäss, Kultur, Zeitpunkt ohne Datum und Tage, Einstufung */
const URTEILE_VORHER: [string, string, string, string][] = [
  ['1.1', 'Tomate (4)', 'Umsetztag: Anzucht', 'Empfohlen'],
  ['1.1', 'Tomate (4)', 'später: Wachstum', 'Nicht empfohlen'],
  ['1.1', 'Tomate (4)', 'später: Blüte', 'Empfohlen'],
  ['1.1', 'Tomate (4)', 'später: Fruchtbildung und Reife', 'Empfohlen'],
  ['1.2', 'Chili (4)', 'Umsetztag: Anzucht', 'Empfohlen'],
  ['1.2', 'Chili (4)', 'später: Wachstum', 'Empfohlen'],
  ['1.2', 'Chili (4)', 'später: Blüte', 'Empfohlen'],
  ['1.2', 'Chili (4)', 'später: Fruchtbildung und Reife', 'Empfohlen'],
  ['2.1', 'Basilikum (3)', 'Umsetztag: Anzucht; Pak Choi Wachstum', 'Nicht empfohlen'],
  ['2.1', 'Basilikum (3)', 'später: Wachstum', 'Nicht empfohlen'],
  ['2.1', 'Pak Choi (3)', 'Umsetztag: Anzucht; Basilikum Anzucht', 'Nicht empfohlen'],
  ['2.1', 'Pak Choi (3)', 'später: Wachstum', 'Nicht empfohlen'],
  ['2.2', 'Petersilie (1)', 'Umsetztag: Wachstum; Schnittlauch Wachstum', 'Empfohlen'],
  ['2.2', 'Schnittlauch (1)', 'Umsetztag: Anzucht; Petersilie Wachstum', 'Nicht empfohlen'],
  ['2.2', 'Schnittlauch (1)', 'später: Wachstum', 'Empfohlen'],
  ['2.3', 'Schnittsalat (Lollo Rossa, Eissalat, Eichblatt) (6)', 'Umsetztag: Wachstum', 'Empfohlen'],
  ['3.1', 'Nüsslisalat (8)', 'Direktsaat: Wachstum', 'Nicht empfohlen'],
  ['3.2', 'Spinat Babyleaf (6)', 'Direktsaat: Wachstum', 'Empfohlen'],
  ['3.3', 'Babyleaf-Mischung (8)', 'Direktsaat: Wachstum', 'Möglich'],
];

/** Zeilen der Matrix Art gegen Art (Abschnitt 3, beide Phasen) im Stand 337feeb */
const MATRIX3_VORHER: string[] = [
  '| Salat (schnitt) | · | N P2 | N P2 | E | N P2 | E | E | E | N P2 | E | E |',
  '| Nüsslisalat (kopf) | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |',
  '| Tomate (dauerkultur_frucht) | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |',
  '| Chili (dauerkultur_frucht) | E | N P2 | N P2 | · | N P2 | E | E | E | N P2 | E | N P2 |',
  '| Pak Choi (kopf) | N P2 | N P2 | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |',
  '| Basilikum (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | · | E | E | N P2 | E | M P10 |',
  '| Petersilie (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | E | · | E | N P2 | E | N P2 |',
  '| Schnittlauch (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | E | E | · | N P2 | E | M P10 |',
  '| Spinat (babyleaf) | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | · | N P2 | N P2 |',
  '| Mangold (schnitt) | E | N P2 | N P2 | E | N P2 | E | E | E | N P2 | · | E |',
  '| Randen (schnitt) | E | N P2 | N P2 | N P2 | N P2 | M P10 | N P2 | M P10 | N P2 | E | · |',
  '| Salat (schnitt) | · | E | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | N P2 | N P2 |',
  '| Nüsslisalat (kopf) | M P8 | · | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | E | N P2 |',
  '| Tomate (dauerkultur_frucht) | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |',
  '| Chili (dauerkultur_frucht) | E | E | N P2 | · | M P10 | E | E | E | N P2 | E | N P2 |',
  '| Pak Choi (kopf) | N P2 | N P2 | N P2 | M P10 | · | N P2 | N P2 | N P2 | M P8 | N P2 | E |',
  '| Basilikum (dauerkultur_blatt) | E | E | N P2 | E | N P2 | · | E | E | N P2 | E | N P2 |',
  '| Petersilie (dauerkultur_blatt) | N P2 | N P2 | N P2 | E | N P2 | E | · | E | N P2 | N P2 | N P2 |',
  '| Schnittlauch (dauerkultur_blatt) | N P2 | N P2 | N P2 | E | N P2 | E | E | · | N P2 | N P2 | N P2 |',
  '| Spinat (babyleaf) | N P2 | N P2 | N P2 | N P2 | E | N P2 | N P2 | N P2 | · | N P2 | E |',
  '| Mangold (schnitt) | N P2 | E | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | · | N P2 |',
  '| Randen (schnitt) | N P2 | N P2 | N P2 | N P2 | E | N P2 | N P2 | N P2 | E | N P2 | · |',
];

describe('PM1 Passungsmatrix der ersten Runde ab 1.1.2027', () => {
  it('PM1-AK1 docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von node scripts/w0/passungsmatrix.ts', () => {
    const ausgabe = execFileSync(process.execPath, ['scripts/w0/passungsmatrix.ts'], {
      cwd: WURZEL,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    expect(zeilenenden(ausgabe)).toBe(datei);
  }, 120_000);

  it('PM1-AK2 Umsetztage nach Konzept 14.1 v1.13: Welle 1 sechs Tage früher, Basilikum und Pak Choi (W3) unverändert', () => {
    const zeilen = abschnitt2();
    const umsetztag = (gefaess: string, kultur: RegExp): string => {
      const z = zeilen.filter(
        (c) => c[0] === gefaess && kultur.test(c[1] ?? '') && /^Umsetztag/.test(c[2] ?? ''),
      );
      expect(z, `${gefaess} ${String(kultur)}`).toHaveLength(1);
      return (
        /^Umsetztag (\d+\.\d+\.) \(Tag (\d+),/
          .exec(z[0]?.[2] ?? '')
          ?.slice(1, 3)
          .join(' Tag ') ?? ''
      );
    };
    expect(umsetztag('1.1', /^Tomate/)).toBe('22.1. Tag 21');
    expect(umsetztag('1.2', /^Chili/)).toBe('22.1. Tag 21');
    expect(umsetztag('2.3', /^Schnittsalat/)).toBe('15.1. Tag 14');
    expect(umsetztag('2.2', /^Petersilie/)).toBe('5.2. Tag 35');
    expect(umsetztag('2.2', /^Schnittlauch/)).toBe('29.1. Tag 28');
    expect(umsetztag('2.1', /^Pak Choi/)).toBe('18.2. Tag 14');
    expect(umsetztag('2.1', /^Basilikum/)).toBe('24.2. Tag 20');
  });

  it('PM1-AK3 Einstufungen in Abschnitt 2 und Matrix Art gegen Art in Abschnitt 3 sind gleich wie vor dem Paket', () => {
    const jetzt = abschnitt2().map((c) => [
      c[0] ?? '',
      c[1] ?? '',
      (c[2] ?? '').replace(/^Umsetztag \d+\.\d+\. \(.*?\)/, 'Umsetztag'),
      /^\*\*([^*]+)\*\*/.exec(c[3] ?? '')?.[1] ?? '',
    ]);
    expect(jetzt).toEqual(URTEILE_VORHER);
    const matrix3 = abschnitt(3)
      .split('\n')
      .filter((l) => /^\| [A-ZÄÖÜ][^|]* \([a-z_]+\) \|/.test(l));
    expect(matrix3).toEqual(MATRIX3_VORHER);
  });

  it('PM1-AK4 Befunde nennen keine Daten der Welle 1 ab 7.1. mehr, aber das Fenster 11.1. bis 12.2. und Entscheid 0037', () => {
    const befunde = abschnitt(4);
    expect(befunde.length).toBeGreaterThan(0);
    for (const alt of [
      '28.1. «Empfohlen»',
      'Am 4.2. steht Schnittlauch',
      'am 4.2. «Nicht empfohlen»',
      '(7.2.)',
      '17.1. bis 18.2.',
      'nächsten Fassung',
    ])
      expect(befunde, alt).not.toContain(alt);
    expect(befunde).toContain('11.1. bis 12.2.');
    expect(befunde).toContain('Am 29.1. steht Schnittlauch');
    expect(befunde).toContain('Umsetztag 22.1. «Empfohlen»');
    expect(befunde).toContain('Entscheid 0037');
  });
});
