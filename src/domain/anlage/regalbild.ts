// Regalbild einer Anlage (Plan 345; design-system/components/Regalbild.md): Anordnung der Orte als Regal und Zustand
// je Feld. Rein: liest nur die übergebenen Orte, Teile des Bündels und die schon gerechneten fälligen Aufgaben; keine
// Uhr. Ebene und Platz kommen aus den Daten des Orts, nie aus einer festen Zeichnung (VR-AK4).
import type { Aufgabe, AufgabenArt } from '../aufgaben.ts';
import { AUFGABEN_SYMBOL, type SymbolName } from '../symbole.ts';
import type { Zeitzone } from '../zeit.ts';
import { anlagenBelegung } from './belegung.ts';
import { fristAnzeige } from './gefaesskopf.ts';
import {
  bereicheAus,
  gefaessAm,
  gefaessStatus,
  nachKennung,
  plaetzeAus,
  zeilen,
  type Teile,
} from './teile.ts';
import { loesungsalter } from './uebersicht.ts';

export type FachArt = 'ebene' | 'ohne_ebene' | 'anzucht' | 'messstelle';

export interface RegalFach<T> {
  art: FachArt;
  /** «Ebene 4», «ohne Ebene», «Anzucht», «Messstelle» */
  titel: string;
  ebene?: number;
  /** Reihen von oben nach unten, je Reihe die Orte von links nach rechts */
  reihen: T[][];
}

interface OrtImRegal {
  kennung: string;
  rolle: 'gefaess' | 'anzuchtort' | 'messstelle' | 'lager';
  bereichId: string | null;
}

/** Höchstens `jeReihe` nebeneinander; mehr Orte stehen in gleich langen Reihen (5 → 3 + 2, 9 → 3 + 3 + 3; A1) */
function umbrechen<T>(orte: readonly T[], jeReihe: number): T[][] {
  const breite = Math.max(1, Math.floor(jeReihe));
  const zahl = Math.ceil(orte.length / breite);
  const reihen: T[][] = [];
  let ab = 0;
  for (let i = 0; i < zahl; i += 1) {
    const laenge = Math.floor(orte.length / zahl) + (i < orte.length % zahl ? 1 : 0);
    reihen.push(orte.slice(ab, ab + laenge));
    ab += laenge;
  }
  return reihen;
}

/**
 * Fächer von oben nach unten: Ebenen mit absteigender Nummer, «ohne Ebene», «Anzucht», «Messstelle»; je Fach die Orte
 * nach Kennung (numerisch). Gefässe und Lager stehen in ihrer Ebene, ohne bekannte Ebene in «ohne Ebene» (A8). Kein
 * Ort geht verloren, leere Fächer fallen weg.
 */
export function regalAnordnung<T extends OrtImRegal>(
  orte: readonly T[],
  bereiche: readonly { id: string; nummer: number; name: string }[],
  jeReihe = 4,
): RegalFach<T>[] {
  const sortiert = [...orte].sort(nachKennung);
  const imRegal = sortiert.filter((o) => o.rolle === 'gefaess' || o.rolle === 'lager');
  const bekannt = new Set(bereiche.map((b) => b.id));
  const faecher: RegalFach<T>[] = [];
  const fach = (art: FachArt, titel: string, inhalt: readonly T[], ebene?: number) => {
    if (inhalt.length === 0) return;
    faecher.push({
      art,
      titel,
      ...(ebene === undefined ? {} : { ebene }),
      reihen: umbrechen(inhalt, jeReihe),
    });
  };
  for (const b of [...bereiche].sort((x, y) => y.nummer - x.nummer || x.id.localeCompare(y.id))) {
    fach(
      'ebene',
      b.name,
      imRegal.filter((o) => o.bereichId === b.id),
      b.nummer,
    );
  }
  fach(
    'ohne_ebene',
    'ohne Ebene',
    imRegal.filter((o) => o.bereichId === null || !bekannt.has(o.bereichId)),
  );
  fach(
    'anzucht',
    'Anzucht',
    sortiert.filter((o) => o.rolle === 'anzuchtort'),
  );
  fach(
    'messstelle',
    'Messstelle',
    sortiert.filter((o) => o.rolle === 'messstelle'),
  );
  return faecher;
}

