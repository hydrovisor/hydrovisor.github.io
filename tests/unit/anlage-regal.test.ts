// Eine Darstellung des Regals (Issue #355, Plan 355): das ältere Regalbild `hv-regal` ist aus dem Code und aus dem
// Design System entfernt; die Maske «Anlage» nutzt den Baustein Regalbild.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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
