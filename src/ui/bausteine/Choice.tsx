// Baustein Choice (design-system/components/Choice.md; Raster seit UX6): Wahlliste mit aria-pressed und Häkchen, ohne Systemtastatur
// (Säen, Plan 23); Stufe als Badge mit Symbol und Wort (Passung, Plan 36); Einzelauswahl mit rundem Punkt und in einer
// Zeile als gleich breite Segmente (U-04, B7)
import type { Einstufung } from '../../domain/passung/passung.ts';
import { Stufe } from './Stufe.tsx';

export interface Option {
  wert: string;
  titel: string;
  /** zugänglicher Name, wenn der Titel abgekürzt ist; enthält den Titel */
  name?: string;
  zusatz?: string;
  deaktiviert?: boolean;
  /** Einstufung der Passung nach dem Titel als Baustein Stufe (Wort und Symbol, nie Farbe allein) */
  stufe?: Einstufung;
}

function Haken() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={3}>
      <path d="M5 12.5l4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Choice({
  optionen,
  gewaehlt,
  onWahl,
  label,
  zeile,
  einzeln,
  segmente: fest,
  raster,
}: {
  optionen: readonly Option[];
  gewaehlt: readonly string[];
  onWahl: (wert: string) => void;
  /** Name der Gruppe */
  label: string;
  /** Optionen nebeneinander mit Umbruch */
  zeile?: boolean;
  /** genau eine Option gilt: runder Punkt statt Häkchen, in einer Zeile gleich breite Segmente (U-04, B7) */
  einzeln?: boolean;
  /** mit einzeln und höchstens drei Optionen: immer eine Zeile Segmente, Breite nach Inhalt, Punkt über dem Titel (UX4) */
  segmente?: boolean;
  /** zwei gleich breite Spalten, Titel, Stufe und Zusatz untereinander (UX6, Plan 228); ohne Segmente */
  raster?: boolean;
}) {
  // bis drei Optionen in einer Zeile: gleich breite Segmente; mehr Optionen brechen um wie bisher
  const erzwungen = fest === true && einzeln === true && optionen.length <= 3;
  // Optionen mit Stufe stehen nie als Segmente (Choice.md; Säen Schritt 2, Plan 228 A7)
  const mitStufe = optionen.some((o) => o.stufe !== undefined);
  const segmente =
    !erzwungen && !mitStufe && !raster && einzeln === true && zeile === true && optionen.length <= 3;
  const klasse = [
    'hv-choice',
    zeile && 'hv-choice-zeile',
    einzeln && 'hv-choice-einzeln',
    segmente && 'hv-choice-segmente',
    raster && 'hv-choice-raster',
    erzwungen && 'hv-choice-zeile hv-choice-segmente-fest',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={klasse} role="group" aria-label={label}>
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.wert);
        return (
          <button
            key={o.wert}
            type="button"
            className="hv-choice-item"
            aria-pressed={an}
            {...(o.name ? { 'aria-label': o.name } : {})}
            disabled={o.deaktiviert}
            onClick={() => onWahl(o.wert)}
          >
            <span className="hv-choice-check">{an && !einzeln ? <Haken /> : null}</span>
            <span className="hv-choice-text">
              <span className="hv-choice-titel">{o.titel}</span>{' '}
              {o.stufe ? (
                <>
                  <Stufe einstufung={o.stufe} />{' '}
                </>
              ) : null}
              {o.zusatz ? <span className="hv-choice-zusatz">{o.zusatz}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
