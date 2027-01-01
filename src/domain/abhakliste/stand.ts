// Ablaufstand der Abhakliste (Konzept R4.6, U4, U7, 8.1 Regel 2, 11.4; Plan 29 A6, A8, A10, A13). Rein und
// JSON-serialisierbar (IndexedDB, Neustart). Jeder Übergang gibt einen neuen Stand zurück; ein unzulässiger Übergang
// gibt den Stand unverändert zurück. Zeitpunkte als ISO-Text.
import type { Schritt } from '../datenpfad/erfassung.ts';
import type { PhForm, PhMenge } from '../ph-minus.ts';
import type { NeuansatzErgebnis } from '../rechner.ts';
import { uhrzeit, type Zeitzone } from '../zeit.ts';
import { ENTFALLENE_ZEILEN, MESSZEILEN, type Messfeld, type Teilschritt, type ZeileDef } from './zeilen.ts';

export interface AblaufMessung {
  id: string;
  ph?: number;
  ec?: number;
  temperatur?: number;
  giltAb?: string;
}

export interface ZeilenStand {
  nr: number;
  schritt: ZeileDef['schritt'];
  sollMl?: number;
  aufzuege: number;
  zugabe?: string;
  teilschritte?: Teilschritt[];
  erledigtAm?: string;
  istMl?: number;
  /** nur Zeile 12: Form des pH-Minus, ohne Angabe flüssig; Pulver in istMg statt istMl (Plan 370) */
  phForm?: PhForm;
  istMg?: number;
  aufzuegeErledigt: number;
  begonnen: boolean;
  schrittClientId?: string;
  positionClientIds?: string[];
  messungId?: string;
}

export interface AblaufStand {
  version: 1;
  id: string;
  art: 'abhakliste';
  platzId: string;
  code: string;
  ansatzId: string;
  begonnenAm?: string;
  zeilen: ZeilenStand[];
  letzteAktionAm: string;
  kopfGeschrieben: boolean;
  /** Betriebsvolumen in Hundertsteln l, ab dem Kopf */
  volumen?: number;
  /** client_id des Ereignisses Prüfschritt 4 beim ersten Ansatz, für das Storno bei der Abwahl von Zeile 2 */
  pruefschritt4Ids?: string[];
  ausstehend: Schritt[];
  rechnung?: NeuansatzErgebnis;
  /** Wechsel ohne Dünger, ab Zeile 4 eingefroren (Entscheid 0064); fehlt in Ständen von vorher */
  ohneDuenger?: boolean;
  frischwasser?: AblaufMessung;
  messungen: { kontrolle?: AblaufMessung; end?: AblaufMessung };
}

/** Pause, ab der die App vor der nächsten Zugabe nachfragt (R4.6, strikt grösser) */
export const PAUSE_MS = 2 * 60 * 1000;
/** Wake Lock bis Timerende plus 2 min (U7, E-F4-6) */
export const WACH_NACH_MS = 2 * 60 * 1000;

const ablaufId = (platzId: string) => `abhakliste:${platzId}`;

function zeilenStand(d: ZeileDef): ZeilenStand {
  return {
    nr: d.nr,
    schritt: d.schritt,
    ...(d.sollMl === undefined ? {} : { sollMl: d.sollMl }),
    aufzuege: d.aufzuege,
    ...(d.zugabe === undefined ? {} : { zugabe: d.zugabe }),
    ...(d.teilschritte === undefined ? {} : { teilschritte: d.teilschritte }),
    aufzuegeErledigt: 0,
    begonnen: false,
  };
}

export function standNeu(
  e: { platzId: string; code: string; ansatzId: string; defs: readonly ZeileDef[] },
  jetzt: Date,
): AblaufStand {
  return {
    version: 1,
    id: ablaufId(e.platzId),
    art: 'abhakliste',
    platzId: e.platzId,
    code: e.code,
    ansatzId: e.ansatzId,
    zeilen: e.defs.map(zeilenStand),
    letzteAktionAm: jetzt.toISOString(),
    kopfGeschrieben: false,
    ausstehend: [],
    messungen: {},
  };
}

