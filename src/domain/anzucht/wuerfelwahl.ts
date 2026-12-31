// Würfel im Raster wählen (Issue #388, Plan 388, Entscheid 0058; R6.4): Tippregel, Prüfung einer Würfelliste, Zustände
// der Würfel beim Säen und in der Maske der Box, Inhalt der Leiste unten. Rein, ohne Uhr.
import {
  wuerfelplatz,
  wuerfelZahl,
  type Raster,
  type WuerfelAnzeige,
  type WuerfelBelegung,
  type WuerfelRaster,
} from './wuerfel.ts';

const aufsteigend = (nummern: Iterable<number>): number[] => [...new Set(nummern)].sort((a, b) => a - b);

const imRaster = (nr: number, r: Raster): boolean => Number.isInteger(nr) && nr >= 1 && nr <= wuerfelZahl(r);

/**
 * Tippregel (Plan 388 A1): Solange der Vorschlag gilt (`undefined`), ersetzt der erste Tipp ihn durch genau diesen
 * Würfel; danach schaltet jeder Tipp einen Würfel ein oder aus. Eine leere Wahl ist gültig.
 */
export function naechsteWahl(wahl: readonly number[] | undefined, nr: number): number[] {
  if (wahl === undefined) return [nr];
  return aufsteigend(wahl.includes(nr) ? wahl.filter((n) => n !== nr) : [...wahl, nr]);
}

export interface WuerfelVerstoss {
  nr: number;
  grund: 'ausserhalb' | 'belegt' | 'doppelt';
}

/** Verstösse einer Würfelliste in Eingabefolge, je Nummer höchstens einer; leer = alle wählbar */
export function wuerfelPruefen(
  nummern: readonly number[],
  raster: Raster,
  belegt: ReadonlySet<number>,
  schonGewaehlt: ReadonlySet<number>,
): WuerfelVerstoss[] {
  const verstoesse = new Map<number, WuerfelVerstoss>();
  const gesehen = new Set(schonGewaehlt);
  for (const nr of nummern) {
    const grund = !imRaster(nr, raster)
      ? 'ausserhalb'
      : belegt.has(nr)
        ? 'belegt'
        : gesehen.has(nr)
          ? 'doppelt'
          : undefined;
    gesehen.add(nr);
    if (grund && !verstoesse.has(nr)) verstoesse.set(nr, { nr, grund });
  }
  return [...verstoesse.values()];
}

/** Zustand eines Würfels im wählbaren Raster; der Name nennt ihn in Worten (nie nur Farbe) */
export interface WahlWuerfel {
  nr: number;
  text: string;
  art: 'frei' | 'vorschlag' | 'wahl' | 'belegt' | 'fremd';
  sorte?: string;
  marke?: string;
  antippbar: boolean;
  gedrueckt?: boolean;
  name: string;
}

const markeVon = (w: WuerfelAnzeige): string | undefined =>
  w.marken
    ? w.marken.map((m) => `S${String(m)}`).join('·')
    : w.marke !== undefined
      ? `S${String(w.marke)}`
      : undefined;

function belegterWuerfel(w: WuerfelAnzeige, sorte: string): WahlWuerfel {
  const marke = markeVon(w);
  return {
    nr: w.nr,
    text: w.text,
    art: 'belegt',
    sorte,
    ...(marke ? { marke } : {}),
    antippbar: false,
    name: `Würfel ${w.text}, ${sorte}`,
  };
}

export interface RasterSatz {
  /** Nummer des Satzes im Vorgang («S1») */
  marke: number;
  sorte: string;
  nummern: readonly number[];
  /** feste Wahl statt Vorschlag */
  fest: boolean;
}

/**
 * Raster beim Säen: belegte Würfel und Würfel eines anderen Satzes sind nicht wählbar, auch bei mehreren Sorten im
 * selben Vorgang (Entscheid 0058 Punkt 6); freie Würfel und die des aktiven Satzes sind es.
 */
export function saatRasterWahl(e: {
  basis: WuerfelRaster;
  saetze: readonly RasterSatz[];
  /** Marke des Satzes, für den ein Tipp gilt; ohne ihn ist nichts antippbar */
  aktiv: number | undefined;
}): WahlWuerfel[] {
  const an = new Map<number, RasterSatz>();
  for (const s of e.saetze) for (const nr of s.nummern) if (!an.has(nr)) an.set(nr, s);
  return e.basis.wuerfel.map((w): WahlWuerfel => {
    // «bel.» wie im Deckel: die Marken «S1» gehören hier den Sätzen des Vorgangs
    if (w.sorte !== undefined) return { ...belegterWuerfel(w, w.sorte), marke: 'bel.' };
    const kopf = { nr: w.nr, text: w.text };
    const s = an.get(w.nr);
    if (!s) return { ...kopf, art: 'frei', antippbar: e.aktiv !== undefined, name: `Würfel ${w.text}, frei` };
    const eigen = s.marke === e.aktiv;
    return {
      ...kopf,
      art: !eigen ? 'fremd' : s.fest ? 'wahl' : 'vorschlag',
      sorte: s.sorte,
      marke: s.fest || !eigen ? `S${String(s.marke)}` : 'neu',
      antippbar: eigen,
      name: `Würfel ${w.text}, ${s.fest ? 'gewählt' : 'neu'} für ${s.sorte}`,
    };
  });
}

/** Raster in der Maske der Box: freie Würfel zum Wählen, belegte zum Ansehen (Plan 388 A7) */
export function boxRasterWahl(e: {
  basis: WuerfelRaster;
  gewaehlt: readonly number[];
  markiert: number | undefined;
}): WahlWuerfel[] {
  const gewaehlt = new Set(e.gewaehlt);
  return e.basis.wuerfel.map((w): WahlWuerfel => {
    if (w.sorte !== undefined)
      return { ...belegterWuerfel(w, w.sorte), antippbar: true, gedrueckt: e.markiert === w.nr };
    const an = gewaehlt.has(w.nr);
    return {
      nr: w.nr,
      text: w.text,
      art: an ? 'wahl' : 'frei',
      antippbar: true,
      gedrueckt: an,
      name: `Würfel ${w.text}, frei${an ? ', gewählt' : ''}`,
    };
  });
}

export type BoxLeiste =
  | { art: 'saeen' }
  | { art: 'waehlen'; nummern: number[]; text: string }
  | {
      art: 'belegt';
      nr: number;
      titel: string;
      pflanzungen: { pflanzungId: string; satzId: string; sorte: string }[];
    };

/** Inhalt der Leiste unten; gewählte Würfel, die inzwischen belegt oder ausserhalb sind, fallen weg (Plan 388 A8) */
export function boxLeiste(e: {
  belegung: WuerfelBelegung;
  gewaehlt: readonly number[];
  markiert: number | undefined;
}): BoxLeiste {
  const { raster, belegt } = e.belegung;
  const am = e.markiert === undefined ? [] : belegt.filter((b) => b.nr === e.markiert);
  if (e.markiert !== undefined && am.length > 0)
    return {
      art: 'belegt',
      nr: e.markiert,
      titel: `Würfel ${wuerfelplatz(e.markiert, raster).text}`,
      pflanzungen: am.map(({ pflanzungId, satzId, sorte }) => ({ pflanzungId, satzId, sorte })),
    };
  const besetzt = new Set(belegt.map((b) => b.nr));
  const nummern = aufsteigend(e.gewaehlt.filter((n) => imRaster(n, raster) && !besetzt.has(n)));
  return nummern.length > 0
    ? { art: 'waehlen', nummern, text: `${String(nummern.length)} Würfel säen` }
    : { art: 'saeen' };
}
