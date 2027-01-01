// Symbolsatz (Plan 342; design-system/components/Symbol.md): Namen der Linien-Symbole und die Tabelle Aufgabenart →
// Symbol. Rein, ohne Zeichnung: die Pfade stehen im Baustein `Symbol` (src/ui/bausteine/Symbol.tsx), der über
// `Record<SymbolName, …>` jeden Namen abdecken muss. Die 20 Typen der Tabelle R5.2 Stufe 1 haben paarweise
// verschiedene Symbole (VH-AK1); die Aufgaben nach Stromausfall tragen das Symbol der gleichen Tätigkeit (A).
import type { AufgabenArt } from './aufgaben.ts';

export const SYMBOLE = [
  'gefaess',
  'messen',
  'messen_nachfuellen',
  'nachfuellen',
  'loesung_wechseln',
  'ansatz',
  'kontrolle',
  'kurzpruefung',
  'belueftung',
  'wurzeln',
  'temperatur',
  'grundwasser',
  'wuerfel',
  'deckel',
  'abdeckung',
  'keimung',
  'umsetzen',
  'blaetter',
  'reservierung',
  'reinigen',
  'eigene',
  'ernte',
  'pumpe',
  'licht',
  'luefter',
  'topfboden',
  'luftzone',
  // Erfassen von Saatgut (Plan 380)
  'kamera',
  'bild',
  'stift',
  'etikett',
  'dunkel',
  'dauer',
  'kalender',
  'plus',
  'haken',
  'unlesbar',
  'kein_netz',
  // Tasten (Plan 401, Entscheid 0060): je Handlung ein Symbol
  'weiter',
  'zurueck',
  'rueckgaengig',
  'schliessen',
  'heute',
  'vergroessern',
] as const;

export type SymbolName = (typeof SYMBOLE)[number];

/** Symbol je Aufgabenart */
export const AUFGABEN_SYMBOL: Readonly<Record<AufgabenArt, SymbolName>> = {
  gefaess_pruefen: 'gefaess',
  messen_nachfuellen: 'messen_nachfuellen',
  messen: 'messen',
  nachfuellen_kratky: 'nachfuellen',
  loesung_wechseln: 'loesung_wechseln',
  ansatz: 'ansatz',
  kontrolle_folgetag: 'kontrolle',
  kurzpruefung: 'kurzpruefung',
  belueftung_pruefen: 'belueftung',
  wurzeln_pruefen: 'wurzeln',
  waerme_pruefen: 'temperatur',
  grundwasser_messen: 'grundwasser',
  wuerfel_feucht: 'wuerfel',
  deckel_oeffnen: 'deckel',
  abdeckung_entfernen: 'abdeckung',
  keimung_pruefen: 'keimung',
  umsetzen: 'umsetzen',
  station_echte_blaetter: 'blaetter',
  reservierung_pruefen: 'reservierung',
  reinigen: 'reinigen',
  strom_pumpen: 'pumpe',
  strom_ac10_licht: 'licht',
  strom_wassertemperatur: 'temperatur',
  strom_wurzeln: 'wurzeln',
  strom_messen: 'messen',
  eigene_aufgabe: 'eigene',
};

/** Zugänglicher Name der Aufgabenart am Symbol (VH-AK1) */
export const AUFGABEN_NAME: Readonly<Record<AufgabenArt, string>> = {
  gefaess_pruefen: 'Gefäss prüfen',
  messen_nachfuellen: 'Messen und nachfüllen',
  messen: 'Messen',
  nachfuellen_kratky: 'Nachfüllen',
  loesung_wechseln: 'Lösung wechseln',
  ansatz: 'Ansatz',
  kontrolle_folgetag: 'Kontrolle am Folgetag',
  kurzpruefung: 'Kurzprüfung',
  belueftung_pruefen: 'Belüftung prüfen',
  wurzeln_pruefen: 'Wurzeln prüfen',
  waerme_pruefen: 'Wärme prüfen',
  grundwasser_messen: 'Grundwasser messen',
  wuerfel_feucht: 'Würfel feucht',
  deckel_oeffnen: 'Deckel öffnen',
  abdeckung_entfernen: 'Abdeckung entfernen',
  keimung_pruefen: 'Keimung prüfen',
  umsetzen: 'Umsetzen',
  station_echte_blaetter: 'Station auf echte Blätter',
  reservierung_pruefen: 'Reservierung prüfen',
  reinigen: 'Reinigen',
  strom_pumpen: 'Pumpen prüfen',
  strom_ac10_licht: 'Zeitplan und Licht prüfen',
  strom_wassertemperatur: 'Wassertemperatur messen',
  strom_wurzeln: 'Wurzeln prüfen',
  strom_messen: 'Messen',
  eigene_aufgabe: 'Eigene Aufgabe',
};

/** Symbol je Feld der Kurzprüfung: Hauptpunkt des Orts, Licht und Lüfter der Ebene (VH-AK4) */
export const PUNKT_SYMBOL: Readonly<
  Record<'pumpe' | 'luftzone' | 'loesung_topfboden' | 'licht' | 'luefter', SymbolName>
> = {
  pumpe: 'pumpe',
  luftzone: 'luftzone',
  loesung_topfboden: 'topfboden',
  licht: 'licht',
  luefter: 'luefter',
};
