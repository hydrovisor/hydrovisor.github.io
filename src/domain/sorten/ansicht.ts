// Liste «Saatgut» und Sortenansicht (Issue #353, Plan 353, Entscheid 0045): Zusatzzeile der Liste, Steckbrief,
// Phasentabelle mit Evidenzklasse je Wert, Herkunft je Phase nach Quelle und die Quellenliste. Rein (G1), ohne Zeit;
// gelesen werden nur v_sollwert und quelle aus dem Bündel, die Saatmengen kommen als Parameter (R1.3: Herkunft mit
// Evidenzklasse).
import { PHASE_BUCHSTABE } from '../phasen/kalender.ts';
import { PHASEN, PHASE_NAME, type Phase } from '../phasen/profil.ts';
import type { Teile } from '../teile.ts';
import { istBelegt } from '../wissen/luecken.ts';

type Zeile = Record<string, unknown>;
const zeilen = (t: Teile, n: string): Zeile[] => (t[n] ?? []) as Zeile[];
const text = (x: unknown): string => (typeof x === 'string' ? x : '');
const zahl = (x: unknown): number | undefined =>
  x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? undefined : Number(x);

export interface Spanne {
  min?: number;
  typ?: number;
  max?: number;
}

/** Wort, Kurzerklärung (Steckbrief) und Erklärung (Säen) je Keimart; eine Quelle für Saatgut und Säen */
export const KEIMART_TEXT: Readonly<Record<string, { wort: string; kurz: string; erklaerung: string }>> = {
  licht: {
    wort: 'Lichtkeimer',
    kurz: 'braucht Licht',
    erklaerung: 'braucht Licht zum Keimen, kommt in die Box für Lichtkeimer',
  },
  dunkel: {
    wort: 'Dunkelkeimer',
    kurz: 'keimt ohne Licht',
    erklaerung: 'keimt ohne Licht, kommt in die Box für Dunkelkeimer',
  },
  indifferent: {
    wort: 'Keimart beliebig',
    kurz: 'keimt mit und ohne Licht',
    erklaerung: 'keimt mit und ohne Licht',
  },
};

function spanne(z: Zeile | undefined): Spanne {
  const s: Spanne = {};
  const min = zahl(z?.['wert_min']);
  const typ = zahl(z?.['wert_typ']);
  const max = zahl(z?.['wert_max']);
  if (min !== undefined) s.min = min;
  if (typ !== undefined) s.typ = typ;
  if (max !== undefined) s.max = max;
  return s;
}

/** «5–14», bei einem Wert «7»; ohne Wert undefined */
function spanneText(s: Spanne): string | undefined {
  if (s.min !== undefined && s.max !== undefined)
    return s.min === s.max ? String(s.min) : `${String(s.min)}–${String(s.max)}`;
  const einer = s.typ ?? s.min ?? s.max;
  return einer === undefined ? undefined : String(einer);
}

const sollwerte = (t: Teile, sorteId: string) =>
  zeilen(t, 'v_sollwert').filter((s) => s['sorte_id'] === sorteId);

export interface Keimwerte {
  keimart?: string;
  keimdauer: Spanne;
  keimtemp: Spanne;
}

