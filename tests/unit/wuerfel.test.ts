// Würfelplätze der Anzuchtboxen (Issue #319, Plan 319 Testliste Unit; WP-AK1, WP-AK2; R6.3, R6.4, Konzept E9).
// Reine Funktionen ohne Uhr; die Vergabe hängt nur vom Bündelstand ab. Teile aus tests/fixtures/saeen.ts (Regal R
// am 7.1.2027, ohne den Satz in 2.3), Boxen A1 bis A4 mit Platzzahl 25 und ohne Rasterspalten (Rückfall 5 × 5).
//
// Vertrag (Plan 319 «Datenfluss und Signaturen»), Modul src/domain/anzucht/wuerfel.ts:
//   interface Raster { reihen: number; plaetzeJeReihe: number }
//   rasterVon(box: { reihen?; plaetze_je_reihe?; platzzahl? }): Raster
//   wuerfelplatz(nr, raster): { reihe; platz; text }          // Reihe ⌈n/P⌉, Platz ((n−1) mod P)+1, «Reihe.Platz»
//   wuerfelNr(reihe, platz, raster): number                   // (Reihe − 1) · P + Platz
//   wuerfelLochbild(raster): number[]                         // Array(plaetzeJeReihe).fill(reihen)
//   belegteWuerfel(teile, boxPlatzId): Map<nr, { pflanzungId; satzId }>
//   wuerfelVergeben(raster, belegt: ReadonlySet<number>, anzahl): number[]   // R6.4, höchstens anzahl lang
//   wuerfelText(nummern, raster): string                      // Bereiche je Reihe (A4)
//   wuerfelRaster(teile, boxPlatzId): { raster; wuerfel: { nr; text; sorte?; marke? }[];
//     sorten: { marke; sorte; text }[]; ohneWuerfel: { sorte; anzahl }[] }
// und in src/domain/anzucht/kapazitaet.ts: pflanzungenInBox(teile, boxPlatzId): { pflanzungId; satzId }[]
import { describe, expect, it } from 'vitest';
import { boxBelegung, pflanzungenInBox } from '../../src/domain/anzucht/kapazitaet.ts';
import {
  belegteWuerfel,
  rasterVon,
  wuerfelLochbild,
  wuerfelNr,
  wuerfelplatz,
  wuerfelRaster,
  wuerfelText,
  wuerfelVergeben,
  type Raster,
} from '../../src/domain/anzucht/wuerfel.ts';
import { lochbild } from '../../src/domain/vorlagen/lochbild.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { inDerBox, saatTeile, SORTE } from '../fixtures/saeen.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');
const R55: Raster = { reihen: 5, plaetzeJeReihe: 5 };
const R46: Raster = { reihen: 4, plaetzeJeReihe: 6 };
const A1 = platzId('A1');

const bis = (von: number, bisNr: number) => Array.from({ length: bisNr - von + 1 }, (_, i) => von + i);

/** Würfelnummern an die Pflanzungen eines Satzes schreiben (Spalte pflanzung.wuerfel_nr im Bündel) */
function nummern(t: Teile, ids: readonly string[], nr: readonly (number | null)[]): void {
  ids.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = nr[i] ?? null;
  });
}

const zustand = (t: Teile, pflanzungId: string) =>
  (t['v_pflanzung_zustand'] ?? []).find((z) => z['pflanzung_id'] === pflanzungId) as Record<string, unknown>;

/**
 * A1 mit: Satz 50 Lollo Rossa, 3 Pflanzungen in der Box auf 1.1 bis 1.3; Satz 51 Eichblatt auf 1.4 und 1.5, davon
 * eine auf die Station 4.1 verschoben und eine mit Abschluss «keimt_nicht»; Satz 52 Rucola auf 2.1, storniert;
 * Satz 53 Rucola ohne Würfelnummer (belegt Kapazität, keinen Würfel). Dazu Satz 54 Cayenne in A3 auf 1.1.
 */
