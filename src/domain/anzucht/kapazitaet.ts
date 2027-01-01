// Kapazität der Stationen und Anzuchtboxen (R6.1, UC5-AK15, Konzept 5.8 und 14.1; Plan 23). Rein: Kalendertage als
// Text 'JJJJ-MM-TT', keine Uhr. Belegung gilt nur am Keimtag (A2); Verweildauer nach A10.
import {
  gefaessAm,
  gefaessStatus,
  nachKennung,
  plaetzeAus,
  zeilen,
  type AnlageZeile,
  type Teile,
} from '../anlage/teile.ts';
import { tagKurz, tagPlus, tageZwischen } from '../zeit.ts';

/** nur Stationen (50 oder 80); 40 gibt es nur im Atlas ohne Station (Plan 327) */
export type Groesse = 50 | 80;
type ProGroesse = { 50: number; 80: number };

/** Arten, deren Stationsplatz 80 mm hat (R6.1 letzter Satz; A9: art hat kein Feld dafür) */
export const ARTEN_80MM: ReadonlySet<string> = new Set([
  'solanum_lycopersicum',
  'capsicum_annuum',
  'ocimum_basilicum',
]);

export const stationsGroesse = (artId: string): Groesse => (ARTEN_80MM.has(artId) ? 80 : 50);

/** Ein Satz des laufenden Vorgangs, so wie er geplant ist */
export interface GeplanterSatz {
  /** Sortenname für die Texte */
  sorte: string;
  artId: string;
  saatdatum: string;
  keimdauerTyp: number | undefined;
  umsetzenAm: string | undefined;
  schwaemme: number;
  zieltoepfe: number;
  direktsaat: boolean;
}

export interface KapazitaetsWarnung {
  art: 'zu_wenig_platz' | 'stationsgrenze' | 'box_voll' | 'keine_station';
  text: string;
  sorte?: string;
  tag?: string;
  /** keine_station: fehlende Topfgrössen und betroffene Sorten (Plan 405) */
  groessen?: Groesse[];
  sorten?: string[];
}

/** R6.1: 5 cm höchstens Zieltöpfe + 1 Schwämme, 8 cm genau die Zieltöpfe; ohne Zieltöpfe alle Schwämme (A7) */
export function stationsBedarf(e: {
  groesseMm: Groesse;
  schwaemme: number;
  zieltoepfe: number;
  direktsaat: boolean;
}): number {
  if (e.direktsaat) return 0;
  if (e.zieltoepfe <= 0) return e.schwaemme;
  return e.groesseMm === 80 ? e.zieltoepfe : Math.min(e.schwaemme, e.zieltoepfe + 1);
}

interface DeckeltypZeile {
  id: string;
  topfdurchmesser_mm: number;
  loecher_je_reihe: number[];
}
interface SorteZeile {
  sorte_id: string;
  art_id: string;
}
interface ArtZeile {
  art_id: string;
  umsetzen_ab_d: number | null;
}
interface SatzZeile {
  id: string;
  sorte_id: string;
  anzuchtort_platz_id: string | null;
  saatdatum: string;
  storniert_am: string | null;
}
interface ZustandZeile {
  pflanzung_id: string;
  satz_id: string;
  status: string;
  platz_id: string | null;
  loch_nr?: number | null;
}
interface ReservierungZeile {
  pflanzung_id: string;
  umsetzen_geplant_am: string | null;
  umsetzen_vorgabe_am: string;
}
interface SollwertZeile {
  sorte_id: string;
  phase: string;
  groesse: string;
  wert_typ: number | string | null;
}
interface AnzuchtortZeile {
  platz_id: string;
  platzzahl: number;
  storniert_am: string | null;
}

