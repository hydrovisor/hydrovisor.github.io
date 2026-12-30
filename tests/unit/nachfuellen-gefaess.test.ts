// Nachfüllen am Gefäss (Issue #369, Plan 369 Testliste «Unit tests/unit/nachfuellen-gefaess.test.ts»; GR-AK2, GR-AK3,
// GR-AK5, Unit-Zusatz zu GR-AK4; Konzept R4.9, R4.4, R4.11, R10.3, 8.1 Regel 2; Entscheid 0051 Punkt 2). Injizierte Uhr
// Di 12.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Regal R aus tests/fixtures/rundgang.ts (2.1 DWC 30 l, Zielbereich
// EC 1.0–1.4, ECWasser 0.50, k 0.300). Keine Personendaten.
//
// Vertrag (Plan 369 «Signaturen und Datenflüsse»), Einheiten wie rechner.ts (EC Hundertstel, Volumen Hundertstel l,
// Mengen Zehntel ml, k Tausendstel):
//   src/domain/rechner-nachfuellen.ts
//     ausgangEc({ platzId, messungen, ansaetze }, jetzt, zeitzone): Ausgang
//       { art: 'messung'; ec; giltAb; alterTage: 0; messungId } | { art: 'schaetzung'; quelle: 'messung' | 'gerechnet';
//       ec; giltAb; alterTage; messungId? } | { art: 'keine'; grund: 'keine_messung' | 'nachfuellen_ohne_rechnung' }
//     ecNachNachfuellen({ volumen, nachgefuellt, ec1, ecWasser, k, mengen }): number
//       = rund((ec1 · (V − V2) + ecWasser · V2 + Σ k_i · m_i) / V), kaufmännisch
//   src/domain/rundgang/nachfuellen.ts
//     nachfuellBlatt(teile, platzId, liter (l), jetzt, zeitzone): { ausgang; letzte?; maxLiter (l); ecWasser;
//       ergebnis?; ecErwartet?; … }
//     nachfuellErwartung(teile, platzId, ec1, liter, ergebnis, jetzt, zeitzone): { ecErwartet; ecWasser }
//     nachfuellVorgang({ …, ecErwartet?, ecWasser? }, ids, jetzt): Kopf mit ec_erwartet_final und ec_wasser
//
// Rechenbeispiel GR-AK2 (nachgerechnet): V 8 l, V2 2 l, Wasser 0.50, k 0.3, Wachstum (D 3.60), Band 1.10–1.50 (Ziel
// 1.30), D_Ansatz 3.60. EC 1.20: d = (1.30 · 8 − 1.20 · 6 − 0.50 · 2) / (0.3 · 2) = 3.667 ml/L → Grow 3.7, Micro 2.4,
// Bloom 1.2 ml; erwartete EC (1.20 · 6 + 0.50 · 2 + 0.3 · 7.3) / 8 = 1.2988 → 1.30. EC 1.40: d = 1.667 → 1.7 / 1.1 /
// 0.6 ml; erwartete EC 1.3025 → 1.30. EC 1.60: Zähler negativ → nur Wasser; erwartete EC (9.6 + 1.0) / 8 = 1.325 →
// 1.33 (kaufmännisch).
import { describe, expect, it } from 'vitest';
import { vorgangPruefen } from '../../src/domain/datenpfad/erfassung.ts';
import { HERSTELLERDOSIS } from '../../src/domain/rechner.ts';
import {
  ausgangEc,
  ecNachNachfuellen,
  nachfuellen,
  type NachfuellErgebnis,
} from '../../src/domain/rechner-nachfuellen.ts';
import {
  nachfuellBlatt,
  nachfuellErwartung,
  nachfuellSchritt,
  nachfuellVorgang,
} from '../../src/domain/rundgang/nachfuellen.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangMessungDazu, rundgangTeile, VOLUMEN_21_L } from '../fixtures/rundgang.ts';

const ZONE = 'Europe/Zurich';
const P = platzId('2.1');
const P21 = P;
const ANDERER = platzId('2.2');
const K = { grow: 300, micro_hard_water: 300, bloom: 300 } as const;

