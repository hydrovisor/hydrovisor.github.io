// Würfelplätze der Anzuchtboxen (Issue #319, Plan 319, Entscheid 0041; R6.3, R6.4): Raster aus Reihen (von links
// nach rechts, je Reihe ein Kärtchen) und Plätzen je Reihe (von vorne nach hinten). Würfel n liegt in Reihe ⌈n/P⌉ auf
// Platz ((n−1) mod P)+1, Anzeige «Reihe.Platz», 1.1 vorne links. Das ist dieselbe Ordnung wie die Lochnummern der
// Deckel (Konzept E9): Tims Reihe = Spalte des Lochbilds, Tims Platz = Lochbild-Reihe von vorne. Rein, ohne Uhr.
import { ms, zeilen, type Teile } from '../anlage/teile.ts';
import { sorteDesSatzes, sortennameDesSatzes } from '../sorten/titel.ts';
import { pflanzungenInBox } from './kapazitaet.ts';

export interface Raster {
  /** von links nach rechts (Reihe 1 links) */
  reihen: number;
  /** von vorne nach hinten (Platz 1 vorne) */
  plaetzeJeReihe: number;
}

const ganz = (x: unknown): number | undefined => {
  const n = Number(x);
  return x !== null && x !== undefined && Number.isInteger(n) && n > 0 ? n : undefined;
};

/** Raster einer Box: beide Spalten gesetzt → sie gelten; sonst 5 × 5 bei Platzzahl 25, sonst 1 Reihe (Plan 319 A3) */
export function rasterVon(box: {
  reihen?: number | null | undefined;
  plaetze_je_reihe?: number | null | undefined;
  platzzahl?: number | null | undefined;
}): Raster {
  const r = ganz(box.reihen);
  const p = ganz(box.plaetze_je_reihe);
  if (r !== undefined && p !== undefined) return { reihen: r, plaetzeJeReihe: p };
  const zahl = ganz(box.platzzahl) ?? 25;
  return zahl === 25 ? { reihen: 5, plaetzeJeReihe: 5 } : { reihen: 1, plaetzeJeReihe: zahl };
}

export const wuerfelZahl = (r: Raster): number => r.reihen * r.plaetzeJeReihe;

export function wuerfelplatz(nr: number, r: Raster): { reihe: number; platz: number; text: string } {
  const reihe = Math.ceil(nr / r.plaetzeJeReihe);
  const platz = ((nr - 1) % r.plaetzeJeReihe) + 1;
  return { reihe, platz, text: `${String(reihe)}.${String(platz)}` };
}

export function wuerfelNr(reihe: number, platz: number, r: Raster): number {
  return (reihe - 1) * r.plaetzeJeReihe + platz;
}

/** Lochbild «Löcher je Reihe von vorne nach hinten» des Rasters für lochbild() (eine Quelle der Ordnung, E9) */
export function wuerfelLochbild(r: Raster): number[] {
  return Array.from({ length: r.plaetzeJeReihe }, () => r.reihen);
}

interface PflanzungZeile {
  id: string;
  satz_id: string;
  wuerfel_nr?: number | null;
}

interface WuerfelEreignis {
  id: string;
  typ: string;
  pflanzung_id: string | null;
  gilt_ab: string;
  storniert_am?: string | null;
  daten?: Record<string, unknown> | null;
}

/**
 * Aktueller Würfel je Pflanzung (R6.3, Plan 389): `nach_wuerfel_nr` des jüngsten nicht stornierten Ereignisses
 * `wuerfel_verschieben` in der Box ihres Satzes (bei gleichem gilt_ab gewinnt die höhere id), sonst der Startplatz
 * `pflanzung.wuerfel_nr`, der nie geändert wird.
 */
export function aktuelleWuerfel(teile: Teile): ReadonlyMap<string, number | undefined> {
  const boxVon = new Map(
    zeilen<{ id: string; anzuchtort_platz_id: string | null }>(teile, 'satz').map((s) => [
      s.id,
      s.anzuchtort_platz_id,
    ]),
  );
  const juengstes = new Map<string, WuerfelEreignis>();
  for (const e of zeilen<WuerfelEreignis>(teile, 'ereignis_pflanzung')) {
    if (e.typ !== 'wuerfel_verschieben' || !e.pflanzung_id || (e.storniert_am ?? null) !== null) continue;
    juengstes.set(`${e.pflanzung_id} ${String(e.daten?.['box_platz_id'])}`, spaeteres(e, juengstes));
  }
  return new Map(
    zeilen<PflanzungZeile>(teile, 'pflanzung').map((p) => {
      const e = juengstes.get(`${p.id} ${String(boxVon.get(p.satz_id))}`);
      return [p.id, ganz(e ? e.daten?.['nach_wuerfel_nr'] : p.wuerfel_nr)];
    }),
  );
}

