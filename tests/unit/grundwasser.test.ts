// Grundwasser fest (Issue #369, Plan 369 Testliste «Unit tests/unit/grundwasser.test.ts»; GR-AK6, Unit-Zusatz zu
// GR-AK8; Konzept R4.1, R5.1, R5.2, 8.1 Regel 7; Entscheid 0051 Punkt 3 und «Umsetzung»). Injizierte Uhr
// Di 12.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Keine Personendaten.
//
// Vertrag (Plan 369 «Signaturen und Datenflüsse»):
//   src/domain/abhakliste/rechnung.ts
//     grundwasserEc(teile, platzId): { wert (Hundertstel); quelle: 'eigene' | 'andere_anlage' | 'annahme';
//       gemessenAm? }. Eigene Zeile von v_ec_wasser mit Herkunft messung geht vor; sonst die jüngste Messung
//       (gemessen_am) einer anderen Anlage derselben Datenart; sonst der Startwert der eigenen Zeile; ohne Zeile 0.50.
//     rechnungEingaben() nimmt diesen Wert (Fehler mit v_ec_wasser[0] behoben, Issue Punkt 6).
//   src/domain/aufgaben-regeln.ts  grundwasserMessen(): Aufgabe grundwasser_messen, fällig 90 Kalendertage (Zürich)
//     nach der jüngsten W-Messung einer echten Anlage (A10, A11), Bezug Anlage, Schlüssel
//     grundwasser_messen|<anlage>|<tag>, «Morgen» ja, «Überspringen» nein; aufgabeZiel() → Maske messen an <Kürzel>-W.
//
// Fixture GR-AK6: Regal R (echt) und Atlas AT (echt) aus tests/unit/atlas-fixture.ts; v_ec_wasser je Test gesetzt,
// die Zeile von AT immer zuerst (deckt den Fehler mit [0] auf). Fixture GR-AK8: tests/unit/aufgaben-fixture.ts.
import { describe, expect, it } from 'vitest';
import { grundwasserEc, rechnungEingaben } from '../../src/domain/abhakliste/rechnung.ts';
import { einstellungenAus, faelligeAufgaben, type Aufgabe } from '../../src/domain/aufgaben.ts';
import { aufgabeZiel } from '../../src/domain/aufgaben-folge.ts';
import { nachfuellBlatt } from '../../src/domain/rundgang/nachfuellen.ts';
import { AUFGABEN_NAME, AUFGABEN_SYMBOL } from '../../src/domain/symbole.ts';
import { ANLAGE_R, platzId, uid, type Teile } from '../fixtures/regal.ts';
// ANLAGE_R ist die Anlage R der Regal-Fixture (GR-AK6); die Aufgaben-Fixture hat eigene IDs (af.ANLAGE)
import * as af from './aufgaben-fixture.ts';
import {
  ANLAGE_AT,
  AT_A,
  atlasAufgabenDazu,
  atlasSaatTeile,
  atlasSollwerte,
  PLATZ_AT,
} from './atlas-fixture.ts';

const ZONE = 'Europe/Zurich';
/** Di 12.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-12T08:00:00.000Z');
const P23 = platzId('2.3');
const ANLAGE_X = uid('2a', 9);

type Zeile = Record<string, unknown>;
const messungW = (anlage: string, ec: number, gemessenAm: string): Zeile => ({
  anlage_id: anlage,
  ec,
  gemessen_am: gemessenAm,
  herkunft: 'messung',
});
const annahme = (anlage: string, ec = 0.5): Zeile => ({
  anlage_id: anlage,
  ec,
  gemessen_am: null,
  herkunft: 'annahme',
});

function teile(wasser: Zeile[]): Teile {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  t['v_ec_wasser'] = wasser;
  return t;
}

/** Messung heute 08:00 Zürich an einem Platz (für nachfuellBlatt) */
function messungHeute(t: Teile, platz: string, n: number): void {
  const id = uid('5d', n);
  (t['messung'] ??= []).push({
    id,
    client_id: id,
    platz_id: platz,
    messart: 'aufgabe',
    ph: 6.0,
    ec: 1.0,
    temperatur: 20,
    ansatz_id: null,
    gilt_ab: '2027-01-12T07:00:00.000Z',
    storniert_am: null,
  });
}

const ecWasserAm = (t: Teile, platz: string) => rechnungEingaben(t, platz, JETZT, ZONE).eingabe.ecWasser;

