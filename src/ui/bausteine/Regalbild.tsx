// Baustein Regalbild (design-system/components/Regalbild.md, Plan 345): eine Anlage als Regal, je Ort ein Feld mit
// Kennung, Symbol und Wort. Die Anordnung und der Zustand je Feld kommen aus regalFelder() (src/domain/anlage).
import type { CSSProperties } from 'react';
import type { Pruefmarke, RegalFach, RegalFeld } from '../../domain/anlage/regalbild.ts';
import { hashZu } from '../router.ts';
import { Fristbalken } from './Fristbalken.tsx';
import { StatusIcon } from './StatusIcon.tsx';
import { Symbol } from './Symbol.tsx';

/** Marke des Prüfstatus als Form: Raute «nicht geprüft», halb gefülltes Quadrat «Volumen offen», Pause «ruht» */
function Marke({ art }: { art: Pruefmarke }) {
  return (
    <svg
      className="hv-regalbild-marke"
      data-marke={art}
      viewBox="0 0 12 12"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      {art === 'nicht_geprueft' ? (
        <path d="M6 1.5 10.5 6 6 10.5 1.5 6Z" strokeLinejoin="round" />
      ) : art === 'volumen_offen' ? (
        <>
          <rect x="1.75" y="1.75" width="8.5" height="8.5" rx="1" />
          <rect x="1.75" y="6" width="8.5" height="4.25" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <rect x="2.25" y="2" width="2.5" height="8" fill="currentColor" stroke="none" />
          <rect x="7.25" y="2" width="2.5" height="8" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

function Feld({ feld }: { feld: RegalFeld }) {
  const href =
    feld.ziel === 'messen'
      ? hashZu({ name: 'messen', code: feld.code })
      : hashZu({ name: 'gefaess', code: feld.code });
  return (
    <a className="hv-regalbild-feld" href={href} aria-label={feld.name} data-zustand={feld.zustand}>
      <span className="hv-regalbild-kennung">{feld.kennung}</span>
      {feld.symbol === 'ok' ? <StatusIcon ton="ok" /> : <Symbol name={feld.symbol} />}
      <span className="hv-regalbild-wort">{feld.wort}</span>
      {feld.loesung ? (
        <span className="hv-regalbild-frist">
          {feld.loesung.art === 'leer' ? (
            <Fristbalken schmal leer titel="" tag={0} />
          ) : (
            <Fristbalken
              schmal
              titel=""
              tag={feld.loesung.tag}
              von={feld.loesung.von}
              warnAb={feld.loesung.warnAb}
            />
          )}
        </span>
      ) : null}
      {feld.pruefmarke ? <Marke art={feld.pruefmarke.art} /> : null}
    </a>
  );
}

export function Regalbild({
  name,
  faecher,
  titel,
}: {
  /** Name der Anlage, für den zugänglichen Namen «Regalbild <Name>» */
  name: string;
  faecher: readonly RegalFach<RegalFeld>[];
  /** Zeile über dem Regal, wenn mehrere Regalbilder ohne Überschrift untereinander stehen */
  titel?: string | undefined;
}) {
  return (
    <div className="hv-regalbild" role="group" aria-label={`Regalbild ${name}`}>
      {titel ? <p className="hv-regalbild-titel">{titel}</p> : null}
      <div className="hv-regalbild-rahmen">
        {faecher.map((f) => {
          // alle Reihen eines Fachs im selben Raster, damit die Felder untereinander stehen; Gefässe einer Ebene teilen
          // die Breite, Boxen und Messstelle behalten die Breite eines Viertels
          const laengste = Math.max(...f.reihen.map((r) => r.length));
          const spalten = f.art === 'anzucht' || f.art === 'messstelle' ? Math.max(4, laengste) : laengste;
          return (
            <ul
              key={f.titel}
              className="hv-regalbild-fach"
              aria-label={f.titel}
              data-art={f.art}
              style={{ '--regalbild-spalten': spalten } as CSSProperties}
            >
              {f.reihen.flat().map((feld) => (
                <li key={feld.code}>
                  <Feld feld={feld} />
                </li>
              ))}
            </ul>
          );
        })}
      </div>
    </div>
  );
}
