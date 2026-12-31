// pH-Ziel der Ersteinstellung, pH-Korrektur im Betrieb und Ansäuern des Nachfüllwassers (Konzept R4.14, R4.13, R4.11;
// UC9 Ablauf 6; Plan 29 A1 bis A3, Plan 370). Rein. pH in Hundertsteln, Volumen in Hundertsteln l, pH-Minus flüssig in
// Zehnteln ml, als Pulver in ganzen mg; die Wirkung w ist ml bzw. mg je l je 0.1 pH, der Säurebedarf s ml bzw. mg je l.
// Gerechnet wird exakt mit Brüchen, gerundet genau einmal am Ende (G3).
import type { Hinweis } from './bewertung/hinweise.ts';
import type { Band, Hundertstel } from './bewertung/bewertung.ts';
import { phMengeText, type PhForm, type PhMenge } from './ph-minus.ts';
import { bruch, durch, mal, minus, runde, rundeMenge, vergleich, type Bruch } from './rechner-zahlen.ts';

export type PhArt = 'dwc' | 'konstantpegel' | 'kratky' | 'kratky_belueftet' | 'station';

/** Wartezeit bis zum Nachmessen nach einer pH-Korrektur (R4.14) */
export const NACHMESSEN_MIN = 15;
const STATION_PH = 600;
/** Startwerte ohne eigene Korrektur (R4.14, Entscheid 0051): 0.1 ml bzw. 10 mg je l je 0.1 pH */
const WIRKUNG_STANDARD: Readonly<Record<PhForm, Bruch>> = { fluessig: bruch(1, 10), pulver: bruch(10) };
/** Stufe der Pulvermenge in mg (Waage 0.01 g) */
const PULVER_STUFE = 10;
const MASSNAHME_SENKEN = 'pH schrittweise senken';

/** DWC und Konstantpegel Bandmitte, Kratky unterer Rand, Station 6.00 (R4.14) */
export function phZielErsteinstellung(e: { art: PhArt; phBand?: Band }): Hundertstel {
  if (e.art === 'station' || !e.phBand) return STATION_PH;
  if (e.art === 'kratky' || e.art === 'kratky_belueftet') return e.phBand.min;
  return runde(bruch(e.phBand.min + e.phBand.max, 2));
}

const zehntausendstel = (x: number) => bruch(Math.round(x * 10000), 10000);

/** Mittel der Form aus `v_ph_wirkung`; ohne Wert der Startwert der Form (R4.14) */
export function phWirkung(sicht: number | null | undefined, form: PhForm = 'fluessig'): Bruch {
  if (typeof sicht !== 'number' || !Number.isFinite(sicht) || sicht <= 0) return WIRKUNG_STANDARD[form];
  return zehntausendstel(sicht);
}

/**
 * «zuerst» höchstens die Hälfte (R4.14): auf die Stufe nach R4.11 abgerundet, unter 5 ml 0.1 ml, sonst 0.5 ml;
 * mindestens 0.1 ml (keine Komponente auf 0, R4.4). Prüferbefund 15.
 */
function hoechstensMenge(roh: Bruch): number {
  const stufe = vergleich(roh, 50) < 0 ? 1 : 5;
  const zehntel = stufe * Math.floor(roh.z / (roh.n * stufe));
  return Math.max(1, zehntel);
}

/** wie hoechstensMenge() für Pulver: abgerundet auf 10 mg, mindestens 10 mg */
function hoechstensPulver(roh: Bruch): number {
  return Math.max(PULVER_STUFE, PULVER_STUFE * Math.floor(roh.z / (roh.n * PULVER_STUFE)));
}

interface PhVorschlagBasis {
  art: 'vorschlag';
  erwartet: Hundertstel;
  text: string;
}
export type PhVorschlagMenge =
  | (PhVorschlagBasis & { form: 'fluessig'; vorschlagMl: Bruch; zuerstMl: number })
  | (PhVorschlagBasis & { form: 'pulver'; vorschlagMg: Bruch; zuerstMg: number });
export type PhVorschlag = { art: 'kein' } | PhVorschlagMenge;

/** zwei Nachkommastellen wie die Eingabe (Entscheid 0052) */
function phText(hundertstel: number): string {
  return (hundertstel / 100).toFixed(2);
}

interface KorrekturEingabe {
  volumen: number;
  phIst: Hundertstel;
  phZiel: Hundertstel;
  w: Bruch;
  menge?: number;
}

const vorschlagText = (zuerst: PhMenge, erwartet: Hundertstel) =>
  `zuerst ${phMengeText(zuerst)}, erwartet ${phText(erwartet)}, nach ${String(NACHMESSEN_MIN)} min nachmessen`;