/** Keimart, Keimdauer und Keimtemperatur der Sorte aus v_sollwert, Phase Keimung */
export function keimwerte(t: Teile, sorteId: string): Keimwerte {
  const keim = sollwerte(t, sorteId).filter((s) => s['phase'] === 'keimung');
  const wert = (g: string) => keim.find((s) => s['groesse'] === g);
  const keimart = text(wert('keimart')?.['text_wert']);
  return {
    ...(keimart ? { keimart } : {}),
    keimdauer: spanne(wert('dauer')),
    keimtemp: spanne(wert('keimtemp')),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Zusatzzeile der Liste (SV-AK3)

export type Zusatzzeile = { art: 'wissen'; text: string } | { art: 'status'; woerter: string[] };

function keimdauerText(s: Spanne): string | undefined {
  const w = spanneText(s);
  if (w === undefined) return undefined;
  return `keimt in ${w} ${w === '1' ? 'Tag' : 'Tagen'}`;
}

/**
 * Vorrätig, vollständig und mit Foto: «<Keimart> · keimt in a–b Tagen» (fehlt ein Teil, entfällt er; fehlen beide,
 * «vollständig»). Sonst nur die Abweichung als Wort: «Recherche offen», «ohne Foto» (auch zusammen); aufgebrauchte
 * Sorten nur «aufgebraucht» (Entscheid 0045 Punkt 3, Plan 215 A6).
 */
export function zusatzzeile(e: {
  aufgebraucht: boolean;
  vollstaendig: boolean;
  ohneFoto: boolean;
  keimart?: string | undefined;
  keimdauer?: Spanne | undefined;
}): Zusatzzeile {
  if (e.aufgebraucht) return { art: 'status', woerter: ['aufgebraucht'] };
  const woerter = [...(e.vollstaendig ? [] : ['Recherche offen']), ...(e.ohneFoto ? ['ohne Foto'] : [])];
  if (woerter.length > 0) return { art: 'status', woerter };
  const teile = [
    e.keimart ? (KEIMART_TEXT[e.keimart]?.wort ?? e.keimart) : undefined,
    keimdauerText(e.keimdauer ?? {}),
  ].filter((x): x is string => Boolean(x));
  return { art: 'wissen', text: teile.length > 0 ? teile.join(' · ') : 'vollständig' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Steckbrief

export interface Kennzahl {
  id: 'keimart' | 'keimtemp' | 'keimdauer' | 'saatmenge';
  begriff: string;
  /** «offen», wenn der Wert fehlt */
  wert: string;
  einheit?: string;
  erklaerung?: string;
  offen: boolean;
}

/** vier Kennzahlen: Keimart (mit Erklärung, «Fachbegriff nie allein»), Keimtemperatur, Keimdauer, Saatmenge */
export function steckbrief(t: Teile, sorteId: string, saat: readonly { samen: number }[]): Kennzahl[] {
  const k = keimwerte(t, sorteId);
  const art = k.keimart ? KEIMART_TEXT[k.keimart] : undefined;
  const temp = spanneText(k.keimtemp);
  const dauer = spanneText(k.keimdauer);
  const samen = saat.map((s) => s.samen).filter((n) => n > 0);
  const menge =
    samen.length > 0 ? spanneText({ min: Math.min(...samen), max: Math.max(...samen) }) : undefined;
  const zahlKennzahl = (
    id: Kennzahl['id'],
    begriff: string,
    wert: string | undefined,
    einheit: string,
    erklaerung?: string,
  ): Kennzahl =>
    wert === undefined
      ? { id, begriff, wert: 'offen', offen: true }
      : { id, begriff, wert, einheit, offen: false, ...(erklaerung ? { erklaerung } : {}) };
  return [
    k.keimart
      ? {
          id: 'keimart',
          begriff: 'Keimart',
          wert: art?.wort ?? k.keimart,
          offen: false,
          ...(art ? { erklaerung: art.kurz } : {}),
        }
      : { id: 'keimart', begriff: 'Keimart', wert: 'offen', offen: true },
    zahlKennzahl('keimtemp', 'Keimtemperatur', temp, '°C'),
    zahlKennzahl('keimdauer', 'Keimt in', dauer, dauer === '1' ? 'Tag' : 'Tagen'),
    zahlKennzahl('saatmenge', 'Saatmenge', menge, 'Samen', 'je Schwamm'),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------
// Phasentabelle (SV-AK6)

/** Kurzname in der Tabelle (Spalte 104 px); der volle Name steht im Blatt «Herkunft» */
const PHASE_KURZ: Readonly<Record<Phase, string>> = { ...PHASE_NAME, fruchtbildung_reife: 'Frucht' };

export interface Zelle {
  /** «wert» mit Zahl und Klasse; «entfaellt» (Grösse gilt in der Phase nicht); «fehlt» (Pflicht nach R1.4, kein Wert) */
  art: 'wert' | 'entfaellt' | 'fehlt';
  wert?: string;
  klasse?: string;
  /** Verlässlichkeit «Prüfauftrag» (R1.3): nicht belegt oder Pflichtwert fehlt */
  pruefauftrag: boolean;
}

export interface PhasenZeile {
  phase: Phase;
  name: string;
  kurz: string;
  buchstabe: string;
  bbch?: string;
  dauer: Zelle;
  ph: Zelle;
  ec: Zelle;
  /** typische Dauer in Tagen für den Streifen; 0, wenn unbekannt */
  anteil: number;
}

export interface Wechsel {
  /** «K → A» */
  kuerzel: string;
  text: string;
}

const belegt = (s: Zeile): boolean =>
  istBelegt({
    herkunft_ebene: text(s['herkunft_ebene']),
    evidenzklasse: text(s['evidenzklasse']) || 'D',
    vermerk: text(s['vermerk']) || null,
  });

function wertRoh(s: Zeile): string | undefined {
  return spanneText(spanne(s)) ?? (text(s['text_wert']) || undefined);
}

/** pH und EC gelten in der Keimung nicht (Pflichtgrössen nach R1.4, src/domain/w0/konstanten.ts); Dauer überall */
const istPflicht = (phase: Phase, groesse: 'dauer' | 'ph' | 'ec') =>
  groesse === 'dauer' || phase !== 'keimung';

function zelle(werte: readonly Zeile[], phase: Phase, groesse: 'dauer' | 'ph' | 'ec'): Zelle {
  const s = werte.find((w) => w['phase'] === phase && w['groesse'] === groesse);
  const wert = s ? wertRoh(s) : undefined;
  if (s && wert !== undefined)
    return { art: 'wert', wert, klasse: text(s['evidenzklasse']) || 'D', pruefauftrag: !belegt(s) };
  return istPflicht(phase, groesse)
    ? { art: 'fehlt', pruefauftrag: true }
    : { art: 'entfaellt', pruefauftrag: false };
}

function anwendbar(werte: readonly Zeile[]): Phase[] {
  return PHASEN.filter((p) =>
    werte.some((s) => s['phase'] === p && s['groesse'] === 'anwendbar' && s['text_wert'] === 'ja'),
  );
}

/** je anwendbarer Phase eine Zeile mit Dauer, pH und EC; darunter die Wechselmerkmale zur nächsten Phase */
export function phasentabelle(t: Teile, sorteId: string): { zeilen: PhasenZeile[]; wechsel: Wechsel[] } {
  const werte = sollwerte(t, sorteId);
  const phasen = anwendbar(werte);
  const zeilenAus = phasen.map((phase): PhasenZeile => {
    const von = (g: string) => werte.find((w) => w['phase'] === phase && w['groesse'] === g);
    const bbchZeile = von('bbch');
    const bbch = bbchZeile ? wertRoh(bbchZeile) : undefined;
    const d = spanne(von('dauer'));
    const mitte = d.min !== undefined && d.max !== undefined ? (d.min + d.max) / 2 : undefined;
    return {
      phase,
      name: PHASE_NAME[phase],
      kurz: PHASE_KURZ[phase],
      buchstabe: PHASE_BUCHSTABE[phase],
      ...(bbch !== undefined ? { bbch } : {}),
      dauer: zelle(werte, phase, 'dauer'),
      ph: zelle(werte, phase, 'ph'),
      ec: zelle(werte, phase, 'ec'),
      anteil: d.typ ?? mitte ?? d.min ?? d.max ?? 0,
    };
  });
  const wechsel = phasen.flatMap((phase, i): Wechsel[] => {
    const naechste = phasen[i + 1];
    const merkmal = text(
      werte.find((w) => w['phase'] === phase && w['groesse'] === 'wechselmerkmal')?.['text_wert'],
    );
    if (!naechste || !merkmal) return [];
    return [{ kuerzel: `${PHASE_BUCHSTABE[phase]} → ${PHASE_BUCHSTABE[naechste]}`, text: merkmal }];
  });
  return { zeilen: zeilenAus, wechsel };
}

// ---------------------------------------------------------------------------------------------------------------------
// Herkunft je Phase (SV-AK7) und Quellenliste (SV-AK8)

const GROESSEN = ['dauer', 'ph', 'ec', 'bbch', 'keimart', 'keimtemp', 'wechselmerkmal'] as const;
type Groesse = (typeof GROESSEN)[number];
const GROESSE_NAME: Readonly<Record<Groesse, string>> = {
  dauer: 'Dauer',
  ph: 'pH',
  ec: 'EC',
  bbch: 'BBCH',
  keimart: 'Keimart',
  keimtemp: 'Keimtemperatur',
  wechselmerkmal: 'Wechselmerkmal',
};
const EINHEIT: Partial<Record<Groesse, string>> = { dauer: ' Tage', ec: ' mS/cm', keimtemp: ' °C' };
const istGroesse = (g: string): g is Groesse => (GROESSEN as readonly string[]).includes(g);

/** Kurzwörter der Evidenzklassen (Konzept 9.1; Plan 353 A3) */
export const KLASSEN_LEGENDE =
  'A Studie · B1 Fachstelle · B2 Hersteller · C Praxis, Tüte, Katalog · D nicht belegt';
const KLASSE_WORT: Readonly<Record<string, string>> = {
  A: 'Studie',
  B1: 'Fachstelle',
  B2: 'Hersteller',
  C: 'Praxis',
  D: 'nicht belegt',
};
const VERMERK_WORT: Readonly<Record<string, string>> = { tuete: 'Tüte', katalog: 'Katalog' };
const EBENE_WORT: Readonly<Record<string, string>> = {
  sorte: 'Wert der Sorte',
  art: 'Wert der Art',
  kulturgruppe: 'Wert der Kulturgruppe',
  standard: 'Standardwert',
};
const KLASSEN_RANG = ['A', 'B1', 'B2', 'C', 'D'];
const rang = (klasse: string) => {
  const i = KLASSEN_RANG.indexOf(klasse);
  return i < 0 ? KLASSEN_RANG.length : i;
};

function klassenwort(klasse: string, vermerk: string): string {
  return (klasse === 'C' ? VERMERK_WORT[vermerk] : undefined) ?? KLASSE_WORT[klasse] ?? '';
}

function wertMitName(s: Zeile, g: Groesse): string {
  if (g === 'wechselmerkmal') return GROESSE_NAME[g];
  const roh = wertRoh(s);
  if (roh === undefined) return `${GROESSE_NAME[g]} fehlt`;
  const wert = g === 'keimart' ? (KEIMART_TEXT[roh]?.wort ?? roh) : roh;
  return `${GROESSE_NAME[g]} ${wert}${EINHEIT[g] ?? ''}`;
}

export interface HerkunftEintrag {
  /** «Dauer 18–50 Tage», «pH 5.5–6», «EC 1–1.6 mS/cm» */
  werte: string[];
  klasse: string;
  /** «Klasse B1 · Fachstelle · Wert der Art · belegt» */
  zeile: string;
  verlaesslichkeit: 'belegt' | 'Prüfauftrag';
  quelle?: { titel: string; link: string | null };
}

/** Werte einer Phase, gruppiert nach Quelle: Werte derselben Quelle (und Klasse, Ebene) stehen in einem Eintrag */
export function herkunftJePhase(t: Teile, sorteId: string, phase: Phase): HerkunftEintrag[] {
  const quellen = new Map(zeilen(t, 'quelle').map((q) => [text(q['quelle_id']), q]));
  const werte = sollwerte(t, sorteId).filter((s) => s['phase'] === phase && istGroesse(text(s['groesse'])));
  const gruppen = new Map<string, HerkunftEintrag>();
  for (const g of GROESSEN) {
    for (const s of werte.filter((w) => w['groesse'] === g)) {
      const klasse = text(s['evidenzklasse']) || 'D';
      const ebene = text(s['herkunft_ebene']);
      const vermerk = text(s['vermerk']);
      const quelleId = text(s['quelle_id']);
      const verlaesslichkeit = belegt(s) && wertRoh(s) !== undefined ? 'belegt' : 'Prüfauftrag';
      const schluessel = [quelleId, klasse, ebene, vermerk, verlaesslichkeit].join('|');
      const vorhanden = gruppen.get(schluessel);
      if (vorhanden) {
        vorhanden.werte.push(wertMitName(s, g));
        continue;
      }
      const q = quellen.get(quelleId);
      gruppen.set(schluessel, {
        werte: [wertMitName(s, g)],
        klasse,
        zeile: [
          `Klasse ${klasse}`,
          klassenwort(klasse, vermerk),
          EBENE_WORT[ebene] ?? ebene,
          vermerk === 'leitkultur' ? 'Leitkultur' : '',
          verlaesslichkeit,
        ]
          .filter(Boolean)
          .join(' · '),
        verlaesslichkeit,
        ...(q ? { quelle: { titel: text(q['titel']), link: text(q['link']) || null } } : {}),
      });
    }
  }
  return [...gruppen.values()];
}

export interface QuellenEintrag {
  quelleId: string;
  titel: string;
  link: string | null;
  /** beste Klasse der Werte aus dieser Quelle */
  klasse: string;
  /** «Klasse A · Dauer Anzucht», «Klasse B1 · BBCH aller Phasen, Wechsel K → A» */
  verwendung: string;
}

const aufzaehlung = (teile: readonly string[]): string =>
  teile.length <= 1
    ? (teile[0] ?? '')
    : `${teile.slice(0, -1).join(', ')} und ${teile[teile.length - 1] ?? ''}`;

/** Verwendung einer Quelle: Grössen mit denselben Phasen zusammen, «aller Phasen» ab zwei anwendbaren Phasen */
function verwendungText(paare: readonly { g: Groesse; phase: Phase }[], phasen: readonly Phase[]): string {
  const teile: string[] = [];
  const jePhasen = new Map<string, { groessen: string[]; phasen: Phase[] }>();
  for (const g of ['dauer', 'ph', 'ec', 'bbch'] as const) {
    const ph = phasen.filter((p) => paare.some((x) => x.g === g && x.phase === p));
    if (ph.length === 0) continue;
    const schluessel = ph.join('|');
    const eintrag = jePhasen.get(schluessel);
    if (eintrag) eintrag.groessen.push(GROESSE_NAME[g]);
    else jePhasen.set(schluessel, { groessen: [GROESSE_NAME[g]], phasen: ph });
  }
  for (const e of jePhasen.values()) {
    const alle = phasen.length >= 2 && e.phasen.length === phasen.length;
    teile.push(
      `${aufzaehlung(e.groessen)} ${alle ? 'aller Phasen' : aufzaehlung(e.phasen.map((p) => PHASE_NAME[p]))}`,
    );
  }
  for (const g of ['keimart', 'keimtemp'] as const)
    if (paare.some((x) => x.g === g)) teile.push(GROESSE_NAME[g]);
  for (const [i, p] of phasen.entries()) {
    const naechste = phasen[i + 1];
    if (naechste && paare.some((x) => x.g === 'wechselmerkmal' && x.phase === p))
      teile.push(`Wechsel ${PHASE_BUCHSTABE[p]} → ${PHASE_BUCHSTABE[naechste]}`);
  }
  return teile.join(', ');
}

/**
 * Jede Quelle der angezeigten Werte einmal, beste Klasse zuerst (A, B1, B2, C), bei Gleichstand nach Titel; mit ihrer
 * Verwendung je Grösse und Phase. Werte ohne Quelle (oder mit einer Quelle, die das Bündel nicht kennt) erscheinen
 * nicht; die Zahl im Titel «Quellen · n» ist die Länge der Liste.
 */
export function quellenliste(t: Teile, sorteId: string): QuellenEintrag[] {
  const quellen = new Map(zeilen(t, 'quelle').map((q) => [text(q['quelle_id']), q]));
  const werte = sollwerte(t, sorteId);
  const phasen = anwendbar(werte);
  const je = new Map<
    string,
    { klasse: string; vermerke: Set<string>; paare: { g: Groesse; phase: Phase }[] }
  >();
  for (const s of werte) {
    const g = text(s['groesse']);
    const phase = text(s['phase']) as Phase;
    const quelleId = text(s['quelle_id']);
    if (!istGroesse(g) || !phasen.includes(phase) || !quellen.has(quelleId)) continue;
    const klasse = text(s['evidenzklasse']) || 'D';
    const e = je.get(quelleId) ?? { klasse, vermerke: new Set<string>(), paare: [] };
    if (rang(klasse) < rang(e.klasse)) e.klasse = klasse;
    const vermerk = VERMERK_WORT[text(s['vermerk'])];
    if (vermerk) e.vermerke.add(vermerk);
    e.paare.push({ g, phase });
    je.set(quelleId, e);
  }
  return [...je.entries()]
    .map(([quelleId, e]): QuellenEintrag => {
      const q = quellen.get(quelleId);
      return {
        quelleId,
        titel: text(q?.['titel']),
        link: text(q?.['link']) || null,
        klasse: e.klasse,
        verwendung: [`Klasse ${e.klasse}`, ...e.vermerke, verwendungText(e.paare, phasen)]
          .filter(Boolean)
          .join(' · '),
      };
    })
    .sort((a, b) => rang(a.klasse) - rang(b.klasse) || a.titel.localeCompare(b.titel, 'de-CH'));
}
