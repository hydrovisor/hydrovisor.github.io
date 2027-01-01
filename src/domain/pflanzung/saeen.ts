// Säen (UC5, R1.2, R6.1, R8.1, R8.2, R12; Plan 23): Sortenauswahl, Zielgefässe und Zieltöpfe, Box nach Keimart,
// Vorschlag mit Stationsvorschau, Eingabeprüfung, Vorgang und Rückgängig. Rein: jetzt und Zeitzone als Parameter.
import {
  anlagenAus,
  anzuchtortAm,
  gefaessAm,
  gefaessStatus,
  jeLoch,
  nachKennung,
  plaetzeAus,
  zeilen,
  type Teile,
} from '../anlage/teile.ts';
import {
  keimdauerTyp,
  stationsGroesse,
  stationsPlaetze,
  stationsVorschau,
  type GeplanterSatz,
} from '../anzucht/kapazitaet.ts';
import {
  belegteWuerfel,
  rasterVon,
  wuerfelplatz,
  wuerfelText,
  wuerfelVergeben,
  type Raster,
} from '../anzucht/wuerfel.ts';
import { wuerfelPruefen } from '../anzucht/wuerfelwahl.ts';
import type { Schritt, Verstoss, Vorgang } from '../datenpfad/erfassung.ts';
import { keimrate, keimrateArt, saatmenge, type Empfehlung, type Keimrate } from '../saatmenge/saatmenge.ts';
import { kalendertag, tagKurz, tagPlus, tageZwischen, versatz, type Zeitzone } from '../zeit.ts';
import { sortenPassung } from '../passung/kontext.ts';
import { mitGemuese, sortenTitel } from '../sorten/titel.ts';
import { vorratAus } from '../sorten/vorrat.ts';
import type { Einstufung, Passung } from '../passung/passung.ts';
import { topfPrognose } from './belegung.ts';

export type Kulturform =
  'keimling' | 'babyleaf' | 'schnitt' | 'kopf' | 'dauerkultur_blatt' | 'dauerkultur_frucht';
export type Kulturtyp = 'blatt' | 'knolle' | 'frucht';

/** Kulturformen je Kulturtyp der Sorte (R1.2) */
const FORMEN_JE_TYP: Record<Kulturtyp, readonly Kulturform[]> = {
  frucht: ['dauerkultur_frucht'],
  blatt: ['keimling', 'babyleaf', 'schnitt', 'kopf', 'dauerkultur_blatt'],
  knolle: ['babyleaf', 'kopf'],
};

export const KULTURFORM_NAME: Record<string, string> = {
  keimling: 'Keimling',
  babyleaf: 'Babyleaf',
  schnitt: 'Schnitt',
  kopf: 'Kopf',
  dauerkultur_blatt: 'Dauerkultur Blatt',
  dauerkultur_frucht: 'Dauerkultur Frucht',
};

const DIREKTSAAT_BETRIEBSARTEN = new Set(['kratky', 'kratky_belueftet']);
/** Saatdatum höchstens so viele Tage zurück (A14) */
export const SAAT_RUECK_MAX = 30;
const HINWEIS_OHNE_UMSETZEN = 'Umsetzdatum fehlt in der Wissensbasis, Ziel später';

interface SorteZeile {
  sorte_id: string;
  name: string;
  art_id: string;
  kulturtyp: Kulturtyp;
  shop_link?: string | null;
  gueltig_bis?: string | null;
  storniert_am?: string | null;
}
interface ArtZeile {
  art_id: string;
  name_de?: string;
  name_wiss?: string;
  kulturformen_erlaubt: string[];
  kulturform_vorgabe: string | null;
  umsetzen_ab_d: number | null;
  umsetzen_bis_d?: number | null;
  standard_keimfaehigkeit?: number | string | null;
  gueltig_bis?: string | null;
}
interface SatzZeile {
  id: string;
  sorte_id: string;
  kulturform: string;
  saatdatum: string;
  gilt_ab: string;
  storniert_am: string | null;
}
interface SaatgutZeile {
  id: string;
  sorte_id: string;
  erfasst_am?: string;
  kaufdatum?: string;
  bestand_korn?: number | null;
  storniert_am: string | null;
}
interface EmpfehlungZeile {
  ebene: 'art' | 'sorte';
  art_id: string | null;
  sorte_id: string | null;
  kulturform: string;
  samen_je_schwamm: number;
  obergrenze_samen: number;
  pflanzen_stehen_lassen: number;
  gueltig_bis?: string | null;
}
interface SollwertZeile {
  sorte_id: string;
  phase: string;
  groesse: string;
  wert_min: number | string | null;
  wert_typ: number | string | null;
  wert_max: number | string | null;
  text_wert: string | null;
}
interface NetztopfPlatzZeile {
  netztopf_id: string;
  kennung: string;
  platz_id: string;
  loch_nr: number | null;
}
interface NetztopfZeile {
  id: string;
  kennung: string;
  groesse_mm: number;
  heim_platz_id: string;
  heim_loch_nr: number;
  aktiv?: boolean;
  storniert_am: string | null;
}
interface ZustandZeile {
  pflanzung_id: string;
  status: string;
  netztopf_id: string | null;
  platz_id: string | null;
  loch_nr: number | null;
}

const gueltig = <T extends { gueltig_bis?: string | null; storniert_am?: string | null }>(l: readonly T[]) =>
  l.filter((z) => (z.gueltig_bis ?? null) === null && (z.storniert_am ?? null) === null);

const zahl = (w: number | string | null | undefined) =>
  w === null || w === undefined ? undefined : Number(w);

// ---------------------------------------------------------------------------------------------------------------
// Auswahl

/** R1.2: erlaubt = Kulturformen der Art geschnitten mit dem Kulturtyp; Vorgabe der Art, sonst die erste erlaubte */
export function kulturformen(
  art: { kulturformen_erlaubt: readonly string[]; kulturform_vorgabe: string | null },
  kulturtyp: Kulturtyp,
): { erlaubt: Kulturform[]; vorgabe: Kulturform } {
  const typ = FORMEN_JE_TYP[kulturtyp] ?? [];
  const erlaubt = art.kulturformen_erlaubt.filter((k): k is Kulturform =>
    (typ as readonly string[]).includes(k),
  );
  const vorgabe =
    art.kulturform_vorgabe && (erlaubt as string[]).includes(art.kulturform_vorgabe)
      ? (art.kulturform_vorgabe as Kulturform)
      : (erlaubt[0] as Kulturform);
  return { erlaubt, vorgabe };
}

export interface Spanne {
  min?: number;
  typ?: number;
  max?: number;
}

export interface SorteWahl {
  sorteId: string;
  name: string;
  artId: string;
  artName?: string;
  kulturtyp: Kulturtyp;
  kulturformen: Kulturform[];
  vorgabe: Kulturform;
  keimart?: string;
  keimdauer: Spanne;
  keimtemp: Spanne;
  /** Sorte des jüngsten Satzes («Wie letztes Mal») mit dessen Kulturform */
  wieLetztesMal?: Kulturform;
}

function keimwert(teile: Teile, sorteId: string, groesse: string): SollwertZeile | undefined {
  return zeilen<SollwertZeile>(teile, 'v_sollwert').find(
    (s) => s.sorte_id === sorteId && s.phase === 'keimung' && s.groesse === groesse,
  );
}
function spanne(z: SollwertZeile | undefined): Spanne {
  const s: Spanne = {};
  const min = zahl(z?.wert_min);
  const typ = zahl(z?.wert_typ);
  const max = zahl(z?.wert_max);
  if (min !== undefined) s.min = min;
  if (typ !== undefined) s.typ = typ;
  if (max !== undefined) s.max = max;
  return s;
}

const sorteZeile = (teile: Teile, sorteId: string) =>
  gueltig(zeilen<SorteZeile>(teile, 'sorte')).find((s) => s.sorte_id === sorteId);
const artZeile = (teile: Teile, artId: string | undefined) =>
  gueltig(zeilen<ArtZeile>(teile, 'art')).find((a) => a.art_id === artId);

function sorteWahl(teile: Teile, s: SorteZeile): SorteWahl {
  const art = artZeile(teile, s.art_id);
  const formen = kulturformen(
    {
      kulturformen_erlaubt: art?.kulturformen_erlaubt ?? [],
      kulturform_vorgabe: art?.kulturform_vorgabe ?? null,
    },
    s.kulturtyp,
  );
  const keimart = keimwert(teile, s.sorte_id, 'keimart')?.text_wert ?? undefined;
  return {
    sorteId: s.sorte_id,
    name: s.name,
    artId: s.art_id,
    ...(art?.name_de ? { artName: art.name_de } : {}),
    kulturtyp: s.kulturtyp,
    kulturformen: formen.erlaubt,
    vorgabe: formen.vorgabe,
    ...(keimart ? { keimart } : {}),
    keimdauer: spanne(keimwert(teile, s.sorte_id, 'dauer')),
    keimtemp: spanne(keimwert(teile, s.sorte_id, 'keimtemp')),
  };
}