/** Stationsplätze: Gefässe mit fester Dosis, nicht entfernt, je Topfgrösse ihres Deckels → Anzahl Löcher */
function stationen(teile: Teile, anlageId: string): Map<string, { groesse: Groesse; loecher: number }> {
  const deckel = zeilen<DeckeltypZeile>(teile, 'deckeltyp');
  const ergebnis = new Map<string, { groesse: Groesse; loecher: number }>();
  for (const p of plaetzeAus(teile, anlageId)) {
    if (p.rolle !== 'gefaess') continue;
    const g = gefaessAm(teile, p.id);
    if (!g?.feste_dosis || gefaessStatus(teile, g.id) === 'entfernt') continue;
    const d = deckel.find((x) => x.id === g.deckeltyp_id);
    if (!d) continue;
    const groesse: Groesse = Number(d.topfdurchmesser_mm) >= 80 ? 80 : 50;
    ergebnis.set(p.id, { groesse, loecher: d.loecher_je_reihe.reduce((a, b) => a + b, 0) });
  }
  return ergebnis;
}

export function stationsPlaetze(teile: Teile, anlageId: string): ProGroesse {
  const summe: ProGroesse = { 50: 0, 80: 0 };
  for (const s of stationen(teile, anlageId).values()) summe[s.groesse] += s.loecher;
  return summe;
}

const artVonSorte = (teile: Teile, sorteId: string) =>
  zeilen<SorteZeile>(teile, 'sorte').find((s) => s.sorte_id === sorteId)?.art_id;

const umsetzenAbTage = (teile: Teile, artId: string | undefined) => {
  const d = zeilen<ArtZeile>(teile, 'art').find((a) => a.art_id === artId)?.umsetzen_ab_d;
  return d === null || d === undefined ? undefined : Number(d);
};

/** typische Keimdauer der Sorte aus v_sollwert (Phase keimung, Grösse dauer) */
export function keimdauerTyp(teile: Teile, sorteId: string): number | undefined {
  const z = zeilen<SollwertZeile>(teile, 'v_sollwert').find(
    (s) => s.sorte_id === sorteId && s.phase === 'keimung' && s.groesse === 'dauer',
  );
  return z?.wert_typ === null || z?.wert_typ === undefined ? undefined : Number(z.wert_typ);
}

/** Ende der Belegung (erster freier Tag): geplantes Umsetzdatum der Reservierung, sonst Saat + umsetzen_ab_d (A10) */
function belegtBis(
  teile: Teile,
  satz: SatzZeile,
  reservierungen: readonly ReservierungZeile[],
): string | undefined {
  const geplant = reservierungen
    .map((r) => r.umsetzen_geplant_am ?? r.umsetzen_vorgabe_am)
    .sort()
    .at(0);
  if (geplant) return geplant;
  const ab = umsetzenAbTage(teile, artVonSorte(teile, satz.sorte_id));
  return ab === undefined ? undefined : tagPlus(satz.saatdatum, ab);
}

const imFenster = (tag: string, von: string, bis: string | undefined) =>
  tag >= von && (bis === undefined || tag < bis);

/**
 * Belegte Stationsplätze an einem Kalendertag: (a) aktive Pflanzungen auf einer Station bis vor ihr Umsetzdatum;
 * (b) Sätze in einer Box der Anlage mit ihrem Stationsbedarf ab Keimtag bis vor ihr Umsetzdatum; (c) die geplanten
 * Sätze genauso. Mit `heute` (Plan 33 A26, Station verlassen) zählt eine Pflanzung, deren Umsetzdatum am oder vor
 * heute liegt und die noch auf der Station steht, bis heute weiter als belegt.
 */
