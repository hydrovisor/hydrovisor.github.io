// Löcher im Deckel wählen (Issue #390, Entscheid 0058 Punkt 8): zuerst das Loch, dann die Handlung. Tippregel, Zustände
// der Löcher für den Baustein und Inhalt der Leiste unten. Rein und ohne Uhr (G1); Phase und Tag kommen aus dem Kopf.
import { ortAufloesen } from '../ort.ts';
import { zielgefaessAm } from '../pflanzung/saeen.ts';
import { lochName, pflanzungenImTopf, type DeckelLoch } from '../pflanzung/topf.ts';
import { zurueckstellZiel } from '../pflanzung/zurueckstellen.ts';
import { sorteDesSatzes } from '../sorten/titel.ts';
import type { Gefaessansicht } from './gefaess.ts';
import type { Gefaesskopf } from './gefaesskopf.ts';
import { zeilen, type Teile } from './teile.ts';

export interface DeckelAuswahl {
  /** freie Löcher zum Säen, aufsteigend; nur bei Direktsaat */
  gewaehlt: readonly number[];
  /** ein einzelnes Loch, dessen Handlungen die Leiste zeigt */
  markiert?: number;
}

export interface WahlLoch {
  nr: number;
  gedrueckt?: boolean;
  art?: 'markiert';
  zustandName: string;
}

export interface LochPflanzung {
  pflanzungId: string;
  satzId: string;
  sorte: string;
  /** «Keimung · Tag 4» wie in der Legende */
  phase: string;
  keimung: boolean;
  umsetzen: boolean;
  /** Topf-Code der Route «verschieben» («R-2.3.1»); fehlt ohne Topf und beim Zieltopf auf der Station */
  verschiebenTopf?: string;
}

export type LochLeiste =
  | { art: 'leer' }
  | { art: 'saeen'; nummern: number[]; text: string; verschiebenTopf?: string }
  | {
      art: 'loch';
      nr: number;
      titel: string;
      zeile: string;
      verschiebenTopf?: string;
      /** leerer Topf auf der Station, im Loch dort und in seinem Heimloch (Plan 414) */
      zurueckstellen?: { netztopfId: string };
      reserviertFuer?: { pflanzungId: string; sorte: string };
    }
  | { art: 'belegt'; nr: number; titel: string; pflanzungen: LochPflanzung[] };

/** Direktsaat am Platz (R6.1): dieselbe Regel wie die Zielgefässe beim Säen, keine zweite Liste (Plan 390 A1) */
export function direktsaatAmPlatz(teile: Teile, platzId: string): boolean {
  return zielgefaessAm(teile, platzId)?.direktsaat === true;
}

/** freies Loch mit einem Topf, der dort steht */
const saebar = (l: DeckelLoch) =>
  l.zustand === 'frei' && l.netztopfId !== undefined && l.kennung !== undefined;

/** Tippregel (Plan 390 A2): freie Löcher bei Direktsaat mehrfach, jedes andere einzeln; immer nur eine Art Auswahl */
export function lochTipp(auswahl: DeckelAuswahl, loch: DeckelLoch, direktsaat: boolean): DeckelAuswahl {
  const nr = loch.lochNr;
  if (direktsaat && saebar(loch)) {
    const ohne = auswahl.gewaehlt.filter((n) => n !== nr);
    const neu = ohne.length < auswahl.gewaehlt.length ? ohne : [...ohne, nr];
    return { gewaehlt: neu.sort((a, b) => a - b) };
  }
  return auswahl.markiert === nr ? { gewaehlt: [] } : { gewaehlt: [], markiert: nr };
}

/** Zusatz je Loch für den Baustein Deckel */
export function deckelWahl(loecher: readonly DeckelLoch[], auswahl: DeckelAuswahl): WahlLoch[] {
  return loecher.map((l) => {
    const name = lochName(l) || 'kein Topf';
    if (l.lochNr === auswahl.markiert)
      return { nr: l.lochNr, gedrueckt: true, art: 'markiert', zustandName: name };
    // inzwischen belegte oder reservierte Löcher fallen weg, wie in der Leiste
    if (auswahl.markiert === undefined && auswahl.gewaehlt.includes(l.lochNr) && saebar(l))
      return { nr: l.lochNr, gedrueckt: true, zustandName: `${name}, gewählt` };
    return { nr: l.lochNr, zustandName: name };
  });
}