/** Uhrzeit am 12.1.2027 in Zürich (MEZ, UTC+1) als ISO-Text */
const zh = (hhmm: string, tag = 12) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(Date.UTC(2027, 0, tag, h - 1, m)).toISOString();
};

/** gemeinsame Eingabe GR-AK2 (Plan 369 Testliste) */
const ak2 = (ec1: number) =>
  nachfuellen({
    volumen: 800,
    nachgefuellt: 200,
    ec1,
    ecWasser: 50,
    zielbereich: { min: 110, max: 150 },
    k: K,
    dosis: HERSTELLERDOSIS.wachstum,
    dAnsatz: 360,
    istStation: false,
    ueberHerstellerdosisBestaetigt: false,
  });

type MessungEc = Parameters<typeof ausgangEc>[0]['messungen'][number];
type NachfuellKopf = Parameters<typeof ausgangEc>[0]['ansaetze'][number];

let nr = 0;
function messung(giltAb: string, ec: number | string | null, e: Partial<MessungEc> = {}): MessungEc {
  nr += 1;
  return {
    id: uid('57', nr),
    platz_id: P,
    gilt_ab: giltAb,
    messart: 'rundgang',
    ec,
    storniert_am: null,
    ...e,
  } as MessungEc;
}

function kopf(begonnenAm: string, ecErwartet: number | string | null, e: Partial<NachfuellKopf> = {}) {
  nr += 1;
  return {
    id: uid('58', nr),
    platz_id: P,
    typ: 'nachfuellen',
    begonnen_am: begonnenAm,
    ec_erwartet_final: ecErwartet,
    storniert_am: null,
    ...e,
  } as NachfuellKopf;
}

const ausgang = (messungen: MessungEc[], ansaetze: NachfuellKopf[] = [], jetzt = JETZT) =>
  ausgangEc({ platzId: P, messungen, ansaetze }, jetzt, ZONE);

/** Kopf eines Nachfüllens im Bündel (wie nach «Nachgefüllt» am Gefäss) */
function kopfImBuendel(t: Teile, begonnenAm: string, ecErwartet: number, n = 1): void {
  const id = uid('59', n);
  (t['naehrloesungsansatz'] ??= []).push({
    id,
    client_id: id,
    platz_id: P21,
    typ: 'nachfuellen',
    status: 'abgeschlossen',
    begonnen_am: begonnenAm,
    gilt_ab: begonnenAm,
    nachgefuellt_l: 2,
    volumen_l: VOLUMEN_21_L,
    ec_erwartet_final: ecErwartet,
    ec_wasser: 0.5,
    war_faellig_am: null,
    aufgabe_schluessel: null,
    storniert_am: null,
  });
}

type Messzeile = Parameters<typeof nachfuellSchritt>[2];
const alsErgebnis = (r: ReturnType<typeof nachfuellSchritt>): NachfuellErgebnis => {
  if ('art' in r && r.art === 'neue_messung_noetig') throw new Error('neue Messung nötig');
  return r as NachfuellErgebnis;
};