export function stationsBelegung(
  teile: Teile,
  anlageId: string,
  tag: string,
  geplant: readonly GeplanterSatz[],
  heute?: string,
): ProGroesse {
  const belegt: ProGroesse = { 50: 0, 80: 0 };
  const plaetze = stationen(teile, anlageId);
  const boxen = new Set(
    plaetzeAus(teile, anlageId)
      .filter((p) => p.rolle === 'anzuchtort')
      .map((p) => p.id),
  );
  const saetze = zeilen<SatzZeile>(teile, 'satz').filter((s) => s.storniert_am === null);
  const zustand = zeilen<ZustandZeile>(teile, 'v_pflanzung_zustand').filter((z) => z.status === 'aktiv');
  const reservierungen = zeilen<ReservierungZeile>(teile, 'v_reservierung_aktiv');
  const resVon = (ids: readonly string[]) => reservierungen.filter((r) => ids.includes(r.pflanzung_id));

  // (a) auf der Station
  for (const z of zustand) {
    const station = z.platz_id ? plaetze.get(z.platz_id) : undefined;
    const satz = saetze.find((s) => s.id === z.satz_id);
    if (!station || !satz) continue;
    const bis = belegtBis(teile, satz, resVon([z.pflanzung_id]));
    const ueberfaellig = heute !== undefined && bis !== undefined && bis <= heute && tag <= heute;
    if (imFenster(tag, '0000-01-01', bis) || ueberfaellig) belegt[station.groesse] += 1;
  }
  // (b) in der Box, noch ohne Platz; ein Satz mit Stationseintritt zählt nur noch auf der Station (Plan 23 A10)
  for (const satz of saetze) {
    if (!satz.anzuchtort_platz_id || !boxen.has(satz.anzuchtort_platz_id)) continue;
    if (zustand.some((z) => z.satz_id === satz.id && z.platz_id !== null && plaetze.has(z.platz_id)))
      continue;
    const inBox = zustand
      .filter((z) => z.satz_id === satz.id && z.platz_id === null)
      .map((z) => z.pflanzung_id);
    if (inBox.length === 0) continue;
    const keim = keimdauerTyp(teile, satz.sorte_id);
    if (keim === undefined) continue;
    const artId = artVonSorte(teile, satz.sorte_id) ?? '';
    const groesse = stationsGroesse(artId);
    const res = resVon(inBox);
    const bedarf = stationsBedarf({
      groesseMm: groesse,
      schwaemme: inBox.length,
      zieltoepfe: res.length,
      direktsaat: false,
    });
    if (imFenster(tag, tagPlus(satz.saatdatum, keim), belegtBis(teile, satz, res))) belegt[groesse] += bedarf;
  }
  // (c) geplant
  for (const g of geplant) {
    if (g.direktsaat || g.keimdauerTyp === undefined) continue;
    const groesse = stationsGroesse(g.artId);
    if (imFenster(tag, tagPlus(g.saatdatum, g.keimdauerTyp), g.umsetzenAm)) belegt[groesse] += bedarfVon(g);
  }
  return belegt;
}

const bedarfVon = (g: GeplanterSatz) =>
  stationsBedarf({
    groesseMm: stationsGroesse(g.artId),
    schwaemme: g.schwaemme,
    zieltoepfe: g.zieltoepfe,
    direktsaat: g.direktsaat,
  });

/** Platz für den Satz am Keimtag, gegen alle übrigen Belegungen */
function passt(
  teile: Teile,
  anlageId: string,
  satz: GeplanterSatz,
  andere: readonly GeplanterSatz[],
): boolean {
  if (satz.direktsaat || satz.keimdauerTyp === undefined) return true;
  const groesse = stationsGroesse(satz.artId);
  const keimtag = tagPlus(satz.saatdatum, satz.keimdauerTyp);
  const frei =
    stationsPlaetze(teile, anlageId)[groesse] - stationsBelegung(teile, anlageId, keimtag, andere)[groesse];
  return bedarfVon(satz) <= frei;
}

/** frühestes Saatdatum ab dem gewählten mit genug Platz am Keimtag, geprüft bis `bisTage` später (A11) */
export function fruehestesSaatdatum(
  teile: Teile,
  anlageId: string,
  satz: GeplanterSatz,
  andere: readonly GeplanterSatz[],
  bisTage = 42,
): string | undefined {
  const dauer = satz.umsetzenAm ? tageZwischen(satz.saatdatum, satz.umsetzenAm) : undefined;
  for (let d = 0; d <= bisTage; d += 1) {
    const saatdatum = tagPlus(satz.saatdatum, d);
    const verschoben = {
      ...satz,
      saatdatum,
      umsetzenAm: dauer === undefined ? undefined : tagPlus(saatdatum, dauer),
    };
    if (passt(teile, anlageId, verschoben, andere)) return saatdatum;
  }
  return undefined;
}

const cm = (g: Groesse) => (g === 80 ? '8 cm' : '5 cm');

