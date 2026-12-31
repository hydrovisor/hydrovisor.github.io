// Passung im Atlas: beide Seiten in der Phase Wachstum, Liste offen ohne Empfehlung (Issue #363, Plan 363 AK-Tabelle
// PA-AK1 bis PA-AK4 und Testliste Unit; Konzept v1.15 R2.2, R3.1, R3.2, R3.4; Entscheid 0048). Injizierte Uhr
// Sa 9.1.2027 09:00 Zürich, Europe/Zurich; Saattag = heute, ausser im Fall TZ (Rückdatierung). Keine Personendaten;
// «Genoveser», «Pourpre» und «Zitrone» sind Handelsnamen bzw. erfundene Testsorten.
//
// Teile aus tests/unit/atlas-fixture.ts (geschützt, unverändert): atlasSaatTeile(), atlasSollwerte(), atlasSatz().
// Zusätzliche Testdaten nur in diesem Test (Plan 363 A4, keine Fachwerte):
// - Genoveser in der Phase Anzucht mit EC 0.4 bis 0.8 statt 0.9 bis 1.6 (Werte aus dem Issue, W0-Werte), damit die
//   Anzucht der stehenden keine Schnittmenge mit dem Wachstum des Kandidaten hat (Tims Fall).
// - «Pourpre» (Basilikum, Lichtkeimer): Anzucht pH 5.8–6.5, EC 0.4–0.8; Wachstum pH 5.5–6.5, EC 1.0–1.6, 18–24 °C.
// - «Zitrone» (Basilikum): Wachstum pH 5.8–6.5, EC 0.5–0.9 (PA-AK3, Gegenprobe zu Mooskrause Wachstum 1.2–1.8).
//
// Vertrag (Plan 363 «Vertrag für neue Namen»):
//   src/domain/zielbereich-passung.ts
//     mindestensWachstum(teile, platzId, liste): ZaehlendePflanzung[]
//       !jeLoch → Kopie der Liste; sonst keimung, anzucht → wachstum; wachstum, bluete, fruchtbildung_reife bleiben;
//       übrige Felder und Reihenfolge unverändert.
//     zielbereichPassung() = mindestensWachstum(zaehlendeFuerPassung()) + schnittmenge(); zaehlendeFuerPassung()
//       liefert weiter die Phase am Stichtag.
//   src/domain/passung/passung.ts
//     GRUND_KURZ: Record<GrundCode, string>; haeufigsterGrund(liste): { code, anzahl } | undefined
// Die neuen Namen werden über den Modul-Namensraum geholt, damit die Typprüfung vor der Umsetzung grün bleibt und
// die unabhängigen Fälle (PA-AK4, Regal unverändert) schon heute laufen; fehlt eine Funktion, scheitert der Test
// mit «… fehlt».
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sortenPassung, type SortePassung } from '../../src/domain/passung/kontext.ts';
import * as passungModul from '../../src/domain/passung/passung.ts';
import type { Einstufung, GrundCode, Passung } from '../../src/domain/passung/passung.ts';
import { zielbereichZeile } from '../../src/domain/phasen/ende.ts';
import { sortenAuswahl } from '../../src/domain/pflanzung/saeen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import * as zielbereichPassungModul from '../../src/domain/zielbereich-passung.ts';
import { zaehlendeFuerPassung, zielbereichPassung } from '../../src/domain/zielbereich-passung.ts';
import {
  ansatzZweck,
  schnittmenge,
  zaehlendePflanzungen,
  type ZaehlendePflanzung,
} from '../../src/domain/zielbereich.ts';
import { netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import {
  ART_BASILIKUM,
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  GEFAESS_AT,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
} from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Sa 9.1.2027 09:00 Zürich (wie tests/e2e/atlas.spec.ts) */
const JETZT = new Date('2027-01-09T08:00:00Z');
const HEUTE = '2027-01-09';
/** Tims Fall: Genoveser in den Löchern 1, 2, 6, 7, 8, gesät 2.1.2027 */
const LOECHER_GENOVESER = [1, 2, 6, 7, 8];
const SAAT_GENOVESER = '2027-01-02';

const SORTE_POURPRE = uid('26', 8);
const PACKUNG_POURPRE = uid('29', 8);
const SORTE_ZITRONE = uid('26', 10);
const PACKUNG_ZITRONE = uid('29', 10);

// ---------------------------------------------------------------------------------------------------------------
// Neue Namen aus dem Vertrag (Plan 363), über den Namensraum geholt
// ---------------------------------------------------------------------------------------------------------------

type MindestensWachstum = (
  teile: Teile,
  platzId: string,
  liste: readonly ZaehlendePflanzung[],
) => ZaehlendePflanzung[];
type HaeufigsterGrund = (liste: readonly Passung[]) => { code: GrundCode; anzahl: number } | undefined;

function mindestensWachstum(teile: Teile, platz: string, liste: readonly ZaehlendePflanzung[]) {
  const f = (zielbereichPassungModul as unknown as { mindestensWachstum?: MindestensWachstum })
    .mindestensWachstum;
  if (typeof f !== 'function')
    throw new Error('mindestensWachstum() fehlt in src/domain/zielbereich-passung.ts (Plan 363)');
  return f(teile, platz, liste);
}

function haeufigsterGrund(liste: readonly Passung[]) {
  const f = (passungModul as unknown as { haeufigsterGrund?: HaeufigsterGrund }).haeufigsterGrund;
  if (typeof f !== 'function')
    throw new Error('haeufigsterGrund() fehlt in src/domain/passung/passung.ts (Plan 363)');
  return f(liste);
}

function grundKurz(): Readonly<Record<GrundCode, string>> {
  const g = (passungModul as unknown as { GRUND_KURZ?: Readonly<Record<GrundCode, string>> }).GRUND_KURZ;
  if (!g) throw new Error('GRUND_KURZ fehlt in src/domain/passung/passung.ts (Plan 363)');
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Testdaten
// ---------------------------------------------------------------------------------------------------------------

type Zeile = Record<string, unknown>;
const o = { storniert_am: null };

const soll = (sorte: string, phase: string, groesse: string, min: number, max: number): Zeile => ({
  sorte_id: sorte,
  phase,
  groesse,
  wert_min: min,
  wert_typ: null,
  wert_max: max,
  text_wert: null,
  herkunft_ebene: 'art',
  evidenzklasse: 'B',
  vermerk: 'keine',
  ec_basis_quelle: groesse === 'ec' ? 'gesamt' : null,
});

const keim = (sorte: string, groesse: string, w: Zeile): Zeile => ({
  sorte_id: sorte,
  phase: 'keimung',
  groesse,
  wert_min: null,
  wert_typ: null,
  wert_max: null,
  text_wert: null,
  herkunft_ebene: 'art',
  ...w,
});

/** weitere Basilikum-Sorte mit Packung und Keimwerten (Vorbild basilikumWissen() in atlas-fixture.ts) */
function basilikumSorte(
  t: Teile,
  e: { sorte: string; packung: string; name: string; nr: number; soll: Zeile[] },
) {
  (t['sorte'] ??= []).push({
    id: uid('25', e.nr),
    sorte_id: e.sorte,
    name: e.name,
    art_id: ART_BASILIKUM,
    kulturtyp: 'blatt',
    gueltig_bis: null,
    ...o,
  });
  (t['v_sollwert'] ??= []).push(
    keim(e.sorte, 'keimart', { text_wert: 'licht' }),
    keim(e.sorte, 'dauer', { wert_min: 5, wert_typ: 7, wert_max: 10 }),
    keim(e.sorte, 'keimtemp', { wert_min: 20, wert_typ: 24, wert_max: 28 }),
    ...e.soll,
  );
  (t['saatgut'] ??= []).push({
    id: e.packung,
    client_id: e.packung,
    sorte_id: e.sorte,
    kaufdatum: '2026-11-20',
    bestand_korn: 100,
    keimfaehigkeit_packung: 0.8,
    erfasst_am: '2026-11-20T10:00:00Z',
    ...o,
  });
  (t['v_keimrate'] ??= []).push({ saatgut_id: e.packung, gesaet: 0, gekeimt: 0, rate_geglaettet: 0.8 });
}

/** Genoveser Anzucht EC 0.4 bis 0.8 (Issue #363, W0-Werte; ersetzt den Wert der Fixture nur in diesen Teilen) */
function genoveserAnzuchtWieW0(t: Teile): void {
  for (const z of t['v_sollwert'] ?? [])
    if (z['sorte_id'] === SORTE_GENOVESER && z['phase'] === 'anzucht' && z['groesse'] === 'ec') {
      z['wert_min'] = 0.4;
      z['wert_max'] = 0.8;
    }
}

interface Stand {
  /** bestätigte Phase der Genoveser in den Löchern 1, 2, 6, 7, 8; undefined = keine Genoveser */
  genoveser?: 'keimung' | 'anzucht';
  /** zusätzlicher Satz: Saattag, Löcher, bestätigte Phase, Sorte */
  dazu?: {
    nr: number;
    sorteId: string;
    kulturform: string;
    saatdatum: string;
    loecher: number[];
    phase: string;
  };
  direktsaatJeLoch?: boolean;
}

/** Anlage AT mit Sollwerten, Pourpre und Zitrone; Genoveser nach `s` in AT-1.1 */
function stand(s: Stand = {}): { t: Teile; genoveser: string[]; dazu: string[] } {
  const t = atlasSollwerte(
    atlasSaatTeile(JETZT, s.direktsaatJeLoch === undefined ? {} : { direktsaatJeLoch: s.direktsaatJeLoch }),
  );
  genoveserAnzuchtWieW0(t);
  basilikumSorte(t, {
    sorte: SORTE_POURPRE,
    packung: PACKUNG_POURPRE,
    name: 'Pourpre',
    nr: 8,
    soll: [
      soll(SORTE_POURPRE, 'anzucht', 'ph', 5.8, 6.5),
      soll(SORTE_POURPRE, 'anzucht', 'ec', 0.4, 0.8),
      soll(SORTE_POURPRE, 'wachstum', 'ph', 5.5, 6.5),
      soll(SORTE_POURPRE, 'wachstum', 'ec', 1.0, 1.6),
      soll(SORTE_POURPRE, 'wachstum', 'wassertemp', 18, 24),
    ],
  });
  basilikumSorte(t, {
    sorte: SORTE_ZITRONE,
    packung: PACKUNG_ZITRONE,
    name: 'Zitrone',
    nr: 10,
    soll: [soll(SORTE_ZITRONE, 'wachstum', 'ph', 5.8, 6.5), soll(SORTE_ZITRONE, 'wachstum', 'ec', 0.5, 0.9)],
  });
  const genoveser = s.genoveser
    ? atlasSatz(t, {
        nr: 1,
        sorteId: SORTE_GENOVESER,
        kulturform: 'dauerkultur_blatt',
        saatdatum: SAAT_GENOVESER,
        loecher: LOECHER_GENOVESER,
        phase: s.genoveser,
      })
    : [];
  const dazu = s.dazu ? atlasSatz(t, s.dazu) : [];
  return { t, genoveser, dazu };
}

const sorten = (t: Teile) => sortenAuswahl(t, JETZT);
function passungVon(liste: readonly SortePassung[], sorteId: string): SortePassung {
  const x = liste.find((p) => p.sorteId === sorteId);
  if (!x) throw new Error(`Sorte ${sorteId} fehlt in sortenPassung()`);
  return x;
}
const phasen = (l: readonly { pflanzungId: string; phase: string }[]) =>
  Object.fromEntries(l.map((p) => [p.pflanzungId, p.phase]));
const alle = (ids: readonly string[], phase: string) => Object.fromEntries(ids.map((id) => [id, phase]));

/** Genoveser Wachstum allein (Fixture): pH 5.5–6.5, EC 1.0–1.6, 18–24 °C */
const WACHSTUM_GENOVESER = {
  art: 'ok',
  ph: { min: 550, max: 650 },
  ec: { min: 100, max: 160 },
  temperatur: { min: 1800, max: 2400 },
};

/** synthetische zählende Pflanzung im Atlas */
const zp = (n: number, phase: string, rolle: ZaehlendePflanzung['rolle'] = 'stehend'): ZaehlendePflanzung =>
  ({
    pflanzungId: uid('68', 900 + n),
    satzId: uid('67', 90 + n),
    sorteId: SORTE_GENOVESER,
    artId: ART_BASILIKUM,
    kulturform: 'dauerkultur_blatt',
    phase,
    rolle,
    netztopfId: uid('61', n),
  }) as ZaehlendePflanzung;

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------------------------------------------
// PA-AK1 Tims Fall
// ---------------------------------------------------------------------------------------------------------------

describe('PA-AK1 Passung im Atlas mit Keimlingen (R2.2, R3.1, Entscheid 0048)', () => {
  it('PA-AK1 fünf Genoveser-Keimlinge in AT-1.1: zielbereichPassung() rechnet Wachstum, Pourpre ist empfohlen ohne P2', () => {
    const { t, genoveser } = stand({ genoveser: 'keimung' });
    // Voraussetzung (R2.2, unverändert): nur Keimlinge stehen, sie zählen alle mit der Phase am Stichtag
    expect(phasen(zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z))).toEqual(alle(genoveser, 'anzucht'));
    // neu: für die Passung mindestens Wachstum
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(zb.zaehlende)).toEqual(alle(genoveser, 'wachstum'));
    expect(zb.schnittmenge).toMatchObject(WACHSTUM_GENOVESER);

    const liste = sortenPassung(t, sorten(t), PLATZ_AT, HEUTE, JETZT, Z);
    const pourpre = passungVon(liste, SORTE_POURPRE);
    expect(pourpre.umsetzenAm).toBe(HEUTE);
    expect(pourpre.passung.gruende).not.toContain('P2');
    expect(pourpre.passung.einstufung).toBe('empfohlen');
    expect(pourpre.passung.texte[0]).toBe('passt: pH 5.5 bis 6.5, EC 1.0 bis 1.6');
    // gleiche Art und gleiche Sorte: auch Genoveser selbst ist empfohlen
    expect(passungVon(liste, SORTE_GENOVESER).passung.einstufung).toBe('empfohlen');
    // nicht alle Sorten «Nicht empfohlen» (der Fehler aus dem Testbetrieb)
    expect(liste.some((p) => p.passung.einstufung !== 'nicht_empfohlen')).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// PA-AK2 Anzucht und gemischte Stände
// ---------------------------------------------------------------------------------------------------------------

describe('PA-AK2 stehende in der Anzucht rechnen für die Passung in Wachstum (R2.2)', () => {
  it('PA-AK2 Genoveser in der Anzucht: Pourpre empfohlen', () => {
    const { t, genoveser } = stand({ genoveser: 'anzucht' });
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(zb.zaehlende)).toEqual(alle(genoveser, 'wachstum'));
    expect(zb.schnittmenge).toMatchObject({ art: 'ok', ec: { min: 100, max: 160 } });
    const pourpre = passungVon(sortenPassung(t, sorten(t), PLATZ_AT, HEUTE, JETZT, Z), SORTE_POURPRE);
    expect(pourpre.passung.einstufung).toBe('empfohlen');
    expect(pourpre.passung.gruende).toEqual([]);
  });

  it('PA-AK2 Keimling neben Pflanze in der Anzucht: beide zählen in Wachstum, Pourpre empfohlen', () => {
    // Genoveser in der Anzucht (1, 2, 6, 7, 8), dazu ein Genoveser-Keimling vom selben Tag in Loch 3: am Stichtag
    // nach phaseAm() nicht mehr Keimung, er zählt mit (R2.2 unverändert)
    const { t, genoveser, dazu } = stand({
      genoveser: 'anzucht',
      dazu: {
        nr: 2,
        sorteId: SORTE_GENOVESER,
        kulturform: 'dauerkultur_blatt',
        saatdatum: SAAT_GENOVESER,
        loecher: [3],
        phase: 'keimung',
      },
    });
    expect(phasen(zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z))).toEqual({
      ...alle(genoveser, 'anzucht'),
      ...alle(dazu, 'anzucht'),
    });
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(zb.zaehlende)).toEqual({ ...alle(genoveser, 'wachstum'), ...alle(dazu, 'wachstum') });
    expect(zb.schnittmenge).toMatchObject({ art: 'ok', ec: { min: 100, max: 160 } });
    const pourpre = passungVon(sortenPassung(t, sorten(t), PLATZ_AT, HEUTE, JETZT, Z), SORTE_POURPRE);
    expect(pourpre.passung.einstufung).toBe('empfohlen');
  });

  it('PA-AK2 Keimling vom Vortag neben Pflanze in der Anzucht: wer zählt, bleibt nach R2.2 (Keimling zählt nicht)', () => {
    const { t, genoveser } = stand({
      genoveser: 'anzucht',
      dazu: {
        nr: 2,
        sorteId: SORTE_GENOVESER,
        kulturform: 'dauerkultur_blatt',
        saatdatum: '2027-01-08',
        loecher: [3],
        phase: 'keimung',
      },
    });
    expect(phasen(zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z).zaehlende)).toEqual(
      alle(genoveser, 'wachstum'),
    );
  });

  it('PA-AK2 zaehlendeFuerPassung() liefert weiter die Phase am Stichtag (anzucht), zielbereichPassung() Wachstum', () => {
    const { t, genoveser } = stand({ genoveser: 'anzucht' });
    const amStichtag = zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(amStichtag)).toEqual(alle(genoveser, 'anzucht'));
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    // dieselben Pflanzungen in derselben Reihenfolge, nur die Phase gehoben
    expect(zb.zaehlende).toEqual(amStichtag.map((p) => ({ ...p, phase: 'wachstum' })));
    expect(zb.stichtag).toBe(HEUTE);
    expect(zb.platzId).toBe(PLATZ_AT);
    expect(zb.schnittmenge).toEqual(schnittmenge(t, PLATZ_AT, zb.zaehlende));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// PA-AK3 Grenzen der Regel
// ---------------------------------------------------------------------------------------------------------------

describe('PA-AK3 mindestensWachstum(): Grenzen der Regel (R2.2, R3.2 P2)', () => {
  it('PA-AK3 Sorte mit Wachstums-EC ohne Schnittmenge zum Wachstums-EC der stehenden ist nicht_empfohlen mit P2', () => {
    // Mooskrause (Petersilie) in der Anzucht in Loch 4: für die Passung Wachstum EC 1.2–1.8; Zitrone Wachstum 0.5–0.9
    const { t, dazu } = stand({
      dazu: {
        nr: 3,
        sorteId: SORTE_MOOSKRAUSE,
        kulturform: 'schnitt',
        saatdatum: SAAT_GENOVESER,
        loecher: [4],
        phase: 'anzucht',
      },
    });
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z);
    expect(phasen(zb.zaehlende)).toEqual(alle(dazu, 'wachstum'));
    expect(zb.schnittmenge).toMatchObject({
      art: 'ok',
      ph: { min: 580, max: 650 },
      ec: { min: 120, max: 180 },
    });
    const zitrone = passungVon(sortenPassung(t, sorten(t), PLATZ_AT, HEUTE, JETZT, Z), SORTE_ZITRONE);
    expect(zitrone.passung.einstufung).toBe('nicht_empfohlen');
    expect(zitrone.passung.gruende[0]).toBe('P2');
    expect(zitrone.passung.texte[0]).toBe('EC: keine Schnittmenge mit 1.2 bis 1.8');
  });

  it('PA-AK3 leere Liste bleibt leer', () => {
    const { t } = stand();
    expect(mindestensWachstum(t, PLATZ_AT, [])).toEqual([]);
  });

  it('PA-AK3 je Phase: Keimung und Anzucht werden Wachstum, Blüte und Fruchtbildung bleiben ihre Phase', () => {
    const { t } = stand();
    const ein = ['keimung', 'anzucht', 'wachstum', 'bluete', 'fruchtbildung_reife'].map((ph, i) =>
      zp(i + 1, ph),
    );
    const kopie = structuredClone(ein);
    const aus = mindestensWachstum(t, PLATZ_AT, ein);
    expect(aus.map((p) => p.phase)).toEqual([
      'wachstum',
      'wachstum',
      'wachstum',
      'bluete',
      'fruchtbildung_reife',
    ]);
    // Reihenfolge, Ids und übrige Felder unverändert
    expect(aus).toEqual(ein.map((p, i) => ({ ...p, phase: aus[i]?.phase })));
    // die Eingabe wird nicht verändert
    expect(ein).toEqual(kopie);
  });

  it('PA-AK3 Blüte und Fruchtbildung bleiben ihre Phase', () => {
    const { t } = stand();
    expect(mindestensWachstum(t, PLATZ_AT, [zp(1, 'bluete'), zp(2, 'fruchtbildung_reife')])).toEqual([
      zp(1, 'bluete'),
      zp(2, 'fruchtbildung_reife'),
    ]);
  });

  it('PA-AK3 Rollen einziehend und gesaet bleiben erhalten und werden ebenfalls gehoben (A1)', () => {
    const { t } = stand();
    const aus = mindestensWachstum(t, PLATZ_AT, [zp(1, 'anzucht', 'einziehend'), zp(2, 'keimung', 'gesaet')]);
    expect(aus).toEqual([zp(1, 'wachstum', 'einziehend'), zp(2, 'wachstum', 'gesaet')]);
  });

  it('PA-AK3 Regal-Gefäss 2.3 (kein jeLoch): Liste unverändert, Phasen wie phaseAm()', () => {
    // 2.3 (DWC, D2) mit Genoveser in der Anzucht in 2.3.1 und einem Petersilie-Keimling in 2.3.2 (Vorbild AT-AK4)
    const { t } = stand();
    const p23 = platzId('2.3');
    const zustand = (nr: number, sorte: string, loch: number, phase: string) => {
      const satz = uid('67', 50 + nr);
      const p = uid('68', 500 + nr);
      (t['satz'] ??= []).push({
        id: satz,
        sorte_id: sorte,
        kulturform: 'schnitt',
        anzuchtort_platz_id: platzId('A1'),
        direktsaat_platz_id: null,
        saatdatum: HEUTE,
        gilt_ab: `${HEUTE}T07:00:00.000Z`,
        ...o,
      });
      (t['pflanzung'] ??= []).push({ id: p, satz_id: satz, gilt_ab: `${HEUTE}T07:00:00.000Z`, ...o });
      (t['v_pflanzung_zustand'] ??= []).push({
        pflanzung_id: p,
        satz_id: satz,
        phase,
        phase_seit: null,
        status: 'aktiv',
        netztopf_id: netztopfId(`2.3.${loch}`),
        platz_id: p23,
        loch_nr: loch,
      });
      return p;
    };
    zustand(1, SORTE_GENOVESER, 1, 'anzucht');
    zustand(2, SORTE_MOOSKRAUSE, 2, 'keimung');
    const amStichtag = zaehlendeFuerPassung(t, p23, HEUTE, JETZT, Z);
    expect(amStichtag.map((p) => p.phase)).toContain('keimung');
    expect(zielbereichPassung(t, p23, HEUTE, JETZT, Z).zaehlende).toEqual(amStichtag);
    expect(mindestensWachstum(t, p23, amStichtag)).toEqual(amStichtag);
    const ein = [zp(1, 'keimung'), zp(2, 'anzucht')];
    expect(mindestensWachstum(t, p23, ein)).toEqual(ein);
  });

  it('PA-AK3 Anlage mit direktsaat_je_loch false: unverändert', () => {
    const { t, genoveser } = stand({ genoveser: 'keimung', direktsaatJeLoch: false });
    const ein = [zp(1, 'keimung'), zp(2, 'anzucht'), zp(3, 'wachstum')];
    expect(mindestensWachstum(t, PLATZ_AT, ein)).toEqual(ein);
    // ohne Atlas-Zeile zählen die Keimlinge mit der Phase am Stichtag, ohne Hebung
    expect(zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z).zaehlende).toEqual(
      zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z),
    );
    expect(genoveser).toHaveLength(5);
  });

  it('PA-AK3 Gefäss mit fester Dosis (kein jeLoch): unverändert', () => {
    const { t } = stand();
    for (const g of t['gefaess'] ?? []) if (g['id'] === GEFAESS_AT) g['feste_dosis'] = true;
    const ein = [zp(1, 'keimung'), zp(2, 'anzucht')];
    expect(mindestensWachstum(t, PLATZ_AT, ein)).toEqual(ein);
  });

  it('PA-AK3 unbekannter Platz: unverändert', () => {
    const { t } = stand();
    const ein = [zp(1, 'keimung')];
    expect(mindestensWachstum(t, uid('6b', 99), ein)).toEqual(ein);
  });

  it('PA-AK3 «ohne» nimmt die eigene Pflanzung weiter heraus (Pfad gefaessPassung)', () => {
    const { t, genoveser } = stand({ genoveser: 'keimung' });
    const [erste, ...rest] = genoveser;
    const zb = zielbereichPassung(t, PLATZ_AT, HEUTE, JETZT, Z, [erste as string]);
    expect(phasen(zb.zaehlende)).toEqual(alle(rest, 'wachstum'));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// TZ Rückdatierung, feste Uhr
// ---------------------------------------------------------------------------------------------------------------

describe('PA-AK1 TZ Saattag in der Vergangenheit (G2, Kalendertage in Zürich)', () => {
  it('PA-AK1 TZ Rückdatierung 3 Tage: Stichtag vor heute, Keimlinge heben weiter auf Wachstum, unabhängig von Date.now()', () => {
    const { t, genoveser } = stand({ genoveser: 'keimung' });
    const saat = '2027-01-06';
    const rechnen = () => {
      const zb = zielbereichPassung(t, PLATZ_AT, saat, JETZT, Z);
      const pourpre = passungVon(sortenPassung(t, sorten(t), PLATZ_AT, saat, JETZT, Z), SORTE_POURPRE);
      return { zb, pourpre };
    };
    const vorher = rechnen();
    expect(vorher.zb.stichtag).toBe(saat);
    expect(phasen(vorher.zb.zaehlende)).toEqual(alle(genoveser, 'wachstum'));
    expect(vorher.zb.schnittmenge).toMatchObject({ art: 'ok', ec: { min: 100, max: 160 } });
    expect(vorher.pourpre.umsetzenAm).toBe(saat);
    expect(vorher.pourpre.passung.einstufung).toBe('empfohlen');
    // Systemuhr weit weg: das Ergebnis hängt nur vom injizierten jetzt ab
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-07-15T22:30:00Z'));
    expect(rechnen()).toEqual(vorher);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// PA-AK4 Bewertung, Ansatz, Spiegel unverändert
// ---------------------------------------------------------------------------------------------------------------

describe('PA-AK4 Bewertung bleibt bei der Atlas-Zeile (R2.2, Entscheid 0048 Punkt 2)', () => {
  it('PA-AK4 nur Keimlinge: Bewertung, Ansatz und Spiegel bleiben in der Phase Anzucht (EC 0.4 bis 0.8)', () => {
    const { t, genoveser } = stand({ genoveser: 'keimung' });
    // Spiegel von v_zielbereich
    expect(zielbereichZeile(t, PLATZ_AT)).toMatchObject({
      ph_min: 5.8,
      ph_max: 6.5,
      ec_min: 0.4,
      ec_max: 0.8,
      zaehlende_pflanzungen: 5,
    });
    // Bewertung, Nachfüllen, Wechsel (zielbereich.ts)
    const zaehlend = zaehlendePflanzungen(t, PLATZ_AT, 'bewertung', JETZT, Z);
    expect(phasen(zaehlend)).toEqual(alle(genoveser, 'anzucht'));
    expect(schnittmenge(t, PLATZ_AT, zaehlend)).toMatchObject({
      art: 'ok',
      ph: { min: 580, max: 650 },
      ec: { min: 40, max: 80 },
    });
    // Ansatz: Zweck Bewertung, nie Direktsaat
    expect(ansatzZweck(t, PLATZ_AT, JETZT, Z)).toBe('bewertung');
    // zaehlendeFuerPassung() unverändert in der Phase am Stichtag (Anzucht)
    expect(phasen(zaehlendeFuerPassung(t, PLATZ_AT, HEUTE, JETZT, Z))).toEqual(alle(genoveser, 'anzucht'));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// haeufigsterGrund() und GRUND_KURZ (PA-AK6, Hinweis über der offenen Liste)
// ---------------------------------------------------------------------------------------------------------------

const ps = (einstufung: Einstufung, gruende: GrundCode[]): Passung => ({
  einstufung,
  gruende,
  texte: [],
  hinweise: [],
  nichtGeprueft: [],
  restbreiteEc: 0,
  abstandMitten: 0,
});

describe('PA-AK6 haeufigsterGrund() und GRUND_KURZ (R3.1, Entscheid 0048 Punkt 3)', () => {
  it('PA-AK6 leere Liste: undefined', () => {
    expect(haeufigsterGrund([])).toBeUndefined();
  });

  it('PA-AK6 nur Empfohlen und Möglich: undefined', () => {
    expect(
      haeufigsterGrund([ps('empfohlen', []), ps('moeglich', ['P8']), ps('moeglich', ['P10'])]),
    ).toBeUndefined();
  });

  it('PA-AK6 gezählt wird nur der erste Grund der «Nicht empfohlen»', () => {
    expect(
      haeufigsterGrund([
        ps('nicht_empfohlen', ['P5', 'P2']),
        ps('nicht_empfohlen', ['P2']),
        ps('nicht_empfohlen', ['P5']),
        ps('moeglich', ['P2']),
      ]),
    ).toEqual({ code: 'P5', anzahl: 2 });
  });

  it('PA-AK6 Gleichstand P2 und P5 je 2: P2 (Tabellenreihenfolge)', () => {
    expect(
      haeufigsterGrund([
        ps('nicht_empfohlen', ['P5']),
        ps('nicht_empfohlen', ['P5']),
        ps('nicht_empfohlen', ['P2']),
        ps('nicht_empfohlen', ['P2']),
      ]),
    ).toEqual({ code: 'P2', anzahl: 2 });
  });

  it('PA-AK6 Gleichstand je einmal: der frühere Code der Tabelle, unabhängig von der Reihenfolge der Liste', () => {
    // «P10» steht als Zeichenfolge vor «P2», in der Tabelle R3.2 danach
    expect(haeufigsterGrund([ps('nicht_empfohlen', ['P10']), ps('nicht_empfohlen', ['P2'])])).toEqual({
      code: 'P2',
      anzahl: 1,
    });
    expect(haeufigsterGrund([ps('nicht_empfohlen', ['P6']), ps('nicht_empfohlen', ['P1'])])).toEqual({
      code: 'P1',
      anzahl: 1,
    });
    expect(haeufigsterGrund([ps('nicht_empfohlen', ['P6']), ps('nicht_empfohlen', ['P3'])])).toEqual({
      code: 'P3',
      anzahl: 1,
    });
  });

  it('PA-AK6 P5 dreimal gegen P2 zweimal: P5 mit anzahl 3', () => {
    expect(
      haeufigsterGrund([
        ps('nicht_empfohlen', ['P2']),
        ps('nicht_empfohlen', ['P5']),
        ps('nicht_empfohlen', ['P5']),
        ps('nicht_empfohlen', ['P2']),
        ps('nicht_empfohlen', ['P5']),
      ]),
    ).toEqual({ code: 'P5', anzahl: 3 });
  });

  it('PA-AK6 «Nicht empfohlen» ohne Grund wird übersprungen', () => {
    expect(haeufigsterGrund([ps('nicht_empfohlen', [])])).toBeUndefined();
    expect(haeufigsterGrund([ps('nicht_empfohlen', []), ps('nicht_empfohlen', ['P6'])])).toEqual({
      code: 'P6',
      anzahl: 1,
    });
  });

  it('PA-AK6 Tims Fall: 22 Sorten mit P2 ergeben P2 mit anzahl 22', () => {
    const liste = Array.from({ length: 22 }, () => ps('nicht_empfohlen', ['P2']));
    expect(haeufigsterGrund(liste)).toEqual({ code: 'P2', anzahl: 22 });
  });

  it('PA-AK6 GRUND_KURZ hat alle elf Codes mit dem Text aus dem Plan', () => {
    const g = grundKurz();
    expect(Object.keys(g).sort()).toEqual(
      ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11'].sort(),
    );
    expect(g).toEqual({
      P1: 'Betriebsart passt nicht',
      P2: 'pH oder EC passt nicht zu den stehenden Pflanzen',
      P3: 'kein freies Loch',
      P4: 'Schossgefahr beim Licht',
      P5: 'zu hoch für den Bereich',
      P6: 'Wasser zu warm',
      P7: 'beide pythiumanfällig',
      P8: 'bleibt länger als die Leitkultur',
      P9: 'wird beschattet',
      P10: 'EC-Mitte weicht ab',
      P11: 'zu wenig Liter je Pflanze',
    });
  });
});