describe('GR-AK2 Rechnung nach R4.9 mit Liter in halben Litern', () => {
  it('GR-AK2 V 8 l, 2 l, Wasser 0.50, k 0.3, Wachstum, Ziel 1.30: EC 1.20, 1.40, 1.60', () => {
    const r120 = ak2(120);
    expect(r120.nurWasser).toBe(false);
    expect(r120.mengen).toEqual({ grow: 37, micro_hard_water: 24, bloom: 12 });
    for (const c of ['grow', 'micro_hard_water', 'bloom'] as const)
      expect(r120.messmittel[c].spritzeMl, c).toBe(5);
    const r140 = ak2(140);
    expect(r140.nurWasser).toBe(false);
    expect(r140.mengen).toEqual({ grow: 17, micro_hard_water: 11, bloom: 6 });
    const r160 = ak2(160);
    expect(r160.nurWasser).toBe(true);
    expect(r160.mengen).toEqual({ grow: 0, micro_hard_water: 0, bloom: 0 });
    expect(r160.hinweise.map((h) => h.code)).toContain('nur_wasser');
  });

  it('GR-AK2 nachfuellBlatt rechnet mit Liter in halben Litern wie nachfuellen()', () => {
    const t = rundgangTeile({ orte: ['2.1'] });
    const m = rundgangMessungDazu(t, {
      kennung: '2.1',
      ec: 1.1,
      giltAb: zh('08:00'),
    }) as unknown as Messzeile;
    const b = nachfuellBlatt(t, P21, 2.5, JETZT, ZONE);
    const schritt = alsErgebnis(nachfuellSchritt(t, P21, m, 2.5, JETZT, ZONE));
    expect(b.ausgang).toMatchObject({ art: 'messung', ec: 110, alterTage: 0 });
    expect(b.maxLiter).toBe(30);
    expect(b.ecWasser).toBe(50);
    expect(b.ergebnis?.mengen).toEqual(schritt.mengen);
    expect(b.ergebnis?.dMlL).toBe(schritt.dMlL);
    // halbe Liter zählen: 2.0 l ergibt andere Mengen als 2.5 l
    const b20 = nachfuellBlatt(t, P21, 2, JETZT, ZONE);
    expect(b20.ergebnis?.mengen).toEqual(alsErgebnis(nachfuellSchritt(t, P21, m, 2, JETZT, ZONE)).mengen);
    expect(b20.ergebnis?.mengen.grow).toBeLessThan(b.ergebnis?.mengen.grow ?? 0);
    // erwartete EC aus den gerundeten Mengen (R4.11)
    expect(b.ecErwartet).toBe(
      ecNachNachfuellen({
        volumen: 3000,
        nachgefuellt: 250,
        ec1: 110,
        ecWasser: 50,
        k: K,
        mengen: b.ergebnis?.mengen ?? { grow: 0, micro_hard_water: 0, bloom: 0 },
      }),
    );
    // ohne Liter keine Rechnung
    expect(nachfuellBlatt(t, P21, 0, JETZT, ZONE).ergebnis).toBeUndefined();
  });
});