/**
 * Soll, Aufzüge und Teilschritte offener, nicht begonnener Zeilen aus neuen Zeilen übernehmen (Restdosis nach 14).
 * ENTFALLENE_ZEILEN eines alten lokalen Stands fallen weg (Entscheide 0027, 0051, 0053, 0064), ebenso offene Zeilen
 * ohne Definition, auch begonnene: sie wären aktiv, aber unsichtbar. Erledigte Zeilen ohne Definition bleiben. Zeilen,
 * die dem Stand fehlen, kommen dazu (Keimung zwischen Zeile 2 und 4). Geschriebene und ausstehende Schritte bleiben.
 */
export function defsUebernehmen(stand: AblaufStand, defs: readonly ZeileDef[]): AblaufStand {
  const vorhanden = new Set(stand.zeilen.map((z) => z.nr));
  const zeilen = stand.zeilen.flatMap((z) => {
    if (ENTFALLENE_ZEILEN.includes(z.nr)) return [];
    if (z.erledigtAm !== undefined) return [z];
    const d = defs.find((x) => x.nr === z.nr);
    if (!d) return [];
    if (z.begonnen) return [z];
    return [
      {
        ...zeilenStand(d),
        ...(z.schrittClientId === undefined ? {} : { schrittClientId: z.schrittClientId }),
        ...(z.messungId === undefined ? {} : { messungId: z.messungId }),
      },
    ];
  });
  const neue = defs.filter((d) => !vorhanden.has(d.nr)).map(zeilenStand);
  return { ...stand, zeilen: [...zeilen, ...neue].sort((a, b) => a.nr - b.nr) };
}

/**
 * Läuft dieser Wechsel ohne Dünger (Entscheid 0064)? Ab Zeile 4 gilt der Merker im Stand. Ein Wechsel ohne Merker (vor
 * dem Update begonnen oder aus dem Bündel) läuft ohne Dünger, wenn der Kopf Dosis 0 trägt oder wenn nur Keimlinge
 * stehen und noch kein Dünger im Wasser ist.
 */
export function wechselOhneDuenger(e: {
  /** ohneDuengerAm() am Platz */
  lage: boolean;
  gemerkt?: boolean;
  /** dosis_verwendet_ml_l des Kopfs */
  kopfDosis?: number;
  /** gegebene Mengen der Zeilen 5, 7 und 9 */
  zugabenMl: readonly number[];
}): boolean {
  if (e.gemerkt !== undefined) return e.gemerkt;
  if (e.kopfDosis === 0) return true;
  return e.lage && !e.zugabenMl.some((ml) => ml > 0);
}

/** gegebene Mengen der Zeilen 5, 7 und 9 eines lokalen Stands, auch ein erster von mehreren Aufzügen */
export function zugabenMl(stand: AblaufStand): number[] {
  return stand.zeilen
    .filter((z) => z.zugabe !== undefined && (z.erledigtAm !== undefined || z.aufzuegeErledigt > 0))
    .map((z) => z.istMl ?? z.sollMl ?? 0);
}

/**
 * Wechsel mit Kopf, aber ohne Merker (vor dem Update begonnen): den Merker beim Öffnen setzen, damit eine Keimung
 * mitten im Wechsel keine Düngerzeilen mehr einfügt. Sonst unverändert.
 */
export function mitMerker(stand: AblaufStand, lage: boolean): AblaufStand {
  if (!stand.kopfGeschrieben || stand.ohneDuenger !== undefined) return stand;
  const dosis = stand.rechnung?.dosisVerwendet;
  return {
    ...stand,
    ohneDuenger: wechselOhneDuenger({
      lage,
      ...(dosis ? { kopfDosis: dosis.grow + dosis.micro_hard_water + dosis.bloom } : {}),
      zugabenMl: zugabenMl(stand),
    }),
  };
}

