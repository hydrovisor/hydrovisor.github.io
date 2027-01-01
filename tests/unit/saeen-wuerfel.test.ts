// Säen vergibt Würfelplätze (Issue #319, Plan 319 Testliste Unit; WP-AK3; R6.1, R6.3, R6.4, R8.1). Injizierte Uhr
// 2027-01-07T08:00:00Z, Zeitzone Europe/Zurich; Regal R und Wissen aus tests/fixtures/saeen.ts (Boxen A1 bis A4 mit
// Platzzahl 25, ohne Rasterspalten: Rückfall 5 × 5). Lollo Rossa mit 3 Zieltöpfen ergibt 4 Schwämme, Eichblatt 4
// (wie tests/unit/saeen.test.ts «R8.1 zwei Sorten …»).
//
// Vertrag (Plan 319 «Datenfluss und Signaturen»):
//   BoxWahl.raster: Raster (aus rasterVon(), src/domain/anzucht/wuerfel.ts)
//   SatzVorschlag.wuerfel?: number[]; SatzVorschlag.wuerfelText?: string   (Direktsaat ohne)
//   saatVorgang() schreibt je Pflanzung wuerfel_nr aus s.wuerfel[k], ohne Würfel null; Tabellenfolge unverändert
//   saatWuerfelZeilen(teile, vorgang): string[]  «<Sorte> · <Box> · <wuerfelText>» je Satz mit Box
//   ErfassenEingabe (anzuchtort) mit reihen? und plaetzeJeReihe?; erfassenVorschlag() mit reihen 5, plaetzeJeReihe 5;
//   erfassenPruefen(): «Reihen 1 bis 20», «Plätze je Reihe 1 bis 20», «Höchstens 100 Würfel je Box»;
//   erfassenVorgang() schreibt reihen, plaetze_je_reihe und platzzahl = reihen × plaetzeJeReihe.
import { describe, expect, it } from 'vitest';
import {
  erfassenPruefen,
  erfassenVorgang,
  erfassenVorschlag,
  type ErfassenEingabe,
} from '../../src/domain/anlage/erfassen.ts';
import { boxBelegung } from '../../src/domain/anzucht/kapazitaet.ts';
import { rasterVon } from '../../src/domain/anzucht/wuerfel.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  boxenAus,
  saatVorgang,
  saatVorschlag,
  saatWuerfelZeilen,
  type SaatEingabe,
} from '../../src/domain/pflanzung/saeen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { netztopfId, platzId, regalTeile, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, inDerBox, saatTeile, SORTE } from '../fixtures/saeen.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');
const Z = ZEITZONE;
const BEGONNEN = new Date('2027-01-07T07:58:30Z');

function neueIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return uid('5b', n);
  };
}

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang, tabelle?: string) =>
  v
    .filter((s): s is Neu => s.art === 'neu' && (tabelle === undefined || s.tabelle === tabelle))
    .map((s) => s.felder);

const toepfe = (...kennungen: string[]) => kennungen.map((k) => netztopfId(k));

const lollo = (e: Partial<SaatEingabe['saetze'][number]> = {}) => ({
  sorteId: SORTE.lollo,
  kulturform: 'kopf',
  boxPlatzId: platzId('A1'),
  zieltopfIds: toepfe('2.1.1', '2.1.2', '2.1.3'),
  ...e,
});

function eingabe(e: Partial<SaatEingabe> = {}): SaatEingabe {
  return {
    anlageId: ANLAGE_R,
    einstieg: 'scan',
    begonnenAm: BEGONNEN,
    saatdatum: '2027-01-07',
    zielPlatzId: platzId('2.1'),
    saetze: [lollo()],
    ...e,
  } as SaatEingabe;
}

const vorgang = (t: Teile, e: SaatEingabe) => saatVorgang(t, e, neueIds(), JETZT, Z);

/** Würfelnummern der Pflanzungen je Satz in der Reihenfolge des Vorgangs */
function wuerfelJeSatz(v: Vorgang): (number | null)[][] {
  return neue(v, 'satz').map((s) =>
    neue(v, 'pflanzung')
      .filter((p) => p['satz_id'] === s['id'])
      .map((p) => (p['wuerfel_nr'] ?? null) as number | null),
  );
}