describe('GR-AK3 Messung oder Schätzung (Kalendertage Zürich)', () => {
  it('GR-AK3 Messung von heute → Messung', () => {
    const m = messung('2027-01-12T07:00:00.000Z', 1.2);
    expect(ausgang([m])).toEqual({
      art: 'messung',
      ec: 120,
      giltAb: '2027-01-12T07:00:00.000Z',
      alterTage: 0,
      messungId: m.id,
    });
    // Text aus PostgREST (numeric) zählt gleich
    expect(ausgang([messung('2027-01-12T07:00:00.000Z', '1.25')])).toMatchObject({ art: 'messung', ec: 125 });
  });

  it('GR-AK3 TZ Messung vom Vortag kurz vor Mitternacht Zürich → Schätzung mit Alter 1', () => {
    // 11.1. 23:59 Zürich
    const vortag = messung('2027-01-11T22:59:00.000Z', 1.2);
    expect(ausgang([vortag])).toMatchObject({
      art: 'schaetzung',
      quelle: 'messung',
      ec: 120,
      alterTage: 1,
      messungId: vortag.id,
    });
    // 12.1. 00:01 Zürich: von heute
    expect(ausgang([messung('2027-01-11T23:01:00.000Z', 1.2)])).toMatchObject({
      art: 'messung',
      alterTage: 0,
    });
    // 9.1.: drei Kalendertage
    expect(ausgang([messung('2027-01-09T08:00:00.000Z', 1.2)])).toMatchObject({
      art: 'schaetzung',
      quelle: 'messung',
      alterTage: 3,
    });
    // die jüngste Messung zählt, nicht die erste der Liste
    expect(
      ausgang([messung('2027-01-09T08:00:00.000Z', 1.0), messung('2027-01-11T08:00:00.000Z', 1.3)]),
    ).toMatchObject({ ec: 130, alterTage: 1 });
  });

  it('GR-AK3 ohne EC keine Mengen', () => {
    expect(ausgang([])).toEqual({ art: 'keine', grund: 'keine_messung' });
    // nur pH (EC leer) zählt nicht; fällt auf die ältere Messung mit EC zurück
    expect(ausgang([messung('2027-01-12T07:00:00.000Z', null)])).toEqual({
      art: 'keine',
      grund: 'keine_messung',
    });
    expect(
      ausgang([messung('2027-01-10T08:00:00.000Z', 1.1), messung('2027-01-12T07:00:00.000Z', null)]),
    ).toMatchObject({ art: 'schaetzung', ec: 110, alterTage: 2 });
    // Frischwassermessung am Platz zählt nicht
    expect(
      ausgang([messung('2027-01-12T07:00:00.000Z', 0.5, { messart: 'frischwasser' } as Partial<MessungEc>)]),
    ).toEqual({ art: 'keine', grund: 'keine_messung' });
    // stornierte Messung zählt nicht
    expect(
      ausgang([
        messung('2027-01-12T07:00:00.000Z', 1.2, {
          storniert_am: '2027-01-12T07:05:00.000Z',
        } as Partial<MessungEc>),
      ]),
    ).toEqual({ art: 'keine', grund: 'keine_messung' });
    // Messung eines anderen Platzes zählt nicht
    expect(ausgang([messung('2027-01-12T07:00:00.000Z', 1.2, { platz_id: ANDERER })])).toEqual({
      art: 'keine',
      grund: 'keine_messung',
    });
    // Messung nach jetzt zählt nicht
    expect(
      ausgang([messung('2027-01-10T08:00:00.000Z', 1.1), messung('2027-01-12T09:00:00.000Z', 1.3)]),
    ).toMatchObject({ art: 'schaetzung', ec: 110 });
    // nachfuellBlatt ohne Messung von 2.1 (die Messung vom 10.1. entfernt): kein Ergebnis
    const t = rundgangTeile({ orte: ['2.1'] });
    t['messung'] = (t['messung'] ?? []).filter((z) => z['platz_id'] !== P21);
    const b = nachfuellBlatt(t, P21, 2, JETZT, ZONE);
    expect(b.ausgang).toEqual({ art: 'keine', grund: 'keine_messung' });
    expect(b.ergebnis).toBeUndefined();
    expect(b.ecErwartet).toBeUndefined();
  });
});

