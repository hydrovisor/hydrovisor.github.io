// Baustein Tuetenfoto (design-system/components/Tuetenfoto.md, Plan 205, 207 und 401): Tütenfoto mit Vorder- und
// Rückseite nebeneinander in einem Band, das waagrecht scrollt (Wischen, Entscheid 0060); ein Tipp auf die Anzeige der
// Seite wechselt ohne Wischen. Platzhalter ohne Foto oder ohne Verbindung. Die URLs (signierte Links) holt die Maske.
import { useLayoutEffect, useRef, useState } from 'react';
import { KameraSymbol } from './Sortenzeile.tsx';
import { Symbol } from './Symbol.tsx';

export type TuetenSeite = 'vorne' | 'hinten';

const SEITE_NAME: Record<TuetenSeite, string> = { vorne: 'Vorderseite', hinten: 'Rückseite' };
const SEITEN = ['vorne', 'hinten'] as const;

/** sanft schieben, ausser das Gerät verlangt weniger Bewegung */
const schiebeArt = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

function Platzhalter({ klasse, titel, text }: { klasse: string; titel: string; text: string }) {
  return (
    <div className={`${klasse} hv-tuetenfoto-leer`} role="img" aria-label={titel}>
      <KameraSymbol />
      <strong>{titel}</strong>
      <span>{text}</span>
    </div>
  );
}

export function Tuetenfoto({
  bild,
  rueckseite,
  hinweis,
  leerText,
  ansicht = 'schmal',
  start = 'vorne',
  onVergroessern,
  onFehler,
}: {
  /** Vorderseite (URL) */
  bild?: string | undefined;
  /** Rückseite (URL) */
  rueckseite?: string | undefined;
  /** ein Foto ist vorhanden, aber nicht ladbar (ohne Verbindung, Link abgelaufen) oder der Link wird noch geholt */
  hinweis?: 'offline' | 'laedt' | undefined;
  /** zweite Zeile des Platzhalters ohne Foto */
  leerText?: string | undefined;
  /** «schmal» füllt die Spalte neben den Werten (Steckbrief), «gross» die Höhe des Blatts */
  ansicht?: 'schmal' | 'gross' | undefined;
  /** Seite, mit der das Band beginnt */
  start?: TuetenSeite | undefined;
  /** Tipp aufs Foto, mit der gezeigten Seite */
  onVergroessern?: ((seite: TuetenSeite) => void) | undefined;
  /** das Bild einer Seite lädt nicht (z. B. Link abgelaufen); die Maske signiert neu oder zeigt «offline» */
  onFehler?: ((seite: TuetenSeite) => void) | undefined;
}) {
  const [gezeigt, setGezeigt] = useState<TuetenSeite>(start);
  const band = useRef<HTMLDivElement>(null);
  const urls: Record<TuetenSeite, string | undefined> = { vorne: bild, hinten: rueckseite };
  const seiten = hinweis ? [] : SEITEN.filter((s) => urls[s]);
  const beide = seiten.length === 2;
  // sobald beide Seiten im Band liegen, steht es ohne Bewegung auf der gezeigten Seite
  const gezeigtRef = useRef(gezeigt);
  useLayoutEffect(() => {
    gezeigtRef.current = gezeigt;
  }, [gezeigt]);
  useLayoutEffect(() => {
    const el = band.current;
    if (beide && el && gezeigtRef.current === 'hinten')
      el.scrollTo({ left: el.clientWidth, behavior: 'instant' });
  }, [beide]);

  const klasse = `hv-tuetenfoto hv-tuetenfoto-${ansicht}`;
  if (hinweis === 'offline')
    return (
      <Platzhalter
        klasse={klasse}
        titel="Foto nur mit Verbindung"
        text="Das Foto lädt, sobald du wieder online bist."
      />
    );
  if (hinweis === 'laedt')
    return (
      <div
        className={`${klasse} hv-tuetenfoto-leer`}
        role="img"
        aria-label="Tütenfoto wird geladen"
        aria-busy="true"
      >
        <span>Foto wird geladen</span>
      </div>
    );
  // nur eine Seite: diese Seite ohne Wahl (Plan 207 A9)
  const seite = beide ? gezeigt : seiten[0];
  if (!seite)
    return (
      <Platzhalter
        klasse={klasse}
        titel="Noch kein Tütenfoto"
        text={leerText ?? 'Das Foto ergänzt du am Schreibtisch unter Saatgut.'}
      />
    );
  const andere: TuetenSeite = seite === 'vorne' ? 'hinten' : 'vorne';

  function wechseln() {
    const el = band.current;
    el?.scrollTo({ left: andere === 'hinten' ? el.clientWidth : 0, behavior: schiebeArt() });
    setGezeigt(andere);
  }

  return (
    <div className={klasse}>
      <div
        ref={band}
        className="hv-tuetenfoto-band"
        // ohne Taste aufs Foto braucht das Band selbst den Fokus, damit die Pfeiltasten es schieben
        {...(beide && !onVergroessern ? { tabIndex: 0, role: 'group', 'aria-label': 'Fotos der Tüte' } : {})}
        onScrollEnd={(e) => {
          const el = e.currentTarget;
          if (!beide) return;
          const neu: TuetenSeite = el.scrollLeft * 2 > el.clientWidth ? 'hinten' : 'vorne';
          // lag der Fokus auf dem Foto, das jetzt verborgen ist, geht er auf das gezeigte über
          const tasten = [...el.querySelectorAll<HTMLButtonElement>('.hv-tuetenfoto-taste')];
          if (tasten.some((t) => t === document.activeElement))
            tasten[SEITEN.indexOf(neu)]?.focus({ preventScroll: true });
          setGezeigt(neu);
        }}
      >
        <div className="hv-tuetenfoto-spur" data-seiten={seiten.length}>
          {/* die Anzeige liegt im Band und haftet, damit Wischen auch auf ihr greift */}
          {beide ? (
            <div role="group" aria-label="Seite der Tüte" className="hv-tuetenfoto-wahl">
              <button
                type="button"
                className="hv-tuetenfoto-wechsel"
                aria-label={`${SEITE_NAME[seite]}, ${SEITE_NAME[andere]} zeigen`}
                onClick={wechseln}
              >
                <span className="hv-tuetenfoto-marke" data-seite={seite}>
                  <i />
                  <i />
                  {SEITE_NAME[seite]}
                </span>
              </button>
            </div>
          ) : null}
          {seiten.map((s) => (
            <div key={s} className="hv-tuetenfoto-seite" aria-hidden={s === seite ? undefined : true}>
              <img src={urls[s]} alt={`Tütenfoto ${SEITE_NAME[s]}`} onError={() => onFehler?.(s)} />
              {onVergroessern ? (
                <button
                  type="button"
                  className="hv-tuetenfoto-taste"
                  aria-label="Tütenfoto vergrössern"
                  tabIndex={s === seite ? undefined : -1}
                  onClick={() => onVergroessern(s)}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {onVergroessern ? (
        <span className="hv-tuetenfoto-lupe" aria-hidden="true">
          <Symbol name="vergroessern" />
        </span>
      ) : null}
    </div>
  );
}