/** Meldung beim Säen, wenn die Anlage keine Station oder keine der benötigten Topfgrösse hat (Plan 405, ST-AK1, ST-AK2) */
export function keineStationText(e: {
  anlageOhneStation: boolean;
  groesse?: Groesse;
  sorten?: readonly string[];
}): string {
  const was =
    e.anlageOhneStation || e.groesse === undefined
      ? 'Keine Station in dieser Anlage'
      : `Keine Station mit ${cm(e.groesse)} für ${(e.sorten ?? []).join(', ')}`;
  return `${was}: Keimlinge bleiben bis zum Umsetzen in der Box. Station einrichten: Gefäss ändern, «Feste Dosis (Station)».`;
}

/**
 * Stationsvorschau je Keimtag der geplanten Sätze mit Warnungen ohne Sperre: zu wenig Platz am Keimtag (mit
 * frühestem Saatdatum) und Stationsgrenze ab `stationsgrenzeAb` (je Satz höchstens die Hälfte der Plätze). Ohne Station
 * der benötigten Grösse gibt es dafür weder Zeile noch Warnung, sondern einmal `keine_station` (Plan 405); im Atlas
 * (Direktsaat je Loch) nichts davon.
 */
export function stationsVorschau(
  teile: Teile,
  anlageId: string,
  geplant: readonly GeplanterSatz[],
  einstellung: { stationsgrenzeAb: string },
): {
  zeilen: {
    tag: string;
    frei50: number;
    plaetze50: number;
    frei80: number;
    plaetze80: number;
    text: string;
  }[];
  warnungen: KapazitaetsWarnung[];
} {
  const anlage = zeilen<AnlageZeile>(teile, 'anlage').find((a) => a.id === anlageId);
  if (anlage?.direktsaat_je_loch === true) return { zeilen: [], warnungen: [] };
  const plaetze = stationsPlaetze(teile, anlageId);
  const hatStation = (g: GeplanterSatz) => plaetze[stationsGroesse(g.artId)] > 0;
  const tage = [
    ...new Set(
      geplant
        .filter((g) => !g.direktsaat && g.keimdauerTyp !== undefined && hatStation(g))
        .map((g) => tagPlus(g.saatdatum, g.keimdauerTyp as number)),
    ),
  ].sort();
  const vorschau = tage.map((tag) => {
    const b = stationsBelegung(teile, anlageId, tag, geplant);
    const frei50 = Math.max(0, plaetze[50] - b[50]);
    const frei80 = Math.max(0, plaetze[80] - b[80]);
    // nur vorhandene Grössen nennen (Plan 405): «frei 20 von 32 (5 cm)»
    const freiText = [
      ...(plaetze[50] > 0 ? [`${frei50} von ${plaetze[50]} (5 cm)`] : []),
      ...(plaetze[80] > 0 ? [`${frei80} von ${plaetze[80]} (8 cm)`] : []),
    ].join(', ');
    return {
      tag,
      frei50,
      plaetze50: plaetze[50],
      frei80,
      plaetze80: plaetze[80],
      text: `Station am ${tagKurz(tag)}: frei ${freiText}`,
    };
  });

  const warnungen: KapazitaetsWarnung[] = [];
  geplant.forEach((g, i) => {
    if (g.direktsaat || !hatStation(g)) return;
    const groesse = stationsGroesse(g.artId);
    const bedarf = bedarfVon(g);
    const andere = geplant.filter((_, j) => j !== i);
    if (g.keimdauerTyp !== undefined && !passt(teile, anlageId, g, andere)) {
      const keimtag = tagPlus(g.saatdatum, g.keimdauerTyp);
      const frei = Math.max(
        0,
        plaetze[groesse] - stationsBelegung(teile, anlageId, keimtag, andere)[groesse],
      );
      const frueh = fruehestesSaatdatum(teile, anlageId, g, andere);
      const rat =
        frueh === undefined
          ? 'In den nächsten 6 Wochen kein Saatdatum mit genug Platz'
          : `Genug Platz bei Saat am ${tagKurz(frueh)}`;
      warnungen.push({
        art: 'zu_wenig_platz',
        sorte: g.sorte,
        tag: keimtag,
        text: `Zu wenig Platz auf der Station am ${tagKurz(keimtag)}: ${g.sorte} braucht ${bedarf}, frei ${frei} (${cm(groesse)}). ${rat}`,
      });
    }
    const haelfte = Math.floor(plaetze[groesse] / 2);
    if (g.saatdatum >= einstellung.stationsgrenzeAb && bedarf > haelfte) {
      warnungen.push({
        art: 'stationsgrenze',
        sorte: g.sorte,
        text: `Satz ${g.sorte} belegt ${bedarf} von höchstens ${haelfte} Plätzen (${cm(groesse)})`,
      });
    }
  });
  warnungen.push(...ohneStation(geplant, plaetze));
  return { zeilen: vorschau, warnungen };
}

