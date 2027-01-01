// ohneDuengerAm() im Mutationsmodul zielbereich.ts (Issue #410, Plan 410 «Risiken» und «Schnittstellen»; LK-AK2;
// Konzept v1.26 E61 zu R2.2 Zeile «Gefäss mit Direktsaat je Loch», Entscheid 0064 Punkt 1). Alle Zweige über jeLoch()
// und stehendeAlle(): kein Gefäss je Loch, leer, nur Keimlinge, gemischt, feste Dosis, inaktive Pflanzungen, gesät ohne
// Platz, Phase ohne Wert, fremder Platz. Injizierte Uhr Sa 9.1.2027 09:00 Zürich. Teile aus
// tests/unit/atlas-fixture.ts. Keine Personendaten.
//
// Vertrag: ohneDuengerAm(teile, platzId): boolean = jeLoch(teile, platzId) und mindestens eine aktive Pflanzung am
// Platz (stehend oder über direktsaat_platz_id gesät) und alle aktiven Pflanzungen dort in der Keimung.
import { describe, expect, it } from 'vitest';
import * as zielbereichModul from '../../src/domain/zielbereich.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import {
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
} from './atlas-fixture.ts';

/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00.000Z');

type OhneDuengerAm = (teile: Teile, platzId: string) => boolean;
function ohneDuengerAm(teile: Teile, platz: string): boolean {
  const f = (zielbereichModul as Record<string, unknown>)['ohneDuengerAm'];
  if (typeof f !== 'function') throw new Error('ohneDuengerAm fehlt in src/domain/zielbereich.ts');
  return (f as OhneDuengerAm)(teile, platz);
}

function atlas(e: { direktsaatJeLoch?: boolean } = {}): Teile {
  return atlasSollwerte(
    atlasSaatTeile(JETZT, e.direktsaatJeLoch === undefined ? {} : { direktsaatJeLoch: e.direktsaatJeLoch }),
  );
}

function satz(t: Teile, nr: number, phase: string, loecher: number[], sorteId = SORTE_GENOVESER): string[] {
  return atlasSatz(t, {
    nr,
    sorteId,
    kulturform: sorteId === SORTE_GENOVESER ? 'dauerkultur_blatt' : 'schnitt',
    saatdatum: '2026-12-30',
    loecher,
    phase,
  });
}

const zustand = (t: Teile, pflanzung: string) =>
  (t['v_pflanzung_zustand'] ?? []).find((z) => z['pflanzung_id'] === pflanzung) as Record<string, unknown>;

describe('LK-AK2 ohneDuengerAm() über jeLoch() und stehendeAlle()', () => {
  it('LK-AK2 nur Keimlinge im Gefäss je Loch: ohne Dünger', () => {
    const t = atlas();
    satz(t, 1, 'keimung', [1, 2, 3]);
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
    // auch mit zwei Sorten, alle in der Keimung
    satz(t, 2, 'keimung', [4], SORTE_MOOSKRAUSE);
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
  });

  it('LK-AK2 leeres Gefäss je Loch: nicht ohne Dünger', () => {
    expect(ohneDuengerAm(atlas(), PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 gemischt: eine gekeimte Pflanze genügt für die Liste mit Dünger', () => {
    for (const phase of ['anzucht', 'wachstum', 'bluete']) {
      const t = atlas();
      satz(t, 1, 'keimung', [1, 2, 3]);
      satz(t, 2, phase, [4]);
      expect(ohneDuengerAm(t, PLATZ_AT), phase).toBe(false);
    }
    // nur gekeimte
    const t = atlas();
    satz(t, 1, 'anzucht', [1]);
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 kein Gefäss je Loch (Anlage ohne direktsaat_je_loch): nicht ohne Dünger', () => {
    const t = atlas({ direktsaatJeLoch: false });
    satz(t, 1, 'keimung', [1, 2, 3]);
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 feste_dosis im Gefäss je Loch (Station): nicht ohne Dünger', () => {
    const t = atlas();
    satz(t, 1, 'keimung', [1, 2, 3]);
    for (const g of t['gefaess'] ?? []) if (g['platz_id'] === PLATZ_AT) g['feste_dosis'] = true;
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 inaktive Pflanzungen zählen nicht', () => {
    // geerntete Pflanze in Wachstum neben Keimlingen: ohne Dünger
    const t = atlas();
    satz(t, 1, 'keimung', [1, 2]);
    const [alt] = satz(t, 2, 'wachstum', [3]);
    zustand(t, alt as string)['status'] = 'beendet';
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
    // nur inaktive Keimlinge: leer, nicht ohne Dünger
    const nurInaktiv = atlas();
    for (const p of satz(nurInaktiv, 1, 'keimung', [1, 2])) zustand(nurInaktiv, p)['status'] = 'beendet';
    expect(ohneDuengerAm(nurInaktiv, PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 gesät ohne Platz (direktsaat_platz_id) und Phase ohne Wert zählen als Keimling', () => {
    const t = atlas();
    const [p] = satz(t, 1, 'keimung', [1]);
    const z = zustand(t, p as string);
    z['platz_id'] = null;
    z['phase'] = null;
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
    // dazu eine gesäte gekeimte Pflanze ohne Platz: mit Dünger
    const [q] = satz(t, 2, 'anzucht', [2]);
    zustand(t, q as string)['platz_id'] = null;
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
  });

  it('LK-AK2 Pflanzungen an einem anderen Platz zählen nicht', () => {
    const t = atlas();
    satz(t, 1, 'keimung', [1, 2]);
    // eine gekeimte Pflanze, die inzwischen in 2.3 im Regal steht
    const [weg] = satz(t, 2, 'anzucht', [3]);
    zustand(t, weg as string)['platz_id'] = platzId('2.3');
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
    // unbekannter Platz und Regalgefäss ohne Direktsaat je Loch
    expect(ohneDuengerAm(t, uid('6b', 99))).toBe(false);
    expect(ohneDuengerAm(t, platzId('2.3'))).toBe(false);
  });
});
