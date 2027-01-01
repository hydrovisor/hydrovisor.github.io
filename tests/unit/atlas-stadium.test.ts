// Stadium im Atlas (Issue #369, Plan 369 Testliste «Unit tests/unit/atlas-stadium.test.ts»; GR-AK7; Konzept R4.3,
// R2.2 Zeile «Gefäss mit Direktsaat je Loch», Entscheid 0051 Punkt 4, Plan 369 A6). Injizierte Uhr Di 5.1.2027 09:00
// Zürich, Zeitzone Europe/Zurich. Teile aus tests/unit/atlas-fixture.ts (atlasSaatTeile, atlasSollwerte, atlasSatz;
// Sollwerte siehe Kopf der Fixture). Keine Personendaten.
//
// Regel: Im Gefäss mit Direktsaat je Loch (Anlage direktsaat_je_loch, Gefäss ohne feste Dosis) setzt stadiumEingabe()
// direktsaat: false; herstellerstadium() folgt der bestätigten Phase der Leitkultur: Keimung und Anzucht →
// «1. echte Blätter» (Grow : Micro : Bloom = 1.0 : 1.0 : 1.0 ml/L), Wachstum → «Wachstum» (1.8 : 1.2 : 0.6 ml/L).
// Seit Entscheid 0064 (Plan 410, LK-AK2, LK-AK4) gibt es bei nur Keimlingen keinen Dünger: Rechnung und Nachfüllen mit
// Dosis 0, nur Wasser.
// Direktsaat im Regal (Kratky, kein Direktsaat je Loch) rechnet weiter ab dem Saattag in Wachstum.
import { describe, expect, it } from 'vitest';
import { rechnen, rechnungEingaben } from '../../src/domain/abhakliste/rechnung.ts';
import { nachfuellBlatt } from '../../src/domain/rundgang/nachfuellen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { ansatzGrundlage } from '../../src/domain/zielbereich-leitkultur.ts';
import { uid, type Teile } from '../fixtures/regal.ts';
import { platzId as zbPlatz, satzDazu, ZB_JETZT, zielbereichTeile } from '../fixtures/zielbereich.ts';
import {
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
} from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Di 5.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-05T08:00:00.000Z');

function atlas(phase: string, e: { direktsaatJeLoch?: boolean } = {}): Teile {
  const t = atlasSollwerte(
    atlasSaatTeile(JETZT, e.direktsaatJeLoch === undefined ? {} : { direktsaatJeLoch: e.direktsaatJeLoch }),
  );
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-28',
    loecher: [1, 2, 3],
    phase,
  });
  return t;
}

/** Messung heute 08:00 Zürich in AT-1.1 */
function messungHeute(t: Teile, ec: number): void {
  const id = uid('5f', 1);
  (t['messung'] ??= []).push({
    id,
    client_id: id,
    platz_id: PLATZ_AT,
    messart: 'aufgabe',
    ph: 6.0,
    ec,
    temperatur: 20,
    ansatz_id: null,
    gilt_ab: '2027-01-05T07:00:00.000Z',
    storniert_am: null,
  });
}

const stadium = (t: Teile) => ansatzGrundlage(t, PLATZ_AT, JETZT, Z).stadiumVorschlag;

describe('GR-AK7 Stadium im Gefäss mit Direktsaat je Loch (R4.3)', () => {
  it('GR-AK7 Atlas Keimlinge ohne bestätigtes Wachstum 1 : 1 : 1', () => {
    // nur Pflanzungen in der Anzucht (gekeimt): Micro, Grow und Bloom zu gleichen Teilen
    const t = atlas('anzucht');
    expect(stadium(t)).toBe('echte_blaetter');
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect(r.eingabe.stadium).toBe('echte_blaetter');
    expect(rechnen(r)?.dosisHersteller).toEqual({ grow: 100, micro_hard_water: 100, bloom: 100 });

    // Nachfüllen am Gefäss: gleiche Teile Micro, Grow und Bloom
    messungHeute(t, 0.6);
    const b = nachfuellBlatt(t, PLATZ_AT, 2, JETZT, Z);
    const m = b.ergebnis?.mengen;
    expect(m?.grow).toBeGreaterThan(0);
    expect(m?.micro_hard_water).toBe(m?.grow);
    expect(m?.bloom).toBe(m?.grow);
  });

  it('GR-AK7 LK-AK2 LK-AK4 Atlas nur Keimlinge in der Keimung: ohne Dünger, Nachfüllen nur Wasser (Entscheid 0064)', () => {
    const t = atlas('keimung');
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect((r as unknown as { ohneDuenger?: boolean }).ohneDuenger).toBe(true);
    expect(rechnen(r)?.dosisHersteller).toEqual({ grow: 0, micro_hard_water: 0, bloom: 0 });

    messungHeute(t, 0.6);
    const b = nachfuellBlatt(t, PLATZ_AT, 2, JETZT, Z);
    expect(b.ergebnis?.nurWasser).toBe(true);
    expect(b.ergebnis?.mengen).toEqual({ grow: 0, micro_hard_water: 0, bloom: 0 });
  });

  it('GR-AK7 Atlas nach bestätigtem Wachstum 1.8 : 1.2 : 0.6', () => {
    const t = atlas('wachstum');
    expect(stadium(t)).toBe('wachstum');
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect(r.eingabe.stadium).toBe('wachstum');
    expect(rechnen(r)?.dosisHersteller).toEqual({ grow: 180, micro_hard_water: 120, bloom: 60 });

    // Mix: Basilikum in Wachstum und ein jüngerer Keimling Petersilie → Wachstum (Keimlinge zählen nicht, R2.2)
    const mix = atlas('wachstum');
    atlasSatz(mix, {
      nr: 2,
      sorteId: SORTE_MOOSKRAUSE,
      kulturform: 'schnitt',
      saatdatum: '2027-01-03',
      loecher: [4],
      phase: 'keimung',
    });
    expect(stadium(mix)).toBe('wachstum');

    // Mix: älterer Keimling Basilikum, jüngerer Satz Basilikum in Wachstum → Wachstum
    const alt = atlasSollwerte(atlasSaatTeile(JETZT));
    atlasSatz(alt, {
      nr: 3,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2026-12-20',
      loecher: [5],
      phase: 'keimung',
    });
    atlasSatz(alt, {
      nr: 4,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2026-12-24',
      loecher: [6],
      phase: 'wachstum',
    });
    expect(stadium(alt)).toBe('wachstum');
  });

  it('GR-AK7 Direktsaat im Regal (Kratky) bleibt Wachstum ab Saattag', () => {
    // 3.2 Kratky belüftet im Regal R, Rucola in Keimung, direkt gesät (wie zielbereich-leitkultur.test.ts)
    const t = zielbereichTeile({ leer: true });
    satzDazu(t, {
      nr: 32,
      sorte: 'rucola',
      kulturform: 'babyleaf',
      saatdatum: '2027-01-18',
      phase: 'keimung',
      anzahl: 3,
      direktsaat: '3.2',
    });
    expect(ansatzGrundlage(t, zbPlatz('3.2'), ZB_JETZT, Z).stadiumVorschlag).toBe('wachstum');

    // dieselbe Atlas-Konstellation ohne Direktsaat je Loch: Wachstum ab dem Saattag
    const ohneJeLoch = atlas('keimung', { direktsaatJeLoch: false });
    expect(stadium(ohneJeLoch)).toBe('wachstum');
  });
});
