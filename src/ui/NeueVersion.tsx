// Hinweis «Neue Version, neu laden» in Heute (docs/spec/05_masken.md 3.1 und 5) und Zeile «Neue Version bereit» in allen
// Masken (Entscheid 0049)
import { useState } from 'react';
import { useAblaufOffen } from '../ablauf/offen.ts';
import { Button } from './bausteine/Button.tsx';
import { Notice } from './bausteine/Notice.tsx';
import { useNeueVersion } from './dienst.tsx';
import { zeileNeueVersion } from './neueVersion.ts';
import type { Route } from './router.ts';

function NeuLaden() {
  const { uebernehmen } = useNeueVersion();
  const [laedt, setLaedt] = useState(false);
  return (
    <Button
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
