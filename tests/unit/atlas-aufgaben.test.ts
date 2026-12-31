// Aufgaben im Atlas und Hauptanlage (Issue #327, Plan 327 AK-Tabelle AT-AK5, Testliste «AT-AK7 Hauptanlage R vor AT
// in anlagenAus()», Punkt 5, A7, A9; Konzept 5.1, R5.2, R6.5; 06_tests.md TZ5 «Saattag = Tag 0»). Fixture
// tests/unit/aufgaben-fixture.ts (Uhr Di 12.1.2027 09:00 Zürich, zh()) mit der Anlage AT aus
// tests/unit/atlas-fixture.ts (atlasAufgabenDazu, atlasSatzDazu). Zeitzone Europe/Zurich. Keine Personendaten.
//
// Die Aufgaben-Rechnung bleibt unverändert (Plan 327 Vorabklärung 1); mit zwei echten Anlagen wirkt nur die neue
// Reihenfolge aus anlagenAus() (Hauptanlage zuerst). «Messgerät kalibrieren» blieb bei R; seit Entscheid 0053
// (Plan 376) gibt es die Aufgabe nicht mehr, auch nicht bei AT.
// Vertrag: hauptanlage(teile) und anlagenAus() in src/domain/anlage/teile.ts, anlagenwahlZeigen(teile) in
// src/domain/anlage/gruppen.ts (Plan 327 «Vertrag für neue Namen»).
import { describe, expect, it } from 'vitest';
import { anlagenwahlZeigen, echteAnlagen } from '../../src/domain/anlage/gruppen.ts';
import { anlagenAus, hauptanlage } from '../../src/domain/anlage/teile.ts';
import { alleAufgaben, einstellungenAus, faelligeAufgaben, type Aufgabe } from '../../src/domain/aufgaben.ts';
import {
  ANLAGE,
  ansatzDazu,
  fertig,
  gefaessDazu,
  JETZT,
  kalibrierungDazu,
  leer,
  messungDazu,
  satzId,
  uid,
  zh,
  ZONE,
  type Teile,
} from './aufgaben-fixture.ts';
import { AT_A, AT_ERFASST, atlasAufgabenDazu, atlasSatzDazu } from './atlas-fixture.ts';

const alle = (t: Teile, jetzt = JETZT) => alleAufgaben(t, einstellungenAus(t), jetzt, ZONE);
const faellig = (t: Teile, jetzt = JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, ZONE);
const vonAt = (l: readonly Aufgabe[]) => l.filter((a) => a.anlageId === AT_A.anlage);

/** Aufgaben einer Anzuchtbox oder Station (R5.2): Würfel, Deckel, Umsetzen, Station, Reservierung */
const BOX_ODER_STATION = new Set([
  'wuerfel_feucht',
  'deckel_oeffnen',
  'umsetzen',
  'station_echte_blaetter',
  'reservierung_pruefen',
]);

/**
 * R (echt) mit R-1.1 DWC und Kalibrierung 1.1. (Altdaten ohne Aufgabe); X (demo); AT (echt) mit AT-1.1: Neuansatz 2.1., Messung 10.1.;
 * Satz 1 Lollo Rossa (Keimdauer 2/4/7) gesät 8.1. in Loch 3, Satz 2 Koriander (3/5/10) gesät 7.1. in Loch 4.
 */
function stand(): Teile {
  const t = leer();
  kalibrierungDazu(t, zh('2027-01-01'));
  gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc', luftpumpe: 'P1' });
  ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-02') });
  messungDazu(t, 'R-1.1', { gilt: zh('2027-01-10') });
  atlasAufgabenDazu(t);
  ansatzDazu(t, 'AT-1.1', { begonnen: zh('2027-01-02') });
  messungDazu(t, 'AT-1.1', { gilt: zh('2027-01-10') });
  atlasSatzDazu(t, { nr: 1, sorte: 'lollo', saat: '2027-01-08', loecher: [3] });
  atlasSatzDazu(t, { nr: 2, sorte: 'koriander', saat: '2027-01-07', loecher: [4] });
  return fertig(t);
}