describe('GR-AK5 gerechnete EC nach dem Nachfüllen (8.1 Regel 2)', () => {
  it('GR-AK5 nach dem Nachfüllen gilt 1.30 gerechnet bis zur nächsten Messung', () => {
    const e = { volumen: 800, nachgefuellt: 200, ecWasser: 50, k: K };
    expect(ecNachNachfuellen({ ...e, ec1: 120, mengen: { micro_hard_water: 24, grow: 37, bloom: 12 } })).toBe(
      130,
    );
    expect(ecNachNachfuellen({ ...e, ec1: 140, mengen: { micro_hard_water: 11, grow: 17, bloom: 6 } })).toBe(
      130,
    );
    // 132.5 → 133 (kaufmännisch)
    expect(ecNachNachfuellen({ ...e, ec1: 160, mengen: { micro_hard_water: 0, grow: 0, bloom: 0 } })).toBe(
      133,
    );
    // k je Komponente: (72000 + 10000 + 400 · 37 + 300 · 24 + 200 · 12) / 800 = 133
    expect(
      ecNachNachfuellen({
        ...e,
        k: { grow: 400, micro_hard_water: 300, bloom: 200 },
        ec1: 120,
        mengen: { micro_hard_water: 24, grow: 37, bloom: 12 },
      }),
    ).toBe(133);
    // Mischung V1 / V2: (100 · 400 + 50 · 400) / 800 = 75
    expect(
      ecNachNachfuellen({
        volumen: 800,
        nachgefuellt: 400,
        ec1: 100,
        ecWasser: 50,
        k: K,
        mengen: { micro_hard_water: 0, grow: 0, bloom: 0 },
      }),
    ).toBe(75);

    const m = messung(zh('07:00'), 1.2);
    const k = kopf(zh('08:00'), 1.3);
    expect(ausgang([m], [k])).toEqual({
      art: 'schaetzung',
      quelle: 'gerechnet',
      ec: 130,
      giltAb: zh('08:00'),
      alterTage: 0,
    });
    // neue Messung nach dem Nachfüllen gilt
    const neu = messung(zh('08:30'), 1.25);
    expect(ausgang([m, neu], [k])).toMatchObject({ art: 'messung', ec: 125, messungId: neu.id });
    // A2: Messung und Nachfüllen zur selben Zeit → die Messung
    const gleichzeitig = messung(zh('08:00'), 1.22);
    expect(ausgang([m, gleichzeitig], [k])).toMatchObject({ art: 'messung', ec: 122 });
    // ein Nachfüllen vom Vortag: gerechnet mit Alter 1
    expect(ausgang([messung(zh('07:00', 11), 1.2)], [kopf(zh('08:00', 11), 1.3)])).toMatchObject({
      art: 'schaetzung',
      quelle: 'gerechnet',
      ec: 130,
      alterTage: 1,
    });
    // ein Ansatz anderen Typs (Neuansatz) zählt nicht als Nachfüllen
    expect(ausgang([m], [kopf(zh('08:00'), 1.3, { typ: 'neuansatz' })])).toMatchObject({
      art: 'messung',
      ec: 120,
    });
    // Nachfüllen eines anderen Platzes zählt nicht
    expect(ausgang([m], [kopf(zh('08:00'), 1.3, { platz_id: ANDERER })])).toMatchObject({
      art: 'messung',
      ec: 120,
    });
  });

  it('GR-AK5 zweites Nachfüllen rechnet mit der gerechneten EC und bleibt Schätzung', () => {
    const m = messung(zh('07:00'), 1.2);
    expect(ausgang([m], [kopf(zh('08:00'), 1.3), kopf(zh('08:30'), '1.28')])).toMatchObject({
      art: 'schaetzung',
      quelle: 'gerechnet',
      ec: 128,
      giltAb: zh('08:30'),
    });
    // Reihenfolge der Liste egal: der jüngste Kopf zählt
    expect(ausgang([m], [kopf(zh('08:30'), 1.28), kopf(zh('08:00'), 1.3)])).toMatchObject({ ec: 128 });

    // Blatt an 2.1: Messung 07:00 (EC 1.25), Nachfüllen 08:00 mit ec_erwartet_final 1.20 → EC1 = 1.20
    const t = rundgangTeile({ orte: ['2.1'] });
    rundgangMessungDazu(t, { kennung: '2.1', ec: 1.25, giltAb: zh('07:00') });
    kopfImBuendel(t, zh('08:00'), 1.2);
    const b = nachfuellBlatt(t, P21, 2, JETZT, ZONE);
    expect(b.ausgang).toMatchObject({ art: 'schaetzung', quelle: 'gerechnet', ec: 120 });
    // gleiche Mengen wie nachfuellSchritt() mit einer Messung EC 1.20 nach demselben Nachfüllen
    const t2 = rundgangTeile({ orte: ['2.1'] });
    kopfImBuendel(t2, zh('08:00'), 1.2);
    const m120 = rundgangMessungDazu(t2, {
      kennung: '2.1',
      ec: 1.2,
      giltAb: zh('08:30'),
    }) as unknown as Messzeile;
    const schritt = alsErgebnis(nachfuellSchritt(t2, P21, m120, 2, JETZT, ZONE));
    expect(b.ergebnis?.mengen).toEqual(schritt.mengen);
    expect(b.ecErwartet).toBeDefined();
  });

  it('GR-AK5 Rückgängig: wieder die Messung davor', () => {
    const m = messung(zh('07:00'), 1.2);
    // storniertes Nachfüllen fällt heraus
    expect(ausgang([m], [kopf(zh('08:00'), 1.3, { storniert_am: zh('08:05') })])).toMatchObject({
      art: 'messung',
      ec: 120,
      messungId: m.id,
    });
    // Storno des letzten von zwei Nachfüllungen: wieder das erste
    expect(
      ausgang([m], [kopf(zh('08:00'), 1.3), kopf(zh('08:30'), 1.28, { storniert_am: zh('08:35') })]),
    ).toMatchObject({ art: 'schaetzung', quelle: 'gerechnet', ec: 130 });
    // RF Altbestand (Demo S3, Rundgang ohne Erwartung): Nachfüllen ohne ec_erwartet_final jünger als die Messung
    expect(ausgang([m], [kopf(zh('08:00'), null)])).toEqual({
      art: 'keine',
      grund: 'nachfuellen_ohne_rechnung',
    });
    // Nachfüllen nach jetzt zählt nicht
    expect(ausgang([m], [kopf(zh('09:30'), 1.3)])).toMatchObject({ art: 'messung', ec: 120 });
    // genau jetzt zählt
    expect(ausgang([m], [kopf(zh('09:00'), 1.3)])).toMatchObject({ art: 'schaetzung', ec: 130 });
  });
});