const zeileVon = (s: AblaufStand, nr: number) => s.zeilen.find((z) => z.nr === nr);

export function aktiveZeile(stand: AblaufStand): number | undefined {
  return stand.zeilen.find((z) => z.erledigtAm === undefined)?.nr;
}

/**
 * Nächste offene Zeile für die Anzeige ausserhalb der Abhakliste (Wechselblock, «Wechsel läuft» in Heute): dort wird
 * der lokale Stand ohne defsUebernehmen() gelesen, und ein alter Stand kann noch ENTFALLENE_ZEILEN enthalten. Sie
 * zählen nicht.
 */
export function aktiveZeileAnzeige(stand: AblaufStand): number | undefined {
  return stand.zeilen.find((z) => z.erledigtAm === undefined && !ENTFALLENE_ZEILEN.includes(z.nr))?.nr;
}

/** Stand ohne die ENTFALLENE_ZEILEN (alter lokaler Stand); sonst unverändert */
export function ohneEntfallene(stand: AblaufStand): AblaufStand {
  return stand.zeilen.some((z) => ENTFALLENE_ZEILEN.includes(z.nr))
    ? { ...stand, zeilen: stand.zeilen.filter((z) => !ENTFALLENE_ZEILEN.includes(z.nr)) }
    : stand;
}

function ersetze(stand: AblaufStand, z: ZeilenStand, jetzt: Date): AblaufStand {
  const zeilen = stand.zeilen.map((x) => (x.nr === z.nr ? z : x));
  const begonnenAm =
    stand.begonnenAm ?? (z.nr === 1 && z.erledigtAm !== undefined ? z.erledigtAm : undefined);
  return {
    ...stand,
    zeilen,
    letzteAktionAm: jetzt.toISOString(),
    ...(begonnenAm === undefined ? {} : { begonnenAm }),
  };
}

const istMesszeile = (nr: number) => MESSZEILEN[nr] !== undefined;

/** Die aktive Zeile ist abhakbar, eine Messzeile erst mit Messung */
export function abhakbar(stand: AblaufStand, nr: number, jetzt: Date): boolean {
  // ohne Wartezeit hängt nichts mehr an der Uhr (Entscheid 0064); «jetzt» bleibt Parameter wie in allen Übergängen
  void jetzt;
  if (aktiveZeile(stand) !== nr) return false;
  const z = zeileVon(stand, nr);
  if (!z) return false;
  if (istMesszeile(nr) && z.messungId === undefined) return false;
  return true;
}

export function abhaken(stand: AblaufStand, nr: number, jetzt: Date): AblaufStand {
  if (!abhakbar(stand, nr, jetzt)) return stand;
  const z = zeileVon(stand, nr) as ZeilenStand;
  const ist = z.istMl ?? z.sollMl;
  return ersetze(
    stand,
    {
      ...z,
      erledigtAm: jetzt.toISOString(),
      ...(ist === undefined ? {} : { istMl: ist }),
      aufzuegeErledigt: z.aufzuege,
    },
    jetzt,
  );
}

/** Ein Tipp auf einen Aufzug oder einen Teilschritt der Restdosis; der letzte hakt die Zeile ab (R4.11, A10) */
export function aufzugAbhaken(stand: AblaufStand, nr: number, jetzt: Date): AblaufStand {
  if (!abhakbar(stand, nr, jetzt)) return stand;
  const z = zeileVon(stand, nr) as ZeilenStand;
  const zahl = z.aufzuegeErledigt + 1;
  if (zahl >= z.aufzuege)
    return abhaken(
      { ...stand, zeilen: stand.zeilen.map((x) => (x.nr === nr ? { ...z, begonnen: true } : x)) },
      nr,
      jetzt,
    );
  return ersetze(stand, { ...z, aufzuegeErledigt: zahl, begonnen: true }, jetzt);
}