export type FeldZustand = 'leer' | 'heute' | 'ueberfaellig' | 'ok';

export interface RegalFeld extends OrtImRegal {
  /** «R-2.3» */
  code: string;
  /** Maske hinter dem Feld: Gefäss bzw. Box, bei der Messstelle die Messmaske */
  ziel: 'gefaess' | 'messen';
  zustand: FeldZustand;
  /** Symbol aus dem Symbolsatz; `ok` ist der Haken des Status */
  symbol: SymbolName | 'ok';
  /** sichtbares Wort: Kurzwort (höchstens 10 Zeichen, mit «+n»), Belegung oder Prüfstatus (bricht auf zwei Zeilen um) */
  wort: string;
  /** zugänglicher Name: «3.1, messen, überfällig, 1 weitere» */
  name: string;
  /** gezeigte Aufgabe: die am längsten überfällige, sonst die erste der Liste */
  aufgabe?: AufgabenArt;
  /** weitere fällige Aufgaben am Ort */
  weitere: number;
  /** Füllzustand des Gefässes als schmaler Fristbalken (Maske «Anlage», Entscheid 0046); nur mit `mitFuellzustand()` */
  loesung?: FeldLoesung;
  /** Prüfstatus als Marke, auch neben einer fälligen Aufgabe; nur mit `mitFuellzustand()` */
  pruefmarke?: { art: Pruefmarke; text: string };
}

/** `leer`: Gefäss ohne Lösung («leer · bereit»); `loesung`: Tag der Lösung, mit Wechselintervall die Frist */
export type FeldLoesung =
  { art: 'leer' } | { art: 'loesung'; tag: number; von?: number; warnAb?: number; faellig: boolean };

export type Pruefmarke = 'nicht_geprueft' | 'volumen_offen' | 'ruht';

const PRUEFMARKEN: Readonly<Record<string, { art: Pruefmarke; text: string }>> = {
  in_pruefung: { art: 'nicht_geprueft', text: 'nicht geprüft' },
  in_betrieb_volumen_offen: { art: 'volumen_offen', text: 'Volumen offen' },
  ruht: { art: 'ruht', text: 'ruht' },
};

/** Kurzwort je Aufgabenart, höchstens 10 Zeichen (A4) */
const KURZWORT: Readonly<Partial<Record<AufgabenArt, string>>> = {
  gefaess_pruefen: 'prüfen',
  messen_nachfuellen: 'messen',
  messen: 'messen',
  nachfuellen_kratky: 'nachfüllen',
  loesung_wechseln: 'wechseln',
  ansatz: 'ansetzen',
  kontrolle_folgetag: 'Kontrolle',
  kurzpruefung: 'prüfen',
  belueftung_pruefen: 'Belüftung',
  wurzeln_pruefen: 'Wurzeln',
  waerme_pruefen: 'Wärme',
  wuerfel_feucht: 'Würfel',
  deckel_oeffnen: 'Deckel',
  abdeckung_entfernen: 'Abdeckung',
  keimung_pruefen: 'Keimung',
  umsetzen: 'umsetzen',
  station_echte_blaetter: 'Blätter',
  reservierung_pruefen: 'reserviert',
  reinigen: 'reinigen',
  strom_pumpen: 'Pumpen',
  strom_ac10_licht: 'Licht',
  strom_wassertemperatur: 'Temperatur',
  strom_wurzeln: 'Wurzeln',
  strom_messen: 'messen',
};

export const kurzwort = (typ: AufgabenArt): string => KURZWORT[typ] ?? 'Aufgabe';

interface Grundzustand {
  ziel: 'gefaess' | 'messen';
  zustand: 'leer' | 'ok';
  symbol: SymbolName | 'ok';
  wort: string;
  /** Text der Belegung im Namen («5 von 25»); bei Boxen auch neben einer Aufgabe */
  belegung?: string;
  /** das Wort bleibt neben einer Aufgabe von heute stehen (Anzuchtbox) */
  wortBleibt?: true;
}