describe('AT-AK5 Aufgaben für das Atlas-Gefäss (R5.2)', () => {
  it('AT-AK5 Atlas-Gefäss: Messen und nachfüllen, Lösung wechseln, Kurzprüfung, Keimung prüfen je Satz', () => {
    const l = vonAt(alle(stand()));
    const amGefaess = l.filter((a) => a.bezugArt === 'platz' && a.bezug === AT_A.platz).map((a) => a.typ);
    expect(amGefaess).toEqual(
      expect.arrayContaining(['messen_nachfuellen', 'loesung_wechseln', 'kurzpruefung']),
    );
    // Fälligkeiten wie in jedem DWC-Gefäss mit 2 / 2 / 14: Messung 10.1. → 12.1., Neuansatz 2.1. → 16.1.
    expect(l.find((a) => a.typ === 'messen_nachfuellen')?.faelligAm).toBe('2027-01-12');
    expect(l.find((a) => a.typ === 'loesung_wechseln')?.faelligAm).toBe('2027-01-16');
    // Keimung prüfen je Satz am Ort AT-1.1; TZ5: Saattag = Tag 0, erste Prüfung nach der typischen Keimdauer
    const keim = l.filter((a) => a.typ === 'keimung_pruefen');
    expect(keim.map((a) => [a.bezug, a.ort?.code, a.faelligAm]).sort()).toEqual(
      [
        [satzId(1), 'AT-1.1', '2027-01-12'],
        [satzId(2), 'AT-1.1', '2027-01-12'],
      ].sort(),
    );
    // heute fällig und in Heute sichtbar
    expect(vonAt(faellig(stand())).filter((a) => a.typ === 'keimung_pruefen')).toHaveLength(2);
  });

  it('AT-AK5 keine Aufgabe einer Anzuchtbox oder Station', () => {
    for (const tag of ['2027-01-12', '2027-01-20', '2027-02-10']) {
      const l = vonAt(alle(stand(), new Date(zh(tag))));
      expect(
        l.filter((a) => BOX_ODER_STATION.has(a.typ)).map((a) => a.schluessel),
        tag,
      ).toEqual([]);
      expect(
        l.filter((a) => a.ort?.rolle === 'anzuchtort'),
        tag,
      ).toEqual([]);
    }
  });

  it('AT-AK5 keine Aufgabe am Messgerät, weder bei R noch bei AT; R-1.1 bleibt bei R', () => {
    const l = alle(stand());
    expect(l.filter((a) => (a.typ as string) === 'kalibrieren' || a.bezugArt === 'messgeraet')).toEqual([]);
    const r11 = l.filter((a) => a.ort?.code === 'R-1.1');
    expect(r11.length).toBeGreaterThan(0);
    expect(r11.every((a) => a.anlageId === ANLAGE.R)).toBe(true);
  });

  it('AT-AK5 TZ5 leeres Atlas-Gefäss: erster Ansatz «Ansatz für Direktsaat» am Saattag', () => {
    const t = leer();
    atlasAufgabenDazu(t);
    atlasSatzDazu(t, { nr: 1, sorte: 'lollo', saat: '2027-01-12', loecher: [1] });
    const l = vonAt(alle(fertig(t)));
    const ansatz = l.filter((a) => a.typ === 'ansatz');
    expect(ansatz.map((a) => [a.bezug, a.faelligAm, a.titel])).toEqual([
      [AT_A.platz, '2027-01-12', 'Ansatz für Direktsaat'],
    ]);
    expect(l.filter((a) => a.typ === 'umsetzen')).toEqual([]);
  });

  it('AT-AK5 Reihenfolge: Aufgaben von R vor denen von AT', () => {
    const l = faellig(stand());
    const erste = l.findIndex((a) => a.anlageId === AT_A.anlage);
    const letzteR = l.map((a) => a.anlageId).lastIndexOf(ANLAGE.R);
    expect(erste).toBeGreaterThan(-1);
    expect(letzteR).toBeLessThan(erste);
  });
});

describe('AT-AK7 Hauptanlage und Anlagenauswahl (Konzept 5.1, Plan 327 A7, A9)', () => {
  it('AT-AK7 Hauptanlage R vor AT in anlagenAus()', () => {
    const t = stand();
    expect(anlagenAus(t).map((a) => a.kuerzel)).toEqual(['R', 'AT', 'X']);
    expect(echteAnlagen(t).map((a) => a.kuerzel)).toEqual(['R', 'AT']);
    expect(hauptanlage(t)?.id).toBe(ANLAGE.R);
  });

  it('AT-AK7 ohne R ist die älteste echte Anlage die Hauptanlage (erfasst_am, dann Kürzel)', () => {
    const t = leer();
    t['anlage'] = (t['anlage'] ?? []).filter((a) => a['id'] !== ANLAGE.R);
    atlasAufgabenDazu(t);
    const b = uid('a0', 'B');
    t['anlage']?.push({
      id: b,
      kuerzel: 'B',
      name: 'Balkon',
      datenart: 'echt',
      aktiv: true,
      erfasst_am: '2027-01-05T10:00:00.000Z',
      storniert_am: null,
    });
    expect(hauptanlage(t)?.kuerzel).toBe('AT');
    expect(anlagenAus(t).map((a) => a.kuerzel)).toEqual(['AT', 'B', 'X']);
    // gleich alt: nach Kürzel
    for (const a of t['anlage'] ?? []) if (a['id'] === b) a['erfasst_am'] = AT_ERFASST;
    expect(hauptanlage(t)?.kuerzel).toBe('AT');
    // eine stornierte oder inaktive R zählt nicht
    t['anlage']?.push({
      id: ANLAGE.R,
      kuerzel: 'R',
      name: 'Indoor-Regal',
      datenart: 'echt',
      aktiv: true,
      storniert_am: '2027-01-01T10:00:00.000Z',
    });
    expect(hauptanlage(t)?.kuerzel).toBe('AT');
  });

  it('AT-AK7 Anlagenauswahl erst ab zwei echten Anlagen; Demo und Test lösen sie nicht aus', () => {
    expect(anlagenwahlZeigen(stand())).toBe(true);
    const nurR = leer();
    (nurR['anlage'] ??= []).push({
      id: uid('a0', 'Y'),
      kuerzel: 'Y',
      name: 'Testanlage',
      datenart: 'test',
      aktiv: true,
      storniert_am: null,
    });
    expect(anlagenwahlZeigen(fertig(nurR))).toBe(false);
    expect(hauptanlage(fertig(nurR))?.id).toBe(ANLAGE.R);
    // mit einer echten Anlage bleibt die Reihenfolge wie bisher
    expect(anlagenAus(fertig(nurR)).map((a) => a.kuerzel)).toEqual(['R', 'X', 'Y']);
  });
});
