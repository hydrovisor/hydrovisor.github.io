// Zielbereich im Gefäss mit Direktsaat je Loch (Issue #327, Plan 327 AK-Tabelle AT-AK4, Punkt 3, A4; Konzept v1.15
// R2.1, R2.2 Zeile «Gefäss mit Direktsaat je Loch», E46). Injizierte Uhr Di 12.1.2027 09:00 Zürich, Europe/Zurich.
// Teile aus tests/unit/atlas-fixture.ts (atlasSaatTeile, atlasSollwerte, atlasSatz; Sollwerte siehe Kopf der Fixture).
// Keine Personendaten.
//
// Regel (A4): In einem Gefäss je Loch zählen Pflanzungen in der Keimung nicht, solange eine Pflanzung in einer
// späteren Phase dort steht; stehen nur Keimlinge dort, zählen sie mit der Phase Anzucht der gesäten Sorten. Gilt für
// Bewertung (zielbereichZeile, Spiegel von v_zielbereich), Ansatz, Nachfüllen und Wechsel (zielbereich.ts) und Passung
// (zielbereich-passung.ts). Der Zweck «Direktsaat» entfällt im Atlas (ansatzZweck nie 'direktsaat'). Gefässe ohne
// Direktsaat je Loch rechnen wie bisher. Signaturen bleiben (Plan 327 «Vertrag»).
import { describe, expect, it } from 'vitest';
import { zielbereichZeile } from '../../src/domain/phasen/ende.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { ansatzZweck, schnittmenge, zaehlendePflanzungen } from '../../src/domain/zielbereich.ts';
import { zaehlendeFuerPassung, zielbereichPassung } from '../../src/domain/zielbereich-passung.ts';
import { netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import {
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
} from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Di 12.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-12T08:00:00Z');
const HEUTE = '2027-01-12';

interface Stand {
  /** Phase der Petersilie in Loch 4; undefined = ohne Petersilie */
  petersilie?: 'keimung' | 'anzucht';
  /** ohne Basilikum (nur Keimlinge) */
  ohneBasilikum?: boolean;
  /** anlage.direktsaat_je_loch; Vorgabe true */
  direktsaatJeLoch?: boolean;
}

/** AT-1.1: Basilikum «Genoveser» gesät 2.1. in Loch 3 (Wachstum), Petersilie «Mooskrause» gesät 9.1. in Loch 4 */
function stand(s: Stand = {}): { t: Teile; basilikum: string[]; petersilie: string[] } {
  const t = atlasSollwerte(
    atlasSaatTeile(JETZT, s.direktsaatJeLoch === undefined ? {} : { direktsaatJeLoch: s.direktsaatJeLoch }),
  );
  const basilikum = s.ohneBasilikum
    ? []
    : atlasSatz(t, {
        nr: 1,
        sorteId: SORTE_GENOVESER,
        kulturform: 'dauerkultur_blatt',
        saatdatum: '2027-01-02',
        loecher: [3],
        phase: 'wachstum',
      });
  const petersilie = s.petersilie
    ? atlasSatz(t, {
        nr: 2,
        sorteId: SORTE_MOOSKRAUSE,
        kulturform: 'schnitt',
        saatdatum: '2027-01-09',
        loecher: [4],
        phase: s.petersilie,
      })
    : [];
  return { t, basilikum, petersilie };
}

const ids = (l: readonly { pflanzungId: string }[]) => l.map((p) => p.pflanzungId).sort();
const phasen = (l: readonly { pflanzungId: string; phase: string }[]) =>
  Object.fromEntries(l.map((p) => [p.pflanzungId, p.phase]));

/** Basilikum Wachstum allein: pH 5.5–6.5, EC 1.0–1.6, 18–24 °C */
const NUR_BASILIKUM = {
  ph_min: 5.5,
  ph_max: 6.5,
  ec_min: 1.0,
  ec_max: 1.6,
  temp_min: 18,
  temp_max: 24,
  zaehlende_pflanzungen: 1,
};

describe('AT-AK4 Zielbereich ohne Keimlinge (R2.2, E46)', () => {
  it('AT-AK4 Basilikum Wachstum mit Keimling: Zielbereich wie ohne Keimling', () => {
    const mit = stand({ petersilie: 'keimung' });
    const ohne = stand();
    // Bewertung (Spiegel von v_zielbereich)
    expect(zielbereichZeile(ohne.t, PLATZ_AT)).toMatchObject(NUR_BASILIKUM);
    expect(zielbereichZeile(mit.t, PLATZ_AT)).toMatchObject(NUR_BASILIKUM);
    // Ansatz, Nachfüllen, Wechsel (zielbereich.ts): nur Basilikum zählt, Schnittmenge wie ohne Keimling
    const zaehlend = zaehlendePflanzungen(mit.t, PLATZ_AT, 'bewertung', JETZT, Z);
    expect(ids(zaehlend)).toEqual(mit.basilikum);
    expect(phasen(zaehlend)).toEqual({ [mit.basilikum[0] as string]: 'wachstum' });
    const s = schnittmenge(mit.t, PLATZ_AT, zaehlend);
    expect(s).toMatchObject({
      art: 'ok',
      ph: { min: 550, max: 650 },
      ec: { min: 100, max: 160 },
      temperatur: { min: 1800, max: 2400 },
    });
    expect(s).toEqual(
      schnittmenge(ohne.t, PLATZ_AT, zaehlendePflanzungen(ohne.t, PLATZ_AT, 'bewertung', JETZT, Z)),
    );
  });

  it('AT-AK4 Keimling in Anzucht zählt mit', () => {
    const { t, basilikum, petersilie } = stand({ petersilie: 'anzucht' });
    expect(zielbereichZeile(t, PLATZ_AT)).toMatchObject({
      ph_min: 5.8,
      ph_max: 6.3,
      ec_min: 1.0,
      ec_max: 1.2,
      temp_min: 18,
      temp_max: 24,
      zaehlende_pflanzungen: 2,
    });
    const zaehlend = zaehlendePflanzungen(t, PLATZ_AT, 'bewertung', JETZT, Z);
    expect(ids(zaehlend)).toEqual([...basilikum, ...petersilie].sort());
    expect(phasen(zaehlend)).toEqual({
      [basilikum[0] as string]: 'wachstum',
      [petersilie[0] as string]: 'anzucht',
    });
    expect(schnittmenge(t, PLATZ_AT, zaehlend)).toMatchObject({
      art: 'ok',
      ph: { min: 580, max: 630 },
      ec: { min: 100, max: 120 },
    });
  });

  it('AT-AK4 nur Keimlinge: Phase Anzucht der gesäten Sorten', () => {
    const { t, petersilie } = stand({ petersilie: 'keimung', ohneBasilikum: true });
    const zeile = zielbereichZeile(t, PLATZ_AT);
    expect(zeile).toMatchObject({
      ph_min: 5.8,
      ph_max: 6.3,
      ec_min: 0.8,
      ec_max: 1.2,
      zaehlende_pflanzungen: 1,
    });
    expect(zeile?.temp_min ?? null).toBeNull();
    expect(zeile?.temp_max ?? null).toBeNull();
    const zaehlend = zaehlendePflanzungen(t, PLATZ_AT, 'bewertung', JETZT, Z);
    expect(phasen(zaehlend)).toEqual({ [petersilie[0] as string]: 'anzucht' });
    expect(schnittmenge(t, PLATZ_AT, zaehlend)).toMatchObject({
      art: 'ok',
      ph: { min: 580, max: 630 },
      ec: { min: 80, max: 120 },
    });
  });

  it('AT-AK4 Ansatzzweck im Atlas nie Direktsaat', () => {
    // leeres Gefäss, am Saattag gesät, ohne Ansatz: zählt als Keimling mit Phase Anzucht, Zweck Bewertung
    expect(ansatzZweck(stand({ petersilie: 'keimung', ohneBasilikum: true }).t, PLATZ_AT, JETZT, Z)).toBe(
      'bewertung',
    );
    // Basilikum mit Keimling, noch kein Neuansatz seit den Saattagen
    expect(ansatzZweck(stand({ petersilie: 'keimung' }).t, PLATZ_AT, JETZT, Z)).toBe('bewertung');
    // nach einem abgeschlossenen Neuansatz bleibt es Bewertung
    const mitAnsatz = stand({ petersilie: 'keimung' }).t;
    (mitAnsatz['naehrloesungsansatz'] ??= []).push({
      id: uid('21', 90),
      platz_id: PLATZ_AT,
      typ: 'neuansatz',
      status: 'abgeschlossen',
      begonnen_am: '2027-01-10T09:00:00.000Z',
      volumen_l: 8,
      gilt_ab: '2027-01-10T09:00:00.000Z',
      storniert_am: null,
    });
    expect(ansatzZweck(mitAnsatz, PLATZ_AT, JETZT, Z)).toBe('bewertung');
    // ohne Pflanzung: «ohne» wie bisher
    expect(ansatzZweck(atlasSollwerte(atlasSaatTeile(JETZT)), PLATZ_AT, JETZT, Z)).toBe('ohne');
    // zaehlendePflanzungen() für den Zweck Direktsaat bleibt im Atlas leer
    expect(
      zaehlendePflanzungen(stand({ petersilie: 'keimung' }).t, PLATZ_AT, 'direktsaat', JETZT, Z),
    ).toEqual([]);
  });

  it('AT-AK4 Passung im Atlas ohne Keimlinge', () => {
    const { t, basilikum } = stand({ petersilie: 'keimung' });
    expect(ids(zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z))).toEqual(basilikum);
    expect(zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z).zaehlende.map((p) => p.pflanzungId)).toEqual(
      basilikum,
    );
    // nur Keimlinge: sie zählen mit der Phase Anzucht
    const nur = stand({ petersilie: 'keimung', ohneBasilikum: true });
    const z = zaehlendeFuerPassung(nur.t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(z)).toEqual({ [nur.petersilie[0] as string]: 'anzucht' });
  });

  it('AT-AK4 Regal-Gefäss mit Keimling unverändert', () => {
    // R-2.3 (DWC, D2) mit Basilikum in Wachstum in 2.3.1 und einem Petersilie-Keimling in 2.3.2: beide zählen
    const t = atlasSollwerte(atlasSaatTeile(JETZT));
    const zustand = (nr: number, sorte: string, loch: number, phase: string) => {
      const satz = uid('67', 50 + nr);
      const p = uid('68', 500 + nr);
      (t['satz'] ??= []).push({
        id: satz,
        sorte_id: sorte,
        kulturform: 'schnitt',
        anzuchtort_platz_id: platzId('A1'),
        direktsaat_platz_id: null,
        saatdatum: '2027-01-02',
        gilt_ab: '2027-01-02T09:00:00.000Z',
        storniert_am: null,
      });
      (t['pflanzung'] ??= []).push({
        id: p,
        satz_id: satz,
        gilt_ab: '2027-01-02T09:00:00.000Z',
        storniert_am: null,
      });
      (t['v_pflanzung_zustand'] ??= []).push({
        pflanzung_id: p,
        satz_id: satz,
        phase,
        phase_seit: null,
        status: 'aktiv',
        netztopf_id: netztopfId(`2.3.${loch}`),
        platz_id: platzId('2.3'),
        loch_nr: loch,
      });
      return p;
    };
    const b = zustand(1, SORTE_GENOVESER, 1, 'wachstum');
    const k = zustand(2, SORTE_MOOSKRAUSE, 2, 'keimung');
    expect(zielbereichZeile(t, platzId('2.3'))).toMatchObject({
      ph_min: 6.2,
      ph_max: 6.5,
      ec_min: 1.0,
      ec_max: 0.8,
      temp_min: 20,
      temp_max: 22,
      zaehlende_pflanzungen: 2,
    });
    expect(ids(zaehlendePflanzungen(t, platzId('2.3'), 'bewertung', JETZT, Z))).toEqual([b, k].sort());
    expect(
      schnittmenge(t, platzId('2.3'), zaehlendePflanzungen(t, platzId('2.3'), 'bewertung', JETZT, Z)),
    ).toEqual(expect.objectContaining({ art: 'leer' }));
  });

  it('AT-AK4 ohne Direktsaat je Loch an der Anlage zählt der Keimling wie bisher', () => {
    const { t, basilikum, petersilie } = stand({ petersilie: 'keimung', direktsaatJeLoch: false });
    expect(zielbereichZeile(t, PLATZ_AT)).toMatchObject({
      ph_min: 6.2,
      ec_min: 1.0,
      ec_max: 0.8,
      zaehlende_pflanzungen: 2,
    });
    expect(ids(zaehlendePflanzungen(t, PLATZ_AT, 'bewertung', JETZT, Z))).toEqual(
      [...basilikum, ...petersilie].sort(),
    );
  });
});