export function mengeAendern(stand: AblaufStand, nr: number, istMl: number, jetzt: Date): AblaufStand {
  if (aktiveZeile(stand) !== nr || !Number.isInteger(istMl) || istMl < 0) return stand;
  const z = zeileVon(stand, nr) as ZeilenStand;
  return ersetze(stand, { ...z, istMl, begonnen: true }, jetzt);
}

/** Zeile 12 ohne die eingetragene Menge */
function ohneMenge(z: ZeilenStand): ZeilenStand {
  const leer = { ...z };
  delete leer.istMl;
  delete leer.istMg;
  return leer;
}

/** Form des pH-Minus in der aktiven Zeile 12; eine Menge der alten Form entfällt */
export function phFormWaehlen(stand: AblaufStand, form: PhForm, jetzt: Date): AblaufStand {
  const z = zeileVon(stand, 12);
  if (aktiveZeile(stand) !== 12 || !z) return stand;
  return ersetze(stand, { ...ohneMenge(z), phForm: form }, jetzt);
}

/** Menge pH-Minus der aktiven Zeile 12 in der Einheit ihrer Form */
export function phMengeAendern(stand: AblaufStand, menge: PhMenge, jetzt: Date): AblaufStand {
  const z = zeileVon(stand, 12);
  const wert = menge.form === 'pulver' ? menge.mg : menge.zehntelMl;
  if (aktiveZeile(stand) !== 12 || !z || !Number.isInteger(wert) || wert < 0) return stand;
  return ersetze(
    stand,
    {
      ...ohneMenge(z),
      phForm: menge.form,
      ...(menge.form === 'pulver' ? { istMg: wert } : { istMl: wert }),
      begonnen: true,
    },
    jetzt,
  );
}

export function messungZuordnen(stand: AblaufStand, nr: number, messung: AblaufMessung): AblaufStand {
  if (aktiveZeile(stand) !== nr || !istMesszeile(nr)) return stand;
  const z = zeileVon(stand, nr) as ZeilenStand;
  const messungen =
    nr === 14
      ? { ...stand.messungen, kontrolle: messung }
      : nr === 17
        ? { ...stand.messungen, end: messung }
        : stand.messungen;
  return {
    ...stand,
    zeilen: stand.zeilen.map((x) => (x.nr === nr ? { ...z, messungId: messung.id, begonnen: true } : x)),
    messungen,
    ...(nr === 3 ? { frischwasser: messung } : {}),
  };
}

/** Abwählbar ist nur die zuletzt erledigte Zeile, solange die nächste nicht begonnen ist (R4.6, A8) */
export function abwaehlbar(stand: AblaufStand, nr: number): boolean {
  const erledigt = stand.zeilen.filter((z) => z.erledigtAm !== undefined);
  const letzte = erledigt[erledigt.length - 1];
  if (letzte?.nr !== nr) return false;
  // die nächste Zeile der Liste, nicht nr + 1: seit Entscheid 0027 hat die Liste Lücken (6 und 8)
  const naechste = stand.zeilen[stand.zeilen.findIndex((z) => z.nr === nr) + 1];
  return !naechste?.begonnen;
}

export function abwaehlen(stand: AblaufStand, nr: number, jetzt: Date): AblaufStand {
  if (!abwaehlbar(stand, nr)) return stand;
  const z = zeileVon(stand, nr) as ZeilenStand;
  const zuruck: ZeilenStand = { ...z, aufzuegeErledigt: 0, begonnen: z.messungId !== undefined };
  delete zuruck.erledigtAm;
  delete zuruck.istMl;
  delete zuruck.istMg;
  delete zuruck.schrittClientId;
  delete zuruck.positionClientIds;
  const s = ersetze(stand, zuruck, jetzt);
  if (nr === 1) delete s.begonnenAm;
  return s;
}

/** pH vor EC in der Kontroll- und Endmessung (Herstellerregel Konzept 5.6) */
export function feldFrei(
  nr: number,
  eingabe: { ph?: number; ec?: number; temperatur?: number },
  feld: Messfeld,
): boolean {
  if (feld !== 'ec' || (nr !== 14 && nr !== 17)) return true;
  return eingabe.ph !== undefined;
}

