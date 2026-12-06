// Pflege-Intervalle je Anlage und Betriebsart (Issue #326, Plan 326 «Datenfluss und Signaturen» und Testliste Unit;
// PI-AK1 bis PI-AK3; Konzept 5.3 E45, R5.2, R5.2a, R5.2b, Entscheid 0043). Injizierte Uhr 2026-12-10T08:00:00Z, Zeitzone
// Europe/Zurich; Teile des Bündels aus tests/fixtures/regal.ts (Regal R: 1.1 bis 2.3 DWC, 3.1 bis 3.3 Kratky belüftet,
// 4.1 bis 4.5 Konstantpegel) plus Zeilen anlage_intervall. Keine Personendaten.
//
// Vertrag für src/domain/anlage/intervalle.ts (Plan 326; vom Testentwickler festgelegt, wo der Plan offen ist):
//
//   standardLesen(teile, anlageId, betriebsart): Intervalle & { quelle: 'anlage' | 'startwert' }
//   betriebsartenDerAnlage(teile, anlageId): Betriebsart[]       // Reihenfolge dwc, konstantpegel, kratky_belueftet, kratky
//   standardPruefen(betriebsart, iv): Verstoss[]                  // Felder wie intervallePruefen()
//   standardVorgang(teile, anlageId, betriebsart, neu, ids): Vorgang
//     // leer bei gleichem Standard und bei Startwerten ohne Zeile (A9); sonst Storno der aktiven Zeile (korrektur)
//     // vor der neuen Zeile anlage_intervall { client_id, anlage_id, betriebsart, intervall_*_d }
//   anwendenVorschau(teile, anlageId, betriebsart, neu): VorschauZeile[]   // nach Kennung sortiert
//     // VorschauZeile = { platzId; kennung; station; alt: Intervalle; neu: Intervalle; eigenerWert; gleich }
//   anwendenVorgang(teile, anlageId, betriebsart, neu, { ueberschreiben }, ids, jetzt): Vorgang
//     // je Gefäss Storno (korrektur) plus Zeile gefaess mit gleichem gueltig_von, gueltig_bis null; kein Ereignis
//   intervalleText(iv, betriebsart): string                       // «4 / 4 / 25», Kratky «7»
//
// Festlegungen des Testentwicklers für PI-AK3: 2.1 ist storniert (keine aktive Belegung), 2.2 ist entfernt
// (v_gefaess_status); damit bleiben 1.1 und 1.2 auf 2 / 2 / 14 und 2.3 auf 3 / 3 / 21. 4.5 ohne feste Dosis, damit
// «station» unterscheidet. Kratky belüftet: Messen 7 (Startwert), 3.1 trägt zusätzlich Nachfüllen 3 und Wechsel 30.
import { describe, expect, it } from 'vitest';
import {
  anwendenVorgang,
  anwendenVorschau,
  betriebsartenDerAnlage,
  intervalleText,
  standardLesen,
  standardPruefen,
  standardVorgang,
} from '../../src/domain/anlage/intervalle.ts';
import {
  erfassenVorgang,
  erfassenVorschlag,
  type ErfassenEingabe,
} from '../../src/domain/anlage/erfassen.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  ANLAGE_R,
  deckelId,
  gefaessId,
  leeresRegal,
  modellId,
  platzId,
  regalTeile,
  uid,
  vereinen,
  weitereAnlage,
  type Teile,
} from '../fixtures/regal.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');
const BEREICH = (n: number) => uid('2e', n);
const ANLAGE_Y = uid('3a', 'Y'.charCodeAt(0));
const GEFAESS_Y = uid('3c', 'Y'.charCodeAt(0));
const PLATZ_Y = uid('3b', 'Y'.charCodeAt(0) * 10 + 1);

/** deterministische Client-UUIDs */
const folge = (praefix = '50') => {
  let n = 0;
  return () => uid(praefix, ++n);
};

type Zeile = Record<string, unknown>;

