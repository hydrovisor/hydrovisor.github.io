// Lochbild der Maske «Gefäss» als Auswahl (Plan 390, Entscheid 0058 Punkt 8): freie Löcher zum Säen wählen, wo
// Direktsaat möglich ist; ein belegtes Loch zeigt seine Handlungen. Die Leiste unten steht nur mit einer Auswahl, damit
// «Messen» die Haupttaste bleibt (A7).
import { useEffect, useState, type ReactNode } from 'react';
import type { Gefaessansicht } from '../../domain/anlage/gefaess.ts';
import type { Gefaesskopf } from '../../domain/anlage/gefaesskopf.ts';
import {
  deckelWahl,
  direktsaatAmPlatz,
  lochLeiste,
  lochTipp,
  type DeckelAuswahl,
} from '../../domain/anlage/lochwahl.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import { ortAufloesen } from '../../domain/ort.ts';
import { deckelReihen, lochArt, lochText } from '../../domain/pflanzung/topf.ts';
import { Button } from '../bausteine/Button.tsx';
import { Deckel } from '../bausteine/Deckel.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import type { SymbolName } from '../../domain/symbole.ts';
import { Symbol } from '../bausteine/Symbol.tsx';
import { hashZu, type Route } from '../router.ts';
import { useTopfZurueckstellen } from './topfZurueckstellen.ts';

const platzVon = (a: Gefaessansicht, teile: Teile) =>
  ortAufloesen(a.code, (teile ?? {}) as Record<string, readonly unknown[]>)?.platzId;

/**
 * Lochbild des Gefässes mit Pflanzen (Plan 33, Plan 343): ein belegtes Loch zeigt das Kürzel der Sorte auf der
 * Phasenfarbe. `children` ist die Legende daneben.
 */
