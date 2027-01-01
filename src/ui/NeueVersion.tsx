// Hinweis «Neue Version, neu laden» in Heute (docs/spec/05_masken.md 3.1 und 5) und Zeile «Neue Version bereit» in allen
// Masken (Entscheid 0049); Suche in Info (Entscheid 0050)
import { useState } from 'react';
import { useAblaufOffen } from '../ablauf/offen.ts';
import { Button } from './bausteine/Button.tsx';
import { Notice } from './bausteine/Notice.tsx';
import { useNeueVersion } from './dienst.tsx';
import { zeileNeueVersion, type SuchErgebnis } from './neueVersion.ts';
import { kurzhash } from '../version.ts';
import type { Route } from './router.ts';

function NeuLaden() {
  const { uebernehmen } = useNeueVersion();
  const [laedt, setLaedt] = useState(false);
  return (
    <Button
      symbol="erneut"
      variant="secondary"
      size="compact"
      disabled={laedt}
      onClick={() => {
        setLaedt(true);
        void uebernehmen();
      }}
    >
      Neu laden
    </Button>
  );
}

export function NeueVersionHinweis() {
  return <Notice title="Neue Version, neu laden" action={<NeuLaden />} />;
}

/** im App-Rahmen je Route neu eingehängt, damit der Ablauf-Stand beim Wechsel der Maske frisch gelesen wird */
export function NeueVersionZeile({ route, ladenErlaubt }: { route: Route; ladenErlaubt: boolean }) {
  const { wartet } = useNeueVersion();
  const ablaufOffen = useAblaufOffen();
  const zeile = zeileNeueVersion({ route, neueVersionWartet: wartet, ablaufOffen, ladenErlaubt });
  if (!zeile) return null;
  return (
    <div className="hv-neue-version">
      <Notice kompakt title="Neue Version bereit" {...(zeile === 'laden' ? { action: <NeuLaden /> } : {})}>
        {zeile === 'in_heute' ? 'In Heute laden' : zeile === 'nach_ablauf' ? 'Nach dem Ablauf laden' : null}
      </Notice>
    </div>
  );
}

interface SuchText {
  titel: string;
  text?: string;
}

function suchText(e: SuchErgebnis): SuchText {
  switch (e.art) {
    case 'bereit':
      return { titel: 'Neue Version gefunden', text: 'Die Zeile ganz oben zeigt, wie du sie lädst.' };
    case 'aktuell':
      return {
        titel: 'Du hast die neueste Version',
        text: 'Eine eben veröffentlichte Version kann bis zu 10 Minuten brauchen, bis sie hier ankommt.',
      };
    case 'unterwegs':
      return {
        titel: `Version ${kurzhash(e.commit)} ist unterwegs`,
        text: 'Sie ist veröffentlicht, aber noch nicht auf diesem Gerät. Suche in 10 Minuten nochmals.',
      };
    case 'kein_netz':
      return { titel: 'Kein Netz, Suche nicht möglich' };
  }
}

/** Knopf «Nach neuer Version suchen» mit Ergebnis (Info, Entscheid 0050) */
export function VersionSuchen() {
  const { suchen, wartet } = useNeueVersion();
  const [sucht, setSucht] = useState(false);
  const [ergebnis, setErgebnis] = useState<SuchErgebnis>();
  // kommt nach der Suche doch noch eine Version, gilt sie statt des alten Ergebnisses
  const gilt: SuchErgebnis | undefined = ergebnis && wartet ? { art: 'bereit' } : ergebnis;
  const anzeige: SuchText | undefined = sucht ? { titel: 'Suche läuft' } : gilt ? suchText(gilt) : undefined;
  return (
    <>
      <Button
        symbol="suchen"
        variant="secondary"
        block
        disabled={sucht}
        onClick={() => {
          setSucht(true);
          setErgebnis(undefined);
          void suchen()
            .then(setErgebnis)
            .finally(() => setSucht(false));
        }}
      >
        Nach neuer Version suchen
      </Button>
      {anzeige ? (
        <Notice tone={!sucht && gilt?.art === 'kein_netz' ? 'warn' : 'info'} title={anzeige.titel}>
          {anzeige.text}
        </Notice>
      ) : null}
    </>
  );
}
