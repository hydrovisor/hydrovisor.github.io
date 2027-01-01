// Keimung am Würfelraster (Issue #344, Plan 344; VK-AK4): ordnet die Würfel einer Anzuchtbox den fälligen Sätzen zu
// und leitet den Zustand eines Würfels aus der Zahl gekeimter Samen ab. Ein Würfel ist eine Pflanzung (ein Schwamm).
// Ein fälliger Satz steht ganz im Raster oder ganz in der Liste (Plan 344 A2): im Raster nur, wenn jeder offene
// Schwamm einen eigenen Würfel hat. Gespeichert wird weiter je Satz über keimBoxVorgang(). Rein, ohne Uhr.
import type { Schwamm } from '../pflanzung/keimung.ts';
import { wuerfelplatz, wuerfelZahl, type Raster } from './wuerfel.ts';

export type FestGrund = 'nicht fällig' | 'geprüft' | 'in der Liste' | 'doppelt belegt';

export type KeimWuerfel =
  | { nr: number; text: string; art: 'leer' }
  | {
      nr: number;
      text: string;
      art: 'faellig';
      satzId: string;
      pflanzungId: string;
      sorte: string;
      kuerzel: string;
      /** gesäte Samen im Schwamm */
      samen: number;
    }
  | { nr: number; text: string; art: 'fest'; sorte: string; kuerzel: string; grund: FestGrund };

export type KeimZustand = 'gekeimt' | 'teils' | 'nicht';

export interface KeimRasterEingabe {
  raster: Raster;
  /** `name`: Sortenname ohne Gemüse, Grundlage des Kürzels; fehlt er, gilt `sorte` */
  belegt: readonly { nr: number; pflanzungId: string; satzId: string; sorte: string; name?: string }[];
  ohneNummer: readonly { pflanzungId: string; satzId: string }[];
  /** fällige Sätze der Box in der Reihenfolge von Heute */
  faellig: readonly { satzId: string; sorte: string; schwaemme: readonly Schwamm[] }[];
}

export interface KeimRasterZuordnung {
  /** ein Eintrag je Würfel 1 bis Reihen × Plätze in Nummernfolge */
  wuerfel: KeimWuerfel[];
  /** fällige Sätze am Raster, in der Reihenfolge von `faellig` */
  imRaster: string[];
  /** fällige Sätze für die gruppierte Liste, in der Reihenfolge von `faellig` */
  ohneWuerfelplatz: string[];
  /** Kürzel je Sorte am Raster, nach dem ersten Würfel der Sorte */
  kuerzel: Map<string, string>;
}

/** m gekeimte Samen → gekeimt, 0 → nicht gekeimt, dazwischen teils */
export function keimZustand(samen: number, wert: number): KeimZustand {
  if (wert >= samen) return 'gekeimt';
  return wert <= 0 ? 'nicht' : 'teils';
}

/** Tipp auf den Würfel: gekeimt → teils (m − 1) → nicht gekeimt → gekeimt; mit einem Samen ohne «teils» */
export function naechsterWert(samen: number, wert: number): number {
  const zustand = keimZustand(samen, wert);
  if (zustand === 'gekeimt') return samen >= 2 ? samen - 1 : 0;
  return zustand === 'teils' ? 0 : samen;
}