/** Sätze ohne Station ihrer Grösse: eine Meldung für die Anlage ohne Station, sonst je fehlender Grösse eine */
function ohneStation(geplant: readonly GeplanterSatz[], plaetze: ProGroesse): KapazitaetsWarnung[] {
  const anlageOhneStation = plaetze[50] === 0 && plaetze[80] === 0;
  const fehlend = ([50, 80] as const).flatMap((groesse) => {
    const sorten = geplant
      .filter((g) => !g.direktsaat && stationsGroesse(g.artId) === groesse)
      .map((g) => g.sorte);
    return plaetze[groesse] === 0 && sorten.length > 0 ? [{ groesse, sorten: [...new Set(sorten)] }] : [];
  });
  if (fehlend.length === 0) return [];
  if (anlageOhneStation)
    return [
      {
        art: 'keine_station',
        text: keineStationText({ anlageOhneStation }),
        groessen: fehlend.map((f) => f.groesse),
        sorten: [...new Set(geplant.filter((g) => !g.direktsaat).map((g) => g.sorte))],
      },
    ];
  return fehlend.map(({ groesse, sorten }) => ({
    art: 'keine_station',
    text: keineStationText({ anlageOhneStation, groesse, sorten }),
    groessen: [groesse],
    sorten,
  }));
}

/**
 * Pflanzungen noch in der Box (R6.1, R6.4): aktive Pflanzungen ohne Ort aus nicht stornierten Sätzen dieser Box.
 * Eine Definition für Kapazität, Anlagen-Belegung und Würfelvergabe (Plan 319).
 */
export function pflanzungenInBox(
  teile: Teile,
  boxPlatzId: string,
): { pflanzungId: string; satzId: string }[] {
  const saetze = new Set(
    zeilen<SatzZeile>(teile, 'satz')
      .filter((s) => s.storniert_am === null && s.anzuchtort_platz_id === boxPlatzId)
      .map((s) => s.id),
  );
  return zeilen<ZustandZeile>(teile, 'v_pflanzung_zustand')
    .filter((z) => z.status === 'aktiv' && z.platz_id === null && saetze.has(z.satz_id))
    .map((z) => ({ pflanzungId: z.pflanzung_id, satzId: z.satz_id }));
}

