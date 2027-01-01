// Ziffernblock «Menge ändern»: die erste Ziffer ersetzt den Startwert (Issue #410, Plan 410; LK-AK6; Konzept R4.6,
// Entscheid 0064 Punkt 3). Reine Tastenlogik ohne React in src/ui/zahleingabe-taste.ts (Plan 410 A5).
//
// Vertrag (Plan 410 «Schnittstellen»):
//   interface Eingabe { puffer: string; unberuehrt: boolean }
//   eingabeStart(start: number | undefined, dezimalen: number): Eingabe
//   tasteAnwenden(e: Eingabe, taste: Taste, o: { dezimalen: number; schritt: number }): Eingabe
// Regeln wie bisher in zahleingabe.tsx: höchstens `dezimalen` Nachkommastellen, höchstens 6 Zeichen, ohne Dezimalen
// kein Punkt, ± um `schritt` und nie unter 0, «leeren» leert, Rücktaste löscht das letzte Zeichen. Neu: solange der
// Startwert unberührt ist, ersetzen Ziffer und Punkt ihn; Rücktaste und «leeren» arbeiten mit ihm, danach hängen
// Ziffern an; nach ± gilt das Ergebnis wieder als unberührt, die nächste Ziffer oder der Punkt ersetzt es.
import { describe, expect, it } from 'vitest';
import type { Taste } from '../../src/ui/bausteine/NumPad.tsx';

interface Eingabe {
  puffer: string;
  unberuehrt: boolean;
}
interface Modul {
  eingabeStart: (start: number | undefined, dezimalen: number) => Eingabe;
  tasteAnwenden: (e: Eingabe, taste: Taste, o: { dezimalen: number; schritt: number }) => Eingabe;
}

/** src/ui/zahleingabe-taste.ts; fehlt das Modul, scheitert jeder Test mit einer klaren Meldung */
async function laden(): Promise<Modul> {
  const pfad = '../../src/ui/zahleingabe-taste.ts';
  try {
    return (await import(/* @vite-ignore */ pfad)) as Modul;
  } catch {
    throw new Error('src/ui/zahleingabe-taste.ts mit eingabeStart und tasteAnwenden fehlt');
  }
}

/** tippt die Tasten der Reihe nach ab dem Startwert; gibt den Puffer zurück */
async function tippen(start: number | undefined, tasten: readonly Taste[], dezimalen = 1, schritt = 0.5) {
  const m = await laden();
  return tasten.reduce(
    (e, t) => m.tasteAnwenden(e, t, { dezimalen, schritt }),
    m.eingabeStart(start, dezimalen),
  ).puffer;
}

describe('LK-AK6 erste Ziffer ersetzt den Startwert (R4.6, Entscheid 0064 Punkt 3)', () => {
  it('LK-AK6 erste Ziffer ersetzt 7.0', async () => {
    const m = await laden();
    const start = m.eingabeStart(7, 1);
    expect(start).toEqual({ puffer: '7.0', unberuehrt: true });
    const null1 = m.tasteAnwenden(start, '0', { dezimalen: 1, schritt: 0.5 });
    expect(null1).toEqual({ puffer: '0', unberuehrt: false });
    // «Übernehmen» ergibt 0, also Ist 0.0 ml, ohne «leeren»
    expect(Number(null1.puffer)).toBe(0);
    // weitere Ziffern hängen an
    expect(await tippen(7, ['3'])).toBe('3');
    expect(await tippen(7, ['1', '2'])).toBe('12');
    expect(await tippen(7, ['1', '2', '.', '5'])).toBe('12.5');
    // höchstens eine Nachkommastelle
    expect(await tippen(7, ['1', '.', '5', '5'])).toBe('1.5');
    // zwei Dezimalen (Ziel-EC): 1.20 wird durch 1.35 ersetzt
    expect(await tippen(1.2, ['1', '.', '3', '5'], 2, 0.05)).toBe('1.35');
  });

  it('LK-AK6 Punkt zuerst ergibt 0.', async () => {
    const m = await laden();
    const e = m.tasteAnwenden(m.eingabeStart(7, 1), '.', { dezimalen: 1, schritt: 0.5 });
    expect(e).toEqual({ puffer: '0.', unberuehrt: false });
    expect(await tippen(7, ['.', '5'])).toBe('0.5');
    // ohne Dezimalen ersetzt die erste Ziffer ebenso
    expect(await tippen(3, ['4'], 0, 1)).toBe('4');
  });

  it('LK-AK6 Rücktaste, leeren und ± auf dem Startwert', async () => {
    // Rücktaste bearbeitet den Startwert, danach hängen Ziffern an
    expect(await tippen(7, ['zurueck'])).toBe('7.');
    expect(await tippen(7, ['zurueck', '5'])).toBe('7.5');
    expect(await tippen(7, ['zurueck', 'zurueck', '2'])).toBe('72');
    // «leeren» leert, danach beginnt die Zahl neu
    expect(await tippen(7, ['leeren'])).toBe('');
    expect(await tippen(7, ['leeren', '3'])).toBe('3');
    expect(await tippen(7, ['leeren', '3', '.', '5'])).toBe('3.5');
    // ± rechnet mit dem Startwert, nie unter 0
    expect(await tippen(7, ['plus'])).toBe('7.5');
    expect(await tippen(7, ['minus'])).toBe('6.5');
    expect(await tippen(7, ['minus', 'minus'])).toBe('6.0');
    expect(await tippen(0.3, ['minus'])).toBe('0.0');
    const m = await laden();
    const gerechnet = m.tasteAnwenden(m.eingabeStart(7, 1), 'plus', { dezimalen: 1, schritt: 0.5 });
    // ± liefert alle Dezimalen; das Ergebnis gilt wieder als Startwert, die nächste Ziffer oder der Punkt ersetzt es
    expect(gerechnet).toEqual({ puffer: '7.5', unberuehrt: true });
    expect(await tippen(7, ['plus', '3'])).toBe('3');
    expect(await tippen(7, ['minus', '.', '5'])).toBe('0.5');
    expect(await tippen(7, ['plus', 'plus'])).toBe('8.0');
  });

  it('LK-AK6 ohne Startwert hängt an', async () => {
    const m = await laden();
    expect(m.eingabeStart(undefined, 1).puffer).toBe('');
    expect(await tippen(undefined, ['1', '2'])).toBe('12');
    expect(await tippen(undefined, ['1', '2', '.', '5'])).toBe('12.5');
    expect(await tippen(undefined, ['.', '5'])).toBe('0.5');
    // höchstens 6 Zeichen
    expect(await tippen(undefined, ['1', '2', '3', '4', '5', '6', '7'], 0, 1)).toBe('123456');
    // ± ohne Startwert ab 0
    expect(await tippen(undefined, ['plus'])).toBe('0.5');
    expect(await tippen(undefined, ['minus'])).toBe('0.0');
  });
});
