// Pflege-Intervalle je Anlage und Betriebsart (Konzept 5.3 E45, Entscheid 0043; R5.2a, R5.2b; Plan 326): Standard
// lesen mit Rückfall auf die Startwerte, Standard schreiben, Vorschau und Vorgang für «Auf bestehende Gefässe
// anwenden». Massgebend für die Aufgaben bleibt der Wert am Gefäss; die Aufgaben-Rechnung liest dieses Modul nicht.
// Rein: IDs und jetzt kommen von aussen.
import type { Schritt, Verstoss, Vorgang } from '../datenpfad/erfassung.ts';
import { aenderungVorgang } from './aendern.ts';
import type { Betriebsart } from './anlegen.ts';
import {
  fuerBetriebsart,
  intervallePruefen,
  istKratky,
  standardLesen,
  standardZeile,
  type Intervalle,
} from './erfassen.ts';
import {
  bereicheAus,
  gefaessAm,
  gefaessStatus,
  nachKennung,
  plaetzeAus,
  zeilen,
  type AnlageIntervallZeile,
  type GefaessZeile,
  type Teile,
} from './teile.ts';

// Lesen des Standards steht bei den Startwerten in erfassen.ts (kein Importkreis mit aendern.ts)
export { istKratky, standardLesen, standardZeile } from './erfassen.ts';

/** feste Reihenfolge der Betriebsarten in Abschnitt und Auswahl (Plan 326 A8) */
export const BETRIEBSARTEN: readonly Betriebsart[] = ['dwc', 'konstantpegel', 'kratky_belueftet', 'kratky'];

interface GefaessMitPlatz {
  platzId: string;
  kennung: string;
  gefaess: GefaessZeile;
}

/** aktive, nicht entfernte Gefässe der Anlage, nach Kennung */
function gefaesseDer(teile: Teile, anlageId: string): GefaessMitPlatz[] {
  const liste: GefaessMitPlatz[] = [];
  for (const p of plaetzeAus(teile, anlageId).filter((x) => x.rolle === 'gefaess')) {
    const g = gefaessAm(teile, p.id);
    if (g && gefaessStatus(teile, g.id) !== 'entfernt')
      liste.push({ platzId: p.id, kennung: p.kennung, gefaess: g });
  }
  return liste.sort(nachKennung);
}

/** Betriebsarten, die in der Anlage vorkommen: Gefässe, Standard der Bereiche, vorhandene Standardzeilen (A8) */
export function betriebsartenDerAnlage(teile: Teile, anlageId: string): Betriebsart[] {
  const da = new Set<string>();
  for (const g of gefaesseDer(teile, anlageId)) da.add(g.gefaess.betriebsart);
  for (const b of bereicheAus(teile, anlageId)) {
    const standard = (b as { standard_betriebsart?: string | null }).standard_betriebsart;
    if (standard) da.add(standard);
  }
  for (const z of zeilen<AnlageIntervallZeile>(teile, 'anlage_intervall'))
    if (z.anlage_id === anlageId && (z.storniert_am ?? null) === null) da.add(z.betriebsart);
  return BETRIEBSARTEN.filter((b) => da.has(b));
}

/** Grenzen wie am Gefäss: eine Quelle (intervallePruefen) */
export function standardPruefen(betriebsart: Betriebsart, iv: Intervalle): Verstoss[] {
  return intervallePruefen(betriebsart, fuerBetriebsart(betriebsart, iv));
}

const gleich = (betriebsart: Betriebsart, a: Intervalle, b: Intervalle) =>
  a.messenD === b.messenD &&
  (istKratky(betriebsart) || (a.nachfuellenD === b.nachfuellenD && a.wechselnD === b.wechselnD));

/**
 * Standard schreiben: leer, wenn er sich nicht ändert (auch Startwerte ohne Zeile, A9); sonst Storno der aktiven
 * Zeile vor der neuen (Teilindex anlage_intervall_aktiv).
 */
