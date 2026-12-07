// Baustein Quellenzeile (design-system/components/Quellenzeile.md, Plan 353): eine Quelle mit den Werten, die sie
// belegt (Blatt «Herkunft»), oder mit ihrer Verwendung (Liste «Quellen»). Mit Link ist die ganze Zeile ein Link in
// einem neuen Tab und trägt die Worte «Quelle öffnen»; ohne Link eine Zeile ohne Tippfläche.
function ExternSymbol() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

export function Quellenzeile({
  werte,
  meta,
  titel,
  link,
}: {
  /** «Dauer 18–50 Tage», «pH 5.5–6 · EC 1–1.6 mS/cm»; in der Liste «Quellen» leer */
  werte?: string | undefined;
  /** «Klasse B1 · Fachstelle · Wert der Art · belegt» bzw. «Klasse A · Dauer Anzucht» */
  meta: string;
  /** Titel der Quelle; ohne Quelle «Keine Quelle hinterlegt» */
  titel: string;
  link?: string | null | undefined;
}) {
  const text = (
    <span className="hv-quellenzeile-text">
      {werte ? <span className="hv-quellenzeile-werte">{werte}</span> : null}
      {werte ? <span className="hv-quellenzeile-meta">{meta}</span> : null}
      <span className="hv-quellenzeile-titel">{titel}</span>
      {werte ? null : <span className="hv-quellenzeile-meta">{meta}</span>}
      {link ? <span className="hv-quellenzeile-link">Quelle öffnen</span> : null}
    </span>
  );
  if (link)
    return (
      <a className="hv-quellenzeile" href={link} target="_blank" rel="noreferrer">
        {text}
        <ExternSymbol />
      </a>
    );
  return <div className="hv-quellenzeile">{text}</div>;
}
