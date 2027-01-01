// Nachfüllen im Rundgang (Plan 30; R4.9 DWC, Konstantpegel, Station; R4.10 Kratky belüftet; A13): Eingaben für
// nachfuellen() bzw. kratkyNachfuellen() aus rechnungEingaben() und der eben gespeicherten Rundgang-Messung, dazu der
// Vorgang «Nachgefüllt». Einheiten wie rechner.ts: EC in Hundertsteln, Volumen in Hundertsteln l, Mengen in Zehnteln
// ml. Rein; jetzt und Zeitzone als Parameter.
import { gefaessAm, gefaessmodell, zeilen } from '../anlage/teile.ts';
import type { Teile } from '../teile.ts';
import { rechnungEingaben } from '../abhakliste/rechnung.ts';
import { phMinusPosition } from '../abhakliste/vorgaenge.ts';
import type { AnsatzZeile } from '../bewertung/verlauf.ts';
import { bewertungsband } from '../bewertung/sollband.ts';
import type { Schritt, Vorgang } from '../datenpfad/erfassung.ts';
import type { Aufgabe } from '../aufgaben.ts';
import { KOMPONENTEN } from '../einstellungen/einstellungen.ts';
import {
  dosisSumme,
  gerundet,
  HERSTELLERDOSIS,
  hinweis,
  mengenRoh,
  messmittelJe,
  neuansatz,
  type Dosis,
} from '../rechner.ts';
import type { PhForm, PhMenge } from '../ph-minus.ts';
import { saeurebedarf, saeureVorschlag, type SaeureVorschlag } from '../rechner-ph.ts';
import { bruch } from '../rechner-zahlen.ts';
import {
  ausgangEc,
  ecNachNachfuellen,
  kratkyNachfuellen,
  messungFuerRechner,
  nachfuellen,
  type Ausgang,
  type Fuellstand,
  type MessungEc,
  type NachfuellErgebnis,
  type NachfuellKopf,
} from '../rechner-nachfuellen.ts';
import { ZEITZONE, type Zeitzone } from '../zeit.ts';

export interface MessungZeile {
  id: string;
  platz_id: string | null;
  gilt_ab: string;
  ansatz_id?: string | null;
  ec?: number | string | null;
  fuellstand?: string | null;
}

type Zahlwert = number | string | null;
const zahlOderLeer = (x: Zahlwert | undefined) =>
  x === null || x === undefined || x === '' ? undefined : Number(x);
const hundertstel = (x: number | string | null | undefined) =>
  x === null || x === undefined || x === '' ? undefined : Math.round(Number(x) * 100);

/** Wahl «Wie viele Kannen?»: [1 … ⌈Betriebsvolumen / Kanne⌉], mindestens 1 (A13) */
export function kannenWahl(betriebsvolumenL: number, kannengroesseL: number): number[] {
  const n = Math.max(1, Math.ceil(Math.round(betriebsvolumenL * 100) / Math.round(kannengroesseL * 100)));
  return Array.from({ length: n }, (_, i) => i + 1);
}

/** Dosis und D_Ansatz der laufenden Belegung aus der Rechnung des Ansatzes (A) */
function dosisVon(teile: Teile, platzId: string, jetzt: Date, zeitzone: Zeitzone) {
  const r = rechnungEingaben(teile, platzId, jetzt, zeitzone);
  const ergebnis = neuansatz(r.eingabe);
  const dosis: Dosis = ergebnis.art === 'ergebnis' ? ergebnis.dosisHersteller : HERSTELLERDOSIS.wachstum;
  const dAnsatz = dosisSumme(ergebnis.art === 'ergebnis' ? ergebnis.dosisVerwendet : dosis);
  return { r, dosis, dAnsatz };
}

/** Nachfüllen DWC, Konstantpegel, Station mit `liter` Nachfüllwasser; EC1 aus der Messung desselben Tages (R4.9) */
export function nachfuellSchritt(
  teile: Teile,
  platzId: string,
  messung: MessungZeile,
  liter: number,
  jetzt: Date,
  zeitzone: Zeitzone,
): NachfuellErgebnis | { art: 'neue_messung_noetig' } {
  const ansaetze = zeilen<AnsatzZeile>(teile, 'naehrloesungsansatz');
  const m = messungFuerRechner(
    { platzId, messungen: [{ ...messung, ansatz_id: messung.ansatz_id ?? null }], ansaetze },
    jetzt,
    zeitzone,
  );
  const ec1 = hundertstel(messung.ec);
  if (m.art !== 'messung' || ec1 === undefined) return { art: 'neue_messung_noetig' };
  return rechnenAb(teile, platzId, ec1, liter, jetzt, zeitzone);
}

