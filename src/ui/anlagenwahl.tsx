// Anlagenauswahl (Konzept 5.1, Plan 327 A9): erscheint mit der zweiten echten Anlage, gerätelokal gespeichert
// (localStorage, keine Personendaten), Vorgabe ist die Hauptanlage. Baustein Choice mit Segmenten (Choice.md).
import { useState } from 'react';
import { echteAnlagen } from '../domain/anlage/gruppen.ts';
import { hauptanlage, type AnlageZeile, type Teile } from '../domain/anlage/teile.ts';
import { Choice } from './bausteine/Choice.tsx';

const SCHLUESSEL = 'hv-anlage';

function gespeichert(): string | undefined {
  try {
    return window.localStorage.getItem(SCHLUESSEL) ?? undefined;
  } catch {
    return undefined;
  }
}

export interface Anlagenwahl {
  /** zwei oder mehr echte Anlagen */
  zeigen: boolean;
  echte: AnlageZeile[];
  /** gewählte echte Anlage, sonst die Hauptanlage; ohne echte Anlage undefined */
  anlage: AnlageZeile | undefined;
  waehlen: (kuerzel: string) => void;
}

export function useAnlagenwahl(teile: Teile): Anlagenwahl {
  const [kuerzel, setKuerzel] = useState(gespeichert);
  const echte = echteAnlagen(teile);
  const zeigen = echte.length > 1;
  // mit einer echten Anlage gilt die bisherige Vorgabe, eine alte Wahl bleibt ohne Wirkung (AT-AK8)
  const anlage = (zeigen ? echte.find((a) => a.kuerzel === kuerzel) : undefined) ?? hauptanlage(teile);
  return {
    zeigen,
    echte,
    anlage,
    waehlen: (k) => {
      setKuerzel(k);
      try {
        window.localStorage.setItem(SCHLUESSEL, k);
      } catch {
        // ohne Speicher gilt die Wahl bis zum Verlassen der Maske
      }
    },
  };
}

/** Segmente «R», «AT»; mit mehr als drei Anlagen als Raster; mit einer echten Anlage nichts */
export function Anlagenauswahl({ wahl }: { wahl: Anlagenwahl }) {
  if (!wahl.zeigen) return null;
  return (
    <Choice
      label="Anlage"
      einzeln
      zeile
      segmente={wahl.echte.length <= 3}
      raster={wahl.echte.length > 3}
      optionen={wahl.echte.map((a) => ({ wert: a.kuerzel, titel: a.kuerzel }))}
      gewaehlt={wahl.anlage ? [wahl.anlage.kuerzel] : []}
      onWahl={wahl.waehlen}
    />
  );
}