function spaeteres(e: WuerfelEreignis, bisher: ReadonlyMap<string, WuerfelEreignis>): WuerfelEreignis {
  const alt = bisher.get(`${String(e.pflanzung_id)} ${String(e.daten?.['box_platz_id'])}`);
  if (!alt) return e;
  const abstand = ms(e.gilt_ab) - ms(alt.gilt_ab);
  return abstand > 0 || (abstand === 0 && e.id > alt.id) ? e : alt;
}

/** aktuelle Nummer einer Pflanzung in der Box, nur wenn sie im Raster liegt */
function nummerIn(teile: Teile, r: Raster): (pflanzungId: string) => number | undefined {
  const nr = aktuelleWuerfel(teile);
  return (id) => {
    const n = nr.get(id);
    return n !== undefined && n <= wuerfelZahl(r) ? n : undefined;
  };
}

export function rasterDerBox(teile: Teile, boxPlatzId: string): Raster {
  const box = zeilen<{
    platz_id: string;
    storniert_am: string | null;
    reihen?: number | null;
    plaetze_je_reihe?: number | null;
    platzzahl?: number | null;
  }>(teile, 'anzuchtort').find((a) => a.platz_id === boxPlatzId && a.storniert_am === null);
  return rasterVon(box ?? {});
}

/** belegte Würfel: Pflanzungen noch in der Box (pflanzungenInBox, R6.1) mit Würfelnummer (R6.4) */
export function belegteWuerfel(
  teile: Teile,
  boxPlatzId: string,
): Map<number, { pflanzungId: string; satzId: string }> {
  const nummer = nummerIn(teile, rasterDerBox(teile, boxPlatzId));
  const belegt = new Map<number, { pflanzungId: string; satzId: string }>();
  for (const p of pflanzungenInBox(teile, boxPlatzId)) {
    const n = nummer(p.pflanzungId);
    if (n !== undefined && !belegt.has(n)) belegt.set(n, p);
  }
  return belegt;
}

/**
 * Vergabe beim Säen (R6.4): zuerst die Würfel der ganz freien Reihen in Nummernfolge (Reihe um Reihe von vorne nach
 * hinten), danach die übrigen freien Würfel in Nummernfolge; höchstens `anzahl`, nie ein belegter Würfel.
 */
export function wuerfelVergeben(r: Raster, belegt: ReadonlySet<number>, anzahl: number): number[] {
  const ganzFrei: number[] = [];
  const rest: number[] = [];
  for (let reihe = 1; reihe <= r.reihen; reihe++) {
    const nummern = Array.from({ length: r.plaetzeJeReihe }, (_, i) => wuerfelNr(reihe, i + 1, r));
    const frei = nummern.filter((n) => !belegt.has(n));
    (frei.length === nummern.length ? ganzFrei : rest).push(...frei);
  }
  return [...ganzFrei, ...rest.sort((a, b) => a - b)].slice(0, Math.max(0, anzahl));
}

/** Würfel als Bereiche je Reihe: «1.1 bis 1.4», «2.1 bis 2.5, 3.1 bis 3.2», einzeln «3.1» (Plan 319 A4) */
export function wuerfelText(nummern: readonly number[], r: Raster): string {
  const sortiert = [...new Set(nummern)].sort((a, b) => a - b);
  const teile: string[] = [];
  let i = 0;
  while (i < sortiert.length) {
    const start = sortiert[i] as number;
    const reihe = wuerfelplatz(start, r).reihe;
    let ende = start;
    while (
      i + 1 < sortiert.length &&
      sortiert[i + 1] === ende + 1 &&
      wuerfelplatz(ende + 1, r).reihe === reihe
    ) {
      i += 1;
      ende += 1;
    }
    const von = wuerfelplatz(start, r).text;
    teile.push(ende === start ? von : `${von} bis ${wuerfelplatz(ende, r).text}`);
    i += 1;
  }
  return teile.join(', ');
}

export interface WuerfelAnzeige {
  nr: number;
  text: string;
  /** Sorte des Satzes; bei doppelt vergebenem Würfel beide Sorten, durch Komma getrennt (Plan 319 A10) */
  sorte?: string;
  /** Nummer des Satzes in der Sortenliste («S1»), bei doppelt vergebenem Würfel die des ersten Satzes */
  marke?: number;
  /** alle Marken am Würfel; mehr als eine nur bei doppelter Vergabe (Plan 319 A10) */
  marken?: number[];
  /** beim Säen vorgemerkt, noch nicht gespeichert (Plan 323, BZ-AK3) */
  neu?: boolean;
}

/** Raster mit den vorgemerkten Würfeln eines Säen-Vorgangs: freie Würfel werden «neu» mit Sorte (Plan 323) */
export function wuerfelMitNeuen(
  basis: WuerfelRaster,
  neu: readonly { sorte: string; nummern: readonly number[] }[],
): WuerfelAnzeige[] {
  const an = new Map<number, string>();
  for (const n of neu) for (const nr of n.nummern) if (!an.has(nr)) an.set(nr, n.sorte);
  return basis.wuerfel.map((w) => {
    const sorte = an.get(w.nr);
    return sorte !== undefined && w.sorte === undefined ? { ...w, sorte, neu: true } : w;
  });
}