/**
 * Regalbild mit Feldern: Zustand je Ort aus Belegung und fälligen Aufgaben (A3). `faellig` ist die Aufgabenliste von
 * Heute; zugeordnet wird über den Platz der Aufgabe.
 */
export function regalFelder(
  teile: Teile,
  anlageId: string,
  faellig: readonly Aufgabe[],
  jeReihe = 4,
): RegalFach<RegalFeld>[] {
  const anlage = zeilen<{ id: string; kuerzel: string }>(teile, 'anlage').find((a) => a.id === anlageId);
  if (!anlage) return [];
  const belegung = anlagenBelegung(teile, anlageId);
  const gefaesse = new Map(belegung.ebenen.flatMap((e) => e.gefaesse).map((g) => [g.kennung, g]));
  const boxen = new Map(belegung.boxen.map((b) => [b.kennung, b]));

  const amOrt = new Map<string, Aufgabe[]>();
  for (const a of faellig) {
    const id = a.ort?.platzId;
    if (!id) continue;
    amOrt.set(id, [...(amOrt.get(id) ?? []), a]);
  }

  const grund = (rolle: OrtImRegal['rolle'], kennung: string): Grundzustand => {
    if (rolle === 'messstelle') return { ziel: 'messen', zustand: 'leer', symbol: 'messen', wort: 'Wasser' };
    if (rolle === 'anzuchtort') {
      const b = boxen.get(kennung);
      if (!b || b.belegt === 0) return { ziel: 'gefaess', zustand: 'leer', symbol: 'wuerfel', wort: 'leer' };
      return {
        ziel: 'gefaess',
        zustand: 'ok',
        symbol: 'wuerfel',
        wort: `${String(b.belegt)} / ${String(b.platzzahl)}`,
        belegung: `${String(b.belegt)} von ${String(b.platzzahl)}`,
        wortBleibt: true,
      };
    }
    const g = gefaesse.get(kennung);
    if (g?.badge) return { ziel: 'gefaess', zustand: 'leer', symbol: 'gefaess', wort: g.badge };
    if (g && !g.ohneGefaess && (g.pflanzen > 0 || g.belegt > 0)) {
      return { ziel: 'gefaess', zustand: 'ok', symbol: 'ok', wort: 'ok' };
    }
    return { ziel: 'gefaess', zustand: 'leer', symbol: 'gefaess', wort: 'leer' };
  };

  const orte = plaetzeAus(teile, anlageId).map((p): RegalFeld => {
    const basis = grund(p.rolle, p.kennung);
    const ort = {
      kennung: p.kennung,
      rolle: p.rolle,
      bereichId: p.bereich_id,
      code: `${anlage.kuerzel}-${p.kennung}`,
      ziel: basis.ziel,
    };
    const aufgaben = amOrt.get(p.id) ?? [];
    // die am längsten überfällige, bei Gleichstand die erste der Liste
    const zeigt = aufgaben.reduce<Aufgabe | undefined>(
      (best, a) => (best === undefined || a.tageUeberfaellig > best.tageUeberfaellig ? a : best),
      undefined,
    );
    if (!zeigt) {
      const name =
        p.rolle === 'messstelle'
          ? `${p.kennung}, Leitungswasser`
          : `${p.kennung}, ${basis.belegung ?? basis.wort}`;
      return { ...ort, zustand: basis.zustand, symbol: basis.symbol, wort: basis.wort, name, weitere: 0 };
    }
    const weitere = aufgaben.length - 1;
    const spaet = zeigt.tageUeberfaellig > 0;
    const kurz = kurzwort(zeigt.typ);
    const mehr = weitere > 0 ? ` +${String(weitere)}` : '';
    const wort = spaet ? 'überfällig' : basis.wortBleibt ? basis.wort : `${kurz}${mehr}`;
    const name = [
      p.kennung,
      kurz,
      spaet ? 'überfällig' : 'heute',
      ...(weitere > 0 ? [`${String(weitere)} weitere`] : []),
      ...(basis.belegung ? [basis.belegung] : []),
    ].join(', ');
    return {
      ...ort,
      zustand: spaet ? 'ueberfaellig' : 'heute',
      symbol: AUFGABEN_SYMBOL[zeigt.typ] ?? 'eigene',
      wort,
      name,
      aufgabe: zeigt.typ,
      weitere,
    };
  });

  return regalAnordnung(orte, bereicheAus(teile, anlageId), jeReihe);
}

