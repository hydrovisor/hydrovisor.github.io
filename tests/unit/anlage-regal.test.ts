// Eine Darstellung des Regals (Issue #355, Plan 355): das ältere Regalbild `hv-regal` ist aus dem Code und aus dem
// Design System entfernt; die Maske «Anlage» nutzt den Baustein Regalbild.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mitFuellzustand, regalFelder } from '../../src/domain/anlage/regalbild.ts';
import { ANLAGE_R, regalTeile } from '../fixtures/regal.ts';

function dateien(ordner: string): string[] {
  return readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const pfad = join(ordner, e.name);
    if (e.isDirectory()) return dateien(pfad);
    return /\.(ts|tsx|css|md|json|html)$/.test(e.name) ? [pfad] : [];
  });
}

/** `hv-regal` als ganze Klasse oder Vorsilbe `hv-regal-`, nicht `hv-regalbild` */
const ALT = /hv-regal(?!bild)/;

const treffer = (ordner: string) =>
  dateien(ordner)
    .filter((d) => ALT.test(readFileSync(d, 'utf8')))
    .map((d) => d.replaceAll('\\', '/'));

describe('Regal nur noch mit dem Baustein Regalbild', () => {
  it('VA-AK4 hv-regal kommt in src/ nicht mehr vor', () => {
    expect(treffer('src')).toEqual([]);
  });

  it('VA-AK4 hv-regal ist aus design-system/ entfernt (Dokumentation und bundle.css)', () => {
    expect(treffer('design-system')).toEqual([]);
  });

  it('VA-AK4 die Maske Anlage zeichnet das Regal mit dem Baustein Regalbild', () => {
    const maske = readFileSync('src/ui/masken/Anlage.tsx', 'utf8');
    expect(maske).toContain("from '../bausteine/Regalbild.tsx'");
    expect(maske).toContain('<Regalbild ');
    expect(maske).not.toContain('OrtKachel');
  });
});

describe('Füllzustand und Prüfstatus im Feld (Entscheid 0046)', () => {
  const JETZT = new Date('2026-12-10T08:00:00Z');
  const Z = 'Europe/Zurich';
  const felder = (teile = regalTeile(JETZT)) =>
    mitFuellzustand(regalFelder(teile, ANLAGE_R, []), teile, ANLAGE_R, JETZT, Z).flatMap((f) =>
      f.reihen.flat(),
    );
  const feld = (kennung: string, teile = regalTeile(JETZT)) =>
    felder(teile).find((f) => f.kennung === kennung);

  it('VA-AK5 Gefäss mit Lösung: Tag und Frist im Feld und im Namen', () => {
    expect(feld('2.3')?.loesung).toEqual({ art: 'loesung', tag: 12, von: 14, warnAb: 11, faellig: false });
    expect(feld('2.3')?.name).toMatch(/^2\.3, .*Lösung, Tag 12 von 14$/);
  });

  it('VA-AK5 Gefäss ohne Lösung ist leer; erreichte Frist ist fällig und steht im Namen', () => {
    expect(feld('2.1')?.loesung).toEqual({ art: 'leer' });
    expect(feld('2.1')?.name).toMatch(/, ohne Lösung$/);
    const spaet = feld('2.3', regalTeile(new Date(JETZT.getTime() - 3 * 86_400_000)));
    expect(spaet?.loesung).toMatchObject({ art: 'loesung', tag: 15, von: 14, faellig: true });
    expect(spaet?.name).toMatch(/Lösung, Tag 15 von 14, Wechsel fällig$/);
  });

  it('VA-AK5 Anzuchtbox und Messstelle bleiben ohne Füllzustand', () => {
    for (const k of ['A1', 'W']) {
      expect(feld(k)?.loesung).toBeUndefined();
      expect(feld(k)?.pruefmarke).toBeUndefined();
    }
    expect(feld('W')?.name).toBe('W, Leitungswasser');
  });

  it('VA-AK6 Prüfstatus als Marke, einmal im Namen; ohne Prüfstatus keine Marke', () => {
    expect(feld('3.3')?.pruefmarke).toEqual({ art: 'nicht_geprueft', text: 'nicht geprüft' });
    expect(feld('3.3')?.name).toBe('3.3, nicht geprüft, ohne Lösung');
    expect(feld('1.2')?.pruefmarke).toEqual({ art: 'ruht', text: 'ruht' });
    expect(feld('1.2')?.name).toBe('1.2, ruht, ohne Lösung');
    expect(feld('2.3')?.pruefmarke).toBeUndefined();
  });
});
