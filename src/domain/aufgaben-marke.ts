// Marke der Fälligkeit in der Aufgabenzeile (Plan 342, VH-AK2; R5.3; design-system/components/Aufgabenzeile.md):
// ein Wort statt des Satzes aus `Aufgabe.grund`. Rein; der Kalendertag in Zürich ist Parameter (G1).
import { EIGENE_TYP } from './aufgaben-eigene.ts';
import type { Aufgabe } from './aufgaben.ts';
import { tagKurz } from './zeit.ts';

export interface FaelligMarke {
  text: string;
  /** überfällig oder mehrfach verschoben: Ton «warn» mit Warnsymbol, nie nur Farbe */
  warn: boolean;
}

const tage = (n: number) => `${String(n)} ${n === 1 ? 'Tag' : 'Tage'}`;

/** Reihenfolge wie mitAufschub() in aufgaben.ts: verschoben vor überfällig vor heute vor künftig */
export function faelligMarke(a: Aufgabe, heute: string): FaelligMarke {
  if (a.morgen.verschoben >= 2) return { text: `${tage(a.tageUeberfaellig)} verschoben`, warn: true };
  if (a.tageUeberfaellig > 0) return { text: `${tage(a.tageUeberfaellig)} überfällig`, warn: true };
  if (a.faelligAm === heute) return { text: 'heute', warn: false };
  return { text: `fällig ${tagKurz(a.faelligAm)}`, warn: false };
}

/**
 * Text hinter der Marke: der eigene Grund einer eigenen Aufgabe («alle 30 Tage · zuletzt vor 3 Tagen»; nach zweimal
 * «Morgen» trägt die Marke die Fälligkeit) und der Hinweis der Rechnung; ohne Fälligkeit.
 */
export function zeilenText(a: Aufgabe): string {
  const grund = a.typ === EIGENE_TYP && a.morgen.verschoben < 2 ? a.grund : '';
  const hinweis = a.hinweis === 'mitmarkiert' ? 'Pumpe mitmarkiert' : (a.hinweis ?? '');
  return [grund, hinweis].filter(Boolean).join(' · ');
}
