import { useState } from 'react';
import { Button } from './bausteine/Button.tsx';
import { NumPad, type Taste } from './bausteine/NumPad.tsx';
import { eingabeStart, tasteAnwenden } from './zahleingabe-taste.ts';
import './ansatz.css';

/** Ziffernblock für «Menge ändern», die Ziel-EC und pH-Minus im Blatt «Nachfüllen» (R4.6, Prüferbefund 8) */
export function ZahlEingabe({
  titel,
  start,
  dezimalen,
  schritt,
  onFertig,
}: {
  titel: string;
  /** ohne Startwert leer */
  start?: number | undefined;
  dezimalen: number;
  schritt: number;
  onFertig: (wert: number | undefined) => void;
}) {
  const [{ puffer }, setEingabe] = useState(() => eingabeStart(start, dezimalen));
  function tippen(t: Taste) {
    if (t === 'weiter') {
      const w = Number(puffer);
      onFertig(puffer === '' || !Number.isFinite(w) ? undefined : w);
      return;
    }
    setEingabe((e) => tasteAnwenden(e, t, { dezimalen, schritt }));
  }
  return (
    <div className="hv-ansatz-zahl">
      <p className="hv-ansatz-zahl-titel">{titel}</p>
      <NumPad
        onTaste={tippen}
        echo={puffer || '–'}
        schritt={schritt}
        speichern={
          <div className="hv-ansatz-frage">
            <Button
              symbol="schliessen"
              variant="secondary"
              className="hv-btn-gestapelt"
              onClick={() => onFertig(undefined)}
            >
              Abbrechen
            </Button>
            <Button symbol="haken" className="hv-btn-gestapelt" onClick={() => tippen('weiter')}>
              Übernehmen
            </Button>
          </div>
        }
      />
    </div>
  );
}