describe('GR-AK4 Vorgang «Nachgefüllt» (Unit-Zusatz)', () => {
  it('GR-AK4 nachfuellVorgang mit ecErwartet: Kopf mit ec_erwartet_final und ec_wasser, ohne Aufgabe, drei Positionen', () => {
    const ergebnis = ak2(120);
    let n = 0;
    const ids = () => uid('5e', (n += 1));
    const v = nachfuellVorgang(
      { platzId: P21, liter: 2, ergebnis, volumenL: VOLUMEN_21_L, ecErwartet: 130, ecWasser: 50 },
      ids,
      JETZT,
    );
    const neu = v.filter((s) => s.art === 'neu');
    const kopfSchritt = neu.find((s) => s.tabelle === 'naehrloesungsansatz');
    expect(kopfSchritt?.art === 'neu' ? kopfSchritt.felder : undefined).toMatchObject({
      platz_id: P21,
      typ: 'nachfuellen',
      nachgefuellt_l: 2,
      volumen_l: VOLUMEN_21_L,
      ec_erwartet_final: 1.3,
      ec_wasser: 0.5,
    });
    const felder = (kopfSchritt?.art === 'neu' ? kopfSchritt.felder : {}) as Record<string, unknown>;
    expect('war_faellig_am' in felder).toBe(false);
    expect('aufgabe_schluessel' in felder).toBe(false);
    const positionen = neu.filter((s) => s.tabelle === 'ansatz_position');
    expect(positionen).toHaveLength(3);
    const ml = Object.fromEntries(
      positionen.map((s) => (s.art === 'neu' ? [s.felder['produkt_id'], s.felder['soll_ml']] : ['', 0])),
    );
    expect(ml).toEqual({ micro_hard_water: 2.4, grow: 3.7, bloom: 1.2 });
    for (const s of positionen) if (s.art === 'neu') expect(s.felder['bezugsvolumen_l']).toBe(2);
    expect(vorgangPruefen(v)).toEqual([]);

    // ohne ecErwartet bleibt der Kopf wie bisher (Rundgang ohne Erwartung)
    const ohne = nachfuellVorgang({ platzId: P21, liter: 2, ergebnis, volumenL: VOLUMEN_21_L }, ids, JETZT);
    const k = ohne.find((s) => s.art === 'neu' && s.tabelle === 'naehrloesungsansatz');
    const f = (k?.art === 'neu' ? k.felder : {}) as Record<string, unknown>;
    expect('ec_erwartet_final' in f).toBe(false);
    expect('ec_wasser' in f).toBe(false);
  });

  it('GR-AK4 nachfuellErwartung rechnet für den Rundgang wie das Blatt', () => {
    const t = rundgangTeile({ orte: ['2.1'] });
    rundgangMessungDazu(t, { kennung: '2.1', ec: 1.1, giltAb: zh('08:00') });
    const b = nachfuellBlatt(t, P21, 2, JETZT, ZONE);
    const e = nachfuellErwartung(t, P21, 110, 2, b.ergebnis, JETZT, ZONE);
    expect(e).toEqual({ ecErwartet: b.ecErwartet, ecWasser: 50 });
  });
});
