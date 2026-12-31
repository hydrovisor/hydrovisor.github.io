// Verschieben eines Würfels in der Anzuchtbox (Issue #389, Plan 389): schreibt mit dem Tipp auf den freien Würfel,
// meldet mit «Rückgängig machen» und rechnet bis zum neuen Bündel mit teileNach() auf den gespeicherten Vorgängen.
import { useMemo, useRef, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import {
  wuerfelVerschiebenPruefen,
  wuerfelVerschiebenVorgang,
  type WuerfelVerschiebEingabe,
} from '../../domain/anzucht/wuerfelort.ts';
import { rueckgaengigVorgang, type Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { teileNach } from '../../domain/phasen/ende.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { useMelden } from '../meldung.tsx';

const uhrJetzt = () => new Date(Date.now());

export interface WuerfelVerschieben {
  /** Bündelteile mit den eben gespeicherten Verschiebungen */
  teile: Teile;
  sendet: boolean;
  fehler: string | undefined;
  fehlerLeeren: () => void;
  /** true, wenn gespeichert */
  verschieben: (e: WuerfelVerschiebEingabe) => Promise<boolean>;
}

export function useWuerfelVerschieben(basis: Teile, jetzt: Date): WuerfelVerschieben {
  const melden = useMelden();
  // teileNach() ist je client_id idempotent: die Vorgänge dürfen auch nach dem Nachladen stehen bleiben
  const [gespeichert, setGespeichert] = useState<Vorgang>([]);
  const [fehler, setFehler] = useState<string>();
  const [sendet, setSendet] = useState(false);
  const sperre = useRef(false);
  const vorgangFuer = useRef<
    { schluessel: string; r: ReturnType<typeof wuerfelVerschiebenVorgang> } | undefined
  >(undefined);
  const teile = useMemo(
    () => (basis && gespeichert.length > 0 ? teileNach(basis, gespeichert, jetzt, ZEITZONE) : basis),
    [basis, gespeichert, jetzt],
  );

  async function verschieben(e: WuerfelVerschiebEingabe): Promise<boolean> {
    if (sperre.current) return false;
    const [verstoss] = wuerfelVerschiebenPruefen(teile, e);
    if (verstoss) {
      setFehler(verstoss.grund);
      return false;
    }
    sperre.current = true;
    setSendet(true);
    try {
      const jetztSenden = uhrJetzt();
      const schluessel = JSON.stringify(e);
      // dieselbe Eingabe wiederholt denselben Vorgang mit derselben client_id (TO2)
      const r =
        vorgangFuer.current?.schluessel === schluessel
          ? vorgangFuer.current.r
          : wuerfelVerschiebenVorgang(teile, e, neueClientId, jetztSenden, ZEITZONE);
      vorgangFuer.current = { schluessel, r };
      const antwort = await schreiben(r.vorgang, { jetzt: jetztSenden, zeitzone: ZEITZONE });
      if (antwort.status !== 'gespeichert') {
        setFehler(antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Schon anders gespeichert');
        return false;
      }
      vorgangFuer.current = undefined;
      setFehler(undefined);
      setGespeichert((v) => [...v, ...r.vorgang]);
      const zurueck = rueckgaengigVorgang(r.vorgang);
      melden({
        text: r.text,
        rueckgaengig: zurueck,
        nachRueckgaengig: () => setGespeichert((v) => [...v, ...zurueck]),
      });
      return true;
    } finally {
      sperre.current = false;
      setSendet(false);
    }
  }

  return { teile, sendet, fehler, fehlerLeeren: () => setFehler(undefined), verschieben };
}
