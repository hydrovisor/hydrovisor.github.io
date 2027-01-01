// Sortenname mit Gemüse in der ganzen App (Entscheid 0061): «Chili Prairie Fire» statt «Prairie Fire».
import { describe, expect, it } from 'vitest';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { gefaessKopf } from '../../src/domain/anlage/gefaesskopf.ts';
import { wuerfelBelegung, wuerfelRaster } from '../../src/domain/anzucht/wuerfel.ts';
import { keimRasterZuordnung } from '../../src/domain/anzucht/keimraster.ts';
import {
  mitGemuese,
  sorteDesSatzes,
  sortennameDesSatzes,
  sortenTitel,
} from '../../src/domain/sorten/titel.ts';
import { A3, a3MitVilma, SATZ_W, WAHL_JETZT } from '../fixtures/wuerfelwahl.ts';

const Z = 'Europe/Zurich';

const sorte = (sorte_id: string, art_id: string, name: string, gueltig_bis: string | null = null) => ({
  sorte_id,
  art_id,
  name,
  gueltig_bis,
});
const T = {
  art: [
    { art_id: 'capsicum_annuum', name_de: 'Paprika', gueltig_bis: '2026-12-01' },
    { art_id: 'capsicum_annuum', name_de: 'Chili', gueltig_bis: null },
    { art_id: 'solanum_lycopersicum', name_de: 'Tomate', gueltig_bis: null },
  ],
  sorte: [
    sorte('s1', 'capsicum_annuum', 'Alter Name', '2026-12-01'),
    sorte('s1', 'capsicum_annuum', 'Prairie Fire'),
    sorte('s2', 'solanum_lycopersicum', 'Balconi Red', '2026-12-01'),
    sorte('s3', 'unbekannt', 'Rätsel'),
  ],
  satz: [{ id: 'satz-1', sorte_id: 's1' }],
};

describe('SN-AK1 Anzeigename mit Gemüse', () => {
  it('SN-AK1 Gemüse steht vor der Sorte, auch bei Petersilie glatt', () => {
    expect(mitGemuese('Chili', 'Prairie Fire')).toBe('Chili Prairie Fire');
    expect(mitGemuese('Petersilie', 'glatt')).toBe('Petersilie glatt');
  });
  it('SN-AK1 RF kein Doppel, wenn die Sorte schon mit dem Gemüse beginnt; ohne Gemüse nur die Sorte', () => {
    expect(mitGemuese('Rucola', 'Rucola')).toBe('Rucola');
    expect(mitGemuese('Tomate', 'tomate gelb')).toBe('tomate gelb');
    expect(mitGemuese(undefined, 'Rätsel')).toBe('Rätsel');
    expect(mitGemuese('  ', 'Rätsel')).toBe('Rätsel');
  });
  it('SN-AK1 sortenTitel nimmt die gültige Fassung von Sorte und Art, sonst die vorhandene; unbekannt undefined', () => {
    expect(sortenTitel(T, 's1')).toBe('Chili Prairie Fire');
    expect(sortenTitel(T, 's2')).toBe('Tomate Balconi Red');
    expect(sortenTitel(T, 's3')).toBe('Rätsel');
    expect(sortenTitel(T, 'fehlt')).toBeUndefined();
    expect(sortenTitel(undefined, 's1')).toBeUndefined();
  });
  it('SN-AK1 Satz: Anzeigename und reiner Sortenname', () => {
    expect(sorteDesSatzes(T, 'satz-1')).toBe('Chili Prairie Fire');
    expect(sortennameDesSatzes(T, 'satz-1')).toBe('Prairie Fire');
    expect(sorteDesSatzes(T, 'fehlt')).toBeUndefined();
  });
});

describe('SN-AK2 Anzuchtbox A3 (Tims Fall)', () => {
  it('SN-AK2 Sortenliste unter dem Raster und jeder belegte Würfel nennen das Gemüse', () => {
    const r = wuerfelRaster(a3MitVilma(), A3);
    expect(r.sorten.map((s) => `S${String(s.marke)} ${s.sorte} · ${s.text}`)).toEqual([
      'S1 Tomate Vilma F1 · 1.1 bis 1.2',
    ]);
    expect(r.wuerfel.filter((w) => w.sorte !== undefined).map((w) => w.sorte)).toEqual([
      'Tomate Vilma F1',
      'Tomate Vilma F1',
    ]);
  });

  it('SN-AK2 Maske «Gefäss»: Pflanzen und Legende mit Gemüse', () => {
    const teile = a3MitVilma();
    const a = gefaessAnsicht(teile, 'R-A3', WAHL_JETZT, Z);
    if (!a) throw new Error('R-A3 fehlt');
    expect(a.pflanzen.map((p) => p.sorte)).toEqual(['Tomate Vilma F1']);
    expect(gefaessKopf(teile, a, WAHL_JETZT, Z).legende[0]).toMatchObject({ sorte: 'Tomate Vilma F1' });
  });
});

describe('SN-AK3 Kürzel bleiben beim Sortennamen', () => {
  it('SN-AK3 Legende: Vilma F1 heisst weiter «VF», nicht «TV»', () => {
    const teile = a3MitVilma();
    const a = gefaessAnsicht(teile, 'R-A3', WAHL_JETZT, Z);
    if (!a) throw new Error('R-A3 fehlt');
    expect(gefaessKopf(teile, a, WAHL_JETZT, Z).legende.map((l) => l.kuerzel)).toEqual(['VF']);
  });

  it('SN-AK3 Keimraster: Kürzel aus dem Sortennamen, Legende mit Gemüse', () => {
    const b = wuerfelBelegung(a3MitVilma(), A3);
    expect(b.belegt[0]).toMatchObject({ satzId: SATZ_W.vilma, sorte: 'Tomate Vilma F1', name: 'Vilma F1' });
    const z = keimRasterZuordnung({ ...b, faellig: [] });
    expect([...z.kuerzel]).toEqual([['Tomate Vilma F1', 'Vi']]);
  });
});
