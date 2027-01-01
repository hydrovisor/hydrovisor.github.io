// Tasten der Zahleingabe (R4.6 «Menge ändern», Entscheid 0064): Ein voller Wert wird mit der ersten Ziffer ersetzt, statt
// dass die Ziffer verfällt. Rein.
import type { Taste } from './bausteine/NumPad.tsx';

export interface Eingabe {
  puffer: string;
  /** der Puffer ist ein vorgegebener Wert (Startwert oder Ergebnis von ±): die nächste Ziffer ersetzt ihn */
  unberuehrt: boolean;
}

const MAX_ZEICHEN = 6;

export function eingabeStart(start: number | undefined, dezimalen: number): Eingabe {
  return start === undefined
    ? { puffer: '', unberuehrt: false }
    : { puffer: start.toFixed(dezimalen), unberuehrt: true };
}

export function tasteAnwenden(
  e: Eingabe,
  taste: Taste,
  { dezimalen, schritt }: { dezimalen: number; schritt: number },
): Eingabe {
  const getippt = (puffer: string): Eingabe => ({ puffer, unberuehrt: false });
  if (taste === 'weiter') return e;
  if (taste === 'leeren') return getippt('');
  if (taste === 'zurueck') return getippt(e.puffer.slice(0, -1));
  if (taste === 'minus' || taste === 'plus') {
    const wert = Math.max(0, (Number(e.puffer) || 0) + (taste === 'plus' ? schritt : -schritt));
    return { puffer: wert.toFixed(dezimalen), unberuehrt: true };
  }
  if (taste === '.' && dezimalen === 0) return e;
  const p = e.unberuehrt ? '' : e.puffer;
  if (taste === '.') return p.includes('.') ? e : getippt(`${p || '0'}.`);
  const nach = p.split('.')[1];
  if (nach !== undefined && nach.length >= dezimalen) return e;
  return p.length >= MAX_ZEICHEN ? e : getippt(`${p}${taste}`);
}
