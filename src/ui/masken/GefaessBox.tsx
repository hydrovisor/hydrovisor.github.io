// Anzuchtbox in der Maske «Gefäss» (05_masken.md 3.3; Plan 388, Entscheid 0058): zuerst das Feld, dann die Handlung.
// Das Würfelraster steht zuoberst; freie Würfel sind wählbar, ein belegter Würfel zeigt in der Leiste unten seine
// Pflanze mit ihren Handlungen. Es gilt immer nur eine Auswahl (A7).
import { Symbol } from '../bausteine/Symbol.tsx';
import { useEffect, type ReactNode } from 'react';
import type { Gefaessansicht } from '../../domain/anlage/gefaess.ts';
import type { Gefaesskopf } from '../../domain/anlage/gefaesskopf.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import { wuerfelBelegung, wuerfelRaster } from '../../domain/anzucht/wuerfel.ts';
import {
  boxLeiste,
  boxRasterWahl,
  naechsteWahl,
  verschiebRasterWahl,
} from '../../domain/anzucht/wuerfelwahl.ts';
import { ortAufloesen } from '../../domain/ort.ts';
import { Button } from '../bausteine/Button.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Wuerfelraster } from '../bausteine/Wuerfelraster.tsx';
import { hashZu } from '../router.ts';
import type { WuerfelVerschieben } from './wuerfelVerschieben.ts';

export interface BoxAuswahl {
  gewaehlt: readonly number[];
  markiert?: number;
  /** Pflanzung, für die ein freier Würfel gesucht wird (Plan 389) */
  verschieben?: { pflanzungId: string };
}

const platzVon = (a: Gefaessansicht, teile: Teile) =>
  ortAufloesen(a.code, teile as Record<string, readonly unknown[]>)?.platzId;

/** Sorte, Phase und Handlungen eines Satzes in der Box; «Keimung prüfen» nur, solange die Prüfung offen ist */
function Handlungen({
  a,
  kopf,
  satzId,
  pflanzungId,
  onVerschieben,
  children,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  satzId: string;
  pflanzungId: string;
  /** nur in der Leiste eines belegten Würfels, solange ein Würfel frei ist */
  onVerschieben?: (() => void) | undefined;
  children: (phase: string) => ReactNode;
}) {
  const i = a.pflanzen.findIndex((p) => p.satzId === satzId);
  return (
    <>
      {children(kopf.legende[i]?.text ?? '')}
      <span className="hv-wuerfel-handlungen">
        {a.pflanzen[i]?.keimung ? (
          <a
            className="hv-btn hv-btn-secondary hv-btn-compact"
            href={hashZu({ name: 'keimung', satz: satzId })}
          >
            <Symbol name="keimung" />
            Keimung prüfen
          </a>
        ) : null}
        {onVerschieben ? (
          <Button symbol="verschieben" variant="secondary" size="compact" onClick={onVerschieben}>
            Verschieben
          </Button>
        ) : null}
        <a
          className="hv-btn hv-btn-secondary hv-btn-compact"
          href={hashZu({ name: 'pflanze', pflanzung: pflanzungId })}
        >
          <Symbol name="pflanze" />
          Pflanze öffnen
        </a>
      </span>
    </>
  );
}