function boxMitGeschichte(): { t: Teile; lollo: string[] } {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  const lollo = inDerBox(t, { satzNr: 50, sorteId: SORTE.lollo, saatdatum: '2027-01-03', schwaemme: 3 });
  nummern(t, lollo, [1, 2, 3]);
  const eich = inDerBox(t, { satzNr: 51, sorteId: SORTE.eichblatt, saatdatum: '2026-12-28', schwaemme: 2 });
  nummern(t, eich, [4, 5]);
  Object.assign(zustand(t, eich[0] as string), { platz_id: platzId('4.1'), loch_nr: 1, phase: 'anzucht' });
  Object.assign(zustand(t, eich[1] as string), { status: 'keimt_nicht' });
  const storno = inDerBox(t, { satzNr: 52, sorteId: SORTE.rucola, saatdatum: '2027-01-02', schwaemme: 1 });
  nummern(t, storno, [6]);
  const satz52 = (t['satz'] ?? []).find((s) => s['id'] === uid('27', 52));
  if (satz52) satz52['storniert_am'] = '2027-01-02T12:00:00.000Z';
  const ohne = inDerBox(t, { satzNr: 53, sorteId: SORTE.rucola, saatdatum: '2027-01-04', schwaemme: 1 });
  nummern(t, ohne, [null]);
  const a3 = inDerBox(t, {
    satzNr: 54,
    sorteId: SORTE.cayenne,
    saatdatum: '2027-01-04',
    schwaemme: 1,
    box: 'A3',
  });
  nummern(t, a3, [1]);
  return { t, lollo };
}

describe('WP-AK1 Würfelplatz «Reihe.Platz» (R6.3)', () => {
  it('WP-AK1 Würfelplatz 5 × 5: 1 → 1.1, 2 → 1.2, 5 → 1.5, 6 → 2.1, 25 → 5.5; 4 × 6: 7 → 2.1, 24 → 4.6; Umkehrung gleich', () => {
    expect(wuerfelplatz(1, R55)).toEqual({ reihe: 1, platz: 1, text: '1.1' });
    expect(wuerfelplatz(2, R55)).toEqual({ reihe: 1, platz: 2, text: '1.2' });
    expect(wuerfelplatz(5, R55)).toEqual({ reihe: 1, platz: 5, text: '1.5' });
    expect(wuerfelplatz(6, R55)).toEqual({ reihe: 2, platz: 1, text: '2.1' });
    expect(wuerfelplatz(25, R55)).toEqual({ reihe: 5, platz: 5, text: '5.5' });
    // 4 Reihen × 6 Plätze je Reihe
    expect(wuerfelplatz(7, R46)).toEqual({ reihe: 2, platz: 1, text: '2.1' });
    expect(wuerfelplatz(24, R46)).toEqual({ reihe: 4, platz: 6, text: '4.6' });
    expect(wuerfelplatz(6, R46).text).toBe('1.6');
    // Umkehrung für jeden Würfel beider Raster
    for (const r of [R55, R46])
      for (const n of bis(1, r.reihen * r.plaetzeJeReihe)) {
        const w = wuerfelplatz(n, r);
        expect(wuerfelNr(w.reihe, w.platz, r)).toBe(n);
        expect(w.text).toBe(`${w.reihe}.${w.platz}`);
      }
    expect(wuerfelNr(2, 1, R55)).toBe(6);
    expect(wuerfelNr(5, 5, R55)).toBe(25);
    expect(wuerfelNr(4, 6, R46)).toBe(24);
  });

  it('WP-AK1 Grenzen 1 × 1 und 20 × 5', () => {
    const r11: Raster = { reihen: 1, plaetzeJeReihe: 1 };
    expect(wuerfelplatz(1, r11)).toEqual({ reihe: 1, platz: 1, text: '1.1' });
    expect(wuerfelNr(1, 1, r11)).toBe(1);
    const r205: Raster = { reihen: 20, plaetzeJeReihe: 5 };
    expect(wuerfelplatz(100, r205)).toEqual({ reihe: 20, platz: 5, text: '20.5' });
    expect(wuerfelplatz(96, r205).text).toBe('20.1');
    expect(wuerfelNr(20, 5, r205)).toBe(100);
    for (const n of bis(1, 100)) {
      const w = wuerfelplatz(n, r205);
      expect(wuerfelNr(w.reihe, w.platz, r205)).toBe(n);
    }
  });

  it('WP-AK1 Würfelordnung gleich wie lochbild() des Rasters (E9: Reihe = Spalte, Platz = Lochbild-Reihe von vorne)', () => {
    expect(wuerfelLochbild(R55)).toEqual([5, 5, 5, 5, 5]);
    expect(wuerfelLochbild(R46)).toEqual([4, 4, 4, 4, 4, 4]);
    for (const r of [R55, R46, { reihen: 3, plaetzeJeReihe: 2 }, { reihen: 1, plaetzeJeReihe: 1 }]) {
      const loecher = lochbild(wuerfelLochbild(r));
      expect(loecher).toHaveLength(r.reihen * r.plaetzeJeReihe);
      for (const l of loecher) {
        const w = wuerfelplatz(l.nr, r);
        expect({ nr: l.nr, reihe: w.reihe, platz: w.platz }).toEqual({
          nr: l.nr,
          reihe: l.spalte,
          platz: l.reihe,
        });
      }
    }
    // Würfel 1 vorne links (Gangkante, erste Spalte)
    const erstes = lochbild(wuerfelLochbild(R55))[0];
    expect(erstes).toMatchObject({ nr: 1, reihe: 1, spalte: 1, gangkante: true });
  });
});