const ZIFFERN = ['2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Kürzel je Sorte, zwei Zeichen, eindeutig in der Box (Plan 344 A10): erstes Zeichen gross, dann das zweite, sonst
 * ein späteres Zeichen des Namens ohne Leerzeichen, zuletzt eine Ziffer. Reihenfolge des ersten Auftretens.
 */
export function sortenKuerzel(sorten: readonly string[]): Map<string, string> {
  const kuerzel = new Map<string, string>();
  const vergeben = new Set<string>();
  for (const sorte of sorten) {
    if (kuerzel.has(sorte)) continue;
    const zeichen = [...sorte.replace(/\s+/g, '')];
    const erstes = (zeichen[0] ?? '?').toLocaleUpperCase('de');
    const kandidaten = [...zeichen.slice(1).map((z) => z.toLocaleLowerCase('de')), ...ZIFFERN];
    const zweites = kandidaten.find((z) => [...z].length === 1 && !vergeben.has(erstes + z));
    // mehr als alle Zeichen und Ziffern vergeben: die Ziffer 9 doppelt, die Legende nennt weiter jede Sorte
    const k = erstes + (zweites ?? '9');
    vergeben.add(k);
    kuerzel.set(sorte, k);
  }
  return kuerzel;
}

export function keimRasterZuordnung(e: KeimRasterEingabe): KeimRasterZuordnung {
  const anNr = new Map<number, KeimRasterEingabe['belegt'][number][]>();
  const nrVon = new Map<string, number>();
  for (const b of e.belegt) {
    anNr.set(b.nr, [...(anNr.get(b.nr) ?? []), b]);
    nrVon.set(b.pflanzungId, b.nr);
  }
  const eigenerWuerfel = (pflanzungId: string) => {
    const nr = nrVon.get(pflanzungId);
    return nr !== undefined && anNr.get(nr)?.length === 1;
  };
  const faellig = new Map(e.faellig.map((f) => [f.satzId, f]));
  const imRaster: string[] = [];
  const ohneWuerfelplatz: string[] = [];
  for (const f of e.faellig) {
    const ganz = f.schwaemme.filter((s) => s.zustand === 'offen').every((s) => eigenerWuerfel(s.pflanzungId));
    (ganz ? imRaster : ohneWuerfelplatz).push(f.satzId);
  }
  const amRaster = new Set(imRaster);

  const nummern = Array.from({ length: wuerfelZahl(e.raster) }, (_, i) => i + 1);
  // Kürzel aus dem Sortennamen, Legende mit Gemüse: sonst begännen alle Tomaten mit «T» (Entscheid 0061)
  const amPlatz = nummern.flatMap((nr) => anNr.get(nr) ?? []);
  const jeName = sortenKuerzel(amPlatz.map((b) => b.name ?? b.sorte));
  const kuerzel = new Map(amPlatz.map((b) => [b.sorte, jeName.get(b.name ?? b.sorte) ?? '']));
  const k = (sorte: string) => kuerzel.get(sorte) ?? '';

  const wuerfel = nummern.map((nr): KeimWuerfel => {
    const text = wuerfelplatz(nr, e.raster).text;
    const an = anNr.get(nr) ?? [];
    const [b] = an;
    if (!b) return { nr, text, art: 'leer' };
    if (an.length > 1)
      return {
        nr,
        text,
        art: 'fest',
        sorte: [...new Set(an.map((x) => x.sorte))].join(', '),
        kuerzel: k(b.sorte),
        grund: 'doppelt belegt',
      };
    const fest = (grund: FestGrund): KeimWuerfel => ({
      nr,
      text,
      art: 'fest',
      sorte: b.sorte,
      kuerzel: k(b.sorte),
      grund,
    });
    const satz = faellig.get(b.satzId);
    if (!satz) return fest('nicht fällig');
    if (!amRaster.has(b.satzId)) return fest('in der Liste');
    const schwamm = satz.schwaemme.find((s) => s.pflanzungId === b.pflanzungId);
    if (!schwamm || schwamm.zustand !== 'offen') return fest('geprüft');
    return {
      nr,
      text,
      art: 'faellig',
      satzId: b.satzId,
      pflanzungId: b.pflanzungId,
      sorte: b.sorte,
      kuerzel: k(b.sorte),
      samen: schwamm.samen,
    };
  });
  return { wuerfel, imRaster, ohneWuerfelplatz, kuerzel };
}

/** Würfel je Zustand; feste und leere Würfel zählen nicht */
export function keimZaehler(
  wuerfel: readonly KeimWuerfel[],
  wert: (pflanzungId: string) => number,
): Record<KeimZustand, number> {
  const zahl: Record<KeimZustand, number> = { gekeimt: 0, teils: 0, nicht: 0 };
  for (const w of wuerfel) if (w.art === 'faellig') zahl[keimZustand(w.samen, wert(w.pflanzungId))] += 1;
  return zahl;
}

/** Zugänglicher Name: «Würfel 2.3, Genoveser, gekeimt», «…, teils, 3 von 5 Samen», «…, nicht fällig», «…, frei» */
export function wuerfelName(w: KeimWuerfel, wert?: number): string {
  const kopf = `Würfel ${w.text}`;
  if (w.art === 'leer') return `${kopf}, frei`;
  if (w.art === 'fest') return `${kopf}, ${w.sorte}, ${w.grund}`;
  const n = wert ?? w.samen;
  const zustand = keimZustand(w.samen, n);
  const wort =
    zustand === 'gekeimt'
      ? 'gekeimt'
      : zustand === 'nicht'
        ? 'nicht gekeimt'
        : `teils, ${String(n)} von ${String(w.samen)} Samen`;
  return `${kopf}, ${w.sorte}, ${wort}`;
}