/**
 * Vorschlag = w · V · (pHIst − pHZiel) / 0.1; zuerst höchstens die Hälfte, flüssig gerundet nach R4.11, Pulver auf
 * 10 mg (oder die geänderte `menge` in der Einheit der Form); erwartet = pHIst − zuerst / (w · V) · 0.1.
 */
export function phKorrekturVorschlag(e: KorrekturEingabe & { form: PhForm }): PhVorschlag;
export function phKorrekturVorschlag(
  e: KorrekturEingabe & { form?: 'fluessig' },
): Exclude<PhVorschlag, { form: 'pulver' }>;
export function phKorrekturVorschlag(e: KorrekturEingabe & { form?: PhForm }): PhVorschlag {
  if (e.phIst <= e.phZiel || e.volumen <= 0 || vergleich(e.w, 0) <= 0) return { art: 'kein' };
  const wV = mal(e.w, e.volumen);
  if (e.form === 'pulver') {
    // mg = w · (V/100 l) · ((Δ/100 pH) / 0.1) = w · V · Δ / 1000
    const vorschlagMg = durch(mal(wV, e.phIst - e.phZiel), 1000);
    const zuerstMg = e.menge ?? hoechstensPulver(durch(vorschlagMg, 2));
    // Hundertstel pH = zuerst / (w · V/100) · 0.1 · 100 = zuerst · 1000 / (w · V)
    const erwartet = runde(minus(e.phIst, durch(zuerstMg * 1000, wV)));
    return {
      art: 'vorschlag',
      form: 'pulver',
      vorschlagMg,
      zuerstMg,
      erwartet,
      text: vorschlagText({ form: 'pulver', mg: zuerstMg }, erwartet),
    };
  }
  // Zehntel ml = w · (V/100 l) · ((Δ/100 pH) / 0.1) · 10 = w · V · Δ / 100
  const vorschlagMl = durch(mal(wV, e.phIst - e.phZiel), 100);
  const zuerstMl = e.menge ?? hoechstensMenge(durch(vorschlagMl, 2));
  // Hundertstel pH = (zuerst/10 ml) / (w · V/100) · 0.1 · 100 = zuerst · 100 / (w · V)
  const erwartet = runde(minus(e.phIst, durch(zuerstMl * 100, wV)));
  return {
    art: 'vorschlag',
    form: 'fluessig',
    vorschlagMl,
    zuerstMl,
    erwartet,
    text: vorschlagText({ form: 'fluessig', zehntelMl: zuerstMl }, erwartet),
  };
}

/** Säurebedarf s aus `v_saeurebedarf`; ohne brauchbaren Wert undefined, 0 bleibt 0 (Erfahrung «ohne Säure», R4.13) */
export function saeurebedarf(sicht: number | null | undefined): Bruch | undefined {
  if (typeof sicht !== 'number' || !Number.isFinite(sicht) || sicht < 0) return undefined;
  return zehntausendstel(sicht);
}

export type SaeureVorschlag =
  | { art: 'keine_erfahrung'; text: string }
  | { art: 'nicht_ansaeuern'; text: string }
  | { art: 'vorschlag'; menge: PhMenge; text: string };

/** pH-Minus für `volumen` Wasser aus dem Säurebedarf der Form (R4.13): s · V, kaufmännisch gerundet, nie auf 0 */
export function saeureVorschlag(e: { form: PhForm; s: Bruch | undefined; volumen: number }): SaeureVorschlag {
  if (e.s === undefined)
    return {
      art: 'keine_erfahrung',
      text: `Noch keine Erfahrung mit ${e.form === 'pulver' ? 'Pulver' : 'flüssigem pH-Minus'}`,
    };
  if (e.s.z === 0) return { art: 'nicht_ansaeuern', text: 'Nachfüllwasser nicht ansäuern' };
  const sV = mal(e.s, e.volumen);
  // mg = s · V/100; Zehntel ml = s · V/100 · 10
  const menge: PhMenge =
    e.form === 'pulver'
      ? { form: 'pulver', mg: PULVER_STUFE * Math.max(1, runde(durch(sV, 100 * PULVER_STUFE))) }
      : { form: 'fluessig', zehntelMl: rundeMenge(durch(sV, 10)) };
  return { art: 'vorschlag', menge, text: `Vorschlag ${phMengeText(menge)}` };
}

/** Vorschlag nur, wenn die Ergebniszone die Massnahme «pH schrittweise senken» trägt (A2) */
export function phKorrekturAngebot(hinweise: readonly Hinweis[]): boolean {
  return hinweise.some((h) => h.massnahme.startsWith(MASSNAHME_SENKEN));
}