/** Zeile anlage_intervall in der Form des Bündels */
function standardZeile(
  nr: number,
  anlageId: string,
  betriebsart: string,
  messen: number,
  nachfuellen: number | null,
  wechseln: number | null,
  storniertAm: string | null = null,
): Zeile {
  const id = uid('5a', nr);
  return {
    id,
    client_id: id,
    anlage_id: anlageId,
    betriebsart,
    intervall_messen_d: messen,
    intervall_nachfuellen_d: nachfuellen,
    intervall_wechseln_d: wechseln,
    erfasst_am: '2026-12-05T08:00:00.000Z',
    app_version: 'test',
    storniert_am: storniertAm,
  };
}

const mitStandard = (t: Teile, ...z: Zeile[]): Teile => ({
  ...t,
  anlage_intervall: [...(t['anlage_intervall'] ?? []), ...z],
});

const neuSchritte = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Extract<Schritt, { art: 'neu' }> => s.art === 'neu' && s.tabelle === tabelle);
const stornoSchritte = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Extract<Schritt, { art: 'storno' }> => s.art === 'storno' && s.tabelle === tabelle);

const DWC_NEU = { messenD: 4, nachfuellenD: 4, wechselnD: 25 };

/** Gefässzeile der Fixture ändern */
function gefaessSetzen(t: Teile, kennung: string, felder: Zeile): void {
  for (const g of t['gefaess'] ?? []) if (g['id'] === gefaessId(kennung)) Object.assign(g, felder);
}

/** Regal R für PI-AK3 (Festlegungen im Kopf) plus Anlage Y (test) mit einem DWC-Gefäss */
function anwendenStand(): Teile {
  const t = vereinen(regalTeile(JETZT), weitereAnlage('Y', 'test'));
  gefaessSetzen(t, '2.1', { storniert_am: '2026-12-01T08:00:00.000Z' });
  for (const s of t['v_gefaess_status'] ?? [])
    if (s['gefaess_id'] === gefaessId('2.2')) s['status'] = 'entfernt';
  gefaessSetzen(t, '2.3', { intervall_messen_d: 3, intervall_nachfuellen_d: 3, intervall_wechseln_d: 21 });
  gefaessSetzen(t, '4.5', { feste_dosis: false });
  for (const k of ['3.1', '3.2', '3.3']) gefaessSetzen(t, k, { intervall_messen_d: 7 });
  gefaessSetzen(t, '3.1', { intervall_nachfuellen_d: 3, intervall_wechseln_d: 30 });
  return t;
}

const altVon = (t: Teile, kennung: string) => t['gefaess']?.find((g) => g['id'] === gefaessId(kennung)) ?? {};

