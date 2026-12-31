// Baustein Würfelraster (design-system/components/Wuerfelraster.md, Issue #319): Anzuchtbox als Anzeige ohne
// Tippfläche. Reihe 1 links (Kärtchen R1 hinten), Platz 1 vorne unten; Lage aus wuerfelplatz() (gleiche Ordnung wie
// lochbild(), E9). Mit `tipp` (Keimung prüfen, Issue #344) sind die Würfel fälliger Sätze Tasten mit Zustand, mit
// `wahl` (Box und Säen, Issue #388, Entscheid 0058) die wählbaren Würfel.
import type { ReactNode } from 'react';
import { keimZustand, wuerfelName, type KeimWuerfel } from '../../domain/anzucht/keimraster.ts';
import { wuerfelplatz, type Raster, type WuerfelAnzeige } from '../../domain/anzucht/wuerfel.ts';
import type { WahlWuerfel } from '../../domain/anzucht/wuerfelwahl.ts';
import { StatusIcon } from './StatusIcon.tsx';
import { Symbol } from './Symbol.tsx';

export interface WuerfelTipp {
  wuerfel: readonly KeimWuerfel[];
  /** gekeimte Samen des Würfels (Pflanzung) */
  wert: (pflanzungId: string) => number;
  /** Pflanzung des zuletzt getippten Würfels */
  gewaehlt?: string | undefined;
  gesperrt?: boolean | undefined;
  onTipp: (w: Extract<KeimWuerfel, { art: 'faellig' }>) => void;
}

export interface WuerfelWahl {
  wuerfel: readonly WahlWuerfel[];
  gesperrt?: boolean | undefined;
  onTipp: (nr: number) => void;
}

const WAHL_KLASSE: Readonly<Record<WahlWuerfel['art'], string>> = {
  frei: '',
  vorschlag: ' hv-wuerfel-neu',
  wahl: ' hv-wuerfel-wahl',
  belegt: ' hv-wuerfel-belegt',
  fremd: ' hv-wuerfel-fremd',
};

