// Direktsaat je Loch im Atlas (Issue #327, Plan 327 AK-Tabelle AT-AK3, Punkt 2, A2, A3; Konzept v1.15 5.8 E46, R6.1,
// R6.4, R8.2, R12.1; 06_tests.md TZ8). Injizierte Uhr: Saat Basilikum am Sa 2.1.2027 09:00 Zürich, Petersilie am
// Sa 9.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Teile aus tests/unit/atlas-fixture.ts (Regal R mit Boxen und
// Anlage AT ohne Box); nach jedem Vorgang rechnet tests/fixtures/sichten.ts (umsetzVorgangAnwenden) die Sichten
// v_pflanzung_zustand, v_netztopf_platz und v_reservierung_aktiv wie die Datenbank nach. Keine Personendaten.
//
// Vertrag (Plan 327 Punkt 2 und «Vertrag für neue Namen»):
// - jeLoch(teile, platzId): Gefäss ohne feste Dosis in einer Anlage mit direktsaat_je_loch, jede Betriebsart.
// - saatEingabePruefen()/saatVorgang() mit der heutigen Eingabe der Direktsaat (zielPlatzId, je Satz zieltopfIds,
//   ohne boxPlatzId): für ein Ziel je Loch pflanzvorgang, je Satz satz mit direktsaat_platz_id = Ziel und
//   anzuchtort_platz_id null, je Schwamm pflanzung ohne wuerfel_nr und je Pflanzung ein ereignis verschieben mit
//   pflanzung_id, netztopf_id und daten {von_platz_id: null, von_loch_nr: null, nach_platz_id, nach_loch_nr},
//   gilt_ab = gilt_ab des Satzes; keine Zeile reservierung.
// - zieltoepfe(): ein belegtes Loch ist «belegt» und nicht wählbar.
import { describe, expect, it } from 'vitest';
import { jeLoch } from '../../src/domain/anlage/teile.ts';
import { alleAufgaben, einstellungenAus } from '../../src/domain/aufgaben.ts';
import { ereignisDatenPruefen } from '../../src/domain/datenpfad/ereignisdaten.ts';
import { vorgangPruefen, type Schritt, type Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  saatEingabePruefen,
  saatVorgang,
  zielgefaesse,
  zieltoepfe,
  type SaatEingabe,
  type SatzEingabe,
} from '../../src/domain/pflanzung/saeen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { ANLAGE_R, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { umsetzVorgangAnwenden } from '../fixtures/sichten.ts';
import {
  ANLAGE_AT,
  atlasSaatTeile,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
  topfAt,
} from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Sa 2.1.2027 09:00 Zürich: Saat Basilikum */
const SAAT_1 = new Date('2027-01-02T08:00:00Z');
/** Sa 9.1.2027 09:00 Zürich: sieben Tage später Petersilie */
const SAAT_2 = new Date('2027-01-09T08:00:00Z');

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Neu => s.art === 'neu' && s.tabelle === tabelle).map((s) => s.felder);

function ids(praefix: string): () => string {
  let n = 0;
  return () => uid(praefix, ++n);
}

const basilikum = (loch: number): SatzEingabe => ({
  sorteId: SORTE_GENOVESER,
  kulturform: 'dauerkultur_blatt',
  zieltopfIds: [topfAt(loch)],
});
const petersilie = (loch: number): SatzEingabe => ({
  sorteId: SORTE_MOOSKRAUSE,
  kulturform: 'schnitt',
  zieltopfIds: [topfAt(loch)],
});

function eingabe(jetzt: Date, saatdatum: string, saetze: SatzEingabe[]): SaatEingabe {
  return {
    anlageId: ANLAGE_AT,
    einstieg: 'gefaess',
    begonnenAm: new Date(jetzt.getTime() - 90_000),
    saatdatum,
    zielPlatzId: PLATZ_AT,
    saetze,
  };
}