export function DeckelAnsicht({
  a,
  kopf,
  teile,
  auswahl,
  onAuswahl,
  children,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  auswahl: DeckelAuswahl;
  onAuswahl: (neu: DeckelAuswahl) => void;
  children?: ReactNode;
}) {
  // Mit der Auswahl erscheint die Leiste: das getippte Loch rollt darüber (scroll-padding in app.css)
  const [zuletzt, setZuletzt] = useState<number>();
  useEffect(() => {
    if (zuletzt !== undefined)
      document
        .querySelector(`.hv-gefaess-deckel [aria-label^="Loch ${String(zuletzt)},"]`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [zuletzt]);
  const platzId = platzVon(a, teile);
  if (!platzId) return null;
  const direktsaat = direktsaatAmPlatz(teile, platzId);
  const legende = new Map(kopf.legende.map((l) => [l.satzId, l]));
  const wahl = new Map(deckelWahl(a.deckel, auswahl).map((w) => [w.nr, w]));
  return (
    <section className="hv-gefaess-deckel" aria-label="Deckel">
      {kopf.deckelTitel ? <p className="hv-frist-titel">{kopf.deckelTitel}</p> : null}
      <div className="hv-gefaess-lochbild">
        <Deckel
          reihen={deckelReihen(teile, platzId)}
          loecher={a.deckel.map((l) => {
            const sorte = l.pflanzungId && l.satzId ? legende.get(l.satzId) : undefined;
            const text = sorte ? `${l.fremd ? '↔' : ''}${sorte.kuerzel}` : lochText(l);
            const w = wahl.get(l.lochNr);
            const gewaehlt = w?.gedrueckt === true && w.art === undefined;
            const art = w?.art ?? lochArt(l);
            return {
              nr: l.lochNr,
              zustand: gewaehlt ? ('gewaehlt' as const) : l.zustand,
              gedrueckt: w?.gedrueckt === true,
              ...(w ? { zustandName: w.zustandName } : {}),
              ...(text !== undefined ? { text } : {}),
              ...(sorte ? { pflanze: { phase: sorte.phase, muster: sorte.muster } } : {}),
              ...(art ? { art } : {}),
            };
          })}
          onLoch={(nr) => {
            const loch = a.deckel.find((l) => l.lochNr === nr);
            if (!loch) return;
            setZuletzt(nr);
            onAuswahl(lochTipp(auswahl, loch, direktsaat));
          }}
        />
        {children}
      </div>
    </section>
  );
}

function Taste({
  route,
  symbol,
  haupt,
  children,
}: {
  route: Route;
  symbol: SymbolName;
  haupt?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      className={`hv-btn ${haupt ? 'hv-btn-primary' : 'hv-btn-secondary hv-btn-compact'}`}
      href={hashZu(route)}
    >
      <Symbol name={symbol} />
      {children}
    </a>
  );
}

/**
 * Leiste unten zum gewählten Loch, gleiche Klassen wie in der Box (Wuerfelraster.md): Links in die Masken; nur
 * «Zurückstellen» eines leeren Topfs von der Station schreibt sofort (Plan 414)
 */
export function Lochleiste({
  a,
  kopf,
  teile,
  auswahl,
  onAuswahl,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  auswahl: DeckelAuswahl;
  onAuswahl: (neu: DeckelAuswahl) => void;
}) {
  const topf = useTopfZurueckstellen(teile, () => onAuswahl({ gewaehlt: [] }));
  const platzId = platzVon(a, teile);
  if (!platzId) return null;
  const l = lochLeiste({ a, kopf, teile, auswahl, direktsaat: direktsaatAmPlatz(teile, platzId) });
  if (l.art === 'leer') return null;
  const zurueck = l.art === 'loch' ? l.zurueckstellen : undefined;
  const verschieben = (topf: string | undefined) =>
    topf ? (
      <Taste symbol="verschieben" route={{ name: 'verschieben', topf }}>
        Verschieben
      </Taste>
    ) : null;
  if (l.art === 'saeen')
    return (
      <section className="hv-wuerfelleiste" aria-label="Auswahl">
        <span className="hv-wuerfel-handlungen">
          <Taste
            symbol="saeen"
            route={{ name: 'saeen', ziel: a.code, von: 'gefaess', loecher: l.nummern }}
            haupt
          >
            {l.text}
          </Taste>
          {verschieben(l.verschiebenTopf)}
        </span>
      </section>
    );
  return (
    <section className="hv-wuerfelleiste" aria-label="Auswahl">
      <h2 className="hv-wuerfelleiste-titel">{l.titel}</h2>
      {l.art === 'belegt' ? (
        l.pflanzungen.map((p) => (
          <div key={p.pflanzungId} className="hv-wuerfelleiste-eintrag">
            <p>{[p.sorte, p.phase].filter(Boolean).join(' · ')}</p>
            <span className="hv-wuerfel-handlungen">
              {p.keimung ? (
                <Taste symbol="keimung" route={{ name: 'keimung', satz: p.satzId }}>
                  Keimung prüfen
                </Taste>
              ) : null}
              {p.umsetzen ? (
                <Taste symbol="umsetzen" route={{ name: 'umsetzen', satz: p.satzId }}>
                  Umsetzen
                </Taste>
              ) : null}
              {verschieben(p.verschiebenTopf)}
              <Taste symbol="pflanze" route={{ name: 'pflanze', pflanzung: p.pflanzungId }}>
                Pflanze öffnen
              </Taste>
            </span>
          </div>
        ))
      ) : (
        <div className="hv-wuerfelleiste-eintrag">
          {l.zeile ? <p>{l.zeile}</p> : null}
          {zurueck && topf.fehler?.netztopfId === zurueck.netztopfId ? (
            <Notice kompakt tone="danger">
              {topf.fehler.text}
            </Notice>
          ) : null}
          {l.verschiebenTopf || l.reserviertFuer || zurueck ? (
            <span className="hv-wuerfel-handlungen">
              {zurueck ? (
                <Button
                  symbol="verschieben"
                  variant="secondary"
                  size="compact"
                  disabled={topf.sendet}
                  onClick={() => void topf.zurueckstellen(zurueck.netztopfId)}
                >
                  Zurückstellen
                </Button>
              ) : null}
              {verschieben(l.verschiebenTopf)}
              {l.reserviertFuer ? (
                <Taste symbol="pflanze" route={{ name: 'pflanze', pflanzung: l.reserviertFuer.pflanzungId }}>
                  Pflanze öffnen
                </Taste>
              ) : null}
            </span>
          ) : null}
        </div>
      )}
    </section>
  );
}
