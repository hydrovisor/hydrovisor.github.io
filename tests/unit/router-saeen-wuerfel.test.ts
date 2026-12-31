// Adresse für Säen mit gewählten Würfeln und vorgewählter Sorte (Issue #388, Plan 388 Testliste, A9; WS-AK1, WS-AK2).
// Eigene Datei, weil tests/unit/router-etikett.test.ts dem Testentwickler eines früheren Pakets gehört (Plan 388 A11).
//
// Vertrag (Plan 388 «Betroffene Dateien», src/ui/router.ts):
//   | { name: 'saeen'; box?: string; ziel?: string; sorte?: string; von?: 'gefaess'; wuerfel?: number[] }
//   - wuerfel: Liste von Würfelnummern n (nicht «Reihe.Platz»), ^\d{1,3}(,\d{1,3})*$, jede 1 bis 100, ohne Doppel, nur
//     zusammen mit gültiger box; sonst entfällt nur wuerfel (box, ziel, von bleiben).
//   - sorte: UUID, sonst entfällt sie.
//   - hashZu() schreibt box, ziel, sorte, von, wuerfel in dieser Folge, wuerfel aufsteigend mit Komma.
//   - Fehlt ein Wert, fehlt auch der Schlüssel (nie undefined; toEqual bestehender Tests, A9).
import { describe, expect, it } from 'vitest';
import { hashZu, routeAusHash, type Route } from '../../src/ui/router.ts';

const UUID_PRAIRIE = '26000000-0000-4000-8000-000000000041';
const route = (r: Record<string, unknown>) => ({ name: 'saeen', ...r }) as unknown as Route;

describe('WS-AK1 Säen mit Würfeln aus der Box', () => {
  it('WS-AK1 #/saeen?box=R-A3&von=gefaess&wuerfel=3,4 hin und zurück', () => {
    const hash = '#/saeen?box=R-A3&von=gefaess&wuerfel=3,4';
    const r = route({ box: 'R-A3', von: 'gefaess', wuerfel: [3, 4] });
    expect(routeAusHash(hash)).toEqual(r);
    expect(hashZu(r)).toBe(hash);
    expect(routeAusHash(hashZu(r))).toEqual(r);
    // aufsteigend geschrieben, kodiertes Komma gelesen
    expect(hashZu(route({ box: 'R-A3', von: 'gefaess', wuerfel: [4, 3] }))).toBe(hash);
    expect(routeAusHash('#/saeen?box=R-A3&von=gefaess&wuerfel=3%2C4')).toEqual(r);
    // dreistellig und Grenze 100
    expect(routeAusHash('#/saeen?box=R-A3&wuerfel=1,100')).toEqual(route({ box: 'R-A3', wuerfel: [1, 100] }));
  });

  it('WS-AK1 Folge box, ziel, von, wuerfel', () => {
    const r = route({ box: 'R-A3', ziel: 'R-2.3', von: 'gefaess', wuerfel: [11] });
    expect(hashZu(r)).toBe('#/saeen?box=R-A3&ziel=R-2.3&von=gefaess&wuerfel=11');
    expect(routeAusHash('#/saeen?box=R-A3&ziel=R-2.3&von=gefaess&wuerfel=11')).toEqual(r);
  });

  it('WS-AK1 wuerfel fällt weg: ohne box, 0, 101, «x», «3,3», leer, «3,,4»; box und von bleiben', () => {
    expect(routeAusHash('#/saeen?wuerfel=3,4')).toEqual(route({}));
    expect(routeAusHash('#/saeen?von=gefaess&wuerfel=3,4')).toEqual(route({ von: 'gefaess' }));
    expect(routeAusHash('#/saeen?box=2.3&wuerfel=3,4')).toEqual(route({}));
    const mit = route({ box: 'R-A3', von: 'gefaess' });
    for (const w of ['0', '101', 'x', '3,3', '', '3,,4', '3,', ',3', '-3', '3.5', '1000'])
      expect(routeAusHash(`#/saeen?box=R-A3&von=gefaess&wuerfel=${w}`), `wuerfel=${w}`).toEqual(mit);
    // ohne wuerfel kein Schlüssel (UC14-AK2, UC5-AK1 bleiben)
    expect(Object.keys(routeAusHash('#/saeen?box=R-A1'))).toEqual(['name', 'box']);
    expect(hashZu(route({ box: 'R-A1', von: 'gefaess' }))).toBe('#/saeen?box=R-A1&von=gefaess');
    expect(hashZu(route({ box: 'R-A1', wuerfel: [] }))).toBe('#/saeen?box=R-A1');
  });
});

describe('WS-AK2 Säen mit vorgewählter Sorte', () => {
  it('WS-AK2 #/saeen?sorte=<uuid> hin und zurück; keine UUID fällt weg', () => {
    const hash = `#/saeen?sorte=${UUID_PRAIRIE}`;
    const r = route({ sorte: UUID_PRAIRIE });
    expect(routeAusHash(hash)).toEqual(r);
    expect(hashZu(r)).toBe(hash);
    expect(routeAusHash('#/saeen?sorte=prairie')).toEqual(route({}));
    expect(routeAusHash('#/saeen?sorte=')).toEqual(route({}));
    expect(Object.keys(routeAusHash('#/saeen?sorte=x&box=R-A3'))).toEqual(['name', 'box']);
  });

  it('WS-AK2 Folge box, ziel, sorte, von, wuerfel', () => {
    const r = route({ box: 'R-A3', ziel: 'R-2.3', sorte: UUID_PRAIRIE, von: 'gefaess', wuerfel: [3, 4] });
    const hash = `#/saeen?box=R-A3&ziel=R-2.3&sorte=${UUID_PRAIRIE}&von=gefaess&wuerfel=3,4`;
    expect(hashZu(r)).toBe(hash);
    expect(routeAusHash(hash)).toEqual(r);
  });
});
