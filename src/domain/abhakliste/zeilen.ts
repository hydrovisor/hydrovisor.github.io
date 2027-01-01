// Zeilen 1 bis 17 der Abhakliste Lösungswechsel (Konzept R4.6, R4.4, R4.7, R4.11; Plan 29 A9, A10). Rein.
// Mengen in Zehnteln ml, Volumen in Hundertsteln l, pH in Hundertsteln.
import type { NeuansatzErgebnis } from '../rechner.ts';
import type { RestdosisErgebnis } from '../rechner-korrektur.ts';
import { messmittel, type Messmittel } from '../rechner-zahlen.ts';
import type { Komponente } from '../einstellungen/einstellungen.ts';
import { OHNE_PFLANZEN } from '../zielbereich.ts';

/** gleich dem Enum `ansatz_schritt_typ` der Datenbank; `kalibrierung_pruefen` nur noch in früher erfassten Schritten */
export type SchrittTyp =
  | 'kalibrierung_pruefen'
  | 'absaugen'
  | 'frischwasser'
  | 'frischwasser_messen'
  | 'gerechnet_fuer'
  | 'micro'
  | 'spuelen'
  | 'grow'
  | 'bloom'
  | 'umruehren'
  | 'timer'
  | 'ph_einstellen'
  | 'kontrollmessung'
  | 'restdosis'
  | 'endmessung'
  | 'abbruch';

export type Messfeld = 'ph' | 'ec' | 'temperatur';

export interface Teilschritt {
  komponente: Komponente;
  name: string;
  sollMl: number;
}

export interface ZeileDef {
  nr: number;
  schritt: SchrittTyp;
  titel: string;
  sollMl?: number;
  messmittel?: Messmittel;
  aufzuege: number;
  messfelder?: Messfeld[];
  hinweis?: string;
  /** Name der Zugabe (Micro, Grow, Bloom) für die Rückfrage */
  zugabe?: string;
  /** Zeile 15: Micro, Grow, Bloom (A10) */
  teilschritte?: Teilschritt[];
  /** Komponente der Zeilen 5, 7, 9 */
  komponente?: Komponente;
}

/**
 * Zeilen, die es seit Entscheid 0027 (UX8, Issue #230) nicht mehr gibt: «Messbecher spülen» nach Micro und nach Grow
 * steht als Hinweis in der Dosierzeile. Seit Entscheid 0051 (Issue #369) fehlt auch «Frischwasser messen» (Zeile 3):
 * das Grundwasser hat einen festen Wert. Seit Entscheid 0053 (Issue #376) entfällt Zeile 0 «Kalibrierung prüfen». Seit
 * Entscheid 0064 (Issue #410) fehlen «Umrühren» (10) und die Wartezeiten (11, 13, 16) samt Spülhinweis. Die Nummern der
 * übrigen Zeilen bleiben.
 */
export const ENTFALLENE_ZEILEN: readonly number[] = [0, 3, 6, 8, 10, 11, 13, 16];
/** Zeilen ohne Dünger: im Atlas, solange nur Keimlinge stehen (R2.2, Entscheid 0064) */
export const ZEILEN_OHNE_DUENGER: readonly number[] = [1, 2, 4, 12, 17];
/** Messzeilen mit Messung im Ablauf */
export const MESSZEILEN: Readonly<Record<number, Messfeld[]>> = {
  3: ['ec', 'temperatur'],
  14: ['ph', 'ec', 'temperatur'],
  17: ['ph', 'ec', 'temperatur'],
};
/** Zugaben der Zeilen 5, 7, 9 in der Reihenfolge der Abhakliste */
export const ZUGABEN: readonly { nr: number; komponente: Komponente; name: string; schritt: SchrittTyp }[] = [
  { nr: 5, komponente: 'micro_hard_water', name: 'Micro', schritt: 'micro' },
  { nr: 7, komponente: 'grow', name: 'Grow', schritt: 'grow' },
  { nr: 9, komponente: 'bloom', name: 'Bloom', schritt: 'bloom' },
];
function literText(volumen: number): string {
  const l = volumen / 100;
  return Number.isInteger(l) ? String(l) : l.toFixed(1);
}

function teilschritteAus(restdosis: RestdosisErgebnis | undefined): Teilschritt[] {
  return ZUGABEN.map((z) => ({
    komponente: z.komponente,
    name: z.name,
    sollMl: restdosis?.mengen[z.komponente] ?? 0,
  }));
}