describe('WP-AK3 Säen schreibt Würfelplätze (R6.4)', () => {
  it('WP-AK3 Säen in eine Box schreibt wuerfel_nr je Pflanzung', () => {
    const t = saatTeile(JETZT);
    const e = eingabe();
    const { saetze } = saatVorschlag(t, e, JETZT, Z);
    expect(saetze[0]?.box?.raster).toEqual({ reihen: 5, plaetzeJeReihe: 5 });
    expect(saetze[0]?.wuerfel).toEqual([1, 2, 3, 4]);
    expect(saetze[0]?.wuerfelText).toBe('1.1 bis 1.4');

    const v = vorgang(t, e);
    expect(wuerfelJeSatz(v)).toEqual([[1, 2, 3, 4]]);
    // dieselbe Tabellenfolge wie ohne Würfel (R8.1): kein zusätzlicher Schritt
    expect(v.map((s) => s.tabelle)).toEqual([
      'pflanzvorgang',
      'satz',
      'pflanzung',
      'pflanzung',
      'pflanzung',
      'pflanzung',
      'reservierung',
      'reservierung',
      'reservierung',
    ]);
    // die Pflanzungen des Satzes in 2.3 (A1 gesät, auf der Station) belegen keinen Würfel
    expect(boxBelegung(t, platzId('A1'), 0).belegt).toBe(0);
  });

  it('WP-AK3 zwei Sätze in verschiedene Boxen beginnen je bei 1.1, zwei Sätze in A1 überschneiden sich nicht', () => {
    const t = saatTeile(JETZT);
    // Lichtkeimer in A1, Dunkelkeimer in A3
    const getrennt = eingabe({
      saetze: [
        lollo(),
        {
          sorteId: SORTE.cayenne,
          kulturform: 'dauerkultur_frucht',
          boxPlatzId: platzId('A3'),
          zieltopfIds: toepfe('2.1.4', '2.1.5'),
        },
      ],
    });
    const [l, c] = wuerfelJeSatz(vorgang(t, getrennt));
    expect(l).toEqual([1, 2, 3, 4]);
    expect(c?.[0]).toBe(1);
    expect(c).toEqual(Array.from({ length: c?.length ?? 0 }, (_, i) => i + 1));

    // Lollo Rossa und Eichblatt in A1: 1.1 bis 1.4, dann die erste ganz freie Reihe 2
    const gemeinsam = eingabe({
      saetze: [
        lollo(),
        {
          sorteId: SORTE.eichblatt,
          kulturform: 'kopf',
          boxPlatzId: platzId('A1'),
          zieltopfIds: toepfe('2.1.4', '2.1.5', '2.1.6'),
        },
      ],
    });
    const vorschlag = saatVorschlag(t, gemeinsam, JETZT, Z).saetze;
    expect(vorschlag.map((s) => s.wuerfelText)).toEqual(['1.1 bis 1.4', '2.1 bis 2.4']);
    expect(wuerfelJeSatz(vorgang(t, gemeinsam))).toEqual([
      [1, 2, 3, 4],
      [6, 7, 8, 9],
    ]);
  });

  it('WP-AK3 Säen beachtet die schon belegten Würfel der Box', () => {
    const t = saatTeile(JETZT);
    const alt = inDerBox(t, { satzNr: 60, sorteId: SORTE.rucola, saatdatum: '2027-01-05', schwaemme: 3 });
    alt.forEach((id, i) => {
      const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
      if (p) p['wuerfel_nr'] = i + 1;
    });
    expect(wuerfelJeSatz(vorgang(t, eingabe()))).toEqual([[6, 7, 8, 9]]);
  });

  it('WP-AK3 Direktsaat schreibt keinen Würfel', () => {
    const t = saatTeile(JETZT);
    const e = eingabe({
      zielPlatzId: platzId('3.1'),
      saetze: [
        { sorteId: SORTE.rucola, kulturform: 'babyleaf', zieltopfIds: toepfe('3.1.1', '3.1.2', '3.1.3') },
      ],
    });
    const [s] = saatVorschlag(t, e, JETZT, Z).saetze;
    expect(s?.direktsaat).toBe(true);
    expect(s?.wuerfel).toBeUndefined();
    expect(s?.wuerfelText).toBeUndefined();
    const v = vorgang(t, e);
    const pflanzungen = neue(v, 'pflanzung');
    expect(pflanzungen).toHaveLength(3);
    for (const p of pflanzungen) expect(p['wuerfel_nr'] ?? null).toBeNull();
  });

  it('WP-AK3 ohne Raster: Platzzahl 25 → 5 × 5, sonst eine Reihe mit allen Würfeln', () => {
    expect(rasterVon({ reihen: null, plaetze_je_reihe: null, platzzahl: 25 })).toEqual({
      reihen: 5,
      plaetzeJeReihe: 5,
    });
    expect(rasterVon({ platzzahl: 24 })).toEqual({ reihen: 1, plaetzeJeReihe: 24 });
    expect(rasterVon({ reihen: 6, plaetze_je_reihe: 4, platzzahl: 24 })).toEqual({
      reihen: 6,
      plaetzeJeReihe: 4,
    });

    // Boxen der Fixture ohne Rasterspalten lesen 5 × 5; A2 mit 12 Würfeln ohne Raster eine Reihe
    const t = saatTeile(JETZT);
    const a2 = (t['anzuchtort'] ?? []).find((a) => a['platz_id'] === platzId('A2'));
    if (a2) Object.assign(a2, { platzzahl: 12, reihen: null, plaetze_je_reihe: null });
    const boxen = boxenAus(t, ANLAGE_R);
    expect(boxen.find((b) => b.kennung === 'A1')?.raster).toEqual({ reihen: 5, plaetzeJeReihe: 5 });
    expect(boxen.find((b) => b.kennung === 'A2')?.raster).toEqual({ reihen: 1, plaetzeJeReihe: 12 });
    const e = eingabe({ saetze: [lollo({ boxPlatzId: platzId('A2') })] });
    const [s] = saatVorschlag(t, e, JETZT, Z).saetze;
    expect(s?.wuerfel).toEqual([1, 2, 3, 4]);
    expect(s?.wuerfelText).toBe('1.1 bis 1.4');

    // mit Raster 6 × 4: 4 Würfel füllen die erste Reihe
    const a1 = (t['anzuchtort'] ?? []).find((a) => a['platz_id'] === platzId('A1'));
    if (a1) Object.assign(a1, { platzzahl: 24, reihen: 6, plaetze_je_reihe: 4 });
    const [s6] = saatVorschlag(t, eingabe(), JETZT, Z).saetze;
    expect(s6?.box?.raster).toEqual({ reihen: 6, plaetzeJeReihe: 4 });
    expect(s6?.wuerfelText).toBe('1.1 bis 1.4');
  });

  it('WP-AK3 Box voll: übrige Pflanzungen ohne wuerfel_nr, Hinweis bleibt', () => {
    const t = saatTeile(JETZT);
    const alt = inDerBox(t, { satzNr: 61, sorteId: SORTE.rucola, saatdatum: '2027-01-05', schwaemme: 24 });
    alt.forEach((id, i) => {
      const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
      if (p) p['wuerfel_nr'] = i + 1;
    });
    const e = eingabe({ saetze: [lollo({ schwaemme: 3 })] });
    const [s] = saatVorschlag(t, e, JETZT, Z).saetze;
    expect(s?.wuerfel).toEqual([25]);
    expect(s?.wuerfelText).toBe('5.5');
    expect(wuerfelJeSatz(vorgang(t, e))).toEqual([[25, null, null]]);
    // Hinweis «A1: 27 von 25 Würfeln» rechnet weiter aus boxBelegung() (ohne Sperre)
    expect(boxBelegung(t, platzId('A1'), 3)).toEqual({ belegt: 27, platzzahl: 25 });
  });

  it('WP-AK3 Bestätigungszeile «Salat Lollo Rossa · A1 · 1.1 bis 1.4»', () => {
    const t = saatTeile(JETZT);
    expect(saatWuerfelZeilen(t, vorgang(t, eingabe()))).toEqual(['Salat Lollo Rossa · A1 · 1.1 bis 1.4']);
    const zwei = eingabe({
      saetze: [
        lollo(),
        {
          sorteId: SORTE.eichblatt,
          kulturform: 'kopf',
          boxPlatzId: platzId('A1'),
          zieltopfIds: toepfe('2.1.4', '2.1.5', '2.1.6'),
        },
      ],
    });
    expect(saatWuerfelZeilen(t, vorgang(t, zwei))).toEqual([
      'Salat Lollo Rossa · A1 · 1.1 bis 1.4',
      'Salat Eichblatt · A1 · 2.1 bis 2.4',
    ]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Anzuchtbox erfassen mit Raster (R6.1 ergänzt; Domäne zu WP-AK5)

const JETZT_ERFASSEN = new Date('2026-12-10T08:00:00Z');
const BEREICH = (n: number) => uid('2e', n);
const folge = () => {
  let n = 0;
  return () => uid('41', ++n);
};

/** Regal R ohne A4 */
function ohneA4(): Teile {
  const t = regalTeile(JETZT_ERFASSEN);
  t['platz'] = (t['platz'] ?? []).filter((p) => p['kennung'] !== 'A4');
  t['anzuchtort'] = (t['anzuchtort'] ?? []).filter((a) => a['platz_id'] !== platzId('A4'));
  t['etikett'] = (t['etikett'] ?? []).filter((e) => e['code'] !== 'R-A4');
  return t;
}

const box = (e: Record<string, unknown> = {}): ErfassenEingabe =>
  ({
    rolle: 'anzuchtort',
    anlageId: ANLAGE_R,
    bereichId: BEREICH(4),
    kennung: 'A4',
    typ: 'box_dunkel',
    position: 'hinten',
    platzzahl: 25,
    ...e,
  }) as ErfassenEingabe;

describe('R6.1 Anzuchtbox erfassen mit Reihen und Plätzen je Reihe', () => {
  it('R6.1 Vorschlag 5 × 5 = 25', () => {
    expect(erfassenVorschlag(ohneA4(), ANLAGE_R, { rolle: 'anzuchtort' })).toMatchObject({
      kennung: 'A4',
      reihen: 5,
      plaetzeJeReihe: 5,
      platzzahl: 25,
    });
  });

  it('R6.1 erfassenVorgang mit 6 Reihen × 4 Plätzen schreibt reihen 6, plaetze_je_reihe 4, platzzahl 24', () => {
    const t = ohneA4();
    const e = box({ reihen: 6, plaetzeJeReihe: 4, platzzahl: 24 });
    expect(erfassenPruefen(t, e)).toEqual([]);
    const [a] = neue(erfassenVorgang(t, e, folge(), JETZT_ERFASSEN), 'anzuchtort');
    expect(a).toMatchObject({ reihen: 6, plaetze_je_reihe: 4, platzzahl: 24 });
  });

  it('R6.1 ohne Rasterfelder bleibt es bei 25 und 5 × 5', () => {
    const t = ohneA4();
    const e = box();
    expect(erfassenPruefen(t, e)).toEqual([]);
    const [a] = neue(erfassenVorgang(t, e, folge(), JETZT_ERFASSEN), 'anzuchtort');
    expect(a).toMatchObject({ reihen: 5, plaetze_je_reihe: 5, platzzahl: 25 });
  });

  it('R6.1 erfassenPruefen lehnt 0, 21 und 20 × 6 ab', () => {
    const t = ohneA4();
    const gruende = (e: ErfassenEingabe) => erfassenPruefen(t, e).map((f) => f.grund);
    expect(gruende(box({ reihen: 0, plaetzeJeReihe: 5 }))).toContain('Reihen 1 bis 20');
    expect(gruende(box({ reihen: 21, plaetzeJeReihe: 4 }))).toContain('Reihen 1 bis 20');
    expect(gruende(box({ reihen: 5, plaetzeJeReihe: 0 }))).toContain('Plätze je Reihe 1 bis 20');
    expect(gruende(box({ reihen: 4, plaetzeJeReihe: 21 }))).toContain('Plätze je Reihe 1 bis 20');
    expect(gruende(box({ reihen: 20, plaetzeJeReihe: 6 }))).toContain('Höchstens 100 Würfel je Box');
    expect(gruende(box({ reihen: 20, plaetzeJeReihe: 5, platzzahl: 100 }))).toEqual([]);
  });
});