/** R4.9 ab der EC im Gefäss, gemessen oder geschätzt; Rundgang und Blatt am Gefäss rechnen gleich */
function rechnenAb(
  teile: Teile,
  platzId: string,
  ec1: number,
  liter: number,
  jetzt: Date,
  zeitzone: Zeitzone,
  spritzen?: readonly number[],
): NachfuellErgebnis {
  const { r, dosis, dAnsatz } = dosisVon(teile, platzId, jetzt, zeitzone);
  // nur Keimlinge im Gefäss je Loch: bis zur Keimung nur Wasser, auch unter dem Zielbereich (Entscheid 0064)
  if (r.ohneDuenger && liter > 0) {
    const leer = { grow: 0, micro_hard_water: 0, bloom: 0 };
    return {
      dMlL: 0,
      mengen: leer,
      messmittel: messmittelJe(leer, spritzen),
      nurWasser: true,
      kontrolleFolgetag: false,
      hinweise: [hinweis('nur_wasser')],
    };
  }
  const band = r.eingabe.zielbereich ?? bewertungsband(teile, platzId, jetzt)?.ec;
  return nachfuellen({
    volumen: r.volumen,
    nachgefuellt: Math.round(liter * 100),
    ec1,
    ecWasser: r.eingabe.ecWasser,
    zielbereich: band ? { min: band.min, max: band.max } : { min: ec1, max: ec1 },
    k: r.eingabe.k,
    dosis,
    dAnsatz,
    istStation: r.eingabe.istStation,
    ueberHerstellerdosisBestaetigt: false,
    ...(spritzen ? { spritzen } : {}),
  });
}

/** Erwartete EC nach dem Nachfüllen und die EC des Wassers, für den Kopf des Ansatzes (Plan 369) */
export function nachfuellErwartung(
  teile: Teile,
  platzId: string,
  ec1: number,
  liter: number,
  ergebnis: NachfuellErgebnis | undefined,
  jetzt: Date,
  zeitzone: Zeitzone,
): { ecErwartet: number; ecWasser: number } {
  const { eingabe, volumen } = rechnungEingaben(teile, platzId, jetzt, zeitzone);
  return {
    ecErwartet: ecNachNachfuellen({
      volumen,
      nachgefuellt: Math.round(liter * 100),
      ec1,
      ecWasser: eingabe.ecWasser,
      k: eingabe.k,
      mengen: ergebnis?.mengen ?? { grow: 0, micro_hard_water: 0, bloom: 0 },
    }),
    ecWasser: eingabe.ecWasser,
  };
}

export interface NachfuellBlatt {
  ausgang: Ausgang;
  /** pH und Temperatur der Messung, von der die Rechnung ausgeht */
  letzte?: { ph?: number; temperatur?: number };
  /** Betriebsvolumen in l, mehr passt nicht hinein */
  maxLiter: number;
  /** EC des Grundwassers in Hundertsteln */
  ecWasser: number;
  /** fehlt ohne brauchbare EC oder ohne Liter */
  ergebnis?: NachfuellErgebnis;
  ecErwartet?: number;
}

/**
 * Nachfüllen jederzeit am Gefäss (Entscheid 0051 Punkte 1 und 2): Mengen für `liter` Wasser aus der jüngsten Messung
 * oder der zuletzt gerechneten EC, auch wenn sie nicht von heute ist.
 */