describe('PI-AK1 Standard je Anlage und Betriebsart (R5.2)', () => {
  it('PI-AK1 ohne Zeile gelten 2 / 2 / 14 für DWC und Konstantpegel, 7 / – / – für Kratky belüftet und Kratky', () => {
    const t = regalTeile(JETZT);
    expect(standardLesen(t, ANLAGE_R, 'dwc')).toEqual({
      messenD: 2,
      nachfuellenD: 2,
      wechselnD: 14,
      quelle: 'startwert',
    });
    expect(standardLesen(t, ANLAGE_R, 'konstantpegel')).toEqual({
      messenD: 2,
      nachfuellenD: 2,
      wechselnD: 14,
      quelle: 'startwert',
    });
    for (const art of ['kratky_belueftet', 'kratky'] as const)
      expect(standardLesen(t, ANLAGE_R, art)).toEqual({
        messenD: 7,
        nachfuellenD: null,
        wechselnD: null,
        quelle: 'startwert',
      });
  });

  it('PI-AK1 mit aktiver Zeile gelten ihre Werte', () => {
    const t = mitStandard(
      regalTeile(JETZT),
      standardZeile(1, ANLAGE_R, 'dwc', 4, 4, 25),
      standardZeile(2, ANLAGE_R, 'kratky_belueftet', 5, null, null),
    );
    expect(standardLesen(t, ANLAGE_R, 'dwc')).toEqual({
      messenD: 4,
      nachfuellenD: 4,
      wechselnD: 25,
      quelle: 'anlage',
    });
    expect(standardLesen(t, ANLAGE_R, 'kratky_belueftet')).toEqual({
      messenD: 5,
      nachfuellenD: null,
      wechselnD: null,
      quelle: 'anlage',
    });
    // andere Betriebsart ohne Zeile: Startwert
    expect(standardLesen(t, ANLAGE_R, 'konstantpegel')).toMatchObject({ messenD: 2, quelle: 'startwert' });
  });

  it('PI-AK1 bei Kratky sind Nachfüllen und Wechsel immer leer, auch wenn die Zeile Werte trägt', () => {
    const t = mitStandard(regalTeile(JETZT), standardZeile(3, ANLAGE_R, 'kratky', 6, 3, 30));
    expect(standardLesen(t, ANLAGE_R, 'kratky')).toEqual({
      messenD: 6,
      nachfuellenD: null,
      wechselnD: null,
      quelle: 'anlage',
    });
  });

  it('PI-AK1 stornierte Zeile und Zeile einer anderen Anlage zählen nicht', () => {
    const t = mitStandard(
      vereinen(regalTeile(JETZT), weitereAnlage('Y', 'test')),
      standardZeile(4, ANLAGE_R, 'dwc', 5, 5, 30, '2026-12-06T08:00:00.000Z'),
      standardZeile(5, ANLAGE_Y, 'dwc', 6, 6, 20),
    );
    expect(standardLesen(t, ANLAGE_R, 'dwc')).toEqual({
      messenD: 2,
      nachfuellenD: 2,
      wechselnD: 14,
      quelle: 'startwert',
    });
    expect(standardLesen(t, ANLAGE_Y, 'dwc')).toEqual({
      messenD: 6,
      nachfuellenD: 6,
      wechselnD: 20,
      quelle: 'anlage',
    });
    // nach Storno die neue aktive Zeile
    const t2 = mitStandard(t, standardZeile(6, ANLAGE_R, 'dwc', 3, 3, 21));
    expect(standardLesen(t2, ANLAGE_R, 'dwc')).toMatchObject({
      messenD: 3,
      nachfuellenD: 3,
      wechselnD: 21,
      quelle: 'anlage',
    });
  });

  it('PI-AK1 betriebsartenDerAnlage: Gefässe, Bereiche und Standardzeilen in fester Reihenfolge (A8)', () => {
    const t = regalTeile(JETZT);
    expect(betriebsartenDerAnlage(t, ANLAGE_R)).toEqual(['dwc', 'konstantpegel', 'kratky_belueftet']);
    // eine Standardzeile Kratky ergänzt die Betriebsart am Ende
    const t2 = mitStandard(t, standardZeile(7, ANLAGE_R, 'kratky', 7, null, null));
    expect(betriebsartenDerAnlage(t2, ANLAGE_R)).toEqual([
      'dwc',
      'konstantpegel',
      'kratky_belueftet',
      'kratky',
    ]);
    // ohne Gefässe: aus den Standard-Betriebsarten der Bereiche
    expect(betriebsartenDerAnlage(leeresRegal(), ANLAGE_R)).toEqual([
      'dwc',
      'konstantpegel',
      'kratky_belueftet',
    ]);
    // Anlage Y: nur das DWC-Gefäss
    expect(betriebsartenDerAnlage(weitereAnlage('Y', 'test'), ANLAGE_Y)).toEqual(['dwc']);
  });
});