/** Vorgang wie schreiben() übernehmen: client_zeit und erfasst_am = jetzt, dann die Sichten nachrechnen */
function anwenden(t: Teile, v: Vorgang, jetzt: Date): Teile {
  const iso = jetzt.toISOString();
  const mitZeit: Vorgang = v.map((s) =>
    s.art === 'neu' ? { ...s, felder: { client_zeit: iso, erfasst_am: iso, ...s.felder } } : s,
  );
  const n = umsetzVorgangAnwenden(t, mitZeit, jetzt);
  // Bündelteil der Pflanzungs-Ereignisse für die Aufgaben (Plan 27)
  n['ereignis_pflanzung'] = (n['ereignis'] ?? []).filter((e) => e['pflanzung_id']).map((e) => ({ ...e }));
  return n;
}

/** Basilikum am 2.1. in Loch 3, dann Petersilie am 9.1. in Loch 4; liefert beide Vorgänge und den Stand danach */
function zweiSaaten() {
  const t0 = atlasSaatTeile(SAAT_1);
  const e1 = eingabe(SAAT_1, '2027-01-02', [basilikum(3)]);
  const v1 = saatVorgang(t0, e1, ids('7a'), SAAT_1, Z);
  const t1 = anwenden(t0, v1, SAAT_1);
  const e2 = eingabe(SAAT_2, '2027-01-09', [petersilie(4)]);
  const v2 = saatVorgang(t1, e2, ids('7b'), SAAT_2, Z);
  const t2 = anwenden(t1, v2, SAAT_2);
  return { t0, e1, v1, t1, e2, v2, t2 };
}