export function nachfuellBlatt(
  teile: Teile,
  platzId: string,
  liter: number,
  jetzt: Date,
  zeitzone: Zeitzone,
): NachfuellBlatt {
  const messungen = zeilen<MessungEc & { ph?: Zahlwert; temperatur?: Zahlwert }>(teile, 'messung');
  const ausgang = ausgangEc(
    {
      platzId,
      messungen,
      ansaetze: zeilen<NachfuellKopf>(teile, 'naehrloesungsansatz'),
    },
    jetzt,
    zeitzone,
  );
  const { eingabe, volumen } = rechnungEingaben(teile, platzId, jetzt, zeitzone);
  const messungId = 'messungId' in ausgang ? ausgang.messungId : undefined;
  const m = messungId === undefined ? undefined : messungen.find((x) => x.id === messungId);
  const ph = zahlOderLeer(m?.ph);
  const temperatur = zahlOderLeer(m?.temperatur);
  const blatt = {
    ausgang,
    ...(m
      ? {
          letzte: {
            ...(ph !== undefined ? { ph } : {}),
            ...(temperatur !== undefined ? { temperatur } : {}),
          },
        }
      : {}),
    maxLiter: volumen / 100,
    ecWasser: eingabe.ecWasser,
  };
  if (ausgang.art === 'keine' || !(liter > 0)) return blatt;
  const mittel = zeilen<{ messmittel_ml?: unknown }>(teile, 'einstellung')[0]?.messmittel_ml;
  const spritzen = Array.isArray(mittel) && mittel.length > 0 ? mittel.map(Number) : undefined;
  const ergebnis = rechnenAb(teile, platzId, ausgang.ec, liter, jetzt, zeitzone, spritzen);
  const { ecErwartet } = nachfuellErwartung(teile, platzId, ausgang.ec, liter, ergebnis, jetzt, zeitzone);
  return { ...blatt, ergebnis, ecErwartet };
}

/**
 * pH-Minus für `liter` Nachfüllwasser aus dem Säurebedarf der Anlage in der gewählten Form (R4.13, R4.9). Ohne Wert
 * dieser Form kein Vorschlag, auch wenn die andere Form einen hat.
 */
export function nachfuellSaeure(teile: Teile, platzId: string, form: PhForm, liter: number): SaeureVorschlag {
  const anlageId = zeilen<{ id: string; anlage_id: string }>(teile, 'platz').find(
    (p) => p.id === platzId,
  )?.anlage_id;
  const z = zeilen<{ anlage_id: string; ml_je_l?: Zahlwert; mg_je_l?: Zahlwert }>(
    teile,
    'v_saeurebedarf',
  ).find((x) => x.anlage_id === anlageId);
  const s = saeurebedarf(zahlOderLeer(form === 'pulver' ? z?.mg_je_l : z?.ml_je_l));
  return saeureVorschlag({ form, s, volumen: Math.round(liter * 100) });
}

/** Kratky belüftet unter ⅓ (R4.10): «nur Wasser» oder halbe Konzentration, höchstens 2.5 cm */
export function kratkySchritt(
  teile: Teile,
  platzId: string,
  messung: MessungZeile,
  zeitzone: Zeitzone = ZEITZONE,
): ReturnType<typeof kratkyNachfuellen> {
  const g = gefaessAm(teile, platzId);
  const modell = g ? gefaessmodell(teile, g.gefaessmodell_id) : undefined;
  const band = bewertungsband(teile, platzId, new Date(messung.gilt_ab))?.ec;
  const fuellstand: Fuellstand = messung.fuellstand === 'unter_drittel' ? 'unter_drittel' : 'ueber_drittel';
  const { r, dAnsatz } = dosisVon(teile, platzId, new Date(messung.gilt_ab), zeitzone);
  const k = kratkyNachfuellen({
    fuellstand,
    ecIst: hundertstel(messung.ec) ?? 0,
    zielbereich: band ? { min: band.min, max: band.max } : { min: 0, max: Number.MAX_SAFE_INTEGER },
    dAnsatz,
    innenLMm: Number(modell?.innen_l_mm ?? 0),
    innenBMm: Number(modell?.innen_b_mm ?? 0),
  });
  return r.ohneDuenger && k.art === 'halbe_konzentration'
    ? { art: 'nur_wasser', hoechstensLiter: k.hoechstensLiter }
    : k;
}

/**
 * Kratky mit halber Konzentration (R4.10): Mengen für `liter` Nachfüllwasser aus d = D_Ansatz / 2 und der Dosis der
 * Belegung, damit die Positionen den gegebenen Dünger tragen (Prüfer Runde 1 Befund 3); «nur Wasser» ohne Mengen.
 */