describe('PI-AK2 Vorbelegung beim Erfassen (R5.2a)', () => {
  it('PI-AK2 neues DWC-Gefäss in Anlage mit Standard 4 / 4 / 25 wird mit 4 / 4 / 25 vorbelegt', () => {
    const t = mitStandard(leeresRegal(), standardZeile(1, ANLAGE_R, 'dwc', 4, 4, 25));
    const v = erfassenVorschlag(t, ANLAGE_R, { rolle: 'gefaess', bereichId: BEREICH(1) });
    expect(v.betriebsart).toBe('dwc');
    expect(v.intervalle).toMatchObject(DWC_NEU);
  });

  it('PI-AK2 ohne Standard mit 2 / 2 / 14', () => {
    const v = erfassenVorschlag(leeresRegal(), ANLAGE_R, { rolle: 'gefaess', bereichId: BEREICH(1) });
    expect(v.intervalle).toMatchObject({ messenD: 2, nachfuellenD: 2, wechselnD: 14 });
    // Standard einer anderen Anlage und stornierte Zeile wirken nicht
    const t = mitStandard(
      leeresRegal(),
      standardZeile(2, ANLAGE_Y, 'dwc', 6, 6, 20),
      standardZeile(3, ANLAGE_R, 'dwc', 5, 5, 30, '2026-12-06T08:00:00.000Z'),
    );
    expect(
      erfassenVorschlag(t, ANLAGE_R, { rolle: 'gefaess', bereichId: BEREICH(1) }).intervalle,
    ).toMatchObject({
      messenD: 2,
      nachfuellenD: 2,
      wechselnD: 14,
    });
  });

  it('PI-AK2 Kratky belüftet auf Ebene 3 mit Standard Messen 5 wird mit 5 / – / – vorbelegt', () => {
    const t = mitStandard(leeresRegal(), standardZeile(4, ANLAGE_R, 'kratky_belueftet', 5, null, null));
    const v = erfassenVorschlag(t, ANLAGE_R, { rolle: 'gefaess', bereichId: BEREICH(3) });
    expect(v.betriebsart).toBe('kratky_belueftet');
    expect(v.intervalle).toMatchObject({ messenD: 5, nachfuellenD: null, wechselnD: null });
    // gewählte Betriebsart DWC auf Ebene 3: Standard der Betriebsart DWC (hier Startwert)
    const dwc = erfassenVorschlag(t, ANLAGE_R, {
      rolle: 'gefaess',
      bereichId: BEREICH(3),
      betriebsart: 'dwc',
    });
    expect(dwc.intervalle).toMatchObject({ messenD: 2, nachfuellenD: 2, wechselnD: 14 });
  });

  it('PI-AK2 erfassenVorgang schreibt die vorbelegten Werte', () => {
    const t = mitStandard(leeresRegal(), standardZeile(1, ANLAGE_R, 'dwc', 4, 4, 25));
    const v = erfassenVorschlag(t, ANLAGE_R, { rolle: 'gefaess', bereichId: BEREICH(1) });
    const iv = v.intervalle ?? { messenD: 0, nachfuellenD: null, wechselnD: null };
    const eingabe: ErfassenEingabe = {
      rolle: 'gefaess',
      anlageId: ANLAGE_R,
      bereichId: BEREICH(1),
      position: 1,
      betriebsart: 'dwc',
      festeDosis: false,
      luftpumpe: 'P1',
      gefaessmodellId: modellId('rako'),
      betriebsvolumenL: 9,
      deckeltypId: deckelId('D1'),
      intervalle: { messenD: iv.messenD, nachfuellenD: iv.nachfuellenD, wechselnD: iv.wechselnD },
    };
    const gefaess = neuSchritte(erfassenVorgang(t, eingabe, folge(), JETZT), 'gefaess');
    expect(gefaess).toHaveLength(1);
    expect(gefaess[0]?.felder).toMatchObject({
      intervall_messen_d: 4,
      intervall_nachfuellen_d: 4,
      intervall_wechseln_d: 25,
    });
  });
});

