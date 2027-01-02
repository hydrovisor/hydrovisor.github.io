// Nachbarn eines Gefässes für die Pfeile im Kopf (Issue #417, Plan 417, Entscheid 0066 Punkt 2).
import { describe, expect, it } from 'vitest';
import { nachbarOrte } from '../../src/domain/anlage/nachbarn.ts';
import { ortsfolge } from '../../src/domain/rundgang/plan.ts';
import { ANLAGE_R, gefaessId, platzId, regalTeile, type Teile } from '../fixtures/regal.ts';
import { atlasSaatTeile } from './atlas-fixture.ts';

const mitLaufweg = (laufweg: string[] | null): Teile => {
  const t = structuredClone(regalTeile());
  t['anlage'] = (t['anlage'] ?? []).map((a) => (a['id'] === ANLAGE_R ? { ...a, laufweg } : a));
  return t;
};
const kennungen = (t: Teile, code: string) => {
  const n = nachbarOrte(t, code);
  return n && [n.vorher.kennung, n.naechster.kennung];
};
/** Reihenfolge ab einem Ort, den Pfeilen nach rechts folgend, bis sie sich schliesst */
function reihe(t: Teile, ab: string): string[] {
  const folge = [ab];
  for (let c = nachbarOrte(t, ab)?.naechster.code; c && c !== ab && folge.length < 50;) {
    folge.push(c);
    c = nachbarOrte(t, c)?.naechster.code;
  }
  return folge.map((c) => c.replace('R-', ''));
}

describe('nachbarOrte', () => {
  it('GP-AK1 ohne Laufweg: Ebenen von oben nach unten, nach dem letzten folgt das erste, jedes Gefäss genau einmal', () => {
    const t = mitLaufweg(null);
    expect(reihe(t, 'R-4.1')).toEqual([
      '4.1',
      '4.2',
      '4.3',
      '4.4',
      '4.5',
      '3.1',
      '3.2',
      '3.3',
      '2.1',
      '2.2',
      '2.3',
      '1.1',
      '1.2',
    ]);
    expect(nachbarOrte(t, 'R-4.1')).toEqual({
      vorher: { code: 'R-1.2', kennung: '1.2' },
      naechster: { code: 'R-4.2', kennung: '4.2' },
    });
  });

  it('GP-AK1 Boxen auf Ebene 2, kein Laufweg: dieselbe Folge der Ebenen wie im Rundgang, Ebene 2 zuerst', () => {
    const t = mitLaufweg(null);
    const ebene2 = (t['platz'] ?? []).find((p) => p['id'] === platzId('2.1'))?.['bereich_id'];
    t['platz'] = (t['platz'] ?? []).map((p) =>
      p['rolle'] === 'anzuchtort' ? { ...p, bereich_id: ebene2 } : p,
    );
    expect(reihe(t, 'R-2.1').slice(0, 4)).toEqual(['2.1', '2.2', '2.3', '4.1']);
    const orte = (t['platz'] ?? [])
      .filter((p) => p['anlage_id'] === ANLAGE_R && ['gefaess', 'anzuchtort'].includes(p['rolle'] as string))
      .map((p) => ({
        platzId: p['id'] as string,
        code: `R-${p['kennung'] as string}`,
        kennung: p['kennung'] as string,
        rolle: p['rolle'] as 'gefaess' | 'anzuchtort',
        bereichId: p['bereich_id'] as string | null,
      }));
    const rundgang = ortsfolge(t, ANLAGE_R, orte)
      .flatMap((e) => e.orte)
      .filter((o) => o.rolle === 'gefaess')
      .map((o) => o.kennung);
    expect(reihe(t, 'R-2.1')).toEqual(rundgang);
  });

  it('GP-AK1 mit Laufweg gilt dessen Reihenfolge', () => {
    expect(kennungen(mitLaufweg(['1.2', '1.1', '2.3', '2.1']), 'R-1.1')).toEqual(['1.2', '2.3']);
  });

  it('GP-AK1 Anzuchtboxen bilden eine eigene Reihe', () => {
    expect(reihe(mitLaufweg(null), 'R-A1')).toEqual(['A1', 'A2', 'A3', 'A4']);
    expect(kennungen(mitLaufweg(null), 'R-A1')).toEqual(['A4', 'A2']);
  });

  it('GP-AK1 ein Platz ohne Gefäss wird übersprungen und hat selbst keine Nachbarn', () => {
    const t = mitLaufweg(null);
    t['gefaess'] = (t['gefaess'] ?? []).filter((g) => g['id'] !== gefaessId('2.2'));
    expect(t['platz']?.some((p) => p['id'] === platzId('2.2'))).toBe(true);
    expect(kennungen(t, 'R-2.1')).toEqual(['3.3', '2.3']);
    expect(nachbarOrte(t, 'R-2.2')).toBeUndefined();
  });

  it('GP-AK1 keine Nachbarn: einziges Gefäss im Atlas, Messstelle, unbekannter Ort; nie über die Anlage hinaus', () => {
    const t = atlasSaatTeile(new Date('2027-01-09T08:00:00Z'));
    expect(nachbarOrte(t, 'AT-1.1')).toBeUndefined();
    expect(nachbarOrte(t, 'R-W')).toBeUndefined();
    expect(nachbarOrte(t, 'R-9.9')).toBeUndefined();
    expect(nachbarOrte(undefined, 'R-1.1')).toBeUndefined();
    expect(reihe(t, 'R-1.1').some((k) => k.startsWith('AT'))).toBe(false);
  });
});