export function zeilenAus(e: {
  rechnung: NeuansatzErgebnis | undefined;
  ersterAnsatz: boolean;
  volumen: number;
  phZiel: number;
  restdosis?: RestdosisErgebnis;
  gerechnetFuer?: string;
  /** nur Frischwasser und pH: die Zeilen 5, 7, 9, 14 und 15 fehlen */
  ohneDuenger?: boolean;
}): ZeileDef[] {
  const zugabe = (z: (typeof ZUGABEN)[number]): ZeileDef => {
    const soll = e.rechnung?.mengenTeil[z.komponente];
    const mm = soll === undefined ? undefined : (e.rechnung?.messmittel[z.komponente] ?? messmittel(soll));
    return {
      nr: z.nr,
      schritt: z.schritt,
      titel: mm ? `${z.name} ${mm.text}` : z.name,
      ...(soll === undefined ? {} : { sollMl: soll }),
      ...(mm ? { messmittel: mm } : {}),
      aufzuege: mm?.aufzuege ?? 1,
      zugabe: z.name,
      komponente: z.komponente,
    };
  };
  const [micro, grow, bloom] = ZUGABEN as [
    (typeof ZUGABEN)[number],
    (typeof ZUGABEN)[number],
    (typeof ZUGABEN)[number],
  ];
  const teile = teilschritteAus(e.restdosis);
  const restSumme = teile.reduce((s, t) => s + t.sollMl, 0);
  const mitRest = teile.filter((t) => t.sollMl > 0);
  const ph = (e.phZiel / 100).toFixed(2);
  const alle: ZeileDef[] = [
    { nr: 1, schritt: 'absaugen', titel: 'Alte Lösung absaugen', aufzuege: 1 },
    {
      nr: 2,
      schritt: 'frischwasser',
      titel: `Frischwasser ${literText(e.volumen)} l, temperiert`,
      aufzuege: 1,
      ...(e.ersterAnsatz ? { hinweis: 'Kannen zählen' } : {}),
    },
    {
      nr: 4,
      schritt: 'gerechnet_fuer',
      // ohne zählende Pflanzung steht der Satz allein, mit grossem Anfang (Plan 337 A3)
      titel:
        e.gerechnetFuer === OHNE_PFLANZEN
          ? `O${OHNE_PFLANZEN.slice(1)}`
          : e.gerechnetFuer
            ? `Gerechnet für: ${e.gerechnetFuer}`
            : 'Gerechnet für: prüfen',
      aufzuege: 1,
    },
    zugabe(micro),
    zugabe(grow),
    zugabe(bloom),
    { nr: 12, schritt: 'ph_einstellen', titel: `pH einstellen auf ${ph}`, aufzuege: 1 },
    {
      nr: 14,
      schritt: 'kontrollmessung',
      titel: 'Kontrollmessung',
      aufzuege: 1,
      messfelder: [...(MESSZEILEN[14] ?? [])],
    },
    {
      nr: 15,
      schritt: 'restdosis',
      titel:
        restSumme > 0
          ? `Restdosis ${mitRest.map((t) => `${t.name} ${(t.sollMl / 10).toFixed(1)} ml`).join(', ')}`
          : 'Restdosis: keine',
      sollMl: restSumme,
      aufzuege: Math.max(1, mitRest.length),
      teilschritte: mitRest,
    },
    {
      nr: 17,
      schritt: 'endmessung',
      titel: 'Endmessung',
      aufzuege: 1,
      messfelder: [...(MESSZEILEN[17] ?? [])],
    },
  ];
  return e.ohneDuenger ? alle.filter((z) => ZEILEN_OHNE_DUENGER.includes(z.nr)) : alle;
}

/**
 * Warum Zeile 4 «Gerechnet für» gesperrt ist (#123): Im Gleichstand wählt Tim zuerst die Leitkultur (R2.3), ohne
 * Zielbereich gibt er Ziel-EC und Stadium von Hand ein (RF7). Beide Karten stehen über der Liste; die Zeile nennt deshalb,
 * was oben fehlt. undefined, wenn Zeile 4 abgehakt werden darf.
 */
export function zeile4Sperre(leitkulturArt: string, hatRechnung: boolean): string | undefined {
  if (leitkulturArt === 'wahl_noetig') return 'Zuerst oben die Leitkultur wählen';
  if (!hatRechnung) return 'Zuerst oben Ziel-EC eingeben';
  return undefined;
}