/**
 * Stand einer Anlage in einer Zeile (Reiter in «Anlagen», Plan 416): Zahl der überfälligen Orte, sonst der Orte von
 * heute, sonst «nichts fällig». Gezählt wird, was das Regalbild zeigt.
 */
export function regalStand(faecher: readonly RegalFach<RegalFeld>[]): {
  text: string;
  ueberfaellig: boolean;
} {
  const felder = faecher.flatMap((f) => f.reihen.flat());
  const zahl = (z: FeldZustand) => felder.filter((f) => f.zustand === z).length;
  const spaet = zahl('ueberfaellig');
  if (spaet > 0) return { text: `${String(spaet)} überfällig`, ueberfaellig: true };
  const heute = zahl('heute');
  return { text: heute > 0 ? `${String(heute)} heute` : 'nichts fällig', ueberfaellig: false };
}

/**
 * Ergänzt die Felder der Gefässe um Füllzustand und Prüfstatus (Maske «Anlage», Entscheid 0046, Plan 355): das Alter
 * der Lösung als Frist wie in der Maske «Gefäss» (`fristAnzeige()`), ohne Lösung `leer`; der Prüfstatus als Marke. Beide
 * stehen im zugänglichen Namen: «2.3, Wurzeln, überfällig, Lösung, Tag 12 von 14». Anzuchtboxen, Messstelle und Plätze
 * ohne Gefäss bleiben unverändert.
 */
export function mitFuellzustand(
  faecher: readonly RegalFach<RegalFeld>[],
  teile: Teile,
  anlageId: string,
  jetzt: Date,
  zeitzone: Zeitzone,
): RegalFach<RegalFeld>[] {
  const plaetze = new Map(plaetzeAus(teile, anlageId).map((p) => [p.kennung, p]));
  const fuell = zeilen<{ platz_id: string; fuellzustand: string; letzter_ansatz: string | null }>(
    teile,
    'v_fuellzustand',
  );
  const feld = (f: RegalFeld): RegalFeld => {
    const platz = plaetze.get(f.kennung);
    const g = platz && f.rolle === 'gefaess' ? gefaessAm(teile, platz.id) : undefined;
    if (!platz || !g) return f;
    const alter = loesungsalter(
      fuell.find((z) => z.platz_id === platz.id),
      jetzt,
      zeitzone,
    );
    const pruefmarke = PRUEFMARKEN[gefaessStatus(teile, g.id) ?? ''];
    let loesung: FeldLoesung = { art: 'leer' };
    let text = 'ohne Lösung';
    if (alter !== undefined) {
      const frist = fristAnzeige(alter, g.intervall_wechseln_d);
      const faellig = frist.von !== undefined && frist.tag >= frist.von;
      loesung = {
        art: 'loesung',
        tag: frist.tag,
        ...(frist.von === undefined ? {} : { von: frist.von }),
        ...(frist.warnAb === undefined ? {} : { warnAb: frist.warnAb }),
        faellig,
      };
      text = `${frist.titel.replace(' · ', ', ')}${faellig ? ', Wechsel fällig' : ''}`;
    }
    const teileName = f.name.split(', ');
    const name = [
      ...teileName,
      ...(pruefmarke && !teileName.includes(pruefmarke.text) ? [pruefmarke.text] : []),
      text,
    ].join(', ');
    return { ...f, name, loesung, ...(pruefmarke ? { pruefmarke } : {}) };
  };
  return faecher.map((fach) => ({ ...fach, reihen: fach.reihen.map((r) => r.map(feld)) }));
}
