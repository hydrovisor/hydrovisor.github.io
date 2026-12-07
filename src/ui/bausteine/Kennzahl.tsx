// Baustein Kennzahl (design-system/components/Kennzahl.md, Plan 353): Kachel mit Begriff, Wert, Einheit und Erklärung
// («Fachbegriff nie allein»); mit onClick eine Taste, deren Name mit dem Begriff beginnt.
export function Kennzahl({
  begriff,
  wert,
  einheit,
  erklaerung,
  offen,
  aktion,
  onClick,
}: {
  begriff: string;
  wert: string;
  einheit?: string | undefined;
  erklaerung?: string | undefined;
  /** der Wert fehlt («offen»): kursiv und gedämpft, das Wort trägt den Zustand */
  offen?: boolean | undefined;
  /** verdeckter Zusatz zum Namen der Taste («Herkunft anzeigen») */
  aktion?: string | undefined;
  onClick?: (() => void) | undefined;
}) {
  const klasse = offen ? 'hv-kennzahl hv-kennzahl-offen' : 'hv-kennzahl';
  const inhalt = (
    <>
      <span className="hv-kennzahl-begriff">{begriff}</span>
      <span className="hv-kennzahl-wert">
        {wert}
        {einheit ? <span className="hv-kennzahl-einheit"> {einheit}</span> : null}
      </span>
      {erklaerung ? <span className="hv-kennzahl-erklaerung">{erklaerung}</span> : null}
      {onClick && aktion ? <span className="hv-visually-hidden">, {aktion}</span> : null}
    </>
  );
  if (onClick)
    return (
      <button type="button" className={klasse} onClick={onClick}>
        {inhalt}
      </button>
    );
  return <div className={klasse}>{inhalt}</div>;
}