describe('GR-AK6 Wasserwert der richtigen Anlage', () => {
  it('GR-AK6 zwei Anlagen mit eigenem Wasserwert: Neuansatz und Nachfüllen je Anlage', () => {
    const t = teile([
      messungW(ANLAGE_AT, 0.6, '2027-01-02T08:00:00Z'),
      messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z'),
    ]);
    expect(ecWasserAm(t, P23)).toBe(40);
    expect(ecWasserAm(t, PLATZ_AT)).toBe(60);
    expect(grundwasserEc(t, P23)).toMatchObject({ wert: 40, quelle: 'eigene' });
    expect(grundwasserEc(t, PLATZ_AT)).toMatchObject({ wert: 60, quelle: 'eigene' });
    expect(rechnungEingaben(t, P23, JETZT, ZONE).ecWasserQuelle).toBe('w');
    // Nachfüllen am Gefäss rechnet mit demselben Wert
    messungHeute(t, P23, 1);
    messungHeute(t, PLATZ_AT, 2);
    expect(nachfuellBlatt(t, P23, 2, JETZT, ZONE).ecWasser).toBe(40);
    expect(nachfuellBlatt(t, PLATZ_AT, 2, JETZT, ZONE).ecWasser).toBe(60);
    // Reihenfolge der Zeilen egal
    const umgekehrt = teile([
      messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z'),
      messungW(ANLAGE_AT, 0.6, '2027-01-02T08:00:00Z'),
    ]);
    expect(ecWasserAm(umgekehrt, PLATZ_AT)).toBe(60);
    expect(ecWasserAm(umgekehrt, P23)).toBe(40);
  });

  it('GR-AK6 ohne eigenen Wert gilt die letzte Wassermessung der anderen Anlage', () => {
    const t = teile([annahme(ANLAGE_AT), messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z')]);
    expect(ecWasserAm(t, PLATZ_AT)).toBe(40);
    expect(grundwasserEc(t, PLATZ_AT)).toEqual({
      wert: 40,
      quelle: 'andere_anlage',
      gemessenAm: '2027-01-03T08:00:00Z',
    });
    // A9: nach aussen als «w»
    expect(rechnungEingaben(t, PLATZ_AT, JETZT, ZONE).ecWasserQuelle).toBe('w');
    messungHeute(t, PLATZ_AT, 3);
    expect(nachfuellBlatt(t, PLATZ_AT, 2, JETZT, ZONE).ecWasser).toBe(40);

    // ohne jede Messung: Startwert der eigenen Zeile
    const ohne = teile([annahme(ANLAGE_AT, 0.55), annahme(ANLAGE_R, 0.45)]);
    expect(grundwasserEc(ohne, PLATZ_AT)).toMatchObject({ wert: 55, quelle: 'annahme' });
    expect(ecWasserAm(ohne, PLATZ_AT)).toBe(55);
    expect(ecWasserAm(ohne, P23)).toBe(45);
    // ohne Zeile für AT: 0.50 (R4.1)
    const ohneZeile = teile([annahme(ANLAGE_R, 0.45)]);
    expect(grundwasserEc(ohneZeile, PLATZ_AT)).toMatchObject({ wert: 50, quelle: 'annahme' });
    expect(ecWasserAm(ohneZeile, PLATZ_AT)).toBe(50);
  });

  it('GR-AK6 Demo-Anlage zählt für echt nicht', () => {
    const mitDemo = (wasser: Zeile[]) => {
      const t = teile(wasser);
      (t['anlage'] ??= []).push({
        id: ANLAGE_X,
        client_id: ANLAGE_X,
        kuerzel: 'X',
        name: 'Demo-Regal',
        datenart: 'demo',
        aktiv: true,
        ec_wasser_annahme: 0.5,
        storniert_am: null,
      });
      return t;
    };
    const t = mitDemo([
      annahme(ANLAGE_AT),
      messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z'),
      messungW(ANLAGE_X, 0.3, '2027-01-10T08:00:00Z'),
    ]);
    expect(ecWasserAm(t, PLATZ_AT)).toBe(40);
    expect(grundwasserEc(t, PLATZ_AT)).toMatchObject({ wert: 40, quelle: 'andere_anlage' });
    // nur die Demo-Anlage hat eine Messung: Startwert
    const nurDemo = mitDemo([
      annahme(ANLAGE_AT),
      annahme(ANLAGE_R),
      messungW(ANLAGE_X, 0.3, '2027-01-10T08:00:00Z'),
    ]);
    expect(grundwasserEc(nurDemo, PLATZ_AT)).toMatchObject({ wert: 50, quelle: 'annahme' });

    // eine zweite echte Messung, jünger: gewinnt (jüngstes gemessen_am, nicht die erste Zeile)
    const zweiEchte = teile([
      annahme(ANLAGE_AT),
      messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z'),
      messungW(uid('2a', 8), 0.35, '2027-01-05T08:00:00Z'),
    ]);
    (zweiEchte['anlage'] ??= []).push({
      id: uid('2a', 8),
      kuerzel: 'E',
      name: 'Zweite',
      datenart: 'echt',
      aktiv: true,
      storniert_am: null,
    });
    expect(grundwasserEc(zweiEchte, PLATZ_AT)).toMatchObject({ wert: 35, quelle: 'andere_anlage' });
    const zweiEchteAlt = teile([
      annahme(ANLAGE_AT),
      messungW(uid('2a', 8), 0.35, '2027-01-01T08:00:00Z'),
      messungW(ANLAGE_R, 0.4, '2027-01-03T08:00:00Z'),
    ]);
    (zweiEchteAlt['anlage'] ??= []).push({
      id: uid('2a', 8),
      kuerzel: 'E',
      name: 'Zweite',
      datenart: 'echt',
      aktiv: true,
      storniert_am: null,
    });
    expect(grundwasserEc(zweiEchteAlt, PLATZ_AT)).toMatchObject({ wert: 40, quelle: 'andere_anlage' });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// GR-AK8 Erinnerung «Grundwasser messen» (Unit-Zusatz; Fixture tests/unit/aufgaben-fixture.ts)
// ---------------------------------------------------------------------------------------------------------------

const faellig = (t: af.Teile, jetzt = af.JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, af.ZONE);
const grundwasser = (l: readonly Aufgabe[]) => l.filter((a) => (a.typ as string) === 'grundwasser_messen');

function aufgabenTeile(wasser: Zeile[]): af.Teile {
  const t = af.leer();
  af.messstelleDazu(t, 'R-W');
  af.kalibrierungDazu(t, af.zh('2027-01-11'));
  af.fertig(t);
  t['v_ec_wasser'] = wasser;
  return t;
}

describe('GR-AK8 Regel grundwasserMessen (R5.2, A10, A11)', () => {
  it('GR-AK8 Regel grundwasserMessen: fällig 90 Tage nach der letzten Wassermessung, Grenzen 89, 90, 91 Tage', () => {
    // 13.10.2026 09:00 Zürich (MESZ): 91 Tage vor dem 12.1. → fällig seit 11.1.
    const t91 = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-13T07:00:00.000Z')]);
    const [a91, ...rest91] = grundwasser(faellig(t91));
    expect(rest91).toEqual([]);
    expect(a91).toMatchObject({
      schluessel: `grundwasser_messen|${af.ANLAGE.R}|2027-01-11`,
      typ: 'grundwasser_messen',
      bezug: af.ANLAGE.R,
      bezugArt: 'anlage',
      faelligAm: '2027-01-11',
      tageUeberfaellig: 1,
      anlageId: af.ANLAGE.R,
      datenart: 'echt',
      titel: 'Grundwasser messen',
      gewicht: 'routine',
      ueberspringen: false,
    });
    expect(a91?.morgen.erlaubt).toBe(true);
    expect(JSON.stringify(a91)).toContain('zuletzt am 13.10.');

    // 14.10.: genau 90 Tage → heute fällig
    const t90 = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-14T07:00:00.000Z')]);
    expect(grundwasser(faellig(t90)).map((a) => a.schluessel)).toEqual([
      `grundwasser_messen|${af.ANLAGE.R}|2027-01-12`,
    ]);
    expect(grundwasser(faellig(t90))[0]?.tageUeberfaellig).toBe(0);

    // 15.10.: 89 Tage → heute nicht
    const t89 = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-15T07:00:00.000Z')]);
    expect(grundwasser(faellig(t89))).toEqual([]);
    // am Folgetag schon
    expect(grundwasser(faellig(t89, af.jetztAm('2027-01-13'))).map((a) => a.faelligAm)).toEqual([
      '2027-01-13',
    ]);
  });

  it('GR-AK8 TZ Regel grundwasserMessen: Kalendertag der Messung in Zürich', () => {
    // 13.10. 22:30 UTC = 14.10. 00:30 Zürich → fällig 12.1.
    const nachMitternacht = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-13T22:30:00.000Z')]);
    expect(grundwasser(faellig(nachMitternacht)).map((a) => a.faelligAm)).toEqual(['2027-01-12']);
    // 13.10. 21:59 UTC = 13.10. 23:59 Zürich → fällig 11.1.
    const vorMitternacht = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-13T21:59:00.000Z')]);
    expect(grundwasser(faellig(vorMitternacht)).map((a) => a.faelligAm)).toEqual(['2027-01-11']);
    // Uhr kurz nach Mitternacht Zürich (12.1. 00:01): 14.10. + 90 = 12.1. ist schon fällig
    const t90 = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-14T07:00:00.000Z')]);
    expect(grundwasser(faellig(t90, new Date('2027-01-11T23:01:00.000Z'))).length).toBe(1);
    // 11.1. 23:59 Zürich: noch nicht
    expect(grundwasser(faellig(t90, new Date('2027-01-11T22:59:00.000Z')))).toEqual([]);
  });

  it('GR-AK8 Regel grundwasserMessen: ohne echte W-Messung keine Aufgabe (A10, 8.1 Regel 7)', () => {
    // nur Startwerte
    expect(grundwasser(faellig(aufgabenTeile([annahme(af.ANLAGE.R), annahme(af.ANLAGE.X)])))).toEqual([]);
    // nur die Demo-Anlage hat eine alte Messung
    expect(
      grundwasser(
        faellig(
          aufgabenTeile([annahme(af.ANLAGE.R), messungW(af.ANLAGE.X, 0.45, '2026-09-01T07:00:00.000Z')]),
        ),
      ),
    ).toEqual([]);
    // ohne Teil v_ec_wasser (älteres Bündel): keine Aufgabe, kein Fehler
    const ohneTeil = aufgabenTeile([]);
    delete ohneTeil['v_ec_wasser'];
    expect(grundwasser(faellig(ohneTeil))).toEqual([]);
  });

  it('GR-AK8 Regel grundwasserMessen: die jüngste Messung aller echten Anlagen zählt, Bezug ihre Anlage', () => {
    // R alt (13.10.), AT jung (20.10.) → fällig 18.1., heute nichts
    const t = af.leer();
    atlasAufgabenDazu(t);
    af.messstelleDazu(t, 'R-W');
    af.kalibrierungDazu(t, af.zh('2027-01-11'));
    af.fertig(t);
    t['v_ec_wasser'] = [
      messungW(af.ANLAGE.R, 0.45, '2026-10-13T07:00:00.000Z'),
      messungW(AT_A.anlage, 0.5, '2026-10-20T07:00:00.000Z'),
    ];
    expect(grundwasser(faellig(t))).toEqual([]);
    expect(grundwasser(faellig(t, af.jetztAm('2027-01-18'))).map((a) => a.schluessel)).toEqual([
      `grundwasser_messen|${AT_A.anlage}|2027-01-18`,
    ]);
    // AT alt (1.10.), R jünger (14.10.) → Bezug R, heute fällig
    t['v_ec_wasser'] = [
      messungW(AT_A.anlage, 0.5, '2026-10-01T07:00:00.000Z'),
      messungW(af.ANLAGE.R, 0.45, '2026-10-14T07:00:00.000Z'),
    ];
    expect(grundwasser(faellig(t)).map((a) => a.schluessel)).toEqual([
      `grundwasser_messen|${af.ANLAGE.R}|2027-01-12`,
    ]);
  });

  it('GR-AK8 Regel grundwasserMessen: Ziel Maske Messen an der Messstelle R-W, Name und Symbol wie Messen (A8)', () => {
    const t = aufgabenTeile([messungW(af.ANLAGE.R, 0.45, '2026-10-14T07:00:00.000Z')]);
    const a = grundwasser(faellig(t))[0] as Aufgabe;
    expect(aufgabeZiel(a)).toEqual({ name: 'messen', code: 'R-W' });
    expect((AUFGABEN_NAME as Record<string, string>)['grundwasser_messen']).toBe('Grundwasser messen');
    expect((AUFGABEN_SYMBOL as Record<string, string>)['grundwasser_messen']).toBe(AUFGABEN_SYMBOL.messen);
  });
});
