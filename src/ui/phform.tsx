// Form des pH-Minus (Entscheid 0051, Plan 370 A1): eine Wahl für Messmaske, Zeile 12 und Blatt «Nachfüllen»,
// gerätelokal gespeichert (localStorage, keine Personendaten), Vorgabe flüssig. Baustein Choice mit Segmenten.
import { useState } from 'react';
import type { PhForm } from '../domain/ph-minus.ts';
import { Choice } from './bausteine/Choice.tsx';

const SCHLUESSEL = 'hv-ph-form';

const FORMEN: readonly { wert: PhForm; titel: string; einheit: string }[] = [
  { wert: 'fluessig', titel: 'Flüssig (ml)', einheit: 'ml' },
  { wert: 'pulver', titel: 'Pulver (mg)', einheit: 'mg' },
];

function gespeichert(): PhForm {
  try {
    return window.localStorage.getItem(SCHLUESSEL) === 'pulver' ? 'pulver' : 'fluessig';
  } catch {
    return 'fluessig';
  }
}

export function usePhForm(): [PhForm, (form: PhForm) => void] {
  const [form, setForm] = useState(gespeichert);
  return [
    form,
    (neu) => {
      setForm(neu);
      try {
        window.localStorage.setItem(SCHLUESSEL, neu);
      } catch {
        // ohne Speicher gilt die Wahl bis zum Verlassen der Maske
      }
    },
  ];
}

export function PhFormWahl({
  form,
  onWahl,
  kurz,
  gesperrt,
}: {
  form: PhForm;
  onWahl: (form: PhForm) => void;
  /** nur «ml» und «mg», wo die Zeile knapp ist; der zugängliche Name bleibt gleich */
  kurz?: boolean;
  gesperrt?: boolean;
}) {
  return (
    <Choice
      label="Form pH-Minus"
      einzeln
      zeile
      segmente
      optionen={FORMEN.map((f) => ({
        wert: f.wert,
        ...(kurz ? { titel: f.einheit, name: f.titel } : { titel: f.titel }),
        ...(gesperrt ? { deaktiviert: true } : {}),
      }))}
      gewaehlt={[form]}
      onWahl={(w) => onWahl(w as PhForm)}
    />
  );
}