describe('WP-AK2 Vergabe beim Säen (R6.4)', () => {
  it('WP-AK2 leere Box, 4 Würfel → 1.1 bis 1.4; danach 7 → 2.1 bis 2.5, 3.1, 3.2', () => {
    const erster = wuerfelVergeben(R55, new Set(), 4);
    expect(erster).toEqual([1, 2, 3, 4]);
    expect(wuerfelText(erster, R55)).toBe('1.1 bis 1.4');
    const zweiter = wuerfelVergeben(R55, new Set(erster), 7);
    expect(zweiter).toEqual([6, 7, 8, 9, 10, 11, 12]);
    expect(zweiter.map((n) => wuerfelplatz(n, R55).text)).toEqual([
      '2.1',
      '2.2',
      '2.3',
      '2.4',
      '2.5',
      '3.1',
      '3.2',
    ]);
    expect(wuerfelText(zweiter, R55)).toBe('2.1 bis 2.5, 3.1 bis 3.2');
  });

  it('WP-AK2 keine Reihe ganz frei → freie Würfel in Nummernfolge', () => {
    // in jeder Reihe ist der vorderste Würfel belegt
    const belegt = new Set([1, 6, 11, 16, 21]);
    expect(wuerfelVergeben(R55, belegt, 3)).toEqual([2, 3, 4]);
    expect(wuerfelVergeben(R55, belegt, 6)).toEqual([2, 3, 4, 5, 7, 8]);
    // ganz freie Reihen zuerst, auch nicht benachbart (A5): Reihen 2 und 4 frei, Reihe 3 teilweise
    const teilweise = new Set([...bis(1, 5), 11, ...bis(21, 25)]);
    expect(wuerfelVergeben(R55, teilweise, 12)).toEqual([...bis(6, 10), ...bis(16, 20), 12, 13]);
  });

  it('WP-AK2 belegte Würfel nie doppelt; Box voll: Liste kürzer als die Anzahl', () => {
    const faelle: number[][] = [
      [],
      [1],
      [3, 7, 12],
      bis(1, 12),
      [2, 4, 6, 8, 10, 25],
      bis(1, 24),
      bis(1, 25),
    ];
    for (const f of faelle) {
      const belegt = new Set(f);
      const neu = wuerfelVergeben(R55, belegt, 30);
      expect(neu.filter((n) => belegt.has(n))).toEqual([]);
      expect(new Set(neu).size).toBe(neu.length);
      expect(neu.every((n) => n >= 1 && n <= 25)).toBe(true);
      expect(neu).toHaveLength(25 - f.length);
    }
    // 24 belegt, 3 gewünscht: nur Würfel 25
    expect(wuerfelVergeben(R55, new Set(bis(1, 24)), 3)).toEqual([25]);
    expect(wuerfelVergeben(R55, new Set(bis(1, 25)), 2)).toEqual([]);
  });

  it('WP-AK2 umgesetzte und abgeschlossene Pflanzung geben ihren Würfel frei; stornierter Satz belegt nichts', () => {
    const { t, lollo } = boxMitGeschichte();
    const belegt = belegteWuerfel(t, A1);
    expect([...belegt.keys()].sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(belegt.get(1)).toEqual({ pflanzungId: lollo[0], satzId: uid('27', 50) });
    expect(belegt.get(3)).toEqual({ pflanzungId: lollo[2], satzId: uid('27', 50) });
    // 4 (Station), 5 (keimt nicht) und 6 (Storno) sind frei; A3 zählt nicht für A1
    for (const n of [4, 5, 6]) expect(belegt.has(n)).toBe(false);
    expect([...belegteWuerfel(t, platzId('A3')).keys()]).toEqual([1]);
    // die Pflanzung ohne Würfelnummer belegt Kapazität, aber keinen Würfel (A6)
    expect(pflanzungenInBox(t, A1)).toHaveLength(4);
    expect(boxBelegung(t, A1, 0)).toEqual({ belegt: 4, platzzahl: 25 });
    // die frei gewordenen Würfel werden wieder vergeben
    const alle = wuerfelVergeben(R55, new Set(belegt.keys()), 22);
    expect(alle).toHaveLength(22);
    for (const n of [4, 5, 6]) expect(alle).toContain(n);
  });

  it('WP-AK2 zwei Sätze im selben Vorgang in dieselbe Box ohne Überschneidung', () => {
    const { t } = boxMitGeschichte();
    const belegt = new Set(belegteWuerfel(t, A1).keys());
    const erster = wuerfelVergeben(R55, belegt, 4);
    const zweiter = wuerfelVergeben(R55, new Set([...belegt, ...erster]), 7);
    // Reihe 1 ist teilweise belegt: zuerst die ganz freien Reihen 2 und 3
    expect(erster).toEqual([6, 7, 8, 9]);
    expect(zweiter).toEqual([11, 12, 13, 14, 15, 16, 17]);
    expect(zweiter.filter((n) => erster.includes(n) || belegt.has(n))).toEqual([]);
    expect(wuerfelText(zweiter, R55)).toBe('3.1 bis 3.5, 4.1 bis 4.2');
  });

  it('WP-AK2 Würfeltext: zusammenhängend, über zwei Reihen, einzelner Würfel (A4)', () => {
    expect(wuerfelText([1, 2, 3, 4], R55)).toBe('1.1 bis 1.4');
    expect(wuerfelText([6, 7, 8, 9, 10, 11, 12], R55)).toBe('2.1 bis 2.5, 3.1 bis 3.2');
    expect(wuerfelText([11], R55)).toBe('3.1');
    expect(wuerfelText([5, 6], R55)).toBe('1.5, 2.1');
    expect(wuerfelText([7, 8, 9], R46)).toBe('2.1 bis 2.3');
  });
});

describe('R6.3 Raster der Box und Anzeige der Maske', () => {
  it('R6.3 rasterVon: Spalten gelten, sonst 5 × 5 bei Platzzahl 25, sonst eine Reihe (A3)', () => {
    expect(rasterVon({ reihen: 4, plaetze_je_reihe: 6, platzzahl: 24 })).toEqual(R46);
    expect(rasterVon({ reihen: null, plaetze_je_reihe: null, platzzahl: 25 })).toEqual(R55);
    expect(rasterVon({ platzzahl: 25 })).toEqual(R55);
    expect(rasterVon({ platzzahl: 12 })).toEqual({ reihen: 1, plaetzeJeReihe: 12 });
  });

  it('R6.3 wuerfelRaster: 25 Würfel, belegte mit Sorte und Marke, Sortenliste, ohne Würfelplatz', () => {
    const { t } = boxMitGeschichte();
    const r = wuerfelRaster(t, A1);
    expect(r.raster).toEqual(R55);
    expect(r.wuerfel).toHaveLength(25);
    expect(r.wuerfel.map((w) => w.nr)).toEqual(bis(1, 25));
    expect(r.wuerfel[0]).toMatchObject({ nr: 1, text: '1.1', sorte: 'Salat Lollo Rossa', marke: 1 });
    expect(r.wuerfel[2]).toMatchObject({ nr: 3, text: '1.3', sorte: 'Salat Lollo Rossa', marke: 1 });
    expect(r.wuerfel[3]).toMatchObject({ nr: 4, text: '1.4' });
    expect(r.wuerfel[3]?.sorte).toBeUndefined();
    expect(r.wuerfel[24]).toMatchObject({ nr: 25, text: '5.5' });
    expect(r.sorten).toEqual([{ marke: 1, sorte: 'Salat Lollo Rossa', text: '1.1 bis 1.3' }]);
    expect(r.ohneWuerfel).toEqual([{ sorte: 'Rucola', anzahl: 1 }]);
  });
});