interface Zugabe {
  name: string;
  ml?: number;
  am: string;
}

/** zuletzt bestätigte Zugabe und nächste Zugabe für die Rückfrage */
function zugabenUmAktiv(stand: AblaufStand): { letzte?: Zugabe; naechste?: string } | undefined {
  const aktiv = aktiveZeile(stand);
  if (aktiv === undefined) return undefined;
  const z = zeileVon(stand, aktiv) as ZeilenStand;
  if (aktiv === 15) {
    const teile = z.teilschritte ?? [];
    if (z.aufzuegeErledigt === 0 || z.aufzuegeErledigt >= teile.length) return undefined;
    const fertig = teile[z.aufzuegeErledigt - 1] as Teilschritt;
    const naechste = teile[z.aufzuegeErledigt] as Teilschritt;
    return {
      letzte: { name: fertig.name, ml: fertig.sollMl, am: stand.letzteAktionAm },
      naechste: naechste.name,
    };
  }
  if (aktiv < 6 || aktiv > 9) return undefined;
  const davor = stand.zeilen.filter(
    (x) => x.nr < aktiv && x.zugabe !== undefined && x.erledigtAm !== undefined,
  );
  const letzte = davor[davor.length - 1];
  const naechste = stand.zeilen.find((x) => x.nr >= aktiv && x.zugabe !== undefined);
  if (!letzte?.erledigtAm || !naechste?.zugabe) return undefined;
  return {
    letzte: {
      name: letzte.zugabe ?? '',
      ...(letzte.istMl === undefined ? {} : { ml: letzte.istMl }),
      am: letzte.erledigtAm,
    },
    naechste: naechste.zugabe,
  };
}

/** Rückfrage nach mehr als 2 min Pause vor der nächsten Zugabe (R4.6, A6) */
export function rueckfrage(
  stand: AblaufStand,
  _defs: readonly ZeileDef[],
  jetzt: Date,
  zeitzone: Zeitzone,
): { text: string } | undefined {
  if (jetzt.getTime() - Date.parse(stand.letzteAktionAm) <= PAUSE_MS) return undefined;
  const u = zugabenUmAktiv(stand);
  if (!u?.letzte || !u.naechste) return undefined;
  const menge = u.letzte.ml === undefined ? '' : ` ${(u.letzte.ml / 10).toFixed(1)} ml`;
  return {
    text: `Zuletzt bestätigt: ${u.letzte.name}${menge} um ${uhrzeit(new Date(u.letzte.am), zeitzone)}. ${u.naechste} schon im Wasser?`,
  };
}

/** «Ja, war schon drin» hakt bis und mit der nächsten Zugabe ab (Soll als Ist), «Nein» schliesst die Frage */
export function rueckfrageBeantworten(stand: AblaufStand, antwort: 'ja' | 'nein', jetzt: Date): AblaufStand {
  if (antwort === 'nein') return { ...stand, letzteAktionAm: jetzt.toISOString() };
  const aktiv = aktiveZeile(stand);
  if (aktiv === 15) return aufzugAbhaken(stand, 15, jetzt);
  const ziel = stand.zeilen.find((x) => aktiv !== undefined && x.nr >= aktiv && x.zugabe !== undefined);
  if (aktiv === undefined || !ziel || aktiv < 6 || aktiv > 9)
    return { ...stand, letzteAktionAm: jetzt.toISOString() };
  let s = stand;
  for (let nr = aktiv; nr <= ziel.nr; nr += 1) s = abhaken(s, nr, jetzt);
  return s;
}

/** Abbruch: die nächste offene Zeilennummer (Plan 29 Migration 1) */
export function abbruchNr(stand: AblaufStand): number | undefined {
  return aktiveZeile(stand);
}

// --- Zustand wie ansatz_zustand_nachrechnen() ohne timer_ende (8.1 Regel 2, Risiko 11; Entscheid 0064) ---