/** Würfelplätze (Issue #319, Entscheid 0041): Raster, Sorten je Marke, Pflanzungen ohne Würfelplatz je Satz */
export function BoxAnsicht({
  a,
  kopf,
  teile,
  auswahl,
  onAuswahl,
  wuerfel,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  auswahl: BoxAuswahl;
  onAuswahl: (neu: BoxAuswahl) => void;
  wuerfel: WuerfelVerschieben;
}) {
  // Mit einem belegten Würfel wird die Leiste höher: der getippte Würfel rollt darüber (scroll-padding in app.css)
  useEffect(() => {
    if (auswahl.markiert !== undefined)
      document.querySelector('.hv-wuerfel-gewaehlt')?.scrollIntoView({ block: 'nearest' });
  }, [auswahl.markiert]);
  const platzId = platzVon(a, teile);
  if (!platzId) return null;
  const r = wuerfelRaster(teile, platzId);
  const belegung = wuerfelBelegung(teile, platzId);
  const leiste = boxLeiste({
    belegung,
    gewaehlt: auswahl.gewaehlt,
    markiert: auswahl.markiert,
    verschieben: auswahl.verschieben,
  });
  const gewaehlt = leiste.art === 'waehlen' ? leiste.nummern : [];
  const markiert = leiste.art === 'belegt' ? leiste.nr : undefined;
  const belegt = new Set(belegung.belegt.map((b) => b.nr));
  const ohne = new Map<string, string[]>();
  for (const p of belegung.ohneNummer) ohne.set(p.satzId, [...(ohne.get(p.satzId) ?? []), p.pflanzungId]);
  return (
    <section className="hv-gefaess-deckel" aria-labelledby="wuerfel-titel">
      <h2 id="wuerfel-titel" className="hv-gefaess-h2">
        {`Würfelplätze · ${String(r.raster.reihen)} × ${String(r.raster.plaetzeJeReihe)}`}
      </h2>
      <Wuerfelraster
        kennung={a.kennung}
        raster={r.raster}
        wahl={
          leiste.art === 'verschieben'
            ? {
                wuerfel: verschiebRasterWahl({ basis: r, von: leiste.von }),
                gesperrt: wuerfel.sendet,
                onTipp: (nr) =>
                  void wuerfel
                    .verschieben({ pflanzungId: leiste.pflanzungId, boxPlatzId: platzId, nachNr: nr })
                    .then((ok) => (ok ? onAuswahl({ gewaehlt: [] }) : undefined)),
              }
            : {
                wuerfel: boxRasterWahl({ basis: r, gewaehlt, markiert }),
                gesperrt: wuerfel.sendet,
                onTipp: (nr) =>
                  onAuswahl(
                    belegt.has(nr)
                      ? { gewaehlt: [], ...(nr === markiert ? {} : { markiert: nr }) }
                      : { gewaehlt: naechsteWahl(gewaehlt, nr) },
                  ),
              }
        }
      />
      {r.sorten.length > 0 || ohne.size > 0 ? (
        <ul className="hv-gefaess-pflanzen" aria-label="Sorten in der Box">
          {r.sorten.map((s) => (
            <li key={s.marke} className="hv-gefaess-zeile">{`S${String(s.marke)} ${s.sorte} · ${s.text}`}</li>
          ))}
          {[...ohne].map(([satzId, pflanzungen]) => (
            <li key={satzId} className="hv-legende-zeile">
              <Handlungen a={a} kopf={kopf} satzId={satzId} pflanzungId={pflanzungen[0] as string}>
                {(phase) => (
                  <span className="hv-legende-text">
                    <span>{`Ohne Würfelplatz: ${a.pflanzen.find((p) => p.satzId === satzId)?.sorte ?? 'Sorte'} ${String(pflanzungen.length)}`}</span>
                    <small>{phase}</small>
                  </span>
                )}
              </Handlungen>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hv-gefaess-zeile">Keine Pflanzen</p>
      )}
    </section>
  );
}

/**
 * Leiste unten: ohne Wahl «Säen» (Vorschlag nach R6.4), mit Wahl «2 Würfel säen», belegt die Pflanze des Würfels, beim
 * Verschieben «Freien Würfel antippen» mit «Abbrechen» (Plan 389)
 */
export function Wuerfelleiste({
  a,
  kopf,
  teile,
  auswahl,
  onAuswahl,
  wuerfel,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  auswahl: BoxAuswahl;
  onAuswahl: (neu: BoxAuswahl) => void;
  wuerfel: WuerfelVerschieben;
}) {
  const platzId = platzVon(a, teile);
  if (!platzId) return null;
  const l = boxLeiste({
    belegung: wuerfelBelegung(teile, platzId),
    gewaehlt: auswahl.gewaehlt,
    markiert: auswahl.markiert,
    verschieben: auswahl.verschieben,
  });
  return (
    <section className="hv-wuerfelleiste" aria-label="Auswahl">
      {/* nach dem Nachladen auf der Station oder beendet (Plan 389 A8); der nächste Tipp verwirft den Zustand */}
      {auswahl.verschieben && l.art !== 'verschieben' ? (
        <Notice kompakt tone="warn">
          {`Pflanze ist nicht mehr in ${a.kennung}`}
        </Notice>
      ) : null}
      {l.art === 'belegt' ? (
        <>
          <h2 className="hv-wuerfelleiste-titel">{l.titel}</h2>
          {l.pflanzungen.map((p) => (
            <div key={p.pflanzungId} className="hv-wuerfelleiste-eintrag">
              <Handlungen
                a={a}
                kopf={kopf}
                satzId={p.satzId}
                pflanzungId={p.pflanzungId}
                onVerschieben={
                  p.verschiebbar
                    ? () => {
                        wuerfel.fehlerLeeren();
                        onAuswahl({ gewaehlt: [], verschieben: { pflanzungId: p.pflanzungId } });
                      }
                    : undefined
                }
              >
                {(phase) => <p>{[p.sorte, phase].filter(Boolean).join(' · ')}</p>}
              </Handlungen>
            </div>
          ))}
        </>
      ) : l.art === 'verschieben' ? (
        <>
          <h2 className="hv-wuerfelleiste-titel">{l.titel}</h2>
          {wuerfel.fehler ? (
            <Notice kompakt tone="danger">
              {wuerfel.fehler}
            </Notice>
          ) : null}
          <div className="hv-wuerfelleiste-eintrag">
            <p role="status">{l.text}</p>
            <Button
              symbol="schliessen"
              variant="secondary"
              block
              disabled={wuerfel.sendet}
              onClick={() => {
                wuerfel.fehlerLeeren();
                onAuswahl({ gewaehlt: [], markiert: l.von });
              }}
            >
              Abbrechen
            </Button>
          </div>
        </>
      ) : (
        <a
          className={`hv-btn hv-btn-block ${l.art === 'waehlen' ? 'hv-btn-primary' : 'hv-btn-secondary'}`}
          href={hashZu({
            name: 'saeen',
            box: a.code,
            von: 'gefaess',
            ...(l.art === 'waehlen' ? { wuerfel: l.nummern } : {}),
          })}
        >
          <Symbol name="saeen" />
          {l.art === 'waehlen' ? l.text : 'Säen'}
        </a>
      )}
    </section>
  );
}