export function standardVorgang(
  teile: Teile,
  anlageId: string,
  betriebsart: Betriebsart,
  neu: Intervalle,
  ids: () => string,
): Vorgang {
  const ziel = fuerBetriebsart(betriebsart, neu);
  if (gleich(betriebsart, standardLesen(teile, anlageId, betriebsart), ziel)) return [];
  const alt = standardZeile(teile, anlageId, betriebsart);
  const schritte: Schritt[] = [];
  if (alt)
    schritte.push({
      art: 'storno',
      tabelle: 'anlage_intervall',
      clientId: alt.client_id ?? alt.id,
      grund: 'korrektur',
    });
  const id = ids();
  schritte.push({
    art: 'neu',
    tabelle: 'anlage_intervall',
    felder: {
      client_id: id,
      id,
      anlage_id: anlageId,
      betriebsart,
      intervall_messen_d: ziel.messenD,
      intervall_nachfuellen_d: ziel.nachfuellenD,
      intervall_wechseln_d: ziel.wechselnD,
    },
  });
  return schritte;
}

export interface VorschauZeile {
  platzId: string;
  kennung: string;
  /** Station mit fester Dosis (zählt zu Konstantpegel, A7) */
  station: boolean;
  alt: Intervalle;
  neu: Intervalle;
  /** Werte weichen vom bisherigen Standard ab (R5.2b) */
  eigenerWert: boolean;
  /** Werte gleichen schon dem neuen Standard */
  gleich: boolean;
}

/**
 * Vorschau «Auf bestehende Gefässe anwenden» (PI-AK3): alle aktiven Gefässe der Betriebsart in der Anlage mit alt
 * und neu. Der bisherige Standard ist der Stand der Teile (aktive Zeile, sonst Startwerte). Bei Kratky zählt nur
 * Messen; Nachfüllen und Wechsel am Gefäss bleiben (A5).
 */
export function anwendenVorschau(
  teile: Teile,
  anlageId: string,
  betriebsart: Betriebsart,
  neu: Intervalle,
): VorschauZeile[] {
  const bisher = standardLesen(teile, anlageId, betriebsart);
  return gefaesseDer(teile, anlageId)
    .filter((g) => g.gefaess.betriebsart === betriebsart)
    .map(({ platzId, kennung, gefaess: g }) => {
      const alt: Intervalle = {
        messenD: g.intervall_messen_d ?? 0,
        nachfuellenD: g.intervall_nachfuellen_d ?? null,
        wechselnD: g.intervall_wechseln_d ?? null,
      };
      const ziel: Intervalle = istKratky(betriebsart)
        ? { ...alt, messenD: neu.messenD }
        : { messenD: neu.messenD, nachfuellenD: neu.nachfuellenD, wechselnD: neu.wechselnD };
      return {
        platzId,
        kennung,
        station: g.feste_dosis === true,
        alt,
        neu: ziel,
        eigenerWert: !gleich(betriebsart, alt, bisher),
        gleich: gleich(betriebsart, alt, ziel),
      };
    });
}

/** Zeilen der Vorschau, die das Anwenden schreibt */
export function anwendenBetroffen(
  vorschau: readonly VorschauZeile[],
  wahl: { ueberschreiben: boolean },
): VorschauZeile[] {
  return vorschau.filter((z) => !z.gleich && (!z.eigenerWert || wahl.ueberschreiben));
}

/**
 * Vorgang «anwenden»: je betroffenes Gefäss die Korrektur aus «Gefäss ändern» (Storno plus neue Zeile mit gleichem
 * gueltig_von, keine neue Belegung, kein Ereignis; Plan 21 A1).
 */
