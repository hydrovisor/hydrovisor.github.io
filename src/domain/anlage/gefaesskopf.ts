// Kopf der Maske «Gefäss» als Bild (Issue #343, Plan 343): Messanzeigen der letzten Messung, Frist der Lösung und
// Legende zum Lochbild. Liest nur das Bündel und rechnet keine Bewertung neu (R2.5): der Status ist die gespeicherte
// Bewertung der Messung. Rein: jetzt und Zeitzone als Parameter.
import { inHundertstel, type Band } from '../bewertung/bewertung.ts';
import { bewertungsband } from '../bewertung/sollband.ts';
import { spurLage } from '../bewertung/verlauf.ts';
import { unsicherGrund, unsicherText } from '../kalibrierung/stand.ts';
import { ortAufloesen } from '../ort.ts';
import { sortenKuerzel } from '../pflanzung/kuerzel.ts';
import { kalibrierdatenAus } from '../teile.ts';
import type { Zeitzone } from '../zeit.ts';
import type { Gefaessansicht, Ton } from './gefaess.ts';
import { gefaessAm, zeilen, type Teile } from './teile.ts';
import { loesungsalter } from './uebersicht.ts';

export interface Messanzeige {
  groesse: 'ph' | 'ec' | 'temp';
  /** «pH», «EC», «°C» */
  bezeichnung: string;
  /** «6.00»; fehlt ohne Messung oder ohne diesen Wert */
  wert?: string;
  /** gespeicherte Bewertung der Messung (R2.5) */
  ton?: Ton;
  /** «Im grünen Bereich», «Knapp daneben», «Ausserhalb», «nicht bewertet», «noch nicht gemessen» */
  status: string;
  /** Lage auf der Skala wie in der Messmaske (spurLage()); fehlt ohne Zielbereich */
  spur?: { von: number; bis: number; vorher?: number; neu?: number };
  /** «pH 6.00, Zielbereich 5.6–6.0, Im grünen Bereich» */
  name: string;
}

export interface Fristanzeige {
  /** «Lösung · Tag 12 von 14», ohne Wechselintervall «Lösung · Tag 12» */
  titel: string;
  tag: number;
  /** Wechselintervall in Tagen; ohne Intervall kein Balken */
  von?: number;
  /** ab diesem Tag (1 = erster Tag) im Ton «warn» */
  warnAb?: number;
  marke?: { ton: 'neutral' | 'warn'; symbol: 'uhr' | 'warn'; text: string };
}

export interface Legendenzeile {
  satzId: string;
  sorte: string;
  kuerzel: string;
  /** Muster je Sorte, 0 = voll (Deckel.md «Pflanzen im Lochbild») */
  muster: number;
  /** Phasenschlüssel für die Phasenfarbe («wachstum») */
  phase: string;
  /** «Wachstum · Tag 40» */
  text: string;
}

export interface Gefaesskopf {
  anzeigen: Messanzeige[];
  /** «Fr 4.12. 08:00»; unsicher mit Grund («Kalibrierung überfällig») */
  messung?: { wann: string; unsicher: boolean; grund?: string };
  frist?: Fristanzeige;
  legende: Legendenzeile[];
  /** «Deckel · 4 von 6 belegt»; fehlt ohne Deckel */
  deckelTitel?: string;
}

/** Rest in Tagen, ab dem die Frist im Ton «warn» steht (Plan 343 A4) */
export const FRIST_VORWARNUNG_D = 3;

const TON: Record<string, Ton> = { gruen: 'ok', knapp: 'warn', ausserhalb: 'danger' };
const STATUSWORT: Record<Ton, string> = {
  ok: 'Im grünen Bereich',
  warn: 'Knapp daneben',
  danger: 'Ausserhalb',
};

interface Messzeile {
  id: string;
  platz_id: string | null;
  messgeraet_id?: string | null;
  ph: number | string | null;
  ec: number | string | null;
  temperatur: number | string | null;
  bewertung_ph: string | null;
  bewertung_ec: string | null;
  bewertung_temp: string | null;
  schnappschuss?: { zielbereich?: Record<string, unknown> } | null;
  gilt_ab: string;
  storniert_am: string | null;
}

const gesetzt = (x: unknown): x is number | string =>
  x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x));

function bandAus(min: unknown, max: unknown): Band | undefined {
  if (!gesetzt(min) || !gesetzt(max)) return undefined;
  const b = { min: inHundertstel(min), max: inHundertstel(max) };
  return b.min <= b.max ? b : undefined;
}

/** «5.6–6.0»: mindestens `stellen` Nachkommastellen, zwei, wenn eine Grenze sonst gerundet würde */
function bandText(b: Band, stellen: number): string {
  const genau = (h: number) => (h % 10 !== 0 ? 2 : h % 100 !== 0 ? 1 : 0);
  const n = Math.max(stellen, genau(b.min), genau(b.max));
  return `${(b.min / 100).toFixed(n)}–${(b.max / 100).toFixed(n)}`;
}

/** Marke der Frist (Plan 343 A4): Rest in Tagen bis zum Wechsel */
export function fristAnzeige(tag: number, von: number | null | undefined): Fristanzeige {
  if (!von) return { titel: `Lösung · Tag ${String(tag)}`, tag };
  const rest = von - tag;
  return {
    titel: `Lösung · Tag ${String(tag)} von ${String(von)}`,
    tag,
    von,
    warnAb: Math.max(1, von - FRIST_VORWARNUNG_D),
    marke:
      rest <= 0
        ? { ton: 'warn', symbol: 'warn', text: 'Wechsel fällig' }
        : {
            ton: rest <= FRIST_VORWARNUNG_D ? 'warn' : 'neutral',
            symbol: 'uhr',
            text: `Wechsel in ${String(rest)} ${rest === 1 ? 'Tag' : 'Tagen'}`,
          },
  };
}