describe('AT-AK3 Direktsaat je Loch (Konzept 5.8 E46)', () => {
  it('AT-AK3 jeLoch(): Atlas-Gefäss ja, Regal-Gefäss und Kratky-Direktsaat in R nein', () => {
    const t = atlasSaatTeile(SAAT_1);
    expect(jeLoch(t, PLATZ_AT)).toBe(true);
    expect(jeLoch(t, platzId('2.1'))).toBe(false);
    expect(jeLoch(t, platzId('3.1'))).toBe(false);
    expect(jeLoch(t, platzId('A1'))).toBe(false);
    // ohne Merkmal an der Anlage (false oder leer) keine Direktsaat je Loch
    expect(jeLoch(atlasSaatTeile(SAAT_1, { direktsaatJeLoch: false }), PLATZ_AT)).toBe(false);
    expect(jeLoch(atlasSaatTeile(SAAT_1, { direktsaatJeLoch: null }), PLATZ_AT)).toBe(false);
    // Säen bietet AT-1.1 als Direktsaat an
    expect(zielgefaesse(t, ANLAGE_AT)).toMatchObject([
      { platzId: PLATZ_AT, kennung: '1.1', code: 'AT-1.1', direktsaat: true, reihen: [6, 5, 6] },
    ]);
  });

  it('AT-AK3 Basilikum in Loch 3, sieben Tage später Petersilie in Loch 4: zwei Sätze mit Platz 1.1 ab Saat', () => {
    const { t0, e1, v1, t1, e2, v2, t2 } = zweiSaaten();
    expect(saatEingabePruefen(t0, e1, SAAT_1, Z)).toEqual([]);
    expect(v1.length).toBeGreaterThan(0);
    expect(saatEingabePruefen(t1, e2, SAAT_2, Z)).toEqual([]);
    expect(v2.length).toBeGreaterThan(0);

    const saetze = (t2['satz'] ?? []).filter((s) => s['direktsaat_platz_id'] === PLATZ_AT);
    expect(saetze.map((s) => [s['sorte_id'], s['saatdatum']])).toEqual([
      [SORTE_GENOVESER, '2027-01-02'],
      [SORTE_MOOSKRAUSE, '2027-01-09'],
    ]);
    for (const s of saetze) expect(s['anzuchtort_platz_id'] ?? null).toBeNull();

    // je Satz eine Pflanzung (m = Zieltöpfe, R12.1), Platz im Gefäss ab Saat (v_pflanzung_zustand)
    const ort = (satzId: unknown) =>
      (t2['v_pflanzung_zustand'] ?? [])
        .filter((z) => z['satz_id'] === satzId)
        .map((z) => [z['platz_id'], Number(z['loch_nr']), z['netztopf_id'], z['status']]);
    expect(ort(saetze[0]?.['id'])).toEqual([[PLATZ_AT, 3, topfAt(3), 'aktiv']]);
    expect(ort(saetze[1]?.['id'])).toEqual([[PLATZ_AT, 4, topfAt(4), 'aktiv']]);
    // Basilikum steht nach der zweiten Saat unverändert in Loch 3
    expect(ort(saetze[0]?.['id'])).toEqual(
      (t1['v_pflanzung_zustand'] ?? [])
        .filter((z) => z['satz_id'] === saetze[0]?.['id'])
        .map((z) => [z['platz_id'], Number(z['loch_nr']), z['netztopf_id'], z['status']]),
    );
  });

  it('AT-AK3 ohne Würfelplatz, ohne Reservierung, mit Ortsereignis je Pflanzung', () => {
    const { v1, v2 } = zweiSaaten();
    for (const [v, loch, sorte] of [
      [v1, 3, SORTE_GENOVESER],
      [v2, 4, SORTE_MOOSKRAUSE],
    ] as const) {
      expect(vorgangPruefen(v)).toEqual([]);
      expect(neue(v, 'reservierung')).toEqual([]);
      const [satz] = neue(v, 'satz');
      expect(satz).toMatchObject({ sorte_id: sorte, direktsaat_platz_id: PLATZ_AT, anzahl_schwaemme: 1 });
      expect(satz?.['anzuchtort_platz_id'] ?? null).toBeNull();
      const pflanzungen = neue(v, 'pflanzung');
      expect(pflanzungen).toHaveLength(1);
      for (const p of pflanzungen) expect(p['wuerfel_nr'] ?? null).toBeNull();
      const orte = neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben');
      expect(orte).toHaveLength(pflanzungen.length);
      expect(orte[0]).toMatchObject({
        pflanzung_id: pflanzungen[0]?.['id'],
        netztopf_id: topfAt(loch),
        daten: { von_platz_id: null, von_loch_nr: null, nach_platz_id: PLATZ_AT, nach_loch_nr: loch },
        gilt_ab: satz?.['gilt_ab'],
      });
      expect(ereignisDatenPruefen('verschieben', orte[0]?.['daten'] as Record<string, unknown>)).toEqual([]);
      // Reihenfolge der Fremdschlüssel: pflanzung vor ihrem Ortsereignis
      const index = (id: unknown) => v.findIndex((s) => s.art === 'neu' && s.felder['id'] === id);
      expect(index(pflanzungen[0]?.['id'])).toBeLessThan(index(orte[0]?.['id']));
    }
  });

  it('AT-AK3 keine Aufgabe Umsetzen', () => {
    const { t2 } = zweiSaaten();
    for (const tag of ['2027-01-09', '2027-01-30', '2027-02-27']) {
      const stichtag = new Date(`${tag}T08:00:00Z`);
      const liste = alleAufgaben(t2, einstellungenAus(t2), stichtag, Z).filter(
        (a) => a.anlageId === ANLAGE_AT,
      );
      expect(
        liste.filter((a) => a.typ === 'umsetzen' || a.typ === 'reservierung_pruefen'),
        tag,
      ).toEqual([]);
    }
    // Keimung prüfen gibt es je Satz (R6.5), am Ort AT-1.1
    const keim = alleAufgaben(t2, einstellungenAus(t2), SAAT_2, Z).filter((a) => a.typ === 'keimung_pruefen');
    expect(keim.filter((a) => a.ort?.code === 'AT-1.1')).toHaveLength(2);
  });

  it('AT-AK3 belegtes Loch 3 ist nicht wählbar', () => {
    const { t1 } = zweiSaaten();
    const loecher = zieltoepfe(t1, PLATZ_AT, new Map(), '2027-01-09', true);
    expect(loecher).toHaveLength(17);
    expect(loecher.find((l) => l.lochNr === 3)?.zustand).toBe('belegt');
    expect(loecher.filter((l) => l.zustand === 'frei').map((l) => l.lochNr)).toEqual([
      1,
      2,
      ...Array.from({ length: 14 }, (_, i) => i + 4),
    ]);
    // auch ohne Umsetzdatum (Kratky-Form der Abfrage) belegt
    expect(zieltoepfe(t1, PLATZ_AT, new Map()).find((l) => l.lochNr === 3)?.zustand).toBe('belegt');
    // Säen in Loch 3 wird abgelehnt und schreibt nichts
    const e = eingabe(SAAT_2, '2027-01-09', [petersilie(3)]);
    expect(saatEingabePruefen(t1, e, SAAT_2, Z)).toEqual([{ feld: 'ziel', grund: 'Topf 1.1.3 ist belegt' }]);
    expect(saatVorgang(t1, e, ids('7c'), SAAT_2, Z)).toEqual([]);
  });
});