export interface WuerfelRaster {
  raster: Raster;
  wuerfel: WuerfelAnzeige[];
  sorten: { marke: number; sorte: string; text: string }[];
  /** Pflanzungen in der Box ohne Würfelplatz (Altbestand, volle Box; Plan 319 A6); doppelt vergebene stehen am Würfel */
  ohneWuerfel: { sorte: string; anzahl: number }[];
}

/**
 * Raster der Maske einer Box: alle Würfel in Nummernfolge, je Satz eine Marke, Sätze nach ihrem ersten Würfel. Ein
 * doppelt vergebener Würfel (zwei Säen-Vorgänge vor dem Nachladen des Bündels) nennt beide Sorten (Plan 319 A10).
 */
export function wuerfelRaster(teile: Teile, boxPlatzId: string): WuerfelRaster {
  const raster = rasterDerBox(teile, boxPlatzId);
  const nummer = nummerIn(teile, raster);
  const jeSatz = new Map<string, number[]>();
  const ohne = new Map<string, number>();
  for (const p of pflanzungenInBox(teile, boxPlatzId)) {
    const n = nummer(p.pflanzungId);
    if (n === undefined) {
      const sorte = sorteDesSatzes(teile, p.satzId) ?? 'Sorte';
      ohne.set(sorte, (ohne.get(sorte) ?? 0) + 1);
      continue;
    }
    jeSatz.set(p.satzId, [...(jeSatz.get(p.satzId) ?? []), n]);
  }
  const saetze = [...jeSatz]
    .map(([satzId, nummern]) => ({ satzId, nummern, erster: Math.min(...nummern) }))
    .sort((a, b) => a.erster - b.erster);
  const anWuerfel = new Map<number, { sorte: string; marke: number }[]>();
  const sorten = saetze.map((s, i) => {
    const sorte = sorteDesSatzes(teile, s.satzId) ?? 'Sorte';
    for (const n of new Set(s.nummern))
      anWuerfel.set(n, [...(anWuerfel.get(n) ?? []), { sorte, marke: i + 1 }]);
    return { marke: i + 1, sorte, text: wuerfelText(s.nummern, raster) };
  });
  const wuerfel = Array.from({ length: wuerfelZahl(raster) }, (_, i): WuerfelAnzeige => {
    const nr = i + 1;
    const an = anWuerfel.get(nr) ?? [];
    const text = wuerfelplatz(nr, raster).text;
    if (an.length === 0) return { nr, text };
    return {
      nr,
      text,
      sorte: [...new Set(an.map((x) => x.sorte))].join(', '),
      marke: an[0]?.marke as number,
      ...(an.length > 1 ? { marken: an.map((x) => x.marke) } : {}),
    };
  });
  return {
    raster,
    wuerfel,
    sorten,
    ohneWuerfel: [...ohne]
      .map(([sorte, anzahl]) => ({ sorte, anzahl }))
      .sort((a, b) => a.sorte.localeCompare(b.sorte, 'de')),
  };
}

export interface WuerfelBelegung {
  raster: Raster;
  /** je Pflanzung in der Box mit Würfelnummer im Raster; ein doppelt vergebener Würfel steht je Pflanzung einmal */
  belegt: {
    nr: number;
    pflanzungId: string;
    satzId: string;
    sorte: string;
    /** Sortenname ohne Gemüse für das Kürzel, nur wenn er vom Anzeigenamen abweicht */
    name?: string;
  }[];
  /** Pflanzungen in der Box ohne Würfelnummer oder mit einer Nummer ausserhalb des Rasters */
  ohneNummer: { pflanzungId: string; satzId: string }[];
}

/**
 * Belegung der Box je Pflanzung (Plan 344): anders als belegteWuerfel() bleibt bei doppelt vergebenem Würfel jede
 * Pflanzung erhalten, damit die Keimung am Raster keinen Satz verliert.
 */
export function wuerfelBelegung(teile: Teile, boxPlatzId: string): WuerfelBelegung {
  const raster = rasterDerBox(teile, boxPlatzId);
  const nummer = nummerIn(teile, raster);
  const belegt: WuerfelBelegung['belegt'] = [];
  const ohneNummer: WuerfelBelegung['ohneNummer'] = [];
  for (const p of pflanzungenInBox(teile, boxPlatzId)) {
    const nr = nummer(p.pflanzungId);
    if (nr === undefined) ohneNummer.push({ pflanzungId: p.pflanzungId, satzId: p.satzId });
    else {
      const sorte = sorteDesSatzes(teile, p.satzId) ?? 'Sorte';
      const name = sortennameDesSatzes(teile, p.satzId) ?? sorte;
      belegt.push({
        nr,
        pflanzungId: p.pflanzungId,
        satzId: p.satzId,
        sorte,
        ...(name !== sorte ? { name } : {}),
      });
    }
  }
  return { raster, belegt, ohneNummer };
}