export function gefaessKopf(
  teile: Teile,
  ansicht: Gefaessansicht,
  jetzt: Date,
  zeitzone: Zeitzone,
): Gefaesskopf {
  const kopf: Gefaesskopf = { anzeigen: [], legende: [] };
  const ort = ortAufloesen(ansicht.code, (teile ?? {}) as Record<string, readonly unknown[]>);
  if (!ort) return kopf;

  // Messanzeigen: nur am Gefäss (Zielbereich und Bewertung gibt es nur dort)
  if (ansicht.rolle === 'gefaess') {
    const messungen = zeilen<Messzeile>(teile, 'messung')
      .filter((m) => m.platz_id === ort.platzId && m.storniert_am === null)
      .sort((a, b) => Date.parse(b.gilt_ab) - Date.parse(a.gilt_ab));
    const letzte = messungen[0];
    const vorher = messungen[1];
    const z = letzte?.schnappschuss?.zielbereich;
    const heute = bewertungsband(teile ?? {}, ort.platzId, jetzt);
    const felder = [
      {
        groesse: 'ph' as const,
        bezeichnung: 'pH',
        stellen: 2,
        bandStellen: 1,
        wert: letzte?.ph,
        vor: vorher?.ph,
        bewertung: letzte?.bewertung_ph,
        band: bandAus(z?.['ph_min'], z?.['ph_max']) ?? heute?.ph,
      },
      {
        groesse: 'ec' as const,
        bezeichnung: 'EC',
        stellen: 2,
        bandStellen: 1,
        wert: letzte?.ec,
        vor: vorher?.ec,
        bewertung: letzte?.bewertung_ec,
        band: bandAus(z?.['ec_min'], z?.['ec_max']) ?? heute?.ec,
      },
      {
        groesse: 'temp' as const,
        bezeichnung: '°C',
        stellen: 1,
        bandStellen: 0,
        wert: letzte?.temperatur,
        vor: vorher?.temperatur,
        bewertung: letzte?.bewertung_temp,
        band: bandAus(z?.['temp_min'], z?.['temp_max']) ?? heute?.temperatur,
      },
    ];
    for (const f of felder) {
      const hat = gesetzt(f.wert);
      const wert = hat ? Number(f.wert).toFixed(f.stellen) : undefined;
      const ton = hat && f.bewertung ? TON[f.bewertung] : undefined;
      const status = !hat ? 'noch nicht gemessen' : ton ? STATUSWORT[ton] : 'nicht bewertet';
      const zielbereich = f.band ? `Zielbereich ${bandText(f.band, f.bandStellen)}` : 'noch kein Zielbereich';
      const spur = f.band
        ? spurLage(
            hat ? inHundertstel(f.wert as number | string) : undefined,
            hat && gesetzt(f.vor) ? inHundertstel(f.vor) : undefined,
            f.band,
          )
        : undefined;
      kopf.anzeigen.push({
        groesse: f.groesse,
        bezeichnung: f.bezeichnung,
        ...(wert !== undefined ? { wert } : {}),
        ...(ton ? { ton } : {}),
        status,
        ...(spur ? { spur } : {}),
        name: [wert !== undefined ? `${f.bezeichnung} ${wert}` : f.bezeichnung, zielbereich, status].join(
          ', ',
        ),
      });
    }
    if (letzte && ansicht.letzteMessung) {
      const grund =
        ansicht.letzteMessung.unsicher && letzte.messgeraet_id
          ? unsicherGrund(
              {
                messgeraetId: letzte.messgeraet_id,
                datenart: ort.datenart,
                giltAb: new Date(letzte.gilt_ab),
              },
              kalibrierdatenAus(teile ?? {}),
              zeitzone,
            )
          : undefined;
      kopf.messung = {
        wann: ansicht.letzteMessung.wann,
        unsicher: ansicht.letzteMessung.unsicher,
        ...(grund ? { grund: unsicherText(grund) } : {}),
      };
    }
  }

  // Frist der Lösung aus v_fuellzustand und dem Wechselintervall des Gefässes (wie fuellText())
  const g = gefaessAm(teile, ort.platzId);
  if (g) {
    const fuell = zeilen<{ platz_id: string; fuellzustand: string; letzter_ansatz: string | null }>(
      teile,
      'v_fuellzustand',
    ).find((f) => f.platz_id === ort.platzId);
    const alter = loesungsalter(fuell, jetzt, zeitzone);
    if (alter !== undefined) kopf.frist = fristAnzeige(alter, g.intervall_wechseln_d);
  }

  // Legende je Satz; Kürzel und Muster je Sorte in der Reihenfolge der Sätze
  const kuerzel = sortenKuerzel(ansicht.pflanzen.map((p) => p.sorte));
  const sorten = [...kuerzel.keys()];
  const phasen = new Map(
    zeilen<{ satz_id: string; phase: string; status: string }>(teile, 'v_pflanzung_zustand')
      .filter((p) => p.status === 'aktiv')
      .map((p) => [p.satz_id, p.phase]),
  );
  kopf.legende = ansicht.pflanzen.map((p) => ({
    satzId: p.satzId,
    sorte: p.sorte,
    kuerzel: kuerzel.get(p.sorte) ?? '?',
    muster: sorten.indexOf(p.sorte) % 5,
    phase: phasen.get(p.satzId) ?? '',
    text: `${p.phase} · Tag ${String(p.seitTagen)}`,
  }));

  if (ansicht.deckel.length > 0) {
    const belegt = ansicht.deckel.filter((l) => l.zustand === 'belegt').length;
    kopf.deckelTitel = `Deckel · ${String(belegt)} von ${String(ansicht.deckel.length)} belegt`;
  }
  return kopf;
}