describe('PI-AK3 Anwenden auf bestehende Gefässe (R5.2b)', () => {
  it('PI-AK3 Vorschau nennt je Gefäss alt → neu und eigener Wert', () => {
    const t = anwendenStand();
    const v = anwendenVorschau(t, ANLAGE_R, 'dwc', DWC_NEU);
    expect(v.map((z) => z.kennung)).toEqual(['1.1', '1.2', '2.3']);
    const [z11, z12, z23] = v;
    expect(z11).toMatchObject({
      platzId: platzId('1.1'),
      kennung: '1.1',
      station: false,
      alt: { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
      neu: DWC_NEU,
      eigenerWert: false,
      gleich: false,
    });
    expect(z12).toMatchObject({ kennung: '1.2', eigenerWert: false, gleich: false });
    expect(z23).toMatchObject({
      platzId: platzId('2.3'),
      kennung: '2.3',
      alt: { messenD: 3, nachfuellenD: 3, wechselnD: 21 },
      neu: DWC_NEU,
      eigenerWert: true,
      gleich: false,
    });
  });

  it('PI-AK3 ohne Überschreiben ändern sich genau die zwei Gefässe auf dem alten Standard', () => {
    const t = anwendenStand();
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, { ueberschreiben: false }, folge(), JETZT);
    expect(stornoSchritte(v, 'gefaess').map((s) => s.clientId)).toEqual([gefaessId('1.1'), gefaessId('1.2')]);
    const neu = neuSchritte(v, 'gefaess');
    expect(neu.map((s) => s.felder['platz_id'])).toEqual([platzId('1.1'), platzId('1.2')]);
    for (const s of neu)
      expect(s.felder).toMatchObject({
        intervall_messen_d: 4,
        intervall_nachfuellen_d: 4,
        intervall_wechseln_d: 25,
      });
    expect(v).toHaveLength(4);
  });

  it('PI-AK3 mit Überschreiben alle drei', () => {
    const t = anwendenStand();
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, { ueberschreiben: true }, folge(), JETZT);
    expect(stornoSchritte(v, 'gefaess').map((s) => s.clientId)).toEqual([
      gefaessId('1.1'),
      gefaessId('1.2'),
      gefaessId('2.3'),
    ]);
    const neu = neuSchritte(v, 'gefaess');
    expect(neu.map((s) => s.felder['platz_id'])).toEqual([platzId('1.1'), platzId('1.2'), platzId('2.3')]);
    for (const s of neu)
      expect(s.felder).toMatchObject({
        intervall_messen_d: 4,
        intervall_nachfuellen_d: 4,
        intervall_wechseln_d: 25,
      });
    expect(v).toHaveLength(6);
  });

  it('PI-AK3 Gefässe anderer Betriebsart und anderer Anlage bleiben', () => {
    const t = anwendenStand();
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, { ueberschreiben: true }, folge(), JETZT);
    const betroffen = new Set([
      ...stornoSchritte(v, 'gefaess').map((s) => s.clientId),
      ...neuSchritte(v, 'gefaess').map((s) => String(s.felder['platz_id'])),
    ]);
    for (const k of ['3.1', '3.2', '3.3', '4.1', '4.2', '4.3', '4.4', '4.5']) {
      expect(betroffen.has(gefaessId(k)), `Gefäss ${k}`).toBe(false);
      expect(betroffen.has(platzId(k)), `Platz ${k}`).toBe(false);
    }
    expect(betroffen.has(GEFAESS_Y)).toBe(false);
    // stornierte (2.1) und entfernte (2.2) Gefässe erscheinen weder in der Vorschau noch im Vorgang
    for (const k of ['2.1', '2.2']) {
      expect(betroffen.has(gefaessId(k)), `Gefäss ${k}`).toBe(false);
      expect(betroffen.has(platzId(k)), `Platz ${k}`).toBe(false);
    }
    expect(anwendenVorschau(t, ANLAGE_Y, 'dwc', DWC_NEU).map((z) => z.kennung)).toEqual(['2.3']);
    expect(anwendenVorschau(t, ANLAGE_R, 'dwc', DWC_NEU).some((z) => z.platzId === PLATZ_Y)).toBe(false);
    expect(betroffen.has(PLATZ_Y)).toBe(false);
  });

  it('PI-AK3 Korrektur: Storno plus neue Zeile mit gleichem gueltig_von, kein Ereignis', () => {
    const t = anwendenStand();
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, { ueberschreiben: false }, folge(), JETZT);
    expect(v.every((s) => s.tabelle === 'gefaess')).toBe(true);
    expect(neuSchritte(v, 'ereignis')).toEqual([]);
    for (const s of stornoSchritte(v, 'gefaess')) expect(s.grund).toBe('korrektur');
    // je Gefäss zuerst das Storno, dann die neue Zeile (Teilindex gefaess_aktiv_je_platz)
    expect(v.map((s) => s.art)).toEqual(['storno', 'neu', 'storno', 'neu']);
    for (const s of neuSchritte(v, 'gefaess')) {
      const kennung = s.felder['platz_id'] === platzId('1.1') ? '1.1' : '1.2';
      const alt = altVon(t, kennung);
      expect(s.felder['gueltig_von']).toBe(alt['gueltig_von']);
      expect(s.felder['gueltig_bis']).toBeNull();
      expect(s.felder['client_id']).toBe(s.felder['id']);
      expect(s.felder['client_id']).not.toBe(alt['client_id']);
      // übrige Felder der Belegung bleiben
      expect(s.felder).toMatchObject({
        gefaessmodell_id: alt['gefaessmodell_id'],
        deckeltyp_id: alt['deckeltyp_id'],
        betriebsart: 'dwc',
        betriebsvolumen_l: alt['betriebsvolumen_l'],
        luftpumpe: alt['luftpumpe'],
        naechster_wechsel_am: null,
      });
    }
  });

  it('PI-AK3 bisheriger Standard ist die aktive Zeile vor dem Speichern: 3 / 3 / 21 macht 1.1 und 1.2 zu eigenen Werten', () => {
    const t = mitStandard(anwendenStand(), standardZeile(1, ANLAGE_R, 'dwc', 3, 3, 21));
    const vorschau = anwendenVorschau(t, ANLAGE_R, 'dwc', DWC_NEU);
    expect(vorschau.map((z) => [z.kennung, z.eigenerWert])).toEqual([
      ['1.1', true],
      ['1.2', true],
      ['2.3', false],
    ]);
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, { ueberschreiben: false }, folge(), JETZT);
    expect(stornoSchritte(v, 'gefaess').map((s) => s.clientId)).toEqual([gefaessId('2.3')]);
    expect(neuSchritte(v, 'gefaess').map((s) => s.felder['platz_id'])).toEqual([platzId('2.3')]);
  });

  it('PI-AK3 Gefässe, die schon dem neuen Standard gleichen, ändern sich nicht', () => {
    const t = anwendenStand();
    const start = { messenD: 2, nachfuellenD: 2, wechselnD: 14 };
    const vorschau = anwendenVorschau(t, ANLAGE_R, 'dwc', start);
    expect(vorschau.map((z) => [z.kennung, z.gleich])).toEqual([
      ['1.1', true],
      ['1.2', true],
      ['2.3', false],
    ]);
    const v = anwendenVorgang(t, ANLAGE_R, 'dwc', start, { ueberschreiben: true }, folge(), JETZT);
    expect(stornoSchritte(v, 'gefaess').map((s) => s.clientId)).toEqual([gefaessId('2.3')]);
    expect(neuSchritte(v, 'gefaess')[0]?.felder).toMatchObject({
      platz_id: platzId('2.3'),
      intervall_messen_d: 2,
      intervall_nachfuellen_d: 2,
      intervall_wechseln_d: 14,
    });
    expect(anwendenVorgang(t, ANLAGE_R, 'dwc', start, { ueberschreiben: false }, folge(), JETZT)).toEqual([]);
  });

  it('PI-AK3 Stationen mit fester Dosis erscheinen in der Vorschau Konstantpegel mit station wahr (A7)', () => {
    const t = anwendenStand();
    const neu = { messenD: 3, nachfuellenD: 3, wechselnD: 20 };
    const v = anwendenVorschau(t, ANLAGE_R, 'konstantpegel', neu);
    expect(v.map((z) => [z.kennung, z.station])).toEqual([
      ['4.1', true],
      ['4.2', true],
      ['4.3', true],
      ['4.4', true],
      ['4.5', false],
    ]);
    const vorgang = anwendenVorgang(
      t,
      ANLAGE_R,
      'konstantpegel',
      neu,
      { ueberschreiben: false },
      folge(),
      JETZT,
    );
    expect(stornoSchritte(vorgang, 'gefaess').map((s) => s.clientId)).toEqual(
      ['4.1', '4.2', '4.3', '4.4', '4.5'].map(gefaessId),
    );
    expect(
      neuSchritte(vorgang, 'gefaess').find((s) => s.felder['platz_id'] === platzId('4.1'))?.felder,
    ).toMatchObject({
      feste_dosis: true,
      intervall_messen_d: 3,
      intervall_nachfuellen_d: 3,
      intervall_wechseln_d: 20,
    });
  });

  it('PI-AK3 Kratky belüftet: nur intervall_messen_d ändert, die übrigen Felder bleiben (A5)', () => {
    const t = anwendenStand();
    const neu = { messenD: 5, nachfuellenD: null, wechselnD: null };
    const vorschau = anwendenVorschau(t, ANLAGE_R, 'kratky_belueftet', neu);
    expect(vorschau.map((z) => [z.kennung, z.eigenerWert])).toEqual([
      ['3.1', false],
      ['3.2', false],
      ['3.3', false],
    ]);
    const v = anwendenVorgang(
      t,
      ANLAGE_R,
      'kratky_belueftet',
      neu,
      { ueberschreiben: false },
      folge(),
      JETZT,
    );
    const zeilen = neuSchritte(v, 'gefaess');
    expect(zeilen.map((s) => s.felder['platz_id'])).toEqual([platzId('3.1'), platzId('3.2'), platzId('3.3')]);
    expect(zeilen[0]?.felder).toMatchObject({
      intervall_messen_d: 5,
      intervall_nachfuellen_d: 3,
      intervall_wechseln_d: 30,
      betriebsart: 'kratky_belueftet',
      luftpumpe: 'P3',
    });
    for (const s of zeilen.slice(1))
      expect(s.felder).toMatchObject({
        intervall_messen_d: 5,
        intervall_nachfuellen_d: null,
        intervall_wechseln_d: null,
      });
  });

  it('PI-AK3 standardVorgang: leer bei gleichem Standard und bei Startwerten ohne Zeile (A9)', () => {
    const t = regalTeile(JETZT);
    expect(
      standardVorgang(t, ANLAGE_R, 'dwc', { messenD: 2, nachfuellenD: 2, wechselnD: 14 }, folge()),
    ).toEqual([]);
    const mit = mitStandard(t, standardZeile(1, ANLAGE_R, 'dwc', 3, 3, 21));
    expect(
      standardVorgang(mit, ANLAGE_R, 'dwc', { messenD: 3, nachfuellenD: 3, wechselnD: 21 }, folge()),
    ).toEqual([]);
  });

  it('PI-AK3 standardVorgang: neue Zeile ohne bestehende, sonst Storno der alten vor der neuen', () => {
    const t = regalTeile(JETZT);
    const ids = folge();
    const erst = standardVorgang(t, ANLAGE_R, 'dwc', DWC_NEU, ids);
    expect(erst).toHaveLength(1);
    expect(erst[0]).toMatchObject({
      art: 'neu',
      tabelle: 'anlage_intervall',
      felder: {
        client_id: uid('50', 1),
        anlage_id: ANLAGE_R,
        betriebsart: 'dwc',
        intervall_messen_d: 4,
        intervall_nachfuellen_d: 4,
        intervall_wechseln_d: 25,
      },
    });

    const mit = mitStandard(t, standardZeile(1, ANLAGE_R, 'dwc', 3, 3, 21));
    const zweit = standardVorgang(mit, ANLAGE_R, 'dwc', DWC_NEU, folge('51'));
    expect(zweit).toEqual([
      { art: 'storno', tabelle: 'anlage_intervall', clientId: uid('5a', 1), grund: 'korrektur' },
      expect.objectContaining({
        art: 'neu',
        tabelle: 'anlage_intervall',
        felder: expect.objectContaining({ client_id: uid('51', 1), intervall_messen_d: 4 }),
      }),
    ]);

    // zurück auf die Startwerte: Storno plus neue Zeile mit 2 / 2 / 14, kein Löschen (A9)
    const zurueck = standardVorgang(
      mit,
      ANLAGE_R,
      'dwc',
      { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
      folge('52'),
    );
    expect(zurueck.map((s) => s.art)).toEqual(['storno', 'neu']);
    expect(neuSchritte(zurueck, 'anlage_intervall')[0]?.felder).toMatchObject({
      intervall_messen_d: 2,
      intervall_nachfuellen_d: 2,
      intervall_wechseln_d: 14,
    });

    // Kratky belüftet: Nachfüllen und Wechsel leer
    const kratky = standardVorgang(
      t,
      ANLAGE_R,
      'kratky_belueftet',
      { messenD: 5, nachfuellenD: null, wechselnD: null },
      folge('53'),
    );
    expect(neuSchritte(kratky, 'anlage_intervall')[0]?.felder).toMatchObject({
      betriebsart: 'kratky_belueftet',
      intervall_messen_d: 5,
      intervall_nachfuellen_d: null,
      intervall_wechseln_d: null,
    });
  });

  it('PI-AK3 standardPruefen: 0, 61 und DWC ohne Wechsel sind Verstösse, 1 und 60 nicht', () => {
    const felder = (l: readonly { feld: string }[]) => l.map((f) => f.feld);
    expect(felder(standardPruefen('dwc', { messenD: 0, nachfuellenD: 2, wechselnD: 14 }))).toContain(
      'intervall_messen_d',
    );
    expect(felder(standardPruefen('dwc', { messenD: 2, nachfuellenD: 61, wechselnD: 14 }))).toContain(
      'intervall_nachfuellen_d',
    );
    expect(felder(standardPruefen('dwc', { messenD: 2, nachfuellenD: 2, wechselnD: 61 }))).toContain(
      'intervall_wechseln_d',
    );
    expect(felder(standardPruefen('dwc', { messenD: 2, nachfuellenD: 2, wechselnD: null }))).toContain(
      'intervall_wechseln_d',
    );
    expect(standardPruefen('dwc', { messenD: 1, nachfuellenD: 1, wechselnD: 60 })).toEqual([]);
    expect(standardPruefen('konstantpegel', { messenD: 60, nachfuellenD: 60, wechselnD: 1 })).toEqual([]);
    expect(standardPruefen('kratky', { messenD: 7, nachfuellenD: null, wechselnD: null })).toEqual([]);
    expect(
      standardPruefen('kratky_belueftet', { messenD: 61, nachfuellenD: null, wechselnD: null }),
    ).not.toEqual([]);
  });

  it('PI-AK3 intervalleText: «4 / 4 / 25», bei Kratky nur Messen (A10)', () => {
    expect(intervalleText(DWC_NEU, 'dwc')).toBe('4 / 4 / 25');
    expect(intervalleText({ messenD: 2, nachfuellenD: 2, wechselnD: 14 }, 'konstantpegel')).toBe(
      '2 / 2 / 14',
    );
    expect(intervalleText({ messenD: 7, nachfuellenD: null, wechselnD: null }, 'kratky_belueftet')).toBe('7');
    expect(intervalleText({ messenD: 5, nachfuellenD: 3, wechselnD: 30 }, 'kratky')).toBe('5');
  });
});
