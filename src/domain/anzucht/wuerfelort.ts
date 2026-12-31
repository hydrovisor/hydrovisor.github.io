// Würfel in der Anzuchtbox verschieben (Issue #389, Plan 389, Entscheid 0058 Punkt 7; R6.3, R6.4, R8.3). Das Ereignis
// `wuerfel_verschieben` ändert nur den Würfel: Der Ort in v_pflanzung_zustand bleibt, die Pflanzung bleibt in der Box,
// `pflanzung.wuerfel_nr` bleibt der Startplatz. Rückgängig ist ein Storno (rueckgaengigVorgang()). Rein, ohne Uhr.
import { zeilen, type Teile } from '../anlage/teile.ts';
import type { Verstoss, Vorgang } from '../datenpfad/erfassung.ts';
import { sorteDesSatzes } from '../pflanzung/topf.ts';
import type { Zeitzone } from '../zeit.ts';
import { wuerfelBelegung, wuerfelplatz, wuerfelZahl } from './wuerfel.ts';

export interface WuerfelVerschiebEingabe {
  pflanzungId: string;
  boxPlatzId: string;
  nachNr: number;
}

function pruefen(
  teile: Teile,
  e: WuerfelVerschiebEingabe,
): { verstoesse: Verstoss[]; von?: number; sorte: string; ziel: string } {
  const kennung =
    zeilen<{ id: string; kennung: string }>(teile, 'platz').find((p) => p.id === e.boxPlatzId)?.kennung ??
    'der Box';
  const { raster, belegt, ohneNummer } = wuerfelBelegung(teile, e.boxPlatzId);
  const nein = (feld: string, grund: string, sorte = 'Sorte') => ({
    verstoesse: [{ feld, grund }],
    sorte,
    ziel: '',
  });
  const ohne = ohneNummer.find((p) => p.pflanzungId === e.pflanzungId);
  if (ohne) {
    const sorte = sorteDesSatzes(teile, ohne.satzId) ?? 'Sorte';
    return nein('pflanzungId', `${sorte} hat keinen Würfelplatz`, sorte);
  }
  const jetzt = belegt.find((b) => b.pflanzungId === e.pflanzungId);
  if (!jetzt) return nein('pflanzungId', `Pflanze ist nicht mehr in ${kennung}`);
  if (!Number.isInteger(e.nachNr) || e.nachNr < 1 || e.nachNr > wuerfelZahl(raster))
    return nein(
      'nachNr',
      `Würfel ${String(e.nachNr)} liegt ausserhalb von ${kennung} (${String(raster.reihen)} × ${String(raster.plaetzeJeReihe)})`,
      jetzt.sorte,
    );
  const ziel = wuerfelplatz(e.nachNr, raster).text;
  if (jetzt.nr === e.nachNr) return nein('nachNr', `Pflanze steht schon auf ${ziel}`, jetzt.sorte);
  if (belegt.some((b) => b.nr === e.nachNr))
    return nein('nachNr', `Würfel ${ziel} in ${kennung} ist belegt`, jetzt.sorte);
  return { verstoesse: [], von: jetzt.nr, sorte: jetzt.sorte, ziel };
}

/** nur Pflanzungen noch in der Box mit Würfelplatz, nur auf einen freien Würfel derselben Box (R6.4) */
export function wuerfelVerschiebenPruefen(teile: Teile, e: WuerfelVerschiebEingabe): Verstoss[] {
  return pruefen(teile, e).verstoesse;
}

/** ein Ereignis `wuerfel_verschieben` an der Pflanzung; bei einem Verstoss leer */
export function wuerfelVerschiebenVorgang(
  teile: Teile,
  e: WuerfelVerschiebEingabe,
  ids: () => string,
  jetzt: Date,
  zeitzone: Zeitzone,
): { vorgang: Vorgang; text: string } {
  void zeitzone;
  const p = pruefen(teile, e);
  if (p.von === undefined) return { vorgang: [], text: '' };
  const id = ids();
  return {
    vorgang: [
      {
        art: 'neu',
        tabelle: 'ereignis',
        felder: {
          id,
          client_id: id,
          typ: 'wuerfel_verschieben',
          pflanzung_id: e.pflanzungId,
          gilt_ab: jetzt.toISOString(),
          daten: { box_platz_id: e.boxPlatzId, von_wuerfel_nr: p.von, nach_wuerfel_nr: e.nachNr },
        },
      },
    ],
    text: `${p.sorte} auf ${p.ziel} verschoben`,
  };
}
