// Baustein Fristbalken (design-system/components/Fristbalken.md, Issue #343): Tage einer Frist als Balken mit Titel
// und Marke. Nur Anzeige; Tag, Frist und Marke rechnet die Domäne.
import { StatusIcon } from './StatusIcon.tsx';

/** höchstens so viele einzelne Tagesfelder; längere Fristen als ein durchgehender Balken */
const MAX_FELDER = 31;

function Uhr() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

export function Fristbalken({
  titel,
  tag,
  von,
  warnAb,
  marke,
}: {
  /** «Lösung · Tag 12 von 14» */
  titel: string;
  /** vergangene Tage */
  tag: number;
  /** Länge der Frist in Tagen; ohne Länge nur Titel und Marke */
  von?: number | undefined;
  /** ab diesem Tag (1 = erster) sind gefüllte Felder im Ton «warn» */
  warnAb?: number | undefined;
  /** Symbol und Wort, nie Farbe allein */
  marke?: { ton: 'neutral' | 'warn'; symbol: 'uhr' | 'warn'; text: string } | undefined;
}) {
  const ueber = von !== undefined && tag >= von;
  const felder =
    von === undefined
      ? []
      : von <= MAX_FELDER
        ? Array.from({ length: von }, (_, i) => ({
            gewicht: 1,
            voll: i < tag,
            warn: ueber || i + 1 >= (warnAb ?? von + 1),
          }))
        : [
            { gewicht: Math.min(tag, von), voll: true, warn: ueber || tag >= (warnAb ?? von + 1) },
            { gewicht: Math.max(von - tag, 0), voll: false, warn: false },
          ].filter((f) => f.gewicht > 0);
  return (
    <div className="hv-frist">
      <p className="hv-frist-kopf">
        <span className="hv-frist-titel">{titel}</span>
        {marke ? (
          <span className={`hv-badge hv-badge-${marke.ton} hv-frist-marke`}>
            {marke.symbol === 'warn' ? <StatusIcon ton="warn" /> : <Uhr />}
            {marke.text}
          </span>
        ) : null}
      </p>
      {felder.length > 0 ? (
        <span className="hv-frist-balken" aria-hidden="true">
          {felder.map((f, i) => (
            <span
              key={i}
              className={
                f.voll
                  ? f.warn
                    ? 'hv-frist-feld hv-frist-feld-warn'
                    : 'hv-frist-feld hv-frist-feld-voll'
                  : 'hv-frist-feld'
              }
              style={{ flexGrow: f.gewicht }}
            />
          ))}
        </span>
      ) : null}
    </div>
  );
}
