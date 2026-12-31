// Adresse für Säen mit gewählten Löchern aus der Maske «Gefäss» (Issue #390, Plan 390 Testliste, A3; LS-AK1, LS-AK2).
// Eigene Datei, weil tests/unit/router-saeen-wuerfel.test.ts dem Testentwickler von #388 gehört (Plan 390 A12).
//
// Vertrag (Plan 390 «Betroffene Dateien», src/ui/router.ts):
//   | { name: 'saeen'; box?: string; ziel?: string; sorte?: string; von?: 'gefaess'; wuerfel?: number[];
//       loecher?: number[] }
//   - loecher: Lochnummern n (nicht Topfkennungen), ^\d{1,3}(,\d{1,3})*$, jede 1 bis 100, ohne Doppel, nur zusammen mit
//     gültigem ziel; sonst entfällt nur loecher (ziel, box, von bleiben). Ob sie im Lochbild liegen und frei sind,
//     prüft gueltigeLoecher(), nicht der Router.
//   - hashZu() schreibt box, ziel, sorte, von, wuerfel, loecher in dieser Folge, loecher aufsteigend mit Komma.
//   - Fehlt ein Wert, fehlt auch der Schlüssel (nie undefined; toEqual bestehender Tests).
import { describe, expect, it } from 'vitest';
import { hashZu, routeAusHash, type Route } from '../../src/ui/router.ts';

const route = (r: Record<string, unknown>) => ({ name: 'saeen', ...r }) as unknown as Route;

describe('LS-AK1 Säen mit Löchern aus dem Gefäss', () => {
  it('LS-AK1 #/saeen?ziel=AT-1.1&von=gefaess&loecher=3,9 hin und zurück', () => {
    const hash = '#/saeen?ziel=AT-1.1&von=gefaess&loecher=3,9';
    const r = route({ ziel: 'AT-1.1', von: 'gefaess', loecher: [3, 9] });
    expect(routeAusHash(hash)).toEqual(r);
    expect(hashZu(r)).toBe(hash);
    expect(routeAusHash(hashZu(r))).toEqual(r);
    // kodiertes Komma gelesen, unsortiert gelesen ergibt aufsteigend
    expect(routeAusHash('#/saeen?ziel=AT-1.1&von=gefaess&loecher=3%2C9')).toEqual(r);
    expect(routeAusHash('#/saeen?ziel=AT-1.1&von=gefaess&loecher=9,3')).toEqual(r);
    // dreistellig und Grenze 100, ohne von
    expect(routeAusHash('#/saeen?ziel=R-3.1&loecher=1,100')).toEqual(
      route({ ziel: 'R-3.1', loecher: [1, 100] }),
    );
    // eine Nummer
    expect(routeAusHash('#/saeen?ziel=R-3.1&von=gefaess&loecher=2')).toEqual(
      route({ ziel: 'R-3.1', von: 'gefaess', loecher: [2] }),
    );
  });

  it('LS-AK1 loecher fällt weg: ohne ziel, mit box statt ziel, 0, 101, «x», «3,3», leer, «3,,9»; ziel und von bleiben', () => {
    expect(routeAusHash('#/saeen?loecher=3,9')).toEqual(route({}));
    expect(routeAusHash('#/saeen?von=gefaess&loecher=3,9')).toEqual(route({ von: 'gefaess' }));
    // box statt ziel: nur die box bleibt
    expect(routeAusHash('#/saeen?box=R-A3&von=gefaess&loecher=3,9')).toEqual(
      route({ box: 'R-A3', von: 'gefaess' }),
    );
    // ungültiges ziel: weder ziel noch loecher
    expect(routeAusHash('#/saeen?ziel=2.3&loecher=3,9')).toEqual(route({}));
    const mit = route({ ziel: 'AT-1.1', von: 'gefaess' });
    for (const l of ['0', '101', 'x', '3,3', '', '3,,9', '3,', ',3', '-3', '3.5', '1000', '1.1.3'])
      expect(routeAusHash(`#/saeen?ziel=AT-1.1&von=gefaess&loecher=${l}`), `loecher=${l}`).toEqual(mit);
    // ohne loecher kein Schlüssel (keimung.spec.ts, atlas.spec.ts, UC5-AK1 bleiben)
    expect(Object.keys(routeAusHash('#/saeen?ziel=R-2.3'))).toEqual(['name', 'ziel']);
    expect(Object.keys(routeAusHash('#/saeen?ziel=R-2.3&von=gefaess'))).toEqual(['name', 'ziel', 'von']);
    // Würfel aus der Box bleiben unberührt
    expect(routeAusHash('#/saeen?box=R-A3&von=gefaess&wuerfel=3,4')).toEqual(
      route({ box: 'R-A3', von: 'gefaess', wuerfel: [3, 4] }),
    );
  });
});

describe('LS-AK2 Adresse aus der Leiste', () => {
  it('LS-AK2 hashZu schreibt loecher aufsteigend als letzten Parameter; ohne ziel kein loecher', () => {
    expect(hashZu(route({ ziel: 'R-3.1', von: 'gefaess', loecher: [3, 2] }))).toBe(
      '#/saeen?ziel=R-3.1&von=gefaess&loecher=2,3',
    );
    // als letzter Parameter, auch neben sorte
    const uuid = '26000000-0000-4000-8000-000000000001';
    const r = route({ ziel: 'R-3.1', sorte: uuid, von: 'gefaess', loecher: [2, 3] });
    const hash = `#/saeen?ziel=R-3.1&sorte=${uuid}&von=gefaess&loecher=2,3`;
    expect(hashZu(r)).toBe(hash);
    expect(routeAusHash(hash)).toEqual(r);
    // ohne ziel kein loecher, leere Liste kein Schlüssel
    expect(hashZu(route({ von: 'gefaess', loecher: [2, 3] }))).toBe('#/saeen?von=gefaess');
    expect(hashZu(route({ box: 'R-A3', loecher: [2, 3] }))).toBe('#/saeen?box=R-A3');
    expect(hashZu(route({ ziel: 'R-3.1', loecher: [] }))).toBe('#/saeen?ziel=R-3.1');
    expect(hashZu(route({ ziel: 'R-2.3', von: 'gefaess' }))).toBe('#/saeen?ziel=R-2.3&von=gefaess');
  });
});