export interface SchrittZeile {
  nr: number;
  schritt: string;
  erledigt_am: string | null;
  storniert_am?: string | null;
  erfasst_am?: string | null;
}
export interface MessungZeile {
  id: string;
  messart: string;
  gilt_ab: string;
  storniert_am?: string | null;
}
export interface Zustand {
  status: 'laufend' | 'abgeschlossen' | 'abgebrochen';
  abgeschlossenAm?: string;
  kontrollmessungId?: string;
  endmessungId?: string;
}

const gueltig = <T extends { storniert_am?: string | null }>(x: T) => !x.storniert_am;
const zeitpunkt = (s: SchrittZeile) => s.erledigt_am ?? s.erfasst_am ?? undefined;
const iso = (t: string) => new Date(t).toISOString();

function juengste(messungen: readonly MessungZeile[], messart: string): string | undefined {
  const passend = messungen.filter((m) => gueltig(m) && m.messart === messart);
  passend.sort((a, b) => Date.parse(b.gilt_ab) - Date.parse(a.gilt_ab));
  return passend[0]?.id;
}

export function zustandAusSchritten(
  schritte: readonly SchrittZeile[],
  messungen: readonly MessungZeile[],
): Zustand {
  const g = schritte.filter(gueltig);
  const abbruch = g.find((s) => s.schritt === 'abbruch');
  const ende = g.find((s) => s.schritt === 'endmessung');
  const abschluss = abbruch ?? ende;
  const am = abschluss ? zeitpunkt(abschluss) : undefined;
  const kontrolle = juengste(messungen, 'kontrolle_ansatz');
  const endm = juengste(messungen, 'end_ansatz');
  return {
    status: abbruch ? 'abgebrochen' : ende ? 'abgeschlossen' : 'laufend',
    ...(am ? { abgeschlossenAm: iso(am) } : {}),
    ...(kontrolle ? { kontrollmessungId: kontrolle } : {}),
    ...(endm ? { endmessungId: endm } : {}),
  };
}

/** Stand aus Kopf und Schritten des Bündels (Gerätewechsel, A13): erledigte Zeilen mit ihrer client_id */
export function standAusSchritten(
  e: {
    platzId: string;
    code: string;
    ansatzId: string;
    defs: readonly ZeileDef[];
    schritte: readonly (SchrittZeile & {
      client_id?: string;
      ist_ml?: number | string | null;
      ph_minus_mg?: number | string | null;
    })[];
    begonnenAm: string;
    volumen: number;
  },
  jetzt: Date,
): AblaufStand {
  const s = standNeu(e, jetzt);
  const gueltige = e.schritte.filter((x) => !x.storniert_am && x.schritt !== 'abbruch');
  const zeilen = s.zeilen.map((z) => {
    const x = gueltige.find((g) => g.nr === z.nr);
    if (!x?.erledigt_am) return z;
    const ist = x.ist_ml === null || x.ist_ml === undefined ? z.sollMl : Math.round(Number(x.ist_ml) * 10);
    return {
      ...z,
      erledigtAm: new Date(x.erledigt_am).toISOString(),
      ...(ist === undefined ? {} : { istMl: ist }),
      ...(x.ph_minus_mg === null || x.ph_minus_mg === undefined
        ? {}
        : { phForm: 'pulver' as const, istMg: Number(x.ph_minus_mg) }),
      aufzuegeErledigt: z.aufzuege,
      ...(x.client_id ? { schrittClientId: x.client_id } : {}),
      ...(MESSZEILEN[z.nr] ? { messungId: `buendel:${String(z.nr)}` } : {}),
    };
  });
  const letzte = zeilen
    .map((z) => z.erledigtAm)
    .filter((t): t is string => t !== undefined)
    .sort()
    .at(-1);
  return {
    ...s,
    zeilen,
    begonnenAm: new Date(e.begonnenAm).toISOString(),
    kopfGeschrieben: true,
    volumen: e.volumen,
    letzteAktionAm: letzte ?? jetzt.toISOString(),
  };
}