describe('AT-AK3 Grenzfälle (Plan 327 Testliste)', () => {
  it('AT-AK3 zwei Sätze im selben Vorgang mit verschiedenen Löchern: zwei Sätze, je ein Ortsereignis', () => {
    const t = atlasSaatTeile(SAAT_1);
    const e = eingabe(SAAT_1, '2027-01-02', [basilikum(1), petersilie(17)]);
    expect(saatEingabePruefen(t, e, SAAT_1, Z)).toEqual([]);
    const v = saatVorgang(t, e, ids('7d'), SAAT_1, Z);
    expect(neue(v, 'pflanzvorgang')).toMatchObject([{ anzahl_pflanzungen: 2, einstieg: 'gefaess' }]);
    expect(neue(v, 'satz').map((s) => s['direktsaat_platz_id'])).toEqual([PLATZ_AT, PLATZ_AT]);
    const orte = neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben');
    expect(
      orte.map((x) => [x['netztopf_id'], (x['daten'] as Record<string, unknown>)['nach_loch_nr']]),
    ).toEqual([
      [topfAt(1), 1],
      [topfAt(17), 17],
    ]);
    expect(neue(v, 'reservierung')).toEqual([]);
  });

  it('AT-AK3 doppelt gewähltes Loch wird abgelehnt', () => {
    const t = atlasSaatTeile(SAAT_1);
    const e = eingabe(SAAT_1, '2027-01-02', [basilikum(5), petersilie(5)]);
    expect(saatEingabePruefen(t, e, SAAT_1, Z)).toEqual([
      { feld: 'ziel', grund: 'Derselbe Zieltopf ist zweimal gewählt' },
    ]);
    expect(saatVorgang(t, e, ids('7e'), SAAT_1, Z)).toEqual([]);
  });

  it('AT-AK3 TZ8 Rückdatierung: Saat am 7.1. erfasst am 9.1. gilt ab 7.1. 12:00 Zürich, auch das Ortsereignis', () => {
    const t = atlasSaatTeile(SAAT_2);
    const e = eingabe(SAAT_2, '2027-01-07', [basilikum(6)]);
    expect(saatEingabePruefen(t, e, SAAT_2, Z)).toEqual([]);
    const v = saatVorgang(t, e, ids('7f'), SAAT_2, Z);
    expect(neue(v, 'pflanzvorgang')[0]?.['einstieg']).toBe('nacherfassung');
    const [satz] = neue(v, 'satz');
    // 12:00 MEZ = 11:00 UTC
    expect(satz?.['gilt_ab']).toBe('2027-01-07T11:00:00.000Z');
    const orte = neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben');
    expect(orte.map((x) => x['gilt_ab'])).toEqual(['2027-01-07T11:00:00.000Z']);
  });

  it('AT-AK3 Regression: Kratky-Direktsaat in R reserviert wie bisher und schreibt kein Ortsereignis', () => {
    const t = atlasSaatTeile(SAAT_1);
    const e: SaatEingabe = {
      anlageId: ANLAGE_R,
      einstieg: 'gefaess',
      begonnenAm: SAAT_1,
      saatdatum: '2027-01-02',
      zielPlatzId: platzId('3.1'),
      saetze: [
        { sorteId: SORTE_GENOVESER, kulturform: 'dauerkultur_blatt', zieltopfIds: [netztopfId('3.1.1')] },
      ],
    };
    const v = saatVorgang(t, e, ids('7g'), SAAT_1, Z);
    expect(neue(v, 'satz')[0]).toMatchObject({ direktsaat_platz_id: platzId('3.1') });
    expect(neue(v, 'reservierung')).toHaveLength(1);
    expect(neue(v, 'ereignis').filter((x) => x['typ'] === 'verschieben')).toEqual([]);
  });
});