export function kratkyErgebnis(
  teile: Teile,
  platzId: string,
  messung: MessungZeile,
  liter: number,
  zeitzone: Zeitzone = ZEITZONE,
): NachfuellErgebnis | undefined {
  const k = kratkySchritt(teile, platzId, messung, zeitzone);
  if (k.art !== 'halbe_konzentration' || !(liter > 0)) return undefined;
  const { dosis } = dosisVon(teile, platzId, new Date(messung.gilt_ab), zeitzone);
  const mengen = gerundet(mengenRoh(bruch(k.dMlL), dosis, Math.round(liter * 100)));
  return {
    dMlL: k.dMlL,
    mengen,
    messmittel: messmittelJe(mengen),
    nurWasser: false,
    kontrolleFolgetag: false,
    hinweise: [],
  };
}

/**
 * «Nachgefüllt»: Ansatz `nachfuellen` mit nachgefuellt_l, volumen_l, war_faellig_am und aufgabe_schluessel, danach je
 * Komponente mit Menge eine Position (bezugsvolumen_l = nachgefüllte Liter). «Nur Wasser» ohne Dünger. pH-Minus folgt
 * als letzte Position, wenn eine Menge eingetragen ist (Plan 370).
 */
export function nachfuellVorgang(
  e: {
    platzId: string;
    liter: number;
    ergebnis?: NachfuellErgebnis;
    aufgabe?: Aufgabe;
    volumenL: number;
    /** Hundertstel, aus nachfuellErwartung() */
    ecErwartet?: number;
    ecWasser?: number;
    phMinus?: { ist: PhMenge; soll?: PhMenge };
  },
  ids: () => string,
  jetzt: Date,
): Vorgang {
  if (!(e.liter > 0)) return [];
  const id = ids();
  const beginn = jetzt.toISOString();
  const kopf: Schritt = {
    art: 'neu',
    tabelle: 'naehrloesungsansatz',
    felder: {
      id,
      client_id: id,
      platz_id: e.platzId,
      typ: 'nachfuellen',
      begonnen_am: beginn,
      gilt_ab: beginn,
      nachgefuellt_l: e.liter,
      volumen_l: e.volumenL,
      ...(e.ecErwartet !== undefined ? { ec_erwartet_final: e.ecErwartet / 100 } : {}),
      ...(e.ecWasser !== undefined ? { ec_wasser: e.ecWasser / 100 } : {}),
      ...(e.aufgabe ? { war_faellig_am: e.aufgabe.faelligAm, aufgabe_schluessel: e.aufgabe.schluessel } : {}),
    },
  };
  const positionen: Schritt[] =
    !e.ergebnis || e.ergebnis.nurWasser
      ? []
      : KOMPONENTEN.filter((c) => (e.ergebnis?.mengen[c] ?? 0) > 0).map((c) => {
          const pos = ids();
          const ml = (e.ergebnis?.mengen[c] ?? 0) / 10;
          return {
            art: 'neu',
            tabelle: 'ansatz_position',
            felder: {
              id: pos,
              client_id: pos,
              ansatz_id: id,
              produkt_id: c,
              soll_ml: ml,
              ist_ml: ml,
              bezugsvolumen_l: e.liter,
            },
          };
        });
  const ph = e.phMinus;
  if (ph && (ph.ist.form === 'pulver' ? ph.ist.mg : ph.ist.zehntelMl) > 0)
    positionen.push(phMinusPosition({ ansatzId: id, ids, ...ph, bezugsvolumenL: e.liter }).schritt);
  return [kopf, ...positionen];
}

/**
 * Nachfüllen Kratky ausserhalb des Rundgangs (Plan 225 Entscheid 4, R4.10): die fällige Aufgabe des Platzes und ihre
 * Auslöser-Messung, die letzte gültige Messung des Platzes mit Füllstand «unter ⅓»; ohne fällige Aufgabe undefined.
 */
export function kratkyNachfuellAufgabe(
  teile: Teile,
  faellig: readonly Aufgabe[],
  platzId: string,
): { aufgabe: Aufgabe; messung: MessungZeile } | undefined {
  const aufgabe = faellig.find((a) => a.typ === 'nachfuellen_kratky' && a.ort?.platzId === platzId);
  if (!aufgabe) return undefined;
  const messung = zeilen<MessungZeile & { storniert_am?: string | null }>(teile, 'messung')
    .filter(
      (m) => m.platz_id === platzId && (m.storniert_am ?? null) === null && m.fuellstand === 'unter_drittel',
    )
    .sort((a, b) => Date.parse(a.gilt_ab) - Date.parse(b.gilt_ab))
    .at(-1);
  return messung ? { aufgabe, messung } : undefined;
}