export function Wuerfelraster({
  kennung,
  raster,
  wuerfel = [],
  tipp,
  wahl,
}: {
  kennung: string;
  raster: Raster;
  wuerfel?: readonly WuerfelAnzeige[];
  tipp?: WuerfelTipp;
  wahl?: WuerfelWahl;
}) {
  const gross = tipp !== undefined || wahl !== undefined;
  const { reihen, plaetzeJeReihe: plaetze } = raster;
  // Platz 1 vorne = unterste Zeile; Zeilen 1 und 2 sind Kante und Köpfe
  const lageStil = (nr: number) => {
    const lage = wuerfelplatz(nr, raster);
    return {
      lage,
      style: { gridColumn: lage.reihe, gridRow: 2 + plaetze - lage.platz + 1 },
    };
  };

  function tippWuerfel(t: WuerfelTipp, w: KeimWuerfel): ReactNode {
    const { lage, style } = lageStil(w.nr);
    const daten = { 'data-reihe': lage.reihe, 'data-platz': lage.platz };
    if (w.art !== 'faellig')
      return (
        <div
          key={w.nr}
          role="img"
          className={`hv-wuerfel hv-wuerfel-tipp ${w.art === 'leer' ? 'hv-wuerfel-leer' : 'hv-wuerfel-fest'}`}
          aria-label={wuerfelName(w)}
          {...daten}
          style={style}
        >
          <span>{w.art === 'leer' ? w.text : w.kuerzel}</span>
        </div>
      );
    const n = t.wert(w.pflanzungId);
    const zustand = keimZustand(w.samen, n);
    return (
      <button
        key={w.nr}
        type="button"
        className={`hv-wuerfel hv-wuerfel-tipp hv-wuerfel-${zustand}${t.gewaehlt === w.pflanzungId ? ' hv-wuerfel-gewaehlt' : ''}`}
        aria-label={wuerfelName(w, n)}
        disabled={t.gesperrt === true}
        data-zustand={zustand}
        {...daten}
        style={style}
        onClick={() => t.onTipp(w)}
      >
        {zustand === 'gekeimt' ? <Symbol name="keimung" /> : null}
        {zustand === 'nicht' ? <StatusIcon ton="danger" /> : null}
        <span>{w.kuerzel}</span>
        {zustand === 'teils' ? (
          <span className="hv-wuerfel-zahl">{`${String(n)}/${String(w.samen)}`}</span>
        ) : null}
      </button>
    );
  }

  function wahlWuerfel(t: WuerfelWahl, w: WahlWuerfel): ReactNode {
    const { lage, style } = lageStil(w.nr);
    const gemeinsam = {
      className: `hv-wuerfel hv-wuerfel-tipp${w.quelle ? ' hv-wuerfel-quelle' : WAHL_KLASSE[w.art]}${w.art === 'belegt' && w.gedrueckt ? ' hv-wuerfel-gewaehlt' : ''}`,
      'aria-label': w.name,
      'data-reihe': lage.reihe,
      'data-platz': lage.platz,
      style,
    };
    const inhalt = (
      <>
        <span>{w.text}</span>
        {w.marke && !w.quelle ? <span className="hv-wuerfel-marke">{w.marke}</span> : null}
        {w.quelle ? <Symbol name="umsetzen" /> : null}
        {w.art === 'wahl' && !w.marke ? <Symbol name="haken" /> : null}
      </>
    );
    return w.antippbar && t.gesperrt !== true ? (
      <button
        key={w.nr}
        type="button"
        {...gemeinsam}
        aria-pressed={w.gedrueckt}
        onClick={() => t.onTipp(w.nr)}
      >
        {inhalt}
      </button>
    ) : (
      <div key={w.nr} role="img" {...gemeinsam}>
        {inhalt}
      </div>
    );
  }

  return (
    <div className="hv-deckel-rahmen">
      <div
        className={gross ? 'hv-wuerfelraster hv-wuerfelraster-tipp' : 'hv-wuerfelraster'}
        role="group"
        aria-label={`Anzuchtbox ${kennung}`}
        style={{
          gridTemplateColumns: `repeat(${String(reihen)}, var(${gross ? '--size-wuerfel-tipp' : '--size-loch'}))`,
        }}
      >
        <p className="hv-wuerfelraster-kante" style={{ gridRow: 1 }}>
          hinten
        </p>
        {Array.from({ length: reihen }, (_, i) => (
          <span
            key={`kopf-${String(i)}`}
            className="hv-wuerfelraster-kopf"
            aria-hidden="true"
            style={{ gridColumn: i + 1, gridRow: 2 }}
          >
            R{i + 1}
          </span>
        ))}
        {tipp ? tipp.wuerfel.map((w) => tippWuerfel(tipp, w)) : null}
        {wahl ? wahl.wuerfel.map((w) => wahlWuerfel(wahl, w)) : null}
        {gross
          ? null
          : wuerfel.map((w) => {
              const { lage, style } = lageStil(w.nr);
              const belegt = w.sorte !== undefined && w.neu !== true;
              return (
                <div
                  key={w.nr}
                  role="img"
                  className={
                    w.neu
                      ? 'hv-wuerfel hv-wuerfel-neu'
                      : belegt
                        ? 'hv-wuerfel hv-wuerfel-belegt'
                        : 'hv-wuerfel'
                  }
                  aria-label={`Würfel ${w.text}, ${w.neu ? `neu für ${w.sorte ?? ''}` : (w.sorte ?? 'frei')}`}
                  data-reihe={lage.reihe}
                  data-platz={lage.platz}
                  style={style}
                >
                  <span>{w.text}</span>
                  {w.neu ? <span className="hv-wuerfel-marke">neu</span> : null}
                  {!w.neu && w.marke !== undefined ? (
                    <span className="hv-wuerfel-marke">
                      {(w.marken ?? [w.marke]).map((m) => `S${String(m)}`).join('·')}
                    </span>
                  ) : null}
                </div>
              );
            })}
        <p className="hv-wuerfelraster-kante" style={{ gridRow: plaetze + 3 }}>
          vorne · Gang
        </p>
      </div>
    </div>
  );
}