/** jüngster nicht stornierter Satz */
function letzterSatz(teile: Teile): SatzZeile | undefined {
  return zeilen<SatzZeile>(teile, 'satz')
    .filter((s) => s.storniert_am === null)
    .sort((a, b) => b.saatdatum.localeCompare(a.saatdatum) || Date.parse(b.gilt_ab) - Date.parse(a.gilt_ab))
    .at(0);
}

/** ohne jetzt: keine obere Zeitgrenze, damit Aufrufe ohne jetzt gültig bleiben (Plan 215 A7) */
const OHNE_GRENZE = new Date(8.64e15);

/** gültige vorrätige Sorten (Plan 215): «Wie letztes Mal» zuerst, dann nach Name */
export function sortenAuswahl(teile: Teile, jetzt?: Date): SorteWahl[] {
  const gesehen = new Set<string>();
  const sorten = gueltig(zeilen<SorteZeile>(teile, 'sorte')).filter((s) => {
    if (gesehen.has(s.sorte_id)) return false;
    gesehen.add(s.sorte_id);
    return vorratAus(teile ?? {}, s.sorte_id, jetzt ?? OHNE_GRENZE).vorraetig;
  });
  const alle = sorten.map((s) => sorteWahl(teile, s)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const letzter = letzterSatz(teile);
  const erste = letzter ? alle.find((s) => s.sorteId === letzter.sorte_id) : undefined;
  if (!erste || !letzter) return alle;
  const form = (erste.kulturformen as string[]).includes(letzter.kulturform)
    ? (letzter.kulturform as Kulturform)
    : erste.vorgabe;
  return [{ ...erste, wieLetztesMal: form }, ...alle.filter((s) => s !== erste)];
}

// ---------------------------------------------------------------------------------------------------------------
// Sortenwahl nach Gemüse (Plan 205, Entscheid 0023)

/** Gemüse = Art mit deutschem Namen; Kachel in Schritt 1 */
export interface GemueseGruppe {
  artId: string;
  name: string;
  sorten: SorteWahl[];
  /** Zahl der gewählten Sorten dieses Gemüses */
  gewaehlt: number;
  /** beste Einstufung seiner Sorten im Zielgefäss (Plan 205 A3) */
  stufe?: Einstufung;
  /** kleinste Rangzahl seiner Sorten (Reihenfolge mit Zielgefäss) */
  rang?: number;
}

const STUFE_ORDNUNG: Readonly<Record<Einstufung, number>> = { empfohlen: 0, moeglich: 1, nicht_empfohlen: 2 };

/**
 * SW1-AK1: je Art eine Gruppe, beschriftet mit `art.name_de` (sonst `art_id`, A2). Die Sorten behalten die Reihenfolge
 * der Eingabe. Ohne Passung: das Gemüse von «Wie letztes Mal» zuerst, dann nach Name; mit Passung nach bester Rangzahl.
 */
export function gemueseGruppen(
  sorten: readonly SorteWahl[],
  gewaehlt: readonly string[],
  passungen?: readonly { sorteId: string; rang: number; passung: { einstufung: Einstufung } }[],
  /** Sorten, die in die Box des Einstiegs passen (Plan 323, BZ-AK5): ihre Gruppen kommen zuerst */
  vorrang?: ReadonlySet<string>,
): GemueseGruppe[] {
  const gruppen = new Map<string, GemueseGruppe>();
  for (const s of sorten) {
    const g = gruppen.get(s.artId) ?? { artId: s.artId, name: s.artName ?? s.artId, sorten: [], gewaehlt: 0 };
    g.sorten.push(s);
    if (gewaehlt.includes(s.sorteId)) g.gewaehlt += 1;
    const p = passungen?.find((x) => x.sorteId === s.sorteId);
    if (p) {
      if (g.stufe === undefined || STUFE_ORDNUNG[p.passung.einstufung] < STUFE_ORDNUNG[g.stufe])
        g.stufe = p.passung.einstufung;
      if (g.rang === undefined || p.rang < g.rang) g.rang = p.rang;
    }
    gruppen.set(s.artId, g);
  }
  const liste = [...gruppen.values()];
  const vorn = (g: GemueseGruppe) =>
    vorrang && vorrang.size > 0 && g.sorten.some((s) => vorrang.has(s.sorteId)) ? 0 : 1;
  if (passungen?.length)
    return liste.sort(
      (a, b) =>
        vorn(a) - vorn(b) ||
        (a.rang ?? Infinity) - (b.rang ?? Infinity) ||
        a.name.localeCompare(b.name, 'de'),
    );
  const letzte = sorten.find((s) => s.wieLetztesMal)?.artId;
  return liste.sort(
    (a, b) =>
      vorn(a) - vorn(b) ||
      Number(b.artId === letzte) - Number(a.artId === letzte) ||
      a.name.localeCompare(b.name, 'de'),
  );
}

/** Ernte je Kulturform aus `art_kulturform` (R1.2) */
export interface ErnteAngabe {
  einmalig: boolean;
  /** «Ernte möglich ab» in Tagen (A4: ohne Bezug angezeigt) */
  abD?: number;
  /** «Kulturdauer typisch» in Tagen ab Saat */
  typischD?: number;
}

/** Kurzinfo zur Sorte für das Detail in Schritt 1 (SW1-AK3, SW1-AK4) */
export interface SorteDetail {
  nameWiss?: string;
  umsetzenAbD?: number;
  /** Saatempfehlung je Kulturform, Ebene Sorte vor Art (R12.3) */
  saat: Partial<Record<Kulturform, Empfehlung>>;
  ernte: Partial<Record<Kulturform, ErnteAngabe>>;
  packung?: { kaufdatum?: string; bestandKorn?: number };
  /** aus `v_vollstaendigkeit`; ohne Zeile unbekannt */
  vollstaendig?: boolean;
  fehlend?: number;
  /** Host des Shop-Links ohne «www.» */
  bezug?: string;
}

interface ArtKulturformZeile {
  art_id: string;
  kulturform: string;
  ernteart: 'einmalig' | 'mehrfach';
  ernte_ab_d: number | null;
  kulturdauer_typisch_d: number | null;
  gueltig_bis?: string | null;
}
interface VollstaendigZeile {
  sorte_id: string;
  vollstaendig: boolean | null;
  fehlende_groessen: number | null;
}

function bezugVon(link: string | null | undefined): string | undefined {
  if (!link) return undefined;
  try {
    return new URL(link).hostname.replace(/^www\./, '') || undefined;
  } catch {
    return undefined;
  }
}

/** SW1-AK4: Werte für Faktenliste und Block Kulturform; fehlende Werte bleiben `undefined` («noch offen») */
export function sorteDetail(teile: Teile, sorteId: string): SorteDetail | undefined {
  const sorte = sorteZeile(teile, sorteId);
  if (!sorte) return undefined;
  const art = artZeile(teile, sorte.art_id);
  const wahl = sorteWahl(teile, sorte);
  const saat: SorteDetail['saat'] = {};
  const ernte: SorteDetail['ernte'] = {};
  const kf = gueltig(zeilen<ArtKulturformZeile>(teile, 'art_kulturform')).filter(
    (z) => z.art_id === sorte.art_id,
  );
  for (const form of wahl.kulturformen) {
    const e = empfehlungFuer(teile, sorteId, sorte.art_id, form);
    if (e) saat[form] = e;
    const z = kf.find((x) => x.kulturform === form);
    if (z) {
      const abD = zahl(z.ernte_ab_d);
      const typischD = zahl(z.kulturdauer_typisch_d);
      ernte[form] = {
        einmalig: z.ernteart === 'einmalig',
        ...(abD !== undefined ? { abD } : {}),
        ...(typischD !== undefined ? { typischD } : {}),
      };
    }
  }
  const packungId = packungVon(teile, sorteId);
  const p = zeilen<SaatgutZeile>(teile, 'saatgut').find((x) => x.id === packungId);
  const bestandKorn = zahl(p?.bestand_korn);
  const v = zeilen<VollstaendigZeile>(teile, 'v_vollstaendigkeit').find((x) => x.sorte_id === sorteId);
  const umsetzenAbD = zahl(art?.umsetzen_ab_d);
  const fehlend = zahl(v?.fehlende_groessen);
  const bezug = bezugVon(sorte.shop_link);
  return {
    ...(art?.name_wiss ? { nameWiss: art.name_wiss } : {}),
    ...(umsetzenAbD !== undefined ? { umsetzenAbD } : {}),
    saat,
    ernte,
    ...(p
      ? {
          packung: {
            ...(p.kaufdatum ? { kaufdatum: p.kaufdatum } : {}),
            ...(bestandKorn !== undefined ? { bestandKorn } : {}),
          },
        }
      : {}),
    ...(v && v.vollstaendig !== null ? { vollstaendig: v.vollstaendig } : {}),
    ...(fehlend !== undefined ? { fehlend } : {}),
    ...(bezug ? { bezug } : {}),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Zielgefässe und Zieltöpfe

export interface Zielgefaess {
  platzId: string;
  kennung: string;
  code: string;
  direktsaat: boolean;
  reihen: number[];
  hinweis?: string;
}

interface DeckelZeile {
  id: string;
  loecher_je_reihe: number[];
}

/** aktive Gefässe ohne feste Dosis, nicht entfernt; Kratky als Direktsaat (A5); ruht und in Prüfung mit Hinweis */
export function zielgefaesse(teile: Teile, anlageId: string): Zielgefaess[] {
  const kuerzel = anlagenAus(teile).find((a) => a.id === anlageId)?.kuerzel ?? '';
  const deckel = zeilen<DeckelZeile>(teile, 'deckeltyp');
  const ziele: Zielgefaess[] = [];
  for (const p of [...plaetzeAus(teile, anlageId)].sort(nachKennung)) {
    if (p.rolle !== 'gefaess') continue;
    const g = gefaessAm(teile, p.id);
    if (!g || g.feste_dosis) continue;
    const status = gefaessStatus(teile, g.id);
    if (status === 'entfernt') continue;
    const hinweis =
      status === 'ruht'
        ? `Gefäss ${p.kennung} ruht`
        : status === 'in_pruefung'
          ? `Gefäss ${p.kennung} ist in Prüfung`
          : undefined;
    ziele.push({
      platzId: p.id,
      kennung: p.kennung,
      code: `${kuerzel}-${p.kennung}`,
      direktsaat: DIREKTSAAT_BETRIEBSARTEN.has(g.betriebsart) || jeLoch(teile, p.id),
      reihen: [...(deckel.find((d) => d.id === g.deckeltyp_id)?.loecher_je_reihe ?? [])],
      ...(hinweis ? { hinweis } : {}),
    });
  }
  return ziele;
}

/** Zielgefäss am Platz, gleiche Regel wie zielgefaesse(); keine Station, nicht entfernt */
export function zielgefaessAm(teile: Teile, platzId: string): Zielgefaess | undefined {
  for (const a of anlagenAus(teile)) {
    const z = zielgefaesse(teile, a.id).find((x) => x.platzId === platzId);
    if (z) return z;
  }
  return undefined;
}

export type TopfZustand = 'frei' | 'belegt' | 'reserviert' | 'gewaehlt';

export interface Zieltopf {
  lochNr: number;
  netztopfId: string;
  kennung: string;
  groesseMm: number;
  zustand: TopfZustand;
  marke?: number;
  /** Nachfolge-Topf (Plan 25): frei am Umsetzdatum, bis dahin belegt bis zu diesem Tag */
  belegtBis?: string;
  /** Plan 33 (R1-2): Heimtopf steht anderswo, «2.1.2 auf 4.2.1»; nicht wählbar */
  abwesend?: string;
}

function belegungImGefaess(teile: Teile, platzId: string) {
  const zustand = zeilen<ZustandZeile>(teile, 'v_pflanzung_zustand').filter((z) => z.status === 'aktiv');
  const toepfe = new Set(zustand.map((z) => z.netztopf_id).filter((x): x is string => !!x));
  const loecher = new Set(zustand.filter((z) => z.platz_id === platzId).map((z) => z.loch_nr));
  const reserviert = new Set(
    zeilen<{ netztopf_id: string }>(teile, 'v_reservierung_aktiv').map((r) => r.netztopf_id),
  );
  return { toepfe, loecher, reserviert };
}

/**
 * Töpfe eines Gefässes nach Loch: belegt (aktive Pflanzung), reserviert (aktive Reservierung), gewählt, frei. Mit
 * Umsetzdatum (Plan 25, R11.1, R11.2) entscheidet topfPrognose(): ein Nachfolge-Topf ist frei mit belegtBis.
 */
export function zieltoepfe(
  teile: Teile,
  platzId: string,
  ausgewaehlt: ReadonlyMap<string, number>,
  umsetzenAm?: string,
  direktsaat?: boolean,
): Zieltopf[] {
  const groesse = new Map(
    zeilen<NetztopfZeile>(teile, 'netztopf')
      .filter((n) => n.storniert_am === null && n.aktiv !== false)
      .map((n) => [n.id, Number(n.groesse_mm)]),
  );
  const b = belegungImGefaess(teile, platzId);
  const liste: Zieltopf[] = zeilen<NetztopfPlatzZeile>(teile, 'v_netztopf_platz')
    .filter((n) => n.platz_id === platzId && n.loch_nr !== null && groesse.has(n.netztopf_id))
    .sort((a, c) => Number(a.loch_nr) - Number(c.loch_nr))
    .map((n) => {
      const marke = ausgewaehlt.get(n.netztopf_id);
      const p = umsetzenAm ? topfPrognose(teile, n.netztopf_id, umsetzenAm, direktsaat === true) : undefined;
      if (p) {
        const zustand: TopfZustand = p.frei
          ? marke !== undefined
            ? 'gewaehlt'
            : 'frei'
          : p.grund === 'reserviert'
            ? 'reserviert'
            : 'belegt';
        return {
          lochNr: Number(n.loch_nr),
          netztopfId: n.netztopf_id,
          kennung: n.kennung,
          groesseMm: groesse.get(n.netztopf_id) ?? 0,
          zustand,
          ...(zustand === 'gewaehlt' && marke !== undefined ? { marke } : {}),
          ...(p.grund === 'nachfolge' && p.belegtBis ? { belegtBis: p.belegtBis } : {}),
        };
      }
      const zustand: TopfZustand =
        b.toepfe.has(n.netztopf_id) || b.loecher.has(n.loch_nr)
          ? 'belegt'
          : b.reserviert.has(n.netztopf_id)
            ? 'reserviert'
            : marke !== undefined
              ? 'gewaehlt'
              : 'frei';
      return {
        lochNr: Number(n.loch_nr),
        netztopfId: n.netztopf_id,
        kennung: n.kennung,
        groesseMm: groesse.get(n.netztopf_id) ?? 0,
        zustand,
        ...(zustand === 'gewaehlt' && marke !== undefined ? { marke } : {}),
      };
    });
  // abwesender Heimtopf (z. B. 8-cm-Zieltopf auf der Station) an seinem Heimloch, nicht wählbar (Plan 33, R1-2)
  const stehend = new Set(liste.map((z) => z.lochNr));
  const kennungen = new Map(
    zeilen<{ id: string; kennung: string }>(teile, 'platz').map((p) => [p.id, p.kennung]),
  );
  const reserviert = new Set(
    zeilen<{ netztopf_id: string }>(teile, 'v_reservierung_aktiv').map((r) => r.netztopf_id),
  );
  for (const n of zeilen<NetztopfZeile>(teile, 'netztopf')) {
    if (n.storniert_am !== null || n.aktiv === false || n.heim_platz_id !== platzId) continue;
    const heimLoch = Number(n.heim_loch_nr);
    if (stehend.has(heimLoch)) continue;
    const ort = zeilen<NetztopfPlatzZeile>(teile, 'v_netztopf_platz').find((x) => x.netztopf_id === n.id);
    if (!ort || ort.platz_id === platzId) continue;
    liste.push({
      lochNr: heimLoch,
      netztopfId: n.id,
      kennung: n.kennung,
      groesseMm: Number(n.groesse_mm),
      zustand: reserviert.has(n.id) ? 'reserviert' : 'belegt',
      abwesend: `${n.kennung} auf ${kennungen.get(ort.platz_id ?? '') ?? ''}.${String(ort.loch_nr)}`,
    });
  }
  return liste.sort((a, c) => a.lochNr - c.lochNr);
}

// ---------------------------------------------------------------------------------------------------------------
// Box

export interface BoxWahl {
  platzId: string;
  kennung: string;
  typ: 'box_licht' | 'box_dunkel';
  platzzahl: number;
  /** Reihen × Plätze je Reihe (Plan 319, Entscheid 0041) */
  raster: Raster;
  hinweis?: string;
}

interface AnzuchtortVoll {
  platz_id: string;
  typ: 'box_licht' | 'box_dunkel';
  platzzahl?: number;
  reihen?: number | null;
  plaetze_je_reihe?: number | null;
  position?: string | null;
  storniert_am: string | null;
}

/** Boxen der Anlage, vorne zuerst, dann nach Kennung */
export function boxenAus(teile: Teile, anlageId: string): BoxWahl[] {
  return plaetzeAus(teile, anlageId)
    .filter((p) => p.rolle === 'anzuchtort')
    .map((p) => ({ p, a: anzuchtortAm(teile, p.id) as AnzuchtortVoll | undefined }))
    .filter((x): x is { p: (typeof x)['p']; a: AnzuchtortVoll } => !!x.a)
    .sort(
      (x, y) =>
        Number(x.a.position === 'hinten') - Number(y.a.position === 'hinten') || nachKennung(x.p, y.p),
    )
    .map(({ p, a }) => ({
      platzId: p.id,
      kennung: p.kennung,
      typ: a.typ,
      platzzahl: Number(a.platzzahl ?? 25),
      raster: rasterVon(a),
    }));
}

const KEIMART_NAME: Record<string, string> = { licht: 'Lichtkeimer', dunkel: 'Dunkelkeimer' };

/** Keimart passt zur Box (Konzept 5.8, Plan 323 A2): licht → Lichtbox, dunkel → Dunkelbox, sonst beide */
export function boxPasst(keimart: string | undefined, typ: 'box_licht' | 'box_dunkel'): boolean {
  if (keimart === 'dunkel') return typ === 'box_dunkel';
  if (keimart === 'licht') return typ === 'box_licht';
  return true;
}

export type SorteFuerBox = SorteWahl & { passtInBox: boolean; boxHinweis?: string };

/**
 * Sorten für den Einstieg aus einer Box (Plan 323, BZ-AK5): passende zuerst, dann unpassende, je in der Eingabefolge;
 * keine fällt weg. Unpassende tragen «gehört in A3 oder A4» (passende Boxen der Anlage). Ohne Box unverändert.
 */
export function sortenFuerBox(
  teile: Teile,
  anlageId: string,
  sorten: readonly SorteWahl[],
  boxPlatzId: string | undefined,
): SorteFuerBox[] {
  const boxen = boxenAus(teile, anlageId);
  const box = boxPlatzId ? boxen.find((b) => b.platzId === boxPlatzId) : undefined;
  if (!box) return sorten.map((s) => ({ ...s, passtInBox: true }));
  const mit = sorten.map((s): SorteFuerBox => {
    if (boxPasst(s.keimart, box.typ)) return { ...s, passtInBox: true };
    const passende = boxen.filter((b) => boxPasst(s.keimart, b.typ)).map((b) => b.kennung);
    return passende.length > 0
      ? { ...s, passtInBox: false, boxHinweis: `gehört in ${passende.join(' oder ')}` }
      : { ...s, passtInBox: false };
  });
  return [...mit.filter((s) => s.passtInBox), ...mit.filter((s) => !s.passtInBox)];
}

/** Box nach Keimart (licht und indifferent → Lichtbox, dunkel → Dunkelbox); eine vorgewählte Box gilt mit Hinweis */
export function boxFuer(
  teile: Teile,
  anlageId: string,
  keimart: string | undefined,
  vorgewaehlt?: string,
): BoxWahl {
  const boxen = boxenAus(teile, anlageId);
  const keine: BoxWahl = {
    platzId: '',
    kennung: '',
    typ: 'box_licht',
    platzzahl: 0,
    raster: { reihen: 0, plaetzeJeReihe: 0 },
    hinweis: 'Keine Anzuchtbox erfasst',
  };
  const typ = keimart === 'dunkel' ? 'box_dunkel' : 'box_licht';
  const empfohlen = boxen.find((b) => b.typ === typ);
  const gewaehlt = vorgewaehlt ? boxen.find((b) => b.platzId === vorgewaehlt) : undefined;
  if (!gewaehlt) return empfohlen ?? boxen[0] ?? keine;
  if (boxPasst(keimart, gewaehlt.typ) || !empfohlen) return gewaehlt;
  return {
    ...gewaehlt,
    hinweis: `${KEIMART_NAME[keimart ?? ''] ?? keimart ?? ''}: Box ${empfohlen.kennung} empfohlen`,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Vorschlag

export interface SatzEingabe {
  sorteId: string;
  kulturform: string;
  boxPlatzId?: string;
  zieltopfIds: string[];
  /** «Ziel später»: gewünschte Pflanzenzahl (A7), Vorgabe 1 */
  pflanzenOhneZiel?: number;
  samenJeSchwamm?: number;
  schwaemme?: number;
  /** Original bei «Satz duplizieren» (satz.kopiert_von, Plan 25) */
  kopiertVon?: string;
  /** Plan 278: gewählter Umsetztag im Fenster aus umsetzFenster(); fehlt = Vorschlag */
  umsetzenGeplantAm?: string;
  /** Plan 388 (R6.4): im Raster gewählte Würfel der Box `boxPlatzId`; ihre Zahl ist die Zahl der Schwämme */
  wuerfel?: number[];
}

export interface SaatEingabe {
  anlageId: string;
  einstieg: 'heute' | 'gefaess' | 'scan' | 'duplizieren';
  begonnenAm: Date;
  saatdatum: string;
  zielPlatzId?: string;
  saetze: SatzEingabe[];
}

export interface SatzVorschlag {
  sorteId: string;
  name: string;
  artId: string;
  kulturform: string;
  direktsaat: boolean;
  box?: BoxWahl;
  saatgutId?: string;
  keimrate?: Keimrate;
  empfehlung?: Empfehlung;
  zieltoepfe: number;
  vorschlag: { samenJeSchwamm: number; schwaemme: number; schwammKeimrate: number | undefined };
  samenJeSchwamm: number;
  schwaemme: number;
  keimart?: string;
  keimdauer: Spanne;
  keimtemp: Spanne;
  /** geplanter Umsetztag: Wahl, sonst Vorschlag (Plan 278); Direktsaat der Saattag; «Ziel später» der Vorschlag */
  umsetzenAm?: string;
  /** Plan 278: Fenster mit gewähltem Tag, nur bei Anzucht mit Zieltöpfen und bekanntem umsetzen_ab_d */
  umsetzen?: UmsetzFenster & { gewaehlt: string };
  /** Einstufung im Zielgefäss am Umsetzdatum (R3.2, R3.4; Plan 36) und Rang in der Gesamtliste */
  passung?: Passung;
  rang?: number;
  /** Würfelplätze in der Box (R6.4, Plan 319), je Schwamm in Reihenfolge; kürzer bei voller Box; Direktsaat ohne */
  wuerfel?: number[];
  /** die Würfel sind gewählt, nicht vorgeschlagen (Plan 388, Entscheid 0058) */
  wuerfelFest?: true;
  /** «1.1 bis 1.4» (Plan 319 A4) */
  wuerfelText?: string;
}

/** jüngste nicht stornierte Packung der Sorte (A6) */
function packungVon(teile: Teile, sorteId: string): string | undefined {
  return zeilen<SaatgutZeile>(teile, 'saatgut')
    .filter((s) => s.sorte_id === sorteId && s.storniert_am === null)
    .sort((a, b) => (b.erfasst_am ?? b.kaufdatum ?? '').localeCompare(a.erfasst_am ?? a.kaufdatum ?? ''))
    .at(0)?.id;
}

/** Saatempfehlung: Ebene Sorte vor Art, je Kulturform */
function empfehlungFuer(
  teile: Teile,
  sorteId: string,
  artId: string,
  kulturform: string,
): Empfehlung | undefined {
  const alle = gueltig(zeilen<EmpfehlungZeile>(teile, 'saatempfehlung')).filter(
    (e) => e.kulturform === kulturform,
  );
  const e =
    alle.find((x) => x.ebene === 'sorte' && x.sorte_id === sorteId) ??
    alle.find((x) => x.ebene === 'art' && x.art_id === artId);
  return e
    ? {
        samenJeSchwamm: Number(e.samen_je_schwamm),
        obergrenzeSamen: Number(e.obergrenze_samen),
        pflanzenStehenLassen: Number(e.pflanzen_stehen_lassen),
      }
    : undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Umsetzfenster (Plan 278, R6.2, R8.2)

/** (A4) ohne umsetzen_bis_d ist der letzte wählbare Umsetztag Vorschlag + 14 (breiteste freigegebene Fenster) */
export const UMSETZ_FENSTER_OHNE_BIS = 14;

/** wählbare Umsetztage beim Säen: Vorschlag bis letzter Tag; Grenze nach R6.2 nur mit umsetzen_bis_d */
export interface UmsetzFenster {
  /** Saat + umsetzen_ab_d (umsetzen_vorgabe_am) */
  vorschlag: string;
  /** letzter wählbarer Tag: Grenze − 1, ohne Grenze Vorschlag + UMSETZ_FENSTER_OHNE_BIS */
  letzter: string;
  /** Saat + umsetzen_bis_d + 7: ab hier «Umsetzen überfällig» (R6.2) */
  grenze?: string;
}

const KALENDERTAG = /^\d{4}-\d{2}-\d{2}$/;

/** Plan 278: Fenster aus Saattag und Artwerten; ohne umsetzen_ab_d keines; bis < ab ergibt einen Tag (A3) */
export function umsetzFenster(
  saatdatum: string,
  umsetzenAbD: number | undefined,
  umsetzenBisD: number | undefined,
): UmsetzFenster | undefined {
  if (umsetzenAbD === undefined) return undefined;
  const vorschlag = tagPlus(saatdatum, umsetzenAbD);
  if (umsetzenBisD === undefined) return { vorschlag, letzter: tagPlus(vorschlag, UMSETZ_FENSTER_OHNE_BIS) };
  const grenze = tagPlus(saatdatum, umsetzenBisD + 7);
  const vorGrenze = tagPlus(grenze, -1);
  return { vorschlag, letzter: vorGrenze < vorschlag ? vorschlag : vorGrenze, grenze };
}

/** Fenster mit den Werten der gültigen Art der Sorte; ohne gültiges Saatdatum keines */
export function umsetzFensterSorte(
  teile: Teile,
  sorteId: string,
  saatdatum: string,
): UmsetzFenster | undefined {
  if (!KALENDERTAG.test(saatdatum)) return undefined;
  const sorte = sorteZeile(teile, sorteId);
  if (!sorte) return undefined;
  const art = artZeile(teile, sorte.art_id);
  return umsetzFenster(saatdatum, zahl(art?.umsetzen_ab_d), zahl(art?.umsetzen_bis_d));
}

/** gültige Wahl im Fenster, sonst der Vorschlag (die Prüfung meldet den Verstoss) */
const geplanterTag = (f: UmsetzFenster, wahl: string | undefined) =>
  wahl !== undefined && KALENDERTAG.test(wahl) && wahl >= f.vorschlag && wahl <= f.letzter
    ? wahl
    : f.vorschlag;

const zielIstDirektsaat = (teile: Teile, e: SaatEingabe) =>
  !!e.zielPlatzId &&
  (DIREKTSAAT_BETRIEBSARTEN.has(gefaessAm(teile, e.zielPlatzId)?.betriebsart ?? '') ||
    jeLoch(teile, e.zielPlatzId)) &&
  !gefaessAm(teile, e.zielPlatzId)?.feste_dosis;

function satzVorschlag(
  teile: Teile,
  e: SaatEingabe,
  s: SatzEingabe,
  jetzt: Date,
  zeitzone: Zeitzone,
): SatzVorschlag | undefined {
  const sorte = sorteZeile(teile, s.sorteId);
  if (!sorte) return undefined;
  const wahl = sorteWahl(teile, sorte);
  const art = artZeile(teile, sorte.art_id);
  // je Loch (Plan 327, Prüfer Runde 1 Befund 3): auch vor der Lochwahl Direktsaat, ohne Box, Station und Umsetzen
  const direktsaat =
    zielIstDirektsaat(teile, e) &&
    (s.zieltopfIds.length > 0 || (!!e.zielPlatzId && jeLoch(teile, e.zielPlatzId)));
  const gefunden = direktsaat ? undefined : boxFuer(teile, e.anlageId, wahl.keimart, s.boxPlatzId);
  const box = gefunden?.platzId ? gefunden : undefined;
  const fest = box && s.wuerfel ? [...s.wuerfel].sort((a, b) => a - b) : undefined;
  const saatgutId = packungVon(teile, s.sorteId);
  // ohne Packung (oder ohne Zeile in v_keimrate) gilt der Standard der Art (R12.2, Prüfer Runde 1 Befund 1)
  const rate = keimrate(teile, saatgutId) ?? keimrateArt(art?.standard_keimfaehigkeit);
  const empfehlung = empfehlungFuer(teile, s.sorteId, sorte.art_id, s.kulturform);
  const zieltoepfe = s.zieltopfIds.length > 0 ? s.zieltopfIds.length : Math.max(1, s.pflanzenOhneZiel ?? 1);
  const vorschlag = saatmenge({
    p: rate?.p,
    zieltoepfe,
    ...(empfehlung ? { empfehlung } : {}),
    direktsaat,
    platzzahl: box?.platzzahl ?? 25,
  });
  const umsetzenAb = zahl(art?.umsetzen_ab_d);
  const fenster =
    !direktsaat && s.zieltopfIds.length > 0 ? umsetzFensterSorte(teile, s.sorteId, e.saatdatum) : undefined;
  // Prüfer Runde 1 Befund 4: gewählt = gültige Wahl, sonst Vorschlag (die Prüfung meldet die ungültige Wahl)
  const umsetzen = fenster ? { ...fenster, gewaehlt: geplanterTag(fenster, s.umsetzenGeplantAm) } : undefined;
  const umsetzenAm = direktsaat
    ? e.saatdatum
    : umsetzen
      ? umsetzen.gewaehlt
      : umsetzenAb === undefined
        ? undefined
        : tagPlus(e.saatdatum, umsetzenAb);
  return {
    sorteId: s.sorteId,
    name: mitGemuese(wahl.artName, sorte.name),
    artId: sorte.art_id,
    kulturform: s.kulturform,
    direktsaat,
    ...(box ? { box } : {}),
    ...(saatgutId ? { saatgutId } : {}),
    ...(rate ? { keimrate: rate } : {}),
    ...(empfehlung ? { empfehlung } : {}),
    zieltoepfe,
    vorschlag,
    samenJeSchwamm: s.samenJeSchwamm ?? vorschlag.samenJeSchwamm,
    schwaemme: direktsaat ? zieltoepfe : (fest?.length ?? s.schwaemme ?? vorschlag.schwaemme),
    ...(fest ? { wuerfel: fest, wuerfelFest: true as const } : {}),
    ...(wahl.keimart ? { keimart: wahl.keimart } : {}),
    keimdauer: wahl.keimdauer,
    keimtemp: wahl.keimtemp,
    ...(umsetzenAm ? { umsetzenAm } : {}),
    ...(umsetzen ? { umsetzen } : {}),
    ...passungVon(teile, e, s, jetzt, zeitzone, umsetzen?.gewaehlt),
  };
}

/** Einstufung der gewählten Sorte in ihrer Kulturform unter allen Sorten mit dem erfassten Saatdatum (R3.4, A8) */
function passungVon(
  teile: Teile,
  e: SaatEingabe,
  s: SatzEingabe,
  jetzt: Date,
  zeitzone: Zeitzone,
  /** Plan 278: gewählter Umsetztag; Einstufung und Rang an diesem Tag (R3.1), die übrigen Sorten am Vorschlag */
  umsetzenAm?: string,
): { passung?: Passung; rang?: number } {
  if (!e.zielPlatzId || !/^\d{4}-\d{2}-\d{2}$/.test(e.saatdatum)) return {};
  // Plan 215 A9: Rang unter denselben vorrätigen Sorten, die Säen zeigt
  const sorten = sortenAuswahl(teile, jetzt).map((w) =>
    w.sorteId === s.sorteId ? { ...w, kulturform: s.kulturform as Kulturform } : w,
  );
  const tage = umsetzenAm ? new Map([[s.sorteId, umsetzenAm]]) : undefined;
  const x = sortenPassung(teile ?? {}, sorten, e.zielPlatzId, e.saatdatum, jetzt, zeitzone, tage).find(
    (w) => w.sorteId === s.sorteId,
  );
  return x ? { passung: x.passung, rang: x.rang } : {};
}

const stationsgrenze = (teile: Teile) =>
  zeilen<{ stationsgrenze_ab?: string | null }>(teile, 'einstellung')[0]?.stationsgrenze_ab ?? '9999-12-31';

/**
 * Würfel je Box (R6.4, Plan 319, Plan 388): zuerst gelten die gewählten Würfel aller Sätze, danach erhalten die übrigen
 * Sätze in Eingabefolge den Vorschlag neben den belegten, den gewählten und den schon vergebenen.
 */
function mitWuerfeln(teile: Teile, saetze: SatzVorschlag[]): SatzVorschlag[] {
  const jeBox = new Map<string, Set<number>>();
  const besetzt = (boxPlatzId: string) => {
    const b = jeBox.get(boxPlatzId) ?? new Set(belegteWuerfel(teile, boxPlatzId).keys());
    jeBox.set(boxPlatzId, b);
    return b;
  };
  for (const s of saetze)
    if (s.wuerfelFest && s.box) for (const n of s.wuerfel ?? []) besetzt(s.box.platzId).add(n);
  return saetze.map((s) => {
    if (s.direktsaat || !s.box?.platzId) return s;
    const belegt = besetzt(s.box.platzId);
    const wuerfel = s.wuerfelFest ? (s.wuerfel ?? []) : wuerfelVergeben(s.box.raster, belegt, s.schwaemme);
    for (const n of wuerfel) belegt.add(n);
    return wuerfel.length > 0 ? { ...s, wuerfel, wuerfelText: wuerfelText(wuerfel, s.box.raster) } : s;
  });
}

const zuWenigWuerfel = (name: string, wuerfel: number, zieltoepfe: number) =>
  `${name}: ${String(wuerfel)} Würfel für ${String(zieltoepfe)} Zieltöpfe`;

/** Vorschlag je Satz (R12), Stationsvorschau und Warnungen (R6.1) und Hinweise, alles ohne Sperre */
export function saatVorschlag(
  teile: Teile,
  eingabe: SaatEingabe,
  jetzt: Date,
  zeitzone: Zeitzone,
): { saetze: SatzVorschlag[]; vorschau: ReturnType<typeof stationsVorschau>; hinweise: string[] } {
  const saetze = mitWuerfeln(
    teile,
    eingabe.saetze
      .map((s) => satzVorschlag(teile, eingabe, s, jetzt, zeitzone))
      .filter((s): s is SatzVorschlag => !!s),
  );
  const plaetze = stationsPlaetze(teile, eingabe.anlageId);
  const hinweise = new Set<string>();
  // R1.6, A15: Termine vor heute liegen auf heute
  if (eingabe.saatdatum < kalendertag(jetzt, zeitzone))
    hinweise.add('Nacherfassung: fällige Schritte vor heute erscheinen heute');
  for (const s of saetze) {
    if (!s.direktsaat && !s.umsetzenAm) hinweise.add(HINWEIS_OHNE_UMSETZEN);
    if (!s.keimrate) hinweise.add(`${s.name}: Keimrate unbekannt`);
    if (!s.empfehlung) hinweise.add(`${s.name}: Keine Saatempfehlung`);
    if (s.box?.hinweis) hinweise.add(s.box.hinweis);
    const toepfe = eingabe.saetze.find((x) => x.sorteId === s.sorteId)?.zieltopfIds.length ?? 0;
    if (s.wuerfelFest && s.schwaemme > 0 && s.schwaemme < toepfe)
      hinweise.add(zuWenigWuerfel(s.name, s.schwaemme, toepfe));
    // ohne Station der Grösse sagt es schon die Meldung keine_station (Plan 405)
    if (
      !s.direktsaat &&
      s.keimdauer.typ === undefined &&
      keimdauerTyp(teile, s.sorteId) === undefined &&
      plaetze[stationsGroesse(s.artId)] > 0
    )
      hinweise.add(`${s.name}: Keimdauer fehlt, keine Stationsvorschau`);
  }
  const geplant: GeplanterSatz[] = saetze.map((s) => ({
    sorte: s.name,
    artId: s.artId,
    saatdatum: eingabe.saatdatum,
    keimdauerTyp: s.keimdauer.typ ?? keimdauerTyp(teile, s.sorteId),
    umsetzenAm: s.umsetzenAm,
    schwaemme: s.schwaemme,
    zieltoepfe: s.direktsaat
      ? s.zieltoepfe
      : (eingabe.saetze.find((x) => x.sorteId === s.sorteId)?.zieltopfIds.length ?? 0),
    direktsaat: s.direktsaat,
  }));
  const vorschau = stationsVorschau(teile, eingabe.anlageId, geplant, {
    stationsgrenzeAb: stationsgrenze(teile),
  });
  for (const w of vorschau.warnungen) hinweise.delete(w.text);
  return { saetze, vorschau, hinweise: [...hinweise] };
}

// ---------------------------------------------------------------------------------------------------------------
// Prüfung

/** Verstösse gegen R1.2, R8.2, R6.1 und die Datumsgrenzen (A14); leer = gültig */
export function saatEingabePruefen(
  teile: Teile,
  eingabe: SaatEingabe,
  jetzt: Date,
  zeitzone: Zeitzone,
): Verstoss[] {
  const v: Verstoss[] = [];
  const heute = kalendertag(jetzt, zeitzone);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eingabe.saatdatum)) v.push({ feld: 'saatdatum', grund: 'Saatdatum fehlt' });
  else if (eingabe.saatdatum > heute) v.push({ feld: 'saatdatum', grund: 'Saatdatum liegt in der Zukunft' });
  else if (tageZwischen(eingabe.saatdatum, heute) > SAAT_RUECK_MAX)
    v.push({ feld: 'saatdatum', grund: `Saatdatum mehr als ${SAAT_RUECK_MAX} Tage zurück` });
  if (eingabe.saetze.length === 0) v.push({ feld: 'saetze', grund: 'Keine Sorte gewählt' });

  const direktsaat = zielIstDirektsaat(teile, eingabe);
  const ziel = eingabe.zielPlatzId
    ? zielgefaesse(teile, eingabe.anlageId).find((z) => z.platzId === eingabe.zielPlatzId)
    : undefined;
  if (eingabe.zielPlatzId && !ziel) v.push({ feld: 'ziel', grund: 'Zielgefäss nicht wählbar' });
  const verwendet = new Set<string>();
  const gewaehlteWuerfel = new Map<string, Set<number>>();

  for (const s of eingabe.saetze) {
    const sorte = sorteZeile(teile, s.sorteId);
    if (!sorte) {
      v.push({ feld: 'sorte', grund: 'Sorte unbekannt' });
      continue;
    }
    const art = artZeile(teile, sorte.art_id);
    const name = mitGemuese(art?.name_de, sorte.name);
    const formen = kulturformen(
      {
        kulturformen_erlaubt: art?.kulturformen_erlaubt ?? [],
        kulturform_vorgabe: art?.kulturform_vorgabe ?? null,
      },
      sorte.kulturtyp,
    );
    if (!(formen.erlaubt as string[]).includes(s.kulturform))
      v.push({ feld: 'kulturform', grund: `${name}: Kulturform nicht erlaubt` });
    if (s.zieltopfIds.length === 0) {
      if (direktsaat) v.push({ feld: 'ziel', grund: `${name}: Direktsaat braucht Zieltöpfe` });
      if ((s.pflanzenOhneZiel ?? 1) < 1) v.push({ feld: 'pflanzen', grund: `${name}: Pflanzenzahl fehlt` });
    } else if (!direktsaat && zahl(art?.umsetzen_ab_d) === undefined) {
      v.push({ feld: 'ziel', grund: `${name}: ${HINWEIS_OHNE_UMSETZEN}` });
    }
    // Plan 278: Wahl des Umsetztags nur bei Anzucht mit Zieltöpfen und Fenster, im Fenster
    const fenster =
      !direktsaat && s.zieltopfIds.length > 0
        ? umsetzFensterSorte(teile, s.sorteId, eingabe.saatdatum)
        : undefined;
    const wahl = s.umsetzenGeplantAm;
    if (wahl !== undefined) {
      if (!fenster) v.push({ feld: 'umsetzen', grund: `${name}: Umsetzdatum hier nicht wählbar` });
      else if (geplanterTag(fenster, wahl) !== wahl)
        v.push({
          feld: 'umsetzen',
          grund: `${name}: Umsetzen am ${KALENDERTAG.test(wahl) ? tagKurz(wahl) : wahl} liegt ausserhalb ${tagKurz(fenster.vorschlag)} bis ${tagKurz(fenster.letzter)}`,
        });
    }
    // Zieltöpfe am geplanten Umsetztag dieses Satzes (Plan 25, Plan 278, R11.2); ohne Umsetzdatum wie Plan 23
    const umsetzenAm = direktsaat ? eingabe.saatdatum : fenster ? geplanterTag(fenster, wahl) : undefined;
    const toepfe = ziel ? zieltoepfe(teile, ziel.platzId, new Map(), umsetzenAm, direktsaat) : [];
    for (const id of s.zieltopfIds) {
      const topf = toepfe.find((t) => t.netztopfId === id);
      if (!topf) v.push({ feld: 'ziel', grund: 'Zieltopf nicht im Zielgefäss' });
      else if (topf.zustand !== 'frei')
        v.push({ feld: 'ziel', grund: `Topf ${topf.kennung} ist ${topf.zustand}` });
      else if (!direktsaat && topf.groesseMm !== 80)
        v.push({ feld: 'ziel', grund: `Topf ${topf.kennung}: Anzucht braucht einen 8-cm-Zieltopf` });
      if (verwendet.has(id)) v.push({ feld: 'ziel', grund: 'Derselbe Zieltopf ist zweimal gewählt' });
      verwendet.add(id);
    }
    if (!direktsaat || s.zieltopfIds.length === 0) {
      const box = boxFuer(teile, eingabe.anlageId, undefined, s.boxPlatzId);
      if (!box.platzId || (s.boxPlatzId && box.platzId !== s.boxPlatzId))
        v.push({ feld: 'box', grund: `${name}: Anzuchtbox fehlt` });
    }
    if (s.samenJeSchwamm !== undefined && (!Number.isInteger(s.samenJeSchwamm) || s.samenJeSchwamm < 1))
      v.push({ feld: 'samen_je_schwamm', grund: `${name}: mindestens 1 Samen je Schwamm` });
    if (s.schwaemme !== undefined && (!Number.isInteger(s.schwaemme) || s.schwaemme < 1 || s.schwaemme > 100))
      v.push({ feld: 'anzahl_schwaemme', grund: `${name}: 1 bis 100 Schwämme` });
    if (s.schwaemme !== undefined && s.schwaemme < s.zieltopfIds.length)
      v.push({ feld: 'anzahl_schwaemme', grund: `${name}: weniger Schwämme als Zieltöpfe` });
    if (s.wuerfel)
      for (const grund of wahlVerstoesse(
        teile,
        eingabe.anlageId,
        name,
        { ...s, wuerfel: s.wuerfel },
        direktsaat && s.zieltopfIds.length > 0,
        gewaehlteWuerfel,
      ))
        v.push({ feld: 'wuerfel', grund });
  }
  return v;
}

export interface WahlJeSorte {
  sorteId: string;
  boxPlatzId: string;
  wuerfel: readonly number[];
}

/**
 * Gewählte Würfel, die noch gelten (Plan 388 A8): Nach dem Nachladen belegte fallen mit Hinweis weg, ebenso Nummern
 * ausserhalb des Rasters und Würfel eines früheren Satzes. Bleibt keiner, gilt wieder der Vorschlag (kein Eintrag);
 * eine von Hand geleerte Wahl bleibt leer.
 */
export function gueltigeWahl(
  teile: Teile,
  anlageId: string,
  saetze: readonly WahlJeSorte[],
): { wahl: Map<string, number[]>; hinweise: string[] } {
  const boxen = boxenAus(teile, anlageId);
  const jeBox = new Map<string, Set<number>>();
  const wahl = new Map<string, number[]>();
  const hinweise: string[] = [];
  for (const s of saetze) {
    const box = boxen.find((b) => b.platzId === s.boxPlatzId);
    if (!box) continue;
    const schon = jeBox.get(box.platzId) ?? new Set<number>();
    const belegt = new Set(belegteWuerfel(teile, box.platzId).keys());
    const weg = wuerfelPruefen(s.wuerfel, box.raster, belegt, schon);
    const nummern = s.wuerfel.filter((n) => !weg.some((w) => w.nr === n));
    const besetzt = weg.filter((w) => w.grund === 'belegt').map((w) => w.nr);
    if (besetzt.length > 0)
      hinweise.push(
        `Würfel ${wuerfelText(besetzt, box.raster)} in ${box.kennung} ${besetzt.length === 1 ? 'ist' : 'sind'} inzwischen belegt und nicht mehr gewählt`,
      );
    if (nummern.length > 0 || s.wuerfel.length === 0) wahl.set(s.sorteId, nummern);
    jeBox.set(box.platzId, new Set([...schon, ...nummern]));
  }
  return { wahl, hinweise };
}

/**
 * In der Maske «Gefäss» gewählte Löcher als Zieltöpfe (Issue #390, R6.1, R8.2), in Lochfolge. Nur bei Direktsaat am
 * Ziel; inzwischen belegte und reservierte Löcher und Löcher, deren Topf anderswo steht, fallen mit Hinweis weg, Nummern
 * ausserhalb des Lochbilds still.
 */
export function gueltigeLoecher(
  teile: Teile,
  zielPlatzId: string,
  loecher: readonly number[],
  saatdatum: string,
): { toepfe: string[]; hinweise: string[] } {
  const ziel = zielgefaessAm(teile, zielPlatzId);
  if (!ziel?.direktsaat) return { toepfe: [], hinweise: [] };
  const wahl = zieltoepfe(teile, zielPlatzId, new Map(), saatdatum, true)
    .filter((t) => loecher.includes(t.lochNr))
    .sort((a, b) => a.lochNr - b.lochNr);
  const hinweis = (grund: string, weg: readonly Zieltopf[]) => {
    if (weg.length === 0) return [];
    const nummern = weg.map((t) => String(t.lochNr)).join(', ');
    return [
      `${weg.length === 1 ? 'Loch' : 'Löcher'} ${nummern} in ${ziel.code} ${weg.length === 1 ? 'ist' : 'sind'} inzwischen ${grund} und nicht mehr gewählt`,
    ];
  };
  const steht = wahl.filter((t) => t.abwesend === undefined);
  return {
    toepfe: steht.filter((t) => t.zustand === 'frei').map((t) => t.netztopfId),
    hinweise: [
      ...hinweis(
        'belegt',
        steht.filter((t) => t.zustand === 'belegt'),
      ),
      ...hinweis(
        'reserviert',
        steht.filter((t) => t.zustand === 'reserviert'),
      ),
      ...hinweis(
        'ohne Topf',
        wahl.filter((t) => t.abwesend !== undefined),
      ),
    ],
  };
}

/** Gründe gegen die gewählten Würfel eines Satzes (R6.4, Plan 388); merkt sie je Box für die nächsten Sätze vor */
function wahlVerstoesse(
  teile: Teile,
  anlageId: string,
  name: string,
  s: SatzEingabe & { wuerfel: number[] },
  direktsaat: boolean,
  jeBox: Map<string, Set<number>>,
): string[] {
  if (direktsaat) return [`${name}: Direktsaat ohne Würfel`];
  const box = s.boxPlatzId ? boxenAus(teile, anlageId).find((b) => b.platzId === s.boxPlatzId) : undefined;
  if (!box) return [`${name}: Würfel nur mit Anzuchtbox`];
  if (s.wuerfel.length === 0) return [`${name}: Würfel wählen`];
  const { raster, kennung } = box;
  const schon = jeBox.get(box.platzId) ?? new Set<number>();
  const belegt = new Set(belegteWuerfel(teile, box.platzId).keys());
  const gruende = wuerfelPruefen(s.wuerfel, raster, belegt, schon).map(({ nr, grund }) =>
    grund === 'ausserhalb'
      ? `Würfel ${String(nr)} liegt ausserhalb von ${kennung} (${String(raster.reihen)} × ${String(raster.plaetzeJeReihe)})`
      : `Würfel ${wuerfelplatz(nr, raster).text} in ${kennung} ist ${grund === 'belegt' ? 'belegt' : 'zweimal gewählt'}`,
  );
  jeBox.set(box.platzId, new Set([...schon, ...s.wuerfel]));
  const zahlWuerfel = s.wuerfel.length;
  if (s.schwaemme !== undefined && s.schwaemme !== zahlWuerfel)
    gruende.push(`${name}: ${String(s.schwaemme)} Schwämme, aber ${String(zahlWuerfel)} Würfel gewählt`);
  if (zahlWuerfel < s.zieltopfIds.length)
    gruende.push(zuWenigWuerfel(name, zahlWuerfel, s.zieltopfIds.length));
  return gruende;
}

// ---------------------------------------------------------------------------------------------------------------
// Vorgang

/** 12:00 in der Zeitzone an einem Kalendertag (gilt_ab einer Rückdatierung, A14) */
function mittag(tag: string, zeitzone: Zeitzone): Date {
  const [j, m, d] = tag.split('-').map(Number) as [number, number, number];
  const utc = Date.UTC(j, m - 1, d, 12);
  return new Date(utc - versatz(new Date(utc), zeitzone));
}

const neu = (tabelle: Schritt['tabelle'], id: string, felder: Record<string, unknown>): Schritt => ({
  art: 'neu',
  tabelle,
  felder: { client_id: id, id, ...felder },
});

/**
 * Ein Vorgang in der Reihenfolge der Fremdschlüssel (04 4.1): pflanzvorgang, je Satz satz, pflanzung (m Zeilen),
 * reservierung (an den ersten Z Pflanzungen). id = client_id aus ids(). Bei Verstössen leer.
 */
export function saatVorgang(
  teile: Teile,
  eingabe: SaatEingabe,
  ids: () => string,
  jetzt: Date,
  zeitzone: Zeitzone,
): Vorgang {
  if (saatEingabePruefen(teile, eingabe, jetzt, zeitzone).length > 0) return [];
  const { saetze } = saatVorschlag(teile, eingabe, jetzt, zeitzone);
  if (saetze.length !== eingabe.saetze.length) return [];
  const heute = kalendertag(jetzt, zeitzone);
  const nacherfassung = eingabe.saatdatum < heute;
  const giltAb = (nacherfassung ? mittag(eingabe.saatdatum, zeitzone) : jetzt).toISOString();

  const pflanzvorgangId = ids();
  const schritte: Schritt[] = [
    neu('pflanzvorgang', pflanzvorgangId, {
      begonnen_am: eingabe.begonnenAm.toISOString(),
      gespeichert_am: jetzt.toISOString(),
      einstieg: nacherfassung ? 'nacherfassung' : eingabe.einstieg,
      anzahl_pflanzungen: saetze.reduce((a, s) => a + s.schwaemme, 0),
    }),
  ];
  saetze.forEach((s, i) => {
    const e = eingabe.saetze[i] as SatzEingabe;
    const satzId = ids();
    schritte.push(
      neu('satz', satzId, {
        sorte_id: s.sorteId,
        saatgut_id: s.saatgutId ?? null,
        kulturform: s.kulturform,
        anzuchtort_platz_id: s.direktsaat ? null : (s.box?.platzId ?? null),
        direktsaat_platz_id: s.direktsaat ? (eingabe.zielPlatzId ?? null) : null,
        kopiert_von: e.kopiertVon ?? null,
        anzahl_schwaemme: s.schwaemme,
        samen_je_schwamm: s.samenJeSchwamm,
        schwaemme_vorschlag: s.vorschlag.schwaemme,
        samen_vorschlag: s.vorschlag.samenJeSchwamm,
        saatdatum: eingabe.saatdatum,
        gilt_ab: giltAb,
      }),
    );
    // Plan 278: gewählter Umsetztag als Ereignis am Satz vor den Reservierungen; der Trigger
    // reservierung_vorbelegen() setzt daraus umsetzen_geplant_am (8.1 Regel 2, D2)
    if (s.umsetzen && s.umsetzen.gewaehlt !== s.umsetzen.vorschlag)
      schritte.push(
        neu('ereignis', ids(), {
          typ: 'umsetzdatum_geaendert',
          satz_id: satzId,
          daten: { von: s.umsetzen.vorschlag, nach: s.umsetzen.gewaehlt, grund: 'saeen' },
          gilt_ab: giltAb,
        }),
      );
    const pflanzungen = Array.from({ length: s.schwaemme }, () => ids());
    pflanzungen.forEach((id, k) =>
      schritte.push(
        neu('pflanzung', id, {
          satz_id: satzId,
          pflanzvorgang_id: pflanzvorgangId,
          gilt_ab: giltAb,
          // R6.4, Plan 319: Würfelplatz in der Box als Startplatz; ohne freien Würfel und bei Direktsaat leer
          ...(s.direktsaat ? {} : { wuerfel_nr: s.wuerfel?.[k] ?? null }),
          // R3.4: Einstufung, Rang und Gründe nur mit Zielgefäss und Zieltöpfen darin (Runde 1 Befund 1: ein Satz
          // «Ziel später» kommt nicht in dieses Gefäss und zählt nicht als Wahl gegen die Empfehlung, EK4)
          ...(s.passung && s.rang !== undefined && e.zieltopfIds.length > 0
            ? { einstufung: s.passung.einstufung, rang: s.rang, gruende: s.passung.gruende }
            : {}),
        }),
      ),
    );
    // Direktsaat je Loch (Konzept 5.8, E46; Plan 327 A3): Startplatz als Ortsereignis je Pflanzung, keine
    // Reservierung; v_pflanzung_zustand liefert daraus Topf, Platz und Loch ab der Saat (8.1 Regel 2)
    if (s.direktsaat && eingabe.zielPlatzId && jeLoch(teile, eingabe.zielPlatzId)) {
      const loch = new Map(
        zieltoepfe(teile, eingabe.zielPlatzId, new Map()).map((z) => [z.netztopfId, z.lochNr]),
      );
      e.zieltopfIds.forEach((topf, k) => {
        schritte.push(
          neu('ereignis', ids(), {
            typ: 'verschieben',
            pflanzung_id: pflanzungen[k],
            netztopf_id: topf,
            gilt_ab: giltAb,
            daten: {
              von_platz_id: null,
              von_loch_nr: null,
              nach_platz_id: eingabe.zielPlatzId,
              nach_loch_nr: loch.get(topf) ?? null,
            },
          }),
        );
      });
      return;
    }
    e.zieltopfIds.forEach((topf, k) => {
      schritte.push(
        neu('reservierung', ids(), {
          pflanzung_id: pflanzungen[k],
          netztopf_id: topf,
          umsetzen_vorgabe_am: s.umsetzen?.vorschlag ?? s.umsetzenAm,
          umsetzen_geplant_am: s.umsetzenAm,
          gilt_ab: giltAb,
        }),
      );
    });
  });
  return schritte;
}

/** Bestätigung je Satz mit Box: «<Sorte> · <Box> · <Würfel>» aus dem geschriebenen Vorgang (WP-AK7, Plan 319) */
export function saatWuerfelZeilen(teile: Teile, vorgang: Vorgang): string[] {
  const neue = vorgang.filter((x): x is Extract<Schritt, { art: 'neu' }> => x.art === 'neu');
  const zeilenText: string[] = [];
  for (const satz of neue.filter((x) => x.tabelle === 'satz')) {
    const boxId = satz.felder['anzuchtort_platz_id'];
    if (typeof boxId !== 'string') continue;
    const nummern = neue
      .filter((x) => x.tabelle === 'pflanzung' && x.felder['satz_id'] === satz.felder['id'])
      .map((x) => x.felder['wuerfel_nr'])
      .filter((n): n is number => typeof n === 'number');
    if (nummern.length === 0) continue;
    const sorte = sortenTitel(teile, satz.felder['sorte_id'] as string) ?? 'Sorte';
    const kennung =
      zeilen<{ id: string; kennung: string }>(teile, 'platz').find((p) => p.id === boxId)?.kennung ?? '';
    const box = anzuchtortAm(teile, boxId) as AnzuchtortVoll | undefined;
    zeilenText.push(`${sorte} · ${kennung} · ${wuerfelText(nummern, rasterVon(box ?? {}))}`);
  }
  return zeilenText;
}

/**
 * Bestätigung nach dem Säen (Plan 401, Entscheid 0061): «Chili Prairie Fire gesät» bzw. «2 Sorten gesät» und je Satz der erwartete Keimtag
 * (Saatdatum plus typische Keimdauer, wie in der Stationsvorschau R6.1); ohne Keimdauer keine Zeile.
 */
export function saatErgebnis(teile: Teile, vorgang: Vorgang): { titel: string; keimt: string[] } {
  const saetze = vorgang
    .filter((x): x is Extract<Schritt, { art: 'neu' }> => x.art === 'neu' && x.tabelle === 'satz')
    .map((x) => {
      const sorteId = String(x.felder['sorte_id']);
      const name = sortenTitel(teile, sorteId) ?? 'Sorte';
      const dauer = keimdauerTyp(teile, sorteId);
      return {
        name,
        keimtag: dauer === undefined ? undefined : tagKurz(tagPlus(String(x.felder['saatdatum']), dauer)),
      };
    });
  const einer = saetze.length === 1 ? saetze[0] : undefined;
  return {
    titel: einer ? `${einer.name} gesät` : `${String(saetze.length)} Sorten gesät`,
    keimt: saetze.flatMap((s) =>
      s.keimtag ? [einer ? `Keimt etwa am ${s.keimtag}` : `${s.name} keimt etwa am ${s.keimtag}`] : [],
    ),
  };
}

/** Rückgängig (U4): Storno aller Zeilen in umgekehrter Reihenfolge, Grund rueckgaengig */
export function saatRueckgaengig(vorgang: Vorgang): Vorgang {
  return [...vorgang]
    .reverse()
    .filter((s): s is Extract<Schritt, { art: 'neu' }> => s.art === 'neu')
    .map((s) => ({ art: 'storno', tabelle: s.tabelle, clientId: s.felder.client_id, grund: 'rueckgaengig' }));
}
