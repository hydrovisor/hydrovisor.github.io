// Symbol je Aufgabenart (Issue #342, Plan 342 Entscheid 1, Testliste «aufgaben-symbol.test.ts»; VH-AK1; A1). Reine
// Tabellen aus src/domain/symbole.ts, keine Uhr. Die 20 Typen der Tabelle R5.2 Stufe 1 (TYPEN ohne STROM_LISTE; 22 seit
// «Grundwasser messen», Plan 369; 20 seit Entscheid 0053 ohne «Messgerät kalibrieren» und «pH-Kontrolle», Plan 376) haben
// paarweise verschiedene Symbole und Namen, eigene_aufgabe ein weiteres Symbol; die Aufgaben nach Stromausfall tragen
// das Symbol der gleichen Tätigkeit (A1). Dazu PUNKT_SYMBOL für die Felder der Kurzprüfung (Plan 342 «Betroffene
// Dateien»). Keine Personendaten.
//
// Vertrag (Plan 342):
//   src/domain/symbole.ts
//     SYMBOLE: readonly SymbolName[]; AUFGABEN_SYMBOL: Record<AufgabenArt, SymbolName>;
//     AUFGABEN_NAME: Record<AufgabenArt, string>;
//     PUNKT_SYMBOL: Record<'pumpe' | 'luftzone' | 'loesung_topfboden' | 'licht' | 'luefter', SymbolName>
import { describe, expect, it } from 'vitest';
import { TYPEN } from '../../src/domain/aufgaben-aufschub.ts';
import { STROM_LISTE, type StromTyp } from '../../src/domain/aufgaben-stromausfall.ts';
import type { AufgabenArt } from '../../src/domain/aufgaben.ts';
import * as symbole from '../../src/domain/symbole.ts';
import { AUFGABEN_NAME, AUFGABEN_SYMBOL, SYMBOLE } from '../../src/domain/symbole.ts';

const STROM: ReadonlySet<AufgabenArt> = new Set<AufgabenArt>(STROM_LISTE);
/** die 20 Typen der Tabelle R5.2 Stufe 1 */
const STUFE_1 = TYPEN.filter((t) => !STROM.has(t));
const ALLE: readonly AufgabenArt[] = [...TYPEN, 'eigene_aufgabe'];

/** Wert, der in der Liste mehr als einmal vorkommt */
const doppelte = (l: readonly string[]) => l.filter((x, i) => l.indexOf(x) !== i);

describe('VH-AK1 Symbol je Aufgabenart', () => {
  it('VH-AK1 die 20 Typen der Tabelle R5.2 Stufe 1 (TYPEN ohne STROM_LISTE) haben paarweise verschiedene Symbole, eigene_aufgabe ein weiteres', () => {
    expect(STUFE_1, 'Stufe 1 der Tabelle R5.2').toHaveLength(20);
    const stufe1 = STUFE_1.map((t) => AUFGABEN_SYMBOL[t]);
    expect(doppelte(stufe1), 'Symbole der Stufe 1 paarweise verschieden').toEqual([]);
    expect(stufe1, 'eigene_aufgabe mit eigenem Symbol').not.toContain(AUFGABEN_SYMBOL.eigene_aufgabe);
    expect(new Set([...stufe1, AUFGABEN_SYMBOL.eigene_aufgabe]).size).toBe(21);
  });

  it('VH-AK1 jede Aufgabenart (TYPEN und eigene_aufgabe) hat ein Symbol aus SYMBOLE und einen nicht leeren Namen', () => {
    const satz = new Set<string>(SYMBOLE);
    for (const typ of ALLE) {
      expect(satz.has(AUFGABEN_SYMBOL[typ]), `${typ}: Symbol aus SYMBOLE`).toBe(true);
      expect(AUFGABEN_NAME[typ]?.trim() ?? '', `${typ}: Name`).not.toBe('');
    }
    // die Tabellen decken genau die Aufgabenarten ab
    expect(Object.keys(AUFGABEN_SYMBOL).sort()).toEqual([...ALLE].sort());
    expect(Object.keys(AUFGABEN_NAME).sort()).toEqual([...ALLE].sort());
  });

  it('VH-AK1 Stromausfall-Typen tragen das Symbol der gleichen Tätigkeit (strom_wurzeln → wurzeln, strom_messen → messen, strom_wassertemperatur → temperatur, strom_pumpen → pumpe, strom_ac10_licht → licht)', () => {
    const soll: Record<StromTyp, string> = {
      strom_wurzeln: 'wurzeln',
      strom_messen: 'messen',
      strom_wassertemperatur: 'temperatur',
      strom_pumpen: 'pumpe',
      strom_ac10_licht: 'licht',
    };
    for (const typ of STROM_LISTE) expect(AUFGABEN_SYMBOL[typ], typ).toBe(soll[typ]);
    // gleiche Tätigkeit wie in Stufe 1
    expect(AUFGABEN_SYMBOL.strom_wurzeln).toBe(AUFGABEN_SYMBOL.wurzeln_pruefen);
    expect(AUFGABEN_SYMBOL.strom_messen).toBe(AUFGABEN_SYMBOL.messen);
    expect(AUFGABEN_SYMBOL.strom_wassertemperatur).toBe(AUFGABEN_SYMBOL.waerme_pruefen);
  });

  it('VH-AK1 Namen der Symbole: Kleinbuchstaben und Unterstrich, ohne Umlaute, ohne Doppel', () => {
    // 28 bis Entscheid 0053; die Symbole «kalibrieren» und «ph» entfallen (Plan 376 A6)
    expect(SYMBOLE.length, 'Symbolsatz').toBeGreaterThanOrEqual(26);
    expect(SYMBOLE as readonly string[]).not.toContain('kalibrieren');
    expect(SYMBOLE as readonly string[]).not.toContain('ph');
    for (const name of SYMBOLE) expect(name, name).toMatch(/^[a-z]+(_[a-z]+)*$/);
    expect(doppelte(SYMBOLE)).toEqual([]);
  });

  it('VH-AK1 Namen der 20 Typen der Stufe 1 paarweise verschieden', () => {
    const namen = STUFE_1.map((t) => AUFGABEN_NAME[t]);
    expect(doppelte(namen)).toEqual([]);
    expect(namen).not.toContain(AUFGABEN_NAME.eigene_aufgabe);
  });

  it('VH-AK1 PUNKT_SYMBOL: Pumpe, Luftzone, Topfboden, Licht und Lüfter mit eigenen Symbolen aus SYMBOLE', () => {
    const punktSymbol = (symbole as Record<string, unknown>)['PUNKT_SYMBOL'] as
      Record<string, string> | undefined;
    expect(punktSymbol, 'PUNKT_SYMBOL in src/domain/symbole.ts').toBeDefined();
    expect(punktSymbol).toEqual({
      pumpe: 'pumpe',
      luftzone: 'luftzone',
      loesung_topfboden: 'topfboden',
      licht: 'licht',
      luefter: 'luefter',
    });
    const satz = new Set<string>(SYMBOLE);
    for (const s of Object.values(punktSymbol ?? {})) expect(satz.has(s), s).toBe(true);
  });
});
