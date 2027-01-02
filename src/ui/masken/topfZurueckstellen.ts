// Leeren Topf von der Station zurückstellen (Issue #414, Plan 414): schreibt mit dem Tipp auf die Taste in der Leiste und
// meldet mit «Rückgängig machen». Muster wie wuerfelVerschieben.ts.
import { useRef, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import { rueckgaengigVorgang } from '../../domain/datenpfad/erfassung.ts';
import { zurueckstellVorgang } from '../../domain/pflanzung/zurueckstellen.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { useMelden } from '../meldung.tsx';

export function useTopfZurueckstellen(teile: Teile, onGespeichert: () => void) {
  const melden = useMelden();
  const [sendet, setSendet] = useState(false);
  // die Meldung gilt nur für den Topf, bei dem sie entstand
  const [fehler, setFehler] = useState<{ netztopfId: string; text: string }>();
  const sperre = useRef(false);
  const vorgangFuer = useRef<{ netztopfId: string; r: ReturnType<typeof zurueckstellVorgang> } | undefined>(
    undefined,
  );

  async function zurueckstellen(netztopfId: string): Promise<void> {
    if (sperre.current) return;
    sperre.current = true;
    setSendet(true);
    try {
      const jetzt = new Date(Date.now());
      // dieselbe Eingabe wiederholt denselben Vorgang mit derselben client_id (TO2)
      const r =
        vorgangFuer.current?.netztopfId === netztopfId
          ? vorgangFuer.current.r
          : zurueckstellVorgang(teile, netztopfId, neueClientId, jetzt);
      if (r.vorgang.length === 0) return;
      vorgangFuer.current = { netztopfId, r };
      const antwort = await schreiben(r.vorgang, { jetzt, zeitzone: ZEITZONE });
      if (antwort.status !== 'gespeichert') {
        setFehler({
          netztopfId,
          text: antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Schon anders gespeichert',
        });
        return;
      }
      vorgangFuer.current = undefined;
      setFehler(undefined);
      melden({ text: r.text, rueckgaengig: rueckgaengigVorgang(r.vorgang) });
      onGespeichert();
    } finally {
      sperre.current = false;
      setSendet(false);
    }
  }

  return { sendet, fehler, zurueckstellen };
}