export function anwendenVorgang(
  teile: Teile,
  anlageId: string,
  betriebsart: Betriebsart,
  neu: Intervalle,
  wahl: { ueberschreiben: boolean },
  ids: () => string,
  jetzt: Date,
): Vorgang {
  const schritte: Schritt[] = [];
  for (const z of anwendenBetroffen(anwendenVorschau(teile, anlageId, betriebsart, neu), wahl))
    schritte.push(
      ...aenderungVorgang(
        teile,
        z.platzId,
        {
          intervalle: istKratky(betriebsart)
            ? { messenD: neu.messenD }
            : { messenD: neu.messenD, nachfuellenD: neu.nachfuellenD, wechselnD: neu.wechselnD },
        },
        ids,
        jetzt,
      ),
    );
  return schritte;
}

/** «4 / 4 / 25» (Messen / Nachfüllen / Wechseln), bei Kratky nur Messen (A10) */
export function intervalleText(iv: Intervalle, betriebsart: Betriebsart): string {
  if (istKratky(betriebsart)) return String(iv.messenD);
  return [iv.messenD, iv.nachfuellenD, iv.wechselnD].map((w) => (w === null ? '–' : String(w))).join(' / ');
}

// Card «Pflege-Intervalle» nach Teilerfolg und fehlgeschlagenem Nachladen (Issue #330, Plan 330; R1, R2, R4 aus #326)

/**
 * Entwurf für die nächste Sendung (PR-AK2): Während eines Teilerfolgs gilt der gebundene Entwurf ohne
 * Schlüsselvergleich, weil das nachgeladene Bündel den Schlüssel verschieben kann und ein neuer Vorgang Gefässe
 * verlöre, deren Storno schon geschrieben ist. Sonst nur bei gleichem Schlüssel (TO2).
 */
export function entwurfWaehlen<E extends { schluessel: string }>(
  entwurf: E | undefined,
  schluessel: string,
  teilweise: boolean,
): E | undefined {
  if (!entwurf) return undefined;
  return teilweise || entwurf.schluessel === schluessel ? entwurf : undefined;
}

/** Sperre der Card nach dem Speichern: wartet auf die zuletzt geschriebene Zeile im Bündel (PR-AK3) */
export interface Speichersperre {
  tabelle: string;
  clientId: string;
  /** Zähler der fehlgeschlagenen Nachladeversuche beim Speichern */
  ladefehler: number;
}

/** Sperre für den geschriebenen Vorgang: der letzte Schritt «neu» (Plan 330 A3); ohne solchen Schritt keine */
export function sperreNachSpeichern(vorgang: Vorgang, ladefehler: number): Speichersperre | undefined {
  for (let i = vorgang.length - 1; i >= 0; i -= 1) {
    const schritt = vorgang[i];
    if (schritt?.art === 'neu')
      return { tabelle: schritt.tabelle, clientId: schritt.felder.client_id, ladefehler };
  }
  return undefined;
}

/**
 * Hält die Sperre noch? Ja, bis das Bündel die geschriebene Zeile enthält; ein älteres Bündel aus einem parallelen
 * Nachladen löst sie nicht. Nach einem Fehler beim Nachladen (Zähler gestiegen) ist sie gelöst (PR-AK3).
 */
export function sperreHaelt(sperre: Speichersperre | undefined, teile: Teile, ladefehler: number): boolean {
  if (!sperre) return false;
  if (ladefehler !== sperre.ladefehler) return false;
  return !zeilen<Record<string, unknown>>(teile, sperre.tabelle).some(
    (z) => z['client_id'] === sperre.clientId || z['id'] === sperre.clientId,
  );
}

/**
 * Zahl der Schritte, die vor dem abweichenden Schritt bestätigt sind (PR-AK5): schreiben() bricht am ersten
 * abweichenden Schritt ab, alle davor sind geschrieben (Plan 330 A4). Unbekannte client_id: 0.
 */
export function bestaetigtVor(vorgang: Vorgang, clientId: string): number {
  const stelle = vorgang.findIndex((s) => s.art === 'neu' && s.felder.client_id === clientId);
  return Math.max(stelle, 0);
}