/** Inhalt der Leiste unten; ohne gültige Auswahl «leer» (keine Leiste, Plan 390 A7) */
export function lochLeiste({
  a,
  kopf,
  teile,
  auswahl,
  direktsaat,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  auswahl: DeckelAuswahl;
  direktsaat: boolean;
}): LochLeiste {
  const topfCode = (l: DeckelLoch): { verschiebenTopf?: string } =>
    l.kennung !== undefined && !l.ziel ? { verschiebenTopf: `${a.kuerzel}-${l.kennung}` } : {};

  if (auswahl.markiert === undefined) {
    const frei = a.deckel.filter((l) => direktsaat && auswahl.gewaehlt.includes(l.lochNr) && saebar(l));
    const [erstes] = frei;
    if (!erstes) return { art: 'leer' };
    return {
      art: 'saeen',
      nummern: frei.map((l) => l.lochNr),
      text: frei.length === 1 ? '1 Loch säen' : `${String(frei.length)} Löcher säen`,
      ...(frei.length === 1 ? topfCode(erstes) : {}),
    };
  }

  const loch = a.deckel.find((l) => l.lochNr === auswahl.markiert);
  if (!loch) return { art: 'leer' };
  const nr = loch.lochNr;
  if (loch.zustand === 'belegt')
    return {
      art: 'belegt',
      nr,
      titel: [`Loch ${String(nr)}`, loch.kennung ? `Topf ${loch.kennung}` : ''].filter(Boolean).join(' · '),
      pflanzungen: pflanzungenImLoch(a, kopf, teile, loch, topfCode(loch)),
    };

  const reserviertFuer = loch.zustand === 'reserviert' ? reservierungFuer(teile, loch) : undefined;
  const zurueck = loch.netztopfId ? zurueckstellZiel(teile, loch.netztopfId) : undefined;
  const ort =
    loch.kennung !== undefined
      ? `Topf ${loch.kennung} · ${loch.zustand}`
      : loch.abwesend
        ? `Topf ${loch.abwesend}`
        : 'kein Topf';
  return {
    art: 'loch',
    nr,
    titel: `Loch ${String(nr)} · ${ort}`,
    zeile: reserviertFuer
      ? `Reserviert für ${reserviertFuer.sorte}`
      : zurueck
        ? zurueck.besetzt
          ? `Leerer Topf: kommt in ${zurueck.text}, ${zurueck.besetzt} ist besetzt`
          : `Leerer Topf: gehört in ${zurueck.text}`
        : !direktsaat
          ? `Keine Direktsaat in ${a.kennung}`
          : saebar(loch)
            ? 'Zum Säen das Loch antippen'
            : '',
    ...topfCode(loch),
    ...(zurueck ? { zurueckstellen: { netztopfId: zurueck.topf.netztopfId } } : {}),
    ...(reserviertFuer ? { reserviertFuer } : {}),
  };
}

/** alle aktiven Pflanzungen im Loch (Plan 390 A6), die gezeigte zuerst */
function pflanzungenImLoch(
  a: Gefaessansicht,
  kopf: Gefaesskopf,
  teile: Teile,
  loch: DeckelLoch,
  topf: { verschiebenTopf?: string },
): LochPflanzung[] {
  const platzId = ortAufloesen(a.code, (teile ?? {}) as Record<string, readonly unknown[]>)?.platzId;
  const aktive = zeilen<{
    pflanzung_id: string;
    satz_id: string;
    status: string;
    platz_id: string | null;
    loch_nr: number | null;
  }>(teile, 'v_pflanzung_zustand').filter((z) => z.status === 'aktiv');
  const ids = new Set([
    ...(loch.pflanzungId ? [loch.pflanzungId] : []),
    ...(loch.netztopfId && loch.kennung ? pflanzungenImTopf(teile, loch.netztopfId) : []),
    ...aktive
      .filter((z) => z.platz_id === platzId && Number(z.loch_nr) === loch.lochNr)
      .map((z) => z.pflanzung_id),
  ]);
  return [...ids].flatMap((pflanzungId) => {
    const satzId = aktive.find((z) => z.pflanzung_id === pflanzungId)?.satz_id;
    if (!satzId) return [];
    const satz = a.pflanzen.find((p) => p.satzId === satzId);
    return [
      {
        pflanzungId,
        satzId,
        sorte: sorteDesSatzes(teile, satzId) ?? 'Sorte',
        phase: kopf.legende.find((l) => l.satzId === satzId)?.text ?? '',
        keimung: satz?.keimung === true,
        umsetzen: satz?.umsetzen === true,
        ...topf,
      },
    ];
  });
}

/** Pflanze, für die der Topf im Loch reserviert ist */
function reservierungFuer(
  teile: Teile,
  loch: DeckelLoch,
): { pflanzungId: string; sorte: string } | undefined {
  // der Topf eines abwesenden Heimlochs steht anderswo und zeigt dort seine Reservierung
  if (loch.kennung === undefined) return undefined;
  const r = zeilen<{ pflanzung_id: string; netztopf_id: string }>(teile, 'v_reservierung_aktiv').find(
    (x) => x.netztopf_id === loch.netztopfId,
  );
  const satzId = zeilen<{ pflanzung_id: string; satz_id: string }>(teile, 'v_pflanzung_zustand').find(
    (z) => z.pflanzung_id === r?.pflanzung_id,
  )?.satz_id;
  if (!r || !satzId) return undefined;
  return { pflanzungId: r.pflanzung_id, sorte: sorteDesSatzes(teile, satzId) ?? 'Sorte' };
}