/** Würfel einer Box: aktive Pflanzungen ihrer Sätze ohne Stationsplatz plus neue Schwämme (A12) */
export function boxBelegung(
  teile: Teile,
  boxPlatzId: string,
  neu: number,
): { belegt: number; platzzahl: number } {
  const box = zeilen<AnzuchtortZeile>(teile, 'anzuchtort').find(
    (a) => a.platz_id === boxPlatzId && a.storniert_am === null,
  );
  return {
    belegt: pflanzungenInBox(teile, boxPlatzId).length + neu,
    platzzahl: Number(box?.platzzahl ?? 25),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Stationsschritt der Keimprüfung (R6.1, Plan 24)

export interface Stationsloch {
  platzId: string;
  kennung: string;
  lochNr: number;
}

/** Stationen einer Grösse: mehr Löcher zuerst, bei gleicher Zahl nach Kennung (Konzept 5.8: 4.4, 4.5, 4.1) */
export function stationenDerGroesse(
  teile: Teile,
  anlageId: string,
  groesse: Groesse,
): { platzId: string; kennung: string; loecher: number }[] {
  const s = stationen(teile, anlageId);
  return plaetzeAus(teile, anlageId)
    .filter((p) => s.get(p.id)?.groesse === groesse)
    .map((p) => ({ platzId: p.id, kennung: p.kennung, loecher: s.get(p.id)?.loecher ?? 0 }))
    .sort((a, b) => b.loecher - a.loecher || nachKennung(a, b));
}

/** Platz-IDs aller Stationen der Anlage (Gefässe mit fester Dosis) mit Grösse und Lochzahl */
export function stationenAus(
  teile: Teile,
  anlageId: string,
): ReadonlyMap<string, { groesse: Groesse; loecher: number }> {
  return stationen(teile, anlageId);
}

/** freie Löcher der Stationen dieser Grösse; frei = keine aktive Pflanzung auf platz_id und loch_nr */
export function freieStationsloecher(teile: Teile, anlageId: string, groesse: Groesse): Stationsloch[] {
  const belegt = new Set(
    zeilen<ZustandZeile>(teile, 'v_pflanzung_zustand')
      .filter((z) => z.status === 'aktiv' && z.platz_id !== null)
      .map((z) => `${z.platz_id}|${Number(z.loch_nr)}`),
  );
  return stationenDerGroesse(teile, anlageId, groesse).flatMap((st) =>
    Array.from({ length: st.loecher }, (_, i) => i + 1)
      .filter((nr) => !belegt.has(`${st.platzId}|${nr}`))
      .map((nr) => ({ platzId: st.platzId, kennung: st.kennung, lochNr: nr })),
  );
}

/** Höchstzahl auf der Station (R6.1): 5 cm Z + 1, 8 cm Z, ohne Zieltöpfe alle gekeimten (Plan 23 A7) */
export function stationsHoechstzahl(groesse: Groesse, zieltoepfe: number): number {
  if (zieltoepfe <= 0) return Number.POSITIVE_INFINITY;
  return groesse === 80 ? zieltoepfe : zieltoepfe + 1;
}

/**
 * Vorbelegung der Stationsplätze (R6.1, Plan 24 A8): zuerst Schwämme mit Zieltopf, dann die übrigen in der gegebenen
 * Folge, bis zur Höchstzahl abzüglich der schon gestellten; über der Höchstzahl Reserve in der Box bis heute + 7,
 * ohne freies Loch in der Box bis heute + 4. Hat die Anlage keine Station der Grösse, gilt `ohneStation` ohne Frist:
 * die Schwämme bleiben bis zum Umsetzen in der Box (Plan 405 A5).
 */
export function stationsVorbelegung(
  teile: Teile,
  e: {
    anlageId: string;
    artId: string;
    zieltoepfe: number;
    schonAufStation: number;
    gekeimt: { pflanzungId: string; mitZieltopf: boolean }[];
  },
  heute: string,
): {
  zuweisung: { pflanzungId: string; platzId: string; lochNr: number }[];
  inBoxBis?: string;
  reserveBis?: string;
  ohnePlatz: string[];
  reserve: string[];
  ohneStation?: true;
} {
  const groesse = stationsGroesse(e.artId);
  const platz = Math.max(0, stationsHoechstzahl(groesse, e.zieltoepfe) - e.schonAufStation);
  const folge = [...e.gekeimt.filter((g) => g.mitZieltopf), ...e.gekeimt.filter((g) => !g.mitZieltopf)].map(
    (g) => g.pflanzungId,
  );
  const kandidaten = folge.slice(0, platz);
  const reserve = folge.slice(kandidaten.length);
  const frei = freieStationsloecher(teile, e.anlageId, groesse);
  const zuweisung = kandidaten.slice(0, frei.length).map((pflanzungId, i) => ({
    pflanzungId,
    platzId: (frei[i] as Stationsloch).platzId,
    lochNr: (frei[i] as Stationsloch).lochNr,
  }));
  const ohnePlatz = kandidaten.slice(frei.length);
  const keine = stationenDerGroesse(teile, e.anlageId, groesse).length === 0;
  return {
    zuweisung,
    ...(keine ? { ohneStation: true as const } : {}),
    ...(ohnePlatz.length > 0 && !keine ? { inBoxBis: tagPlus(heute, 4) } : {}),
    ...(reserve.length > 0 ? { reserveBis: tagPlus(heute, 7) } : {}),
    ohnePlatz,
    reserve,
  };
}
