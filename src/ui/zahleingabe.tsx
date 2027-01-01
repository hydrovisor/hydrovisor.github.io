import { useState } from 'react';
import { Button } from './bausteine/Button.tsx';
import { NumPad, type Taste } from './bausteine/NumPad.tsx';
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
  const [puffer, setPuffer] = useState(start === undefined ? '' : start.toFixed(dezimalen));
  function tippen(t: Taste) {
    if (t === 'weiter') {
      const w = Number(puffer);
      onFertig(puffer === '' || !Number.isFinite(w) ? undefined : w);
      return;
    }
    setPuffer((p) => {
      if (t === 'leeren') return '';
      if (t === 'zurueck') return p.slice(0, -1);
      if (t === 'minus' || t === 'plus') {
        const w = Math.max(0, (Number(p) || 0) + (t === 'plus' ? schritt : -schritt));
        return w.toFixed(dezimalen);
      }
      if (t === '.') return p.includes('.') || dezimalen === 0 ? p : `${p || '0'}.`;
      const [, nach = ''] = p.split('.');
      if (p.includes('.') && nach.length >= dezimalen) return p;
      return p.length >= 6 ? p : `${p}${t}`;
    });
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
