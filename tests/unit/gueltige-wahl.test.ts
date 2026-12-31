// Gewählte Würfel nach dem Nachladen (Plan 388 A8): belegte fallen mit Hinweis weg, eine geleerte Wahl bleibt leer.
import { describe, expect, it } from 'vitest';
import { gueltigeWahl } from '../../src/domain/pflanzung/saeen.ts';
import { ANLAGE_R } from '../fixtures/saeen.ts';
import { a3MitVilma, SORTE_W } from '../fixtures/wuerfelwahl.ts';
import { platzId } from '../fixtures/regal.ts';

const satz = (sorteId: string, wuerfel: number[], box = platzId('A3')) => ({
  sorteId,
  boxPlatzId: box,
  wuerfel,
});

describe('WS-AK5 gueltigeWahl', () => {
  it('WS-AK5 freie Würfel gelten unverändert, ohne Hinweis', () => {
    const r = gueltigeWahl(a3MitVilma(), ANLAGE_R, [satz(SORTE_W.prairie, [3, 4])]);
    expect([...r.wahl]).toEqual([[SORTE_W.prairie, [3, 4]]]);
    expect(r.hinweise).toEqual([]);
  });

  it('WS-AK5 ein inzwischen belegter Würfel fällt mit Hinweis weg, mehrere mit «sind»', () => {
    const einer = gueltigeWahl(a3MitVilma(), ANLAGE_R, [satz(SORTE_W.prairie, [2, 3])]);
    expect(einer.wahl.get(SORTE_W.prairie)).toEqual([3]);
    expect(einer.hinweise).toEqual(['Würfel 1.2 in A3 ist inzwischen belegt und nicht mehr gewählt']);
    const zwei = gueltigeWahl(a3MitVilma(), ANLAGE_R, [satz(SORTE_W.prairie, [1, 2, 3])]);
    expect(zwei.hinweise).toEqual(['Würfel 1.1 bis 1.2 in A3 sind inzwischen belegt und nicht mehr gewählt']);
  });

  it('WS-AK5 bleibt kein Würfel, gilt wieder der Vorschlag; eine geleerte Wahl bleibt leer', () => {
    expect(gueltigeWahl(a3MitVilma(), ANLAGE_R, [satz(SORTE_W.prairie, [1, 2])]).wahl.size).toBe(0);
    expect(
      gueltigeWahl(a3MitVilma(), ANLAGE_R, [satz(SORTE_W.prairie, [])]).wahl.get(SORTE_W.prairie),
    ).toEqual([]);
  });

  it('WS-AK5 ausserhalb des Rasters und doppelt zwischen zwei Sorten fällt weg', () => {
    const r = gueltigeWahl(a3MitVilma(), ANLAGE_R, [
      satz(SORTE_W.prairie, [3, 26]),
      satz(SORTE_W.vilma, [3, 5]),
    ]);
    expect(r.wahl.get(SORTE_W.prairie)).toEqual([3]);
    expect(r.wahl.get(SORTE_W.vilma)).toEqual([5]);
    expect(r.hinweise).toEqual([]);
  });
});
