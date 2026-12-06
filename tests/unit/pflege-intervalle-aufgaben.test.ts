// Pflege-Intervalle: Aufgaben rechnen nach dem Anwenden mit den neuen Werten am Gefäss (Issue #326, Plan 326 Testliste
// Unit; PI-AK7; R5.1, R5.2; Zeitregel: Fälligkeit als Kalendertag Zürich, keine eigene TZ-Nummer in 06_tests.md). Die Aufgaben-Rechnung bleibt unverändert;
// geprüft wird das Zusammenspiel von anwendenVorgang() (src/domain/anlage/intervalle.ts) mit alleAufgaben() und
// faelligeAufgaben(). Fixture tests/unit/aufgaben-fixture.ts (Uhr Di 12.1.2027 09:00 Zürich, zh()), Zeitzone
// Europe/Zurich. Keine Personendaten.
//
// Ablauf: DWC-Gefäss R-1.1 in Betrieb, Intervalle 2 / 2 / 14, letzter Neuansatz 1.1.2027, letzte Messung 10.1.2027.
// Vorher: Messen und nachfüllen fällig 12.1., Lösung wechseln 15.1. Danach Anwenden mit 4 / 4 / 25 (Schritte auf die
// Teile angewandt: Storno setzt storniert_am, neue Zeile hängt an, Prüfstatus geht auf die neue Belegung über):
// Messen und nachfüllen 14.1., Lösung wechseln 26.1.
import { describe, expect, it } from 'vitest';
import { alleAufgaben, einstellungenAus, faelligeAufgaben, type Aufgabe } from '../../src/domain/aufgaben.ts';
import { anwendenVorgang } from '../../src/domain/anlage/intervalle.ts';
import type { Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  ANLAGE,
  JETZT,
  ZONE,
  ansatzDazu,
  fertig,
  gefaessDazu,
  jetztAm,
  leer,
  messungDazu,
  platzId,
  uid,
  von,
  zh,
  type Teile,
} from './aufgaben-fixture.ts';

const NEU = { messenD: 4, nachfuellenD: 4, wechselnD: 25 };

const alle = (t: Teile, jetzt = JETZT) => alleAufgaben(t, einstellungenAus(t), jetzt, ZONE);
const faellig = (t: Teile, jetzt = JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, ZONE);
const tageVon = (l: readonly Aufgabe[], typ: string) => von(l, typ, platzId('R-1.1')).map((a) => a.faelligAm);

/** deterministische Client-UUIDs */
const folge = () => {
  let n = 0;
  return () => uid('5b', `id${++n}`);
};

function stand(): Teile {
  const t = leer();
  gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc' });
  ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-01') });
  messungDazu(t, 'R-1.1', { gilt: zh('2027-01-10', '18:00') });
  return fertig(t);
}

/**
 * Vorgang auf die Teile anwenden wie die Datenbank: Storno setzt storniert_am, neue Zeilen hängen an. Der Prüfstatus
 * (v_gefaess_status) geht von der stornierten auf die neue Belegung desselben Platzes über.
 */
function anwenden(t: Teile, v: Vorgang, jetzt: Date): Teile {
  const neu = structuredClone(t);
  const storniert = new Map<string, unknown>();
  for (const s of v) {
    if (s.art === 'storno') {
      for (const z of neu[s.tabelle] ?? [])
        if (z['client_id'] === s.clientId && (z['storniert_am'] ?? null) === null) {
          z['storniert_am'] = jetzt.toISOString();
          if (s.tabelle === 'gefaess') storniert.set(String(z['platz_id']), z['id']);
        }
    } else if (s.art === 'neu') {
      const zeile: Record<string, unknown> = { storniert_am: null, ...s.felder };
      (neu[s.tabelle] ??= []).push(zeile);
      if (s.tabelle === 'gefaess') {
        const altId = storniert.get(String(zeile['platz_id']));
        for (const st of neu['v_gefaess_status'] ?? [])
          if (st['gefaess_id'] === altId) st['gefaess_id'] = zeile['id'];
      }
    }
  }
  return fertig(neu);
}

describe('PI-AK7 Aufgaben nach dem Anwenden (R5.2, Rechnung unverändert)', () => {
  it('PI-AK7 vorher: Messen und nachfüllen 12.1., Lösung wechseln 15.1.', () => {
    const l = alle(stand());
    expect(tageVon(l, 'messen_nachfuellen')).toEqual(['2027-01-12']);
    expect(tageVon(l, 'loesung_wechseln')).toEqual(['2027-01-15']);
  });

  it('PI-AK7 nach Anwenden Messen 2 → 4: Messen und nachfüllen mit letzter Messung 10.1. fällig am 14.1. statt 12.1.', () => {
    const t = stand();
    const v = anwendenVorgang(t, ANLAGE.R, 'dwc', NEU, { ueberschreiben: false }, folge(), JETZT);
    expect(v.filter((s) => s.tabelle === 'gefaess').map((s) => s.art)).toEqual(['storno', 'neu']);
    const nachher = anwenden(t, v, JETZT);
    expect(tageVon(alle(nachher), 'messen_nachfuellen')).toEqual(['2027-01-14']);
    expect(von(faellig(nachher), 'messen_nachfuellen')).toEqual([]);
    expect(tageVon(faellig(nachher, jetztAm('2027-01-14')), 'messen_nachfuellen')).toEqual(['2027-01-14']);
  });

  it('PI-AK7 Lösung wechseln 14 → 25 mit Neuansatz 1.1. fällig am 26.1.', () => {
    const t = stand();
    const nachher = anwenden(
      t,
      anwendenVorgang(t, ANLAGE.R, 'dwc', NEU, { ueberschreiben: false }, folge(), JETZT),
      JETZT,
    );
    expect(tageVon(alle(nachher), 'loesung_wechseln')).toEqual(['2027-01-26']);
    expect(tageVon(alle(nachher, jetztAm('2027-01-14')), 'loesung_wechseln')).toEqual(['2027-01-26']);
    expect(von(faellig(nachher, jetztAm('2027-01-25', '23:30')), 'loesung_wechseln')).toEqual([]);
    expect(tageVon(faellig(nachher, jetztAm('2027-01-26', '00:30')), 'loesung_wechseln')).toEqual([
      '2027-01-26',
    ]);
  });

  it('PI-AK7 Fälligkeit als Kalendertag Zürich (Zeitregel wie R5.1): 13.1. 23:30 noch nicht fällig, 14.1. 00:30 fällig', () => {
    const t = stand();
    const nachher = anwenden(
      t,
      anwendenVorgang(t, ANLAGE.R, 'dwc', NEU, { ueberschreiben: false }, folge(), JETZT),
      JETZT,
    );
    // 13.1. 23:30 Zürich ist in UTC schon 22:30 desselben Tages, 14.1. 00:30 Zürich ist in UTC noch der 13.1.
    expect(von(faellig(nachher, jetztAm('2027-01-13', '23:30')), 'messen_nachfuellen')).toEqual([]);
    expect(tageVon(faellig(nachher, jetztAm('2027-01-14', '00:30')), 'messen_nachfuellen')).toEqual([
      '2027-01-14',
    ]);
  });
});
