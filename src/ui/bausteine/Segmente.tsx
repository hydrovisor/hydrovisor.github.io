// Baustein Segmente (design-system/components/Segmente.md, Plan 353): Filter als eine Zeile gleich breiter Tasten mit
// aria-pressed; Wort oben, Zahl darunter, zugänglicher Name «Vorrätig · 22». Gewählt mit Rand, Fläche und fetter
// Schrift, nie nur Farbe.
export interface Segment {
  wert: string;
  wort: string;
  zahl?: number;
}

export function Segmente({
  label,
  segmente,
  gewaehlt,
  onWahl,
}: {
  /** Name der Gruppe */
  label: string;
  segmente: readonly Segment[];
  gewaehlt: string;
  onWahl: (wert: string) => void;
}) {
  return (
    <div className="hv-segmente" role="group" aria-label={label}>
      {segmente.map((s) => (
        <button
          key={s.wert}
          type="button"
          className="hv-segment"
          aria-pressed={s.wert === gewaehlt}
          aria-label={s.zahl === undefined ? s.wort : `${s.wort} · ${String(s.zahl)}`}
          onClick={() => onWahl(s.wert)}
        >
          <span>{s.wort}</span>
          {s.zahl === undefined ? null : <span className="hv-segment-zahl">{s.zahl}</span>}
        </button>
      ))}
    </div>
  );
}
