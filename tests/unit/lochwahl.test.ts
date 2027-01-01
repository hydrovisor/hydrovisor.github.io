// Löcher in Gefässen und im Atlas wählen und säen (Issue #390, Plan 390 Testliste Unit, Entscheid 0058 Punkt 8;
// LS-AK1 bis LS-AK3; R6.1, R8.2, R12.1). Fälle aus tests/fixtures/lochwahl.ts: AT-1.1 mit Genoveser in Loch 1 und 7,
// Regal R mit Kratky 3.1 (Rucola in 3.1.1), DWC 2.3 (Lollo Rossa in Loch 1 bis 3, Loch 6 reserviert) und Station 4.4.
// Injizierte Uhr LOCH_JETZT (Sa 9.1.2027 09:00 Zürich), Zeitzone Europe/Zurich, nur für gefaessAnsicht(),
// gefaessKopf(), zieltoepfe() und saatVorgang(); die Funktionen in lochwahl.ts sind ohne Uhr (G1).
//
// Vertrag (Plan 390 «Signaturen und Datenfluss»; vom Testentwickler festgelegt, wo der Plan offen ist):
//   src/domain/anlage/lochwahl.ts (neu) wird je Test dynamisch geladen, damit die Fixture-Tests ohne das Modul laufen:
//   direktsaatAmPlatz, lochTipp, deckelWahl, lochLeiste.
//   - lochTipp() gibt { gewaehlt, markiert? } zurück; ein leeres markiert fehlt oder ist undefined.
//   - deckelWahl(): je Loch des Deckels ein Eintrag in Lochfolge; zustandName gewählt «<lochName> , gewählt» ohne
//     Leerzeichen vor dem Komma («1.1.3 · frei, gewählt»), übrige gleich lochName(); gedrueckt nur gewählt und markiert.
//   - lochLeiste(): Topf im Text «Loch 4 · Topf 2.3.4 · frei», «Loch 6 · Topf 2.3.6 · reserviert», abwesend «Loch 1 ·
//     Topf 2.1.1 auf 4.2.1», ohne Topf «Loch 2 · kein Topf», belegt «Loch 1 · Topf 1.1.1»; Zeile ohne Direktsaat
//     «Keine Direktsaat in 2.3»; verschiebenTopf als Topf-Code der Route verschieben («AT-1.1.3», «R-2.3.4»);
//     phase je Pflanzung gleich gefaessKopf().legende[].text («Keimung · Tag 4»). Ohne gültige Auswahl { art: 'leer' }.
//   gueltigeLoecher() in src/domain/pflanzung/saeen.ts (neu) über den Modul-Namensraum, damit ein fehlender Export den
//   Test mit klarer Meldung scheitern lässt: Hinweis mit dem Code des Ziels, «Loch 1 in AT-1.1 ist inzwischen belegt
//   und nicht mehr gewählt», bei zwei Löchern «Löcher 1, 7 in AT-1.1 sind inzwischen belegt und nicht mehr gewählt».
import { describe, expect, it } from 'vitest';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { gefaessKopf } from '../../src/domain/anlage/gefaesskopf.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { keimungOffen } from '../../src/domain/pflanzung/keimung.ts';
import * as saeenModul from '../../src/domain/pflanzung/saeen.ts';
import { saatVorgang, zielgefaesse, type SaatEingabe } from '../../src/domain/pflanzung/saeen.ts';
import { deckelBelegung, lochName, type DeckelLoch } from '../../src/domain/pflanzung/topf.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import {
  atlasMitLoechern,
  LOCH_HEUTE,
  LOCH_JETZT,
  PFLANZUNG_23,
  PFLANZUNG_AT,
  PFLANZUNG_AT_BEENDET,
  PFLANZUNG_AT_ZWEI,
  PFLANZUNG_R,
  regalMitLoechern,
  SATZ_AT,
  SATZ_R,
} from '../fixtures/lochwahl.ts';
import { ANLAGE_R, gefaessId, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { SATZ_IN_23, SORTE } from '../fixtures/saeen.ts';
import { ANLAGE_AT, atlasSatz, PLATZ_AT, SORTE_GENOVESER, topfAt } from './atlas-fixture.ts';

const Z = ZEITZONE;

/** das neue Modul; fehlt es, scheitert nur der Test, der es braucht */
const wahlModul = () => import('../../src/domain/anlage/lochwahl.ts');

type GueltigeLoecher = (
  teile: Teile,
  zielPlatzId: string,
  loecher: readonly number[],
  saatdatum: string,
) => { toepfe: string[]; hinweise: string[] };

/** gueltigeLoecher() aus saeen.ts (Plan 390); fehlt der Export, scheitert der Test mit dieser Meldung */
const gueltigeLoecher: GueltigeLoecher = (...args) => {
  const f = (saeenModul as unknown as Record<string, unknown>)['gueltigeLoecher'];
  if (typeof f !== 'function') throw new Error('gueltigeLoecher() fehlt in src/domain/pflanzung/saeen.ts');
  return (f as GueltigeLoecher)(...args);
};

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Neu => s.art === 'neu' && s.tabelle === tabelle).map((s) => s.felder);

function neueIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `5d000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  };
}

/** Loch n des Deckels am Platz */
function loch(t: Teile, platz: string, n: number): DeckelLoch {
  const l = deckelBelegung(t, platz).find((x) => x.lochNr === n);
  if (!l) throw new Error(`Loch ${String(n)} fehlt`);
  return l;
}

/** Eingabe von lochLeiste() für einen Code */
function leisteEingabe(t: Teile, code: string) {
  const a = gefaessAnsicht(t, code, LOCH_JETZT, Z);
  if (!a) throw new Error(`${code} fehlt`);
  return { a, kopf: gefaessKopf(t, a, LOCH_JETZT, Z), teile: t };
}

function eingabeAt(toepfe: string[]): SaatEingabe {
  return {
    anlageId: ANLAGE_AT,
    einstieg: 'gefaess',
    begonnenAm: new Date(LOCH_JETZT.getTime() - 90_000),
    saatdatum: LOCH_HEUTE,
    zielPlatzId: PLATZ_AT,
    saetze: [{ sorteId: SORTE_GENOVESER, kulturform: 'dauerkultur_blatt', zieltopfIds: toepfe }],
  };
}

function eingabe31(toepfe: string[]): SaatEingabe {
  return {
    anlageId: ANLAGE_R,
    einstieg: 'gefaess',
    begonnenAm: new Date(LOCH_JETZT.getTime() - 90_000),
    saatdatum: LOCH_HEUTE,
    zielPlatzId: platzId('3.1'),
    saetze: [{ sorteId: SORTE.lollo, kulturform: 'kopf', zieltopfIds: toepfe }],
  };
}

/** Topf 2.1.1 mit einem Sämling auf der Station 4.2 Loch 1 (Zieltopf «→ 2.1»); Heimloch 2.1 Loch 1 ist abwesend */
function zieltopfAufStation(t: Teile): string {
  const id = uid('28', 7201);
  for (const n of t['v_netztopf_platz'] ?? [])
    if (n['netztopf_id'] === netztopfId('2.1.1'))
      Object.assign(n, { platz_id: platzId('4.2'), loch_nr: 1, ausser_heim: true });
  (t['pflanzung'] ??= []).push({
    id,
    client_id: id,
    satz_id: SATZ_IN_23,
    gilt_ab: '2027-01-01T09:00:00.000Z',
  });
  (t['v_pflanzung_zustand'] ??= []).push({
    pflanzung_id: id,
    satz_id: SATZ_IN_23,
    phase: 'wachstum',
    phase_seit: '2027-01-01T09:00:00.000Z',
    status: 'aktiv',
    netztopf_id: netztopfId('2.1.1'),
    platz_id: platzId('4.2'),
    loch_nr: 1,
  });
  return id;
}

// ---------------------------------------------------------------------------------------------------------------
// Fixture

describe('Fixture (Plan 390 A12, A13)', () => {
  it('LS-AK3 Fixture: Keimprüfung der Genoveser offen; AT-1.1 Loch 1 und 7 belegt, 3 und 9 frei; 2.3 Loch 1 bis 3 belegt, 4 und 5 frei, 6 reserviert; 3.1.1 belegt; Station 4.4 Loch 1 mit Umsetzen', () => {
    const t = atlasMitLoechern();
    expect(keimungOffen(t, SATZ_AT, LOCH_JETZT, Z)).toBe(true);
    const at = deckelBelegung(t, PLATZ_AT);
    expect(at).toHaveLength(17);
    expect(at.filter((l) => l.zustand === 'belegt').map((l) => l.lochNr)).toEqual([1, 7]);
    expect(at.find((l) => l.lochNr === 1)).toMatchObject({
      pflanzungId: PFLANZUNG_AT.loch1,
      satzId: SATZ_AT,
    });
    expect(lochName(loch(t, PLATZ_AT, 3))).toBe('1.1.3 · frei');

    const r = regalMitLoechern();
    expect(deckelBelegung(r, platzId('2.3')).map((l) => l.zustand)).toEqual([
      'belegt',
      'belegt',
      'belegt',
      'frei',
      'frei',
      'reserviert',
    ]);
    expect(deckelBelegung(r, platzId('3.1')).map((l) => l.zustand)).toEqual([
      'belegt',
      ...Array<string>(7).fill('frei'),
    ]);
    expect(loch(r, platzId('3.1'), 1).pflanzungId).toBe(PFLANZUNG_R.rucola31);
    expect(loch(r, platzId('4.4'), 1)).toMatchObject({
      zustand: 'belegt',
      pflanzungId: PFLANZUNG_R.station44,
    });
    expect(loch(r, platzId('4.4'), 1).kennung).toBeUndefined();
    const station = gefaessAnsicht(r, 'R-4.4', LOCH_JETZT, Z);
    expect(station?.pflanzen).toEqual([
      expect.objectContaining({ satzId: SATZ_R.station44, umsetzen: true }),
    ]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// LS-AK1 Atlas: Löcher wählen und säen

describe('LS-AK1 Löcher wählen im Atlas', () => {
  it('LS-AK1 direktsaatAmPlatz: AT-1.1 wahr; R-3.1 (Kratky belüftet) wahr; R-2.3 (DWC) falsch; Station R-4.4 falsch; entfernter Kratky falsch; ruhender Kratky wahr (gleich wie zielgefaesse)', async () => {
    const { direktsaatAmPlatz } = await wahlModul();
    const t = atlasMitLoechern();
    for (const s of t['v_gefaess_status'] ?? []) {
      if (s['gefaess_id'] === gefaessId('3.2')) s['status'] = 'entfernt';
      if (s['gefaess_id'] === gefaessId('3.3')) s['status'] = 'ruht';
    }
    expect(direktsaatAmPlatz(t, PLATZ_AT)).toBe(true);
    expect(direktsaatAmPlatz(t, platzId('3.1'))).toBe(true);
    expect(direktsaatAmPlatz(t, platzId('2.3'))).toBe(false);
    expect(direktsaatAmPlatz(t, platzId('4.4'))).toBe(false);
    expect(direktsaatAmPlatz(t, platzId('3.2'))).toBe(false);
    expect(direktsaatAmPlatz(t, platzId('3.3'))).toBe(true);
    expect(direktsaatAmPlatz(t, platzId('A1'))).toBe(false);
    // eine Quelle: gleich wie zielgefaesse() für jeden Platz beider Anlagen
    const ziele = [...zielgefaesse(t, ANLAGE_R), ...zielgefaesse(t, ANLAGE_AT)];
    for (const p of t['platz'] ?? []) {
      const id = String(p['id']);
      expect(direktsaatAmPlatz(t, id), String(p['kennung'])).toBe(
        ziele.some((z) => z.platzId === id && z.direktsaat),
      );
    }
  });

  it('LS-AK1 lochTipp bei Direktsaat: frei + 3 → [3]; [3] + 9 → [3, 9]; [3, 9] + 3 → [9]; Tipp auf belegtes Loch leert gewaehlt und markiert; Eingabe eingefroren', async () => {
    const { lochTipp } = await wahlModul();
    const t = atlasMitLoechern();
    const l = (n: number) => loch(t, PLATZ_AT, n);
    const eins = lochTipp({ gewaehlt: [] }, l(3), true);
    expect(eins.gewaehlt).toEqual([3]);
    expect(eins.markiert).toBeUndefined();
    expect(lochTipp({ gewaehlt: [3] }, l(9), true).gewaehlt).toEqual([3, 9]);
    // aufsteigend, ohne Doppel
    expect(lochTipp({ gewaehlt: [9] }, l(3), true).gewaehlt).toEqual([3, 9]);
    expect(lochTipp({ gewaehlt: [3, 9] }, l(3), true).gewaehlt).toEqual([9]);
    expect(lochTipp({ gewaehlt: [9] }, l(9), true).gewaehlt).toEqual([]);

    // belegtes Loch: markiert, die Wahl ist leer (Plan 390 A2: immer nur eine Art Auswahl)
    const fest = Object.freeze({ gewaehlt: Object.freeze([3, 9]) });
    const markiert = lochTipp(fest, l(1), true);
    expect(markiert).toMatchObject({ gewaehlt: [], markiert: 1 });
    expect(fest).toEqual({ gewaehlt: [3, 9] });
    // zweiter Tipp hebt die Markierung auf
    const weg = lochTipp({ gewaehlt: [], markiert: 1 }, l(1), true);
    expect(weg.gewaehlt).toEqual([]);
    expect(weg.markiert).toBeUndefined();
    // Tipp auf ein anderes belegtes Loch ersetzt die Markierung
    expect(lochTipp({ gewaehlt: [], markiert: 1 }, l(7), true)).toMatchObject({ gewaehlt: [], markiert: 7 });
    // freies Loch nach einer Markierung: gewählt, Markierung weg
    const frei = lochTipp({ gewaehlt: [], markiert: 1 }, l(3), true);
    expect(frei.gewaehlt).toEqual([3]);
    expect(frei.markiert).toBeUndefined();
  });

  it('LS-AK1 lochLeiste: zwei gewählte → «2 Löcher säen» mit nummern [3, 9]; eines → «1 Loch säen» mit verschiebenTopf; gewähltes, inzwischen belegtes Loch fällt weg', async () => {
    const { lochLeiste } = await wahlModul();
    const t = atlasMitLoechern();
    const e = leisteEingabe(t, 'AT-1.1');
    const leiste = (gewaehlt: number[]) => lochLeiste({ ...e, auswahl: { gewaehlt }, direktsaat: true });
    expect(leiste([3, 9])).toEqual({ art: 'saeen', nummern: [3, 9], text: '2 Löcher säen' });
    expect(leiste([3])).toEqual({
      art: 'saeen',
      nummern: [3],
      text: '1 Loch säen',
      verschiebenTopf: 'AT-1.1.3',
    });
    expect(leiste([])).toEqual({ art: 'leer' });
    // inzwischen belegt (Loch 1) oder ausserhalb des Lochbilds (18): fällt weg, die Leiste zählt neu
    expect(leiste([1, 3])).toEqual({
      art: 'saeen',
      nummern: [3],
      text: '1 Loch säen',
      verschiebenTopf: 'AT-1.1.3',
    });
    expect(leiste([3, 9, 18])).toEqual({ art: 'saeen', nummern: [3, 9], text: '2 Löcher säen' });
    expect(leiste([1])).toEqual({ art: 'leer' });
  });

  it('LS-AK1 gueltigeLoecher AT-1.1: [3, 9] → Töpfe topfAt(3), topfAt(9) ohne Hinweis; [1, 3] → topfAt(3) mit Hinweis «Loch 1 in AT-1.1 ist inzwischen belegt und nicht mehr gewählt»; [0, 18, 3] → topfAt(3) ohne Hinweis', () => {
    const t = atlasMitLoechern();
    expect(gueltigeLoecher(t, PLATZ_AT, [3, 9], LOCH_HEUTE)).toEqual({
      toepfe: [topfAt(3), topfAt(9)],
      hinweise: [],
    });
    // in Lochfolge, auch bei unsortierter Eingabe
    expect(gueltigeLoecher(t, PLATZ_AT, [9, 3], LOCH_HEUTE).toepfe).toEqual([topfAt(3), topfAt(9)]);
    expect(gueltigeLoecher(t, PLATZ_AT, [1, 3], LOCH_HEUTE)).toEqual({
      toepfe: [topfAt(3)],
      hinweise: ['Loch 1 in AT-1.1 ist inzwischen belegt und nicht mehr gewählt'],
    });
    expect(gueltigeLoecher(t, PLATZ_AT, [1, 7, 9], LOCH_HEUTE)).toEqual({
      toepfe: [topfAt(9)],
      hinweise: ['Löcher 1, 7 in AT-1.1 sind inzwischen belegt und nicht mehr gewählt'],
    });
    // ausserhalb des Lochbilds: still weg
    expect(gueltigeLoecher(t, PLATZ_AT, [0, 18, 3], LOCH_HEUTE)).toEqual({
      toepfe: [topfAt(3)],
      hinweise: [],
    });
    // nur belegte: nichts übrig, Säen wie ?ziel= ohne Löcher
    expect(gueltigeLoecher(t, PLATZ_AT, [1, 7], LOCH_HEUTE).toepfe).toEqual([]);
  });

  it('LS-AK1 saatVorgang mit den Töpfen aus gueltigeLoecher schreibt im Atlas je Pflanzung verschieben mit nach_loch_nr 3 und 9 und keine Reservierung', () => {
    const t = atlasMitLoechern();
    const { toepfe } = gueltigeLoecher(t, PLATZ_AT, [3, 9], LOCH_HEUTE);
    const e = eingabeAt(toepfe);
    expect(saeenModul.saatEingabePruefen(t, e, LOCH_JETZT, Z)).toEqual([]);
    const v = saatVorgang(t, e, neueIds(), LOCH_JETZT, Z);
    const [satz] = neue(v, 'satz');
    expect(satz).toMatchObject({ direktsaat_platz_id: PLATZ_AT, anzahl_schwaemme: 2 });
    expect(satz?.['anzuchtort_platz_id'] ?? null).toBeNull();
    const pflanzungen = neue(v, 'pflanzung');
    expect(pflanzungen).toHaveLength(2);
    const orte = neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben');
    expect(orte.map((x) => x['netztopf_id'])).toEqual([topfAt(3), topfAt(9)]);
    expect(orte.map((x) => (x['daten'] as Record<string, unknown>)['nach_loch_nr'])).toEqual([3, 9]);
    expect(orte.map((x) => x['pflanzung_id'])).toEqual(pflanzungen.map((p) => p['id']));
    expect(neue(v, 'reservierung')).toEqual([]);
    // Gegenprobe: derselbe Vorgang wie mit den im Malmodus gewählten Töpfen
    expect(v).toEqual(saatVorgang(t, eingabeAt([topfAt(3), topfAt(9)]), neueIds(), LOCH_JETZT, Z));
  });

  it('LS-AK1 TO2 dieselbe Eingabe mit Löchern aus der Adresse ergibt zweimal denselben Vorgang', () => {
    const t = atlasMitLoechern();
    const e = eingabeAt(gueltigeLoecher(t, PLATZ_AT, [3, 9], LOCH_HEUTE).toepfe);
    const a = saatVorgang(t, e, neueIds(), LOCH_JETZT, Z);
    expect(a.length).toBeGreaterThan(0);
    expect(saatVorgang(t, structuredClone(e), neueIds(), LOCH_JETZT, Z)).toEqual(a);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// LS-AK2 Regal: Kratky mit Direktsaat, DWC ohne

describe('LS-AK2 Löcher im Regal', () => {
  it('LS-AK2 lochTipp ohne Direktsaat (2.3): freies Loch wird markiert, nie gewählt; lochLeiste art «loch» mit Zeile «Keine Direktsaat in 2.3» und verschiebenTopf «R-2.3.n»', async () => {
    const { lochTipp, lochLeiste } = await wahlModul();
    const r = regalMitLoechern();
    const l = (n: number) => loch(r, platzId('2.3'), n);
    const vier = lochTipp({ gewaehlt: [] }, l(4), false);
    expect(vier).toMatchObject({ gewaehlt: [], markiert: 4 });
    // ein zweites freies Loch ersetzt die Markierung (nie zwei)
    expect(lochTipp(vier, l(5), false)).toMatchObject({ gewaehlt: [], markiert: 5 });
    const zu = lochTipp(vier, l(4), false);
    expect(zu.gewaehlt).toEqual([]);
    expect(zu.markiert).toBeUndefined();

    const e = leisteEingabe(r, 'R-2.3');
    const leiste = lochLeiste({ ...e, auswahl: { gewaehlt: [], markiert: 4 }, direktsaat: false });
    expect(leiste).toEqual({
      art: 'loch',
      nr: 4,
      titel: 'Loch 4 · Topf 2.3.4 · frei',
      zeile: 'Keine Direktsaat in 2.3',
      verschiebenTopf: 'R-2.3.4',
    });
    // eine Wahl ohne Direktsaat bietet nie Säen an
    expect(lochLeiste({ ...e, auswahl: { gewaehlt: [4, 5] }, direktsaat: false }).art).not.toBe('saeen');

    // Kratky 3.1: freie Löcher sind wählbar
    const k = (n: number) => loch(r, platzId('3.1'), n);
    expect(lochTipp({ gewaehlt: [2] }, k(3), true).gewaehlt).toEqual([2, 3]);
    expect(
      lochLeiste({ ...leisteEingabe(r, 'R-3.1'), auswahl: { gewaehlt: [2, 3] }, direktsaat: true }),
    ).toEqual({ art: 'saeen', nummern: [2, 3], text: '2 Löcher säen' });
  });

  it('LS-AK2 gueltigeLoecher 2.3 (DWC) ergibt keine Töpfe; 3.1 (Kratky) ergibt die freien Töpfe; saatVorgang 3.1 schreibt reservierung mit umsetzen_geplant_am = Saattag', () => {
    const r = regalMitLoechern();
    expect(gueltigeLoecher(r, platzId('2.3'), [4, 5], LOCH_HEUTE)).toEqual({ toepfe: [], hinweise: [] });
    expect(gueltigeLoecher(r, platzId('2.3'), [1, 6], LOCH_HEUTE)).toEqual({ toepfe: [], hinweise: [] });
    expect(gueltigeLoecher(r, platzId('3.1'), [2, 3], LOCH_HEUTE)).toEqual({
      toepfe: [netztopfId('3.1.2'), netztopfId('3.1.3')],
      hinweise: [],
    });
    const mitBelegt = gueltigeLoecher(r, platzId('3.1'), [1, 2], LOCH_HEUTE);
    expect(mitBelegt.toepfe).toEqual([netztopfId('3.1.2')]);
    expect(mitBelegt.hinweise).toEqual(['Loch 1 in R-3.1 ist inzwischen belegt und nicht mehr gewählt']);
    // Station: keine Direktsaat
    expect(gueltigeLoecher(r, platzId('4.4'), [2], LOCH_HEUTE)).toEqual({ toepfe: [], hinweise: [] });

    const { toepfe } = gueltigeLoecher(r, platzId('3.1'), [2, 3], LOCH_HEUTE);
    const e = eingabe31(toepfe);
    expect(saeenModul.saatEingabePruefen(r, e, LOCH_JETZT, Z)).toEqual([]);
    const v = saatVorgang(r, e, neueIds(), LOCH_JETZT, Z);
    const [satz] = neue(v, 'satz');
    expect(satz).toMatchObject({ direktsaat_platz_id: platzId('3.1'), anzahl_schwaemme: 2 });
    expect(satz?.['anzuchtort_platz_id'] ?? null).toBeNull();
    const res = neue(v, 'reservierung');
    expect(res.map((x) => x['netztopf_id'])).toEqual([netztopfId('3.1.2'), netztopfId('3.1.3')]);
    for (const x of res) expect(x).toMatchObject({ umsetzen_geplant_am: LOCH_HEUTE });
    expect(neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben')).toEqual([]);
    for (const p of neue(v, 'pflanzung')) expect(p['wuerfel_nr'] ?? null).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// LS-AK3 belegte Löcher zeigen ihre Handlungen

describe('LS-AK3 belegtes Loch', () => {
  it('LS-AK3 lochLeiste belegt: Titel «Loch 1 · Topf 1.1.1», Pflanze mit Sorte und «… · Tag n», keimung wahr nur bei offener Prüfung, umsetzen nur auf der Station, verschiebenTopf nur mit Kennung und ohne Ziel auf der Station; zwei Pflanzungen im Topf ergeben zwei Einträge', async () => {
    const { lochLeiste } = await wahlModul();
    const t = atlasMitLoechern();
    const markiert = (teile: Teile, code: string, nr: number, direktsaat: boolean) =>
      lochLeiste({ ...leisteEingabe(teile, code), auswahl: { gewaehlt: [], markiert: nr }, direktsaat });

    expect(markiert(t, 'AT-1.1', 1, true)).toEqual({
      art: 'belegt',
      nr: 1,
      titel: 'Loch 1 · Topf 1.1.1',
      pflanzungen: [
        expect.objectContaining({
          pflanzungId: PFLANZUNG_AT.loch1,
          satzId: SATZ_AT,
          sorte: 'Basilikum Genoveser',
          phase: 'Keimung · Tag 4',
          keimung: true,
          umsetzen: false,
          verschiebenTopf: 'AT-1.1.1',
        }),
      ],
    });
    // Loch 7 zeigt seine eigene Pflanzung
    const sieben = markiert(t, 'AT-1.1', 7, true);
    expect(sieben).toMatchObject({ art: 'belegt', nr: 7, titel: 'Loch 7 · Topf 1.1.7' });
    expect(sieben.art === 'belegt' ? sieben.pflanzungen.map((p) => p.pflanzungId) : []).toEqual([
      PFLANZUNG_AT.loch7,
    ]);
    // eine Wahl daneben ändert nichts am markierten Loch
    expect(
      lochLeiste({ ...leisteEingabe(t, 'AT-1.1'), auswahl: { gewaehlt: [3], markiert: 1 }, direktsaat: true })
        .art,
    ).toBe('belegt');

    // Regal 2.3: Wachstum, keine offene Prüfung, nicht auf der Station
    const r = regalMitLoechern();
    expect(markiert(r, 'R-2.3', 1, false)).toEqual({
      art: 'belegt',
      nr: 1,
      titel: 'Loch 1 · Topf 2.3.1',
      pflanzungen: [
        expect.objectContaining({
          pflanzungId: PFLANZUNG_23.loch1,
          satzId: SATZ_IN_23,
          sorte: 'Salat Lollo Rossa',
          phase: 'Wachstum · Tag 30',
          keimung: false,
          umsetzen: false,
          verschiebenTopf: 'R-2.3.1',
        }),
      ],
    });

    // Station 4.4: Umsetzen, ohne Topf kein Verschieben
    const station = markiert(r, 'R-4.4', 1, false);
    expect(station).toMatchObject({ art: 'belegt', nr: 1 });
    expect(station.art === 'belegt' ? station.titel : '').toMatch(/^Loch 1\b/);
    const sp = station.art === 'belegt' ? station.pflanzungen : [];
    expect(sp).toHaveLength(1);
    expect(sp[0]).toMatchObject({
      pflanzungId: PFLANZUNG_R.station44,
      satzId: SATZ_R.station44,
      sorte: 'Salat Lollo Rossa',
      phase: 'Anzucht · Tag 28',
      keimung: false,
      umsetzen: true,
    });
    expect(sp[0]?.verschiebenTopf).toBeUndefined();

    // Zieltopf «→ 2.1» auf der Station 4.2: kein Verschieben
    const mitZiel = regalMitLoechern();
    const z = zieltopfAufStation(mitZiel);
    expect(loch(mitZiel, platzId('4.2'), 1)).toMatchObject({ kennung: '2.1.1', ziel: '→ 2.1' });
    const aufStation = markiert(mitZiel, 'R-4.2', 1, false);
    const zp = aufStation.art === 'belegt' ? aufStation.pflanzungen : [];
    expect(zp.map((p) => p.pflanzungId)).toEqual([z]);
    expect(zp[0]?.umsetzen).toBe(true);
    expect(zp[0]?.verschiebenTopf).toBeUndefined();

    // zwei aktive Pflanzungen im Topf (A6)
    const zwei = atlasMitLoechern({ zweiImLoch: true });
    const l2 = markiert(zwei, 'AT-1.1', 1, true);
    expect(l2).toMatchObject({ art: 'belegt', nr: 1, titel: 'Loch 1 · Topf 1.1.1' });
    const ids = l2.art === 'belegt' ? l2.pflanzungen.map((p) => p.pflanzungId) : [];
    expect(ids).toHaveLength(2);
    expect(ids).toEqual(expect.arrayContaining([PFLANZUNG_AT.loch1, PFLANZUNG_AT_ZWEI]));
  });

  it('LS-AK3 lochLeiste reserviert: Titel mit «reserviert», reserviertFuer mit Sorte und Pflanzung, verschiebenTopf; abwesend ohne Handlungen; ohne Topf «kein Topf»', async () => {
    const { lochLeiste } = await wahlModul();
    const r = regalMitLoechern();
    const markiert = (teile: Teile, code: string, nr: number, direktsaat: boolean) =>
      lochLeiste({ ...leisteEingabe(teile, code), auswahl: { gewaehlt: [], markiert: nr }, direktsaat });

    expect(markiert(r, 'R-2.3', 6, false)).toMatchObject({
      art: 'loch',
      nr: 6,
      titel: 'Loch 6 · Topf 2.3.6 · reserviert',
      verschiebenTopf: 'R-2.3.6',
      reserviertFuer: { pflanzungId: PFLANZUNG_R.station44, sorte: 'Salat Lollo Rossa' },
    });

    // Loch ohne Topf (Station 4.4 Loch 2)
    const ohne = markiert(r, 'R-4.4', 2, false);
    expect(ohne).toMatchObject({ art: 'loch', nr: 2, titel: 'Loch 2 · kein Topf' });
    expect(ohne.art === 'loch' ? (ohne.verschiebenTopf ?? null) : 'falsche Art').toBeNull();
    expect(ohne.art === 'loch' ? (ohne.reserviertFuer ?? null) : 'falsche Art').toBeNull();

    // abwesender Heimtopf (2.1 Loch 1, Topf 2.1.1 steht auf 4.2.1)
    const mitZiel = regalMitLoechern();
    zieltopfAufStation(mitZiel);
    const weg = markiert(mitZiel, 'R-2.1', 1, false);
    expect(weg).toMatchObject({ art: 'loch', nr: 1, titel: 'Loch 1 · Topf 2.1.1 auf 4.2.1' });
    expect(weg.art === 'loch' ? (weg.verschiebenTopf ?? null) : 'falsche Art').toBeNull();
    expect(weg.art === 'loch' ? (weg.reserviertFuer ?? null) : 'falsche Art').toBeNull();
  });

  it('LS-AK3 lochTipp: reserviertes, abwesendes und topfloses Loch werden auch bei Direktsaat nur markiert', async () => {
    const { lochTipp } = await wahlModul();
    const r = regalMitLoechern();
    expect(lochTipp({ gewaehlt: [] }, loch(r, platzId('2.3'), 6), true)).toMatchObject({
      gewaehlt: [],
      markiert: 6,
    });
    expect(lochTipp({ gewaehlt: [2] }, loch(r, platzId('4.4'), 2), true)).toMatchObject({
      gewaehlt: [],
      markiert: 2,
    });
    const mitZiel = regalMitLoechern();
    zieltopfAufStation(mitZiel);
    expect(lochTipp({ gewaehlt: [] }, loch(mitZiel, platzId('2.1'), 1), true)).toMatchObject({
      gewaehlt: [],
      markiert: 1,
    });
  });

  it('LS-AK3 deckelWahl: gewählt «…, gewählt» mit gedrueckt; markiert mit art markiert und gedrueckt; übrige Namen gleich lochName()', async () => {
    const { deckelWahl } = await wahlModul();
    const t = atlasMitLoechern();
    const loecher = deckelBelegung(t, PLATZ_AT);
    const wahl = deckelWahl(loecher, { gewaehlt: [3, 9] });
    expect(wahl.map((w) => w.nr)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    const w = (liste: typeof wahl, nr: number) => liste.find((x) => x.nr === nr);
    expect(w(wahl, 3)).toMatchObject({ gedrueckt: true, zustandName: '1.1.3 · frei, gewählt' });
    expect(w(wahl, 9)).toMatchObject({ gedrueckt: true, zustandName: '1.1.9 · frei, gewählt' });
    expect(w(wahl, 5)?.gedrueckt ?? false).toBe(false);
    expect(w(wahl, 5)?.zustandName).toBe(lochName(loch(t, PLATZ_AT, 5)));
    expect(w(wahl, 1)?.gedrueckt ?? false).toBe(false);
    expect(w(wahl, 1)?.zustandName).toBe('1.1.1 · Basilikum Genoveser · belegt');

    const markiert = deckelWahl(loecher, { gewaehlt: [], markiert: 1 });
    expect(w(markiert, 1)).toMatchObject({ gedrueckt: true, art: 'markiert' });
    expect(w(markiert, 1)?.zustandName).toBe('1.1.1 · Basilikum Genoveser · belegt');
    expect(w(markiert, 3)?.gedrueckt ?? false).toBe(false);
    expect(markiert.filter((x) => x.gedrueckt === true)).toHaveLength(1);
    // ohne Auswahl nichts gedrückt, Namen wie bisher
    const ohne = deckelWahl(loecher, { gewaehlt: [] });
    for (const l of loecher) {
      expect(w(ohne, l.lochNr)?.gedrueckt ?? false).toBe(false);
      expect(w(ohne, l.lochNr)?.zustandName).toBe(lochName(l));
    }
  });

  it('LS-AK3 RF beendete Pflanze (keimt nicht) gibt das Loch frei: wählbar, gueltigeLoecher behält es', async () => {
    const { lochTipp, lochLeiste } = await wahlModul();
    const t = atlasMitLoechern({ beendet: true });
    expect(
      (t['v_pflanzung_zustand'] ?? []).find((z) => z['pflanzung_id'] === PFLANZUNG_AT_BEENDET)?.['status'],
    ).toBe('keimt_nicht');
    const l5 = loch(t, PLATZ_AT, 5);
    expect(l5.zustand).toBe('frei');
    expect(lochTipp({ gewaehlt: [] }, l5, true).gewaehlt).toEqual([5]);
    expect(gueltigeLoecher(t, PLATZ_AT, [5], LOCH_HEUTE)).toEqual({ toepfe: [topfAt(5)], hinweise: [] });
    expect(
      lochLeiste({ ...leisteEingabe(t, 'AT-1.1'), auswahl: { gewaehlt: [5] }, direktsaat: true }),
    ).toMatchObject({ art: 'saeen', nummern: [5], text: '1 Loch säen' });
  });

  it('LS-AK3 RF voller Deckel: kein freies Loch, jeder Tipp markiert, keine Säen-Leiste, gueltigeLoecher ohne Töpfe', async () => {
    const { lochTipp, lochLeiste } = await wahlModul();
    const t = atlasMitLoechern();
    atlasSatz(t, {
      nr: 4,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-06',
      loecher: [2, 3, 4, 5, 6, 8, 9],
      phase: 'keimung',
    });
    atlasSatz(t, {
      nr: 5,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-06',
      loecher: [10, 11, 12, 13, 14, 15, 16, 17],
      phase: 'keimung',
    });
    const loecher = deckelBelegung(t, PLATZ_AT);
    expect(loecher.every((l) => l.zustand === 'belegt')).toBe(true);
    for (const l of loecher) {
      const r = lochTipp({ gewaehlt: [] }, l, true);
      expect(r.gewaehlt, `Loch ${String(l.lochNr)}`).toEqual([]);
      expect(r.markiert).toBe(l.lochNr);
    }
    const e = leisteEingabe(t, 'AT-1.1');
    expect(lochLeiste({ ...e, auswahl: { gewaehlt: [3, 9] }, direktsaat: true })).toEqual({ art: 'leer' });
    expect(gueltigeLoecher(t, PLATZ_AT, [3, 9], LOCH_HEUTE).toepfe).toEqual([]);
  });
});
