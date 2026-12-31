// Würfel in der Anzuchtbox verschieben (Issue #389, Plan 389 Testliste «Fixture», Entscheid 0058 Punkt 7). Baut auf
// tests/fixtures/wuerfelwahl.ts auf (A3 mit Vilma F1 auf 1.1 und 1.2), ohne diese Datei zu ändern (Plan 389 A13).
// Gemeinsam für Unit und E2E. Keine Personendaten.
//
// Werte, auf die die Tests rechnen:
// - VERSCHIEB_JETZT = WAHL_JETZT (Do 7.1.2027 09:00 Zürich): Keimprüfung von Vilma offen.
// - Würfel im Raster 5 × 5: 1.1 = 1, 1.2 = 2, 1.3 = 3, 2.4 = 9, 3.1 = 11.
// - Ereignis wuerfel_verschieben {box_platz_id, von_wuerfel_nr, nach_wuerfel_nr} nur an der Pflanzung (ohne satz_id,
//   platz_id, netztopf_id; Plan 389 A3) im Bündelteil ereignis_pflanzung; pflanzung.wuerfel_nr bleibt der Startplatz.
import { uid, type Teile } from './regal.ts';
import { A3, a3MitVilma, PFLANZUNG_W, WAHL_JETZT } from './wuerfelwahl.ts';

export const VERSCHIEB_JETZT = WAHL_JETZT;

/** Würfelnummern der Fälle (5 × 5) */
export const W = { w11: 1, w12: 2, w13: 3, w24: 9, w31: 11 } as const;

/** feste id je Ereignis der Fixture */
export const wuerfelEreignisId = (k: number) => uid('8e', 3890 + k);

/** Zeile wuerfel_verschieben wie im Bündelteil ereignis_pflanzung */
export function wuerfelEreignis(e: {
  id: string;
  pflanzungId: string;
  boxPlatzId: string;
  von: number;
  nach: number;
  gilt_ab: string;
  storniert?: boolean;
}): Record<string, unknown> {
  return {
    id: e.id,
    client_id: e.id,
    typ: 'wuerfel_verschieben',
    pflanzung_id: e.pflanzungId,
    satz_id: null,
    platz_id: null,
    netztopf_id: null,
    daten: { box_platz_id: e.boxPlatzId, von_wuerfel_nr: e.von, nach_wuerfel_nr: e.nach },
    gilt_ab: e.gilt_ab,
    client_zeit: e.gilt_ab,
    erfasst_am: e.gilt_ab,
    storniert_am: e.storniert ? '2027-01-07T07:30:00.000Z' : null,
  };
}

export interface Schritt {
  von: number;
  nach: number;
  storniert?: boolean;
  /** Pflanzung, Standard Vilma auf 1.1 */
  pflanzungId?: string;
  /** Box im Ereignis, Standard A3 */
  boxPlatzId?: string;
  gilt_ab?: string;
  id?: string;
}

/** Ereignisse wuerfel_verschieben in die Teile (Bündelteil ereignis_pflanzung); Zeiten am 6.1. im Stundentakt */
export function verschiebungenDazu(t: Teile, schritte: readonly Schritt[]): Teile {
  schritte.forEach((s, i) => {
    (t['ereignis_pflanzung'] ??= []).push(
      wuerfelEreignis({
        id: s.id ?? wuerfelEreignisId(i + 1),
        pflanzungId: s.pflanzungId ?? PFLANZUNG_W.vilma11,
        boxPlatzId: s.boxPlatzId ?? A3,
        von: s.von,
        nach: s.nach,
        gilt_ab: s.gilt_ab ?? `2027-01-06T${String(10 + i).padStart(2, '0')}:00:00.000Z`,
        ...(s.storniert ? { storniert: true } : {}),
      }),
    );
  });
  return t;
}

/** A3 mit Vilma F1 auf 1.1 und 1.2 und den Verschiebungen (Standard: Vilma von 1.1) */
export function a3Verschoben(
  schritte: readonly Schritt[],
  optionen?: Parameters<typeof a3MitVilma>[0],
): Teile {
  return verschiebungenDazu(a3MitVilma(optionen), schritte);
}
