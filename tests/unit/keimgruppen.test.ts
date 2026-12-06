// Keimung je Box: Gruppierung der Sätze und ein Stationshinweis (Issue #336, Plan 336; UK-AK3, UK-AK4).
// Vertrag (src/domain/pflanzung/keimbox.ts):
//   keimGruppen(ansichten): KeimGruppe[] mit { schluessel; saetze } — eine Gruppe je Sorte, Kulturform, Saatdatum,
//     Keimtemperatur und Hinweisen; Gruppen in der Reihenfolge ihres ersten Satzes, Sätze in ihrer Reihenfolge
//   stationVollText(vorschlaege): «Station voll: n Schwämme bleiben bis <Tag> in der Box» mit der Summe über alle
//     Sätze und dem spätesten Tag; undefined, wenn kein Schwamm ohne Platz bleibt
// Ohne Personendaten.
import { describe, expect, it } from 'vitest';
import { keimGruppen, stationVollText, type KeimGruppenSatz } from '../../src/domain/pflanzung/keimbox.ts';

function satz(satzId: string, e: Partial<KeimGruppenSatz> = {}): KeimGruppenSatz {
  return {
    satzId,
    sorte: 'Genoveser',
    kulturform: 'schnitt',
    saatdatum: '2026-11-27',
    keimtemp: '20–25 °C',
    hinweise: [],
    ...e,
  };
}

const ids = (g: { saetze: readonly { satzId: string }[] }[]) => g.map((x) => x.saetze.map((s) => s.satzId));

describe('keimGruppen', () => {
  it('UK-AK4 gleiche Sorte, gleiches Saatdatum und gleiche Keimtemperatur ergeben eine Gruppe', () => {
    const gruppen = keimGruppen([satz('a'), satz('b'), satz('c')]);
    expect(ids(gruppen)).toEqual([['a', 'b', 'c']]);
  });

  it('UK-AK4 anderes Saatdatum, andere Keimtemperatur oder andere Sorte trennen', () => {
    const gruppen = keimGruppen([
      satz('a'),
      satz('b', { saatdatum: '2026-11-28' }),
      satz('c', { keimtemp: '15–20 °C' }),
      satz('d', { sorte: 'Lollo Rossa' }),
      { satzId: 'e', sorte: 'Genoveser', kulturform: 'schnitt', saatdatum: '2026-11-27', hinweise: [] },
      satz('f'),
    ]);
    expect(ids(gruppen)).toEqual([['a', 'f'], ['b'], ['c'], ['d'], ['e']]);
  });

  it('UK-AK4 andere Kulturform oder andere Hinweise trennen (strenger als die Sorte allein)', () => {
    const gruppen = keimGruppen([
      satz('a'),
      satz('b', { kulturform: 'kopf' }),
      satz('c', { hinweise: ['Keimdauer überschritten: offene Schwämme eintragen'] }),
      satz('d', { hinweise: ['Keimdauer überschritten: offene Schwämme eintragen'] }),
    ]);
    expect(ids(gruppen)).toEqual([['a'], ['b'], ['c', 'd']]);
  });

  it('UK-AK4 kein Satz geht verloren, keiner steht doppelt; Reihenfolge nach dem ersten Satz der Gruppe (Muster Z-A1)', () => {
    const sorten = ['Lollo Rossa', 'Genoveser', 'Petersilie'];
    const liste = Array.from({ length: 14 }, (_, i) =>
      satz(`s${i + 1}`, { sorte: sorten[i % 3] ?? '', saatdatum: `2026-11-${20 + (i % 3)}` }),
    );
    const gruppen = keimGruppen(liste);
    expect(gruppen.map((g) => g.saetze[0]?.sorte)).toEqual(sorten);
    expect(gruppen.map((g) => g.saetze.length)).toEqual([5, 5, 4]);
    expect(
      gruppen
        .flatMap((g) => g.saetze.map((s) => s.satzId))
        .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))),
    ).toEqual(liste.map((s) => s.satzId));
    // dieselben Objekte, die Schlüssel der Gruppen sind verschieden
    expect(gruppen[0]?.saetze[0]).toBe(liste[0]);
    expect(new Set(gruppen.map((g) => g.schluessel)).size).toBe(3);
  });

  it('UK-AK4 leere Liste ergibt keine Gruppe; ein Trennzeichen im Namen verschmilzt keine Gruppen', () => {
    expect(keimGruppen([])).toEqual([]);
    const gruppen = keimGruppen([
      satz('a', { sorte: 'A|schnitt', kulturform: 'x' }),
      satz('b', { sorte: 'A', kulturform: 'schnitt|x' }),
    ]);
    expect(ids(gruppen)).toEqual([['a'], ['b']]);
  });
});

describe('stationVollText', () => {
  it('UK-AK3 summiert die Schwämme ohne Platz über alle Sätze zu einem Hinweis', () => {
    const je = Array.from({ length: 14 }, (_, i) => ({ ohnePlatz: [`p${i}`], inBoxBis: '2026-12-10' }));
    expect(stationVollText(je)).toBe('Station voll: 14 Schwämme bleiben bis 10.12. in der Box');
  });

  it('UK-AK3 ein Schwamm in der Einzahl; Sätze ohne Vorschlag oder mit Platz zählen nicht; der späteste Tag gilt', () => {
    expect(
      stationVollText([undefined, { ohnePlatz: [] }, { ohnePlatz: ['p1'], inBoxBis: '2026-12-10' }]),
    ).toBe('Station voll: 1 Schwamm bleibt bis 10.12. in der Box');
    expect(
      stationVollText([
        { ohnePlatz: ['p1'], inBoxBis: '2026-12-10' },
        { ohnePlatz: ['p2', 'p3'], inBoxBis: '2026-12-11' },
      ]),
    ).toBe('Station voll: 3 Schwämme bleiben bis 11.12. in der Box');
  });

  it('UK-AK3 ohne volle Station kein Hinweis', () => {
    expect(stationVollText([])).toBeUndefined();
    expect(stationVollText([undefined, { ohnePlatz: [] }])).toBeUndefined();
  });
});
