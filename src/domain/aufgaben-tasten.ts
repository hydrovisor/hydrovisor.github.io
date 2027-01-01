// Tasten je Aufgabe für Heute und die Maske Gefäss (Plan 225 Entscheid 5; UX3-AK4; R5.1, R5.3, UX1-AK3): eine reine
// Tabelle. Die erste Taste ist die einzige betonte; «Öffnen» (Maske Gefäss) gibt es nur in Heute bei Zeilen mit Ort,
// deren Haupttaste schreibt (A7); «Morgen», «Überspringen» und «Pegel ok» folgen den Flags der Aufgabe.
import { aufgabeZiel, type AufgabenZiel } from './aufgaben-folge.ts';
import type { Aufgabe } from './aufgaben.ts';
import type { SymbolName } from './symbole.ts';

export type Aktion =
  | 'erledigt'
  | 'deckel'
  | 'morgen'
  | 'ueberspringen'
  | 'pegel_ok'
  | 'pruefung_ok'
  | 'pruefung_auffaellig'
  // Kurzprüfung mit gedrückten Feldern, «<Feld> melden» (Plan 342); die Taste entsteht in der Zeile aus pruefTaste()
  | 'pruefung_melden';

export type AufgabenTaste =
  | { art: 'schreiben'; aktion: Aktion; text: string; betont: boolean }
  | { art: 'link'; ziel: AufgabenZiel; text: string; betont: boolean };

type Roh =
  { art: 'schreiben'; aktion: Aktion; text: string } | { art: 'link'; ziel: AufgabenZiel; text: string };

/** Wort der Taste je Maske */
export const ZIEL_WORT: Readonly<Record<AufgabenZiel['name'], string>> = {
  messen: 'Messen',
  pruefen: 'Prüfen',
  keimung: 'Prüfen',
  kurzpruefung: 'Prüfen',
  ansatz: 'Ansetzen',
  nachfuellen: 'Nachfüllen',
  umsetzen: 'Umsetzen',
  gefaess: 'Öffnen',
};

/** Symbol je Ziel der Taste (Symbol.md «Tasten», Plan 408) */
const ZIEL_SYMBOL: Readonly<Record<AufgabenZiel['name'], SymbolName>> = {
  messen: 'messen',
  pruefen: 'kurzpruefung',
  keimung: 'keimung',
  kurzpruefung: 'kurzpruefung',
  ansatz: 'ansatz',
  nachfuellen: 'nachfuellen',
  umsetzen: 'umsetzen',
  gefaess: 'gefaess',
};

/** Symbol je schreibender Aktion */
const AKTION_SYMBOL: Readonly<Record<Aktion, SymbolName>> = {
  erledigt: 'haken',
  deckel: 'haken',
  morgen: 'spaeter',
  ueberspringen: 'ueberspringen',
  pegel_ok: 'haken',
  pruefung_ok: 'haken',
  pruefung_auffaellig: 'melden',
  pruefung_melden: 'melden',
};

/** Symbol einer Taste der Aufgabenzeile: gleiche Handlung, gleiches Symbol (Entscheid 0060) */
export function tastenSymbol(
  t: { art: 'schreiben'; aktion: Aktion } | { art: 'link'; ziel: { name: AufgabenZiel['name'] } },
): SymbolName {
  return t.art === 'schreiben' ? AKTION_SYMBOL[t.aktion] : ZIEL_SYMBOL[t.ziel.name];
}

const schreiben = (aktion: Aktion, text: string): Roh => ({ art: 'schreiben', aktion, text });

/** aus der Maske Gefäss führen Kurzprüfung und Nachfüllen dorthin zurück */
function mitHerkunft(ziel: AufgabenZiel, wo: 'heute' | 'gefaess'): AufgabenZiel {
  return wo === 'gefaess' && (ziel.name === 'kurzpruefung' || ziel.name === 'nachfuellen')
    ? { ...ziel, von: 'gefaess' }
    : ziel;
}

/** Haupttaste und allfällige Zweittaste der Aufgabe (Tabelle in Plan 225 Entscheid 5) */
function eigene(a: Aufgabe, wo: 'heute' | 'gefaess'): Roh[] {
  if (a.typ === 'deckel_oeffnen') return [schreiben('deckel', 'Deckel geöffnet')];
  if (a.typ === 'abdeckung_entfernen') return [schreiben('deckel', 'Abdeckung entfernt')];
  // die Abweichung meldet die Zeile über ihre Felder (Plan 342), nicht mehr über den Link «Etwas stimmt nicht»
  if (a.typ === 'kurzpruefung') return [schreiben('pruefung_ok', 'Alles ok')];
  if (a.typ === 'wurzeln_pruefen')
    return [schreiben('pruefung_ok', 'Wurzeln ok'), schreiben('pruefung_auffaellig', 'Auffällig')];
  if (a.erledigtKnopf) return [schreiben('erledigt', 'Erledigt')];
  const ziel = aufgabeZiel(a);
  // ein Link auf die Maske Gefäss ist «Öffnen» und kommt unten, nur in Heute
  return ziel && ziel.name !== 'gefaess'
    ? [{ art: 'link', ziel: mitHerkunft(ziel, wo), text: ZIEL_WORT[ziel.name] }]
    : [];
}

export function aufgabenTasten(a: Aufgabe, wo: 'heute' | 'gefaess', pegelGesetzt: boolean): AufgabenTaste[] {
  const tasten = eigene(a, wo);
  const hauptFuehrt = tasten[0]?.art === 'link';
  if (a.morgen.erlaubt) tasten.push(schreiben('morgen', 'Morgen'));
  if (a.ueberspringen) tasten.push(schreiben('ueberspringen', 'Überspringen'));
  if (a.pegelOk && !pegelGesetzt) tasten.push(schreiben('pegel_ok', 'Pegel ok'));
  if (wo === 'heute' && a.ort && !hauptFuehrt)
    tasten.push({ art: 'link', ziel: { name: 'gefaess', code: a.ort.code }, text: 'Öffnen' });
  return tasten.map((t, i) => ({ ...t, betont: i === 0 }));
}

/** Nebenaktionen der dichten Zeile in Heute: stehen hinter «Mehr» (Plan 334 A7) */
function istNeben(t: AufgabenTaste): boolean {
  return t.art === 'schreiben'
    ? t.aktion === 'morgen' || t.aktion === 'ueberspringen' || t.aktion === 'pegel_ok'
    : t.ziel.name === 'gefaess';
}

/**
 * Anordnung für die dichte Zeile in Heute (Plan 334, UH-AK1, UH-AK2): eine Haupttaste in der Zeile, alle übrigen
 * hinter «Mehr». Haupttaste ist die erste Taste, die weder «Morgen», «Überspringen», «Pegel ok» noch «Öffnen» ist;
 * fehlt sie, «Öffnen», sonst die erste. Reine Anordnung: Tasten und Reihenfolge kommen aus aufgabenTasten().
 */
export function tastenTeilen(tasten: readonly AufgabenTaste[]): {
  haupt: AufgabenTaste | undefined;
  neben: AufgabenTaste[];
} {
  const wahl =
    tasten.find((t) => !istNeben(t)) ??
    tasten.find((t) => t.art === 'link' && t.ziel.name === 'gefaess') ??
    tasten[0];
  return {
    haupt: wahl ? { ...wahl, betont: true } : undefined,
    neben: tasten.filter((t) => t !== wahl).map((t) => ({ ...t, betont: false })),
  };
}
