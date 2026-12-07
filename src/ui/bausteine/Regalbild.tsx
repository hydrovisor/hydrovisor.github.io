// Baustein Regalbild (design-system/components/Regalbild.md, Plan 345): eine Anlage als Regal, je Ort ein Feld mit
// Kennung, Symbol und Wort. Die Anordnung und der Zustand je Feld kommen aus regalFelder() (src/domain/anlage).
import type { CSSProperties } from 'react';
import type { RegalFach, RegalFeld } from '../../domain/anlage/regalbild.ts';
import { hashZu } from '../router.ts';
import { StatusIcon } from './StatusIcon.tsx';
import { Symbol } from './Symbol.tsx';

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
