// Nachfüllen ohne Dünger bis zur Keimung (Issue #410, Plan 410; LK-AK4; Konzept R4.9, R4.10, v1.26 E61; Entscheid 0064
// «Umsetzung»: auch das Nachfüllen rechnet im Atlas bis zur Keimung nur Wasser). Blatt «Nachfüllen» am Gefäss
// (nachfuellBlatt), Schritt im Rundgang (nachfuellSchritt), Kratky belüftet (kratkySchritt, kratkyErgebnis) und der
// Vorgang «Nachgefüllt». Injizierte Uhr Sa 9.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Teile aus
// tests/unit/atlas-fixture.ts; Sollwerte dort (Basilikum Anzucht EC 0.9–1.6). Keine Personendaten.
//
// Vertrag (Plan 410 «Betroffene Dateien»): dosisVon() nimmt bei Rechnungseingaben.ohneDuenger D_Ansatz = 0;
// rechnenAb() und kratkySchritt() liefern dann «nur Wasser», ohne Mengen und ohne Position.
import { describe, expect, it } from 'vitest';
import {
  kratkyErgebnis,
  kratkySchritt,
  nachfuellBlatt,
  nachfuellSchritt,
  nachfuellVorgang,
  type MessungZeile,
} from '../../src/domain/rundgang/nachfuellen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { uid, type Teile } from '../fixtures/regal.ts';
import { atlasSaatTeile, atlasSatz, atlasSollwerte, PLATZ_AT, SORTE_GENOVESER } from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00.000Z');
/** heute 08:00 Zürich */
const GEMESSEN = '2027-01-09T07:00:00.000Z';

/** Atlas AT-1.1 mit 9 × Basilikum in der Keimung; mit `gekeimt` dazu eine Pflanze in der Anzucht */
function atlas(e: { gekeimt?: boolean; betriebsart?: string } = {}): Teile {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-30',
    loecher: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    phase: 'keimung',
  });
  if (e.gekeimt)
    atlasSatz(t, {
      nr: 2,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2026-12-28',
      loecher: [10],
      phase: 'anzucht',
    });
  if (e.betriebsart)
    for (const g of t['gefaess'] ?? []) if (g['platz_id'] === PLATZ_AT) g['betriebsart'] = e.betriebsart;
  return t;
}

/** Messung heute 08:00 Zürich in AT-1.1; EC 0.30 liegt unter jedem Band der Fixture */
function messung(t: Teile, ec = 0.3, fuellstand: string | null = null): MessungZeile {
  const id = uid('5f', 41);
  const m = {
    id,
    client_id: id,
    platz_id: PLATZ_AT,
    messart: 'aufgabe',
    ph: 6.0,
    ec,
    temperatur: 20,
    fuellstand,
    ansatz_id: null,
    gilt_ab: GEMESSEN,
    storniert_am: null,
  };
  (t['messung'] ??= []).push(m);
  return m;
}

const summe = (m: { grow: number; micro_hard_water: number; bloom: number } | undefined) =>
  (m?.grow ?? 0) + (m?.micro_hard_water ?? 0) + (m?.bloom ?? 0);

describe('LK-AK4 Nachfüllen bei nur Keimlingen im Atlas: nur Wasser (R4.9, R4.10)', () => {
  it('LK-AK4 Blatt und Rundgang nur Wasser trotz EC unter Band', () => {
    // Blatt am Gefäss
    const t = atlas();
    const m = messung(t);
    const b = nachfuellBlatt(t, PLATZ_AT, 2, JETZT, Z);
    expect(b.ausgang.art).not.toBe('keine');
    expect(b.ergebnis).toBeDefined();
    expect(b.ergebnis?.nurWasser).toBe(true);
    expect(b.ergebnis?.mengen).toEqual({ grow: 0, micro_hard_water: 0, bloom: 0 });
    expect(b.ergebnis?.dMlL).toBe(0);
    // EC nach dem Nachfüllen: nur Wasser verdünnt
    expect(b.ecErwartet).toBeDefined();

    // Schritt im Rundgang mit der eben gespeicherten Messung
    const r = nachfuellSchritt(t, PLATZ_AT, m, 2, JETZT, Z);
    expect('mengen' in r).toBe(true);
    if (!('mengen' in r)) return;
    expect(r.nurWasser).toBe(true);
    expect(summe(r.mengen)).toBe(0);

    // «Nachgefüllt» schreibt nur den Kopf, keine Düngerposition
    let n = 0;
    const ids = () => {
      n += 1;
      return `4f000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    };
    const v = nachfuellVorgang(
      { platzId: PLATZ_AT, liter: 2, ergebnis: r, volumenL: 8, ecErwartet: 45, ecWasser: 50 },
      ids,
      JETZT,
    );
    expect(v.map((s) => s.tabelle)).toEqual(['naehrloesungsansatz']);
  });

  it('LK-AK4 Kratky belüftet unter ⅓ mit nur Keimlingen: nur Wasser, keine halbe Konzentration', () => {
    const t = atlas({ betriebsart: 'kratky_belueftet' });
    const m = messung(t, 0.3, 'unter_drittel');
    expect(kratkySchritt(t, PLATZ_AT, m, Z).art).toBe('nur_wasser');
    expect(kratkyErgebnis(t, PLATZ_AT, m, 2, Z)).toBeUndefined();
  });

  it('LK-AK4 nach Keimung wieder Dünger', () => {
    const t = atlas({ gekeimt: true });
    const m = messung(t);
    const b = nachfuellBlatt(t, PLATZ_AT, 2, JETZT, Z);
    expect(b.ergebnis?.nurWasser).toBe(false);
    expect(summe(b.ergebnis?.mengen)).toBeGreaterThan(0);
    // 1 : 1 : 1 wie in der Anzucht (GR-AK7)
    expect(b.ergebnis?.mengen.micro_hard_water).toBe(b.ergebnis?.mengen.grow);
    const r = nachfuellSchritt(t, PLATZ_AT, m, 2, JETZT, Z);
    expect('mengen' in r && summe(r.mengen)).toBeGreaterThan(0);

    const k = atlas({ gekeimt: true, betriebsart: 'kratky_belueftet' });
    const km = messung(k, 0.3, 'unter_drittel');
    expect(kratkySchritt(k, PLATZ_AT, km, Z).art).toBe('halbe_konzentration');
    expect(summe(kratkyErgebnis(k, PLATZ_AT, km, 2, Z)?.mengen)).toBeGreaterThan(0);
  });
});
