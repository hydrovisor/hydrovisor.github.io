// Baustein Blatt (design-system/components/Blatt.md, Plan 353): unten angeschlagenes modales Blatt als natives dialog.
// Der Fokus liegt im Blatt, Escape, «Schliessen» und ein Tipp auf den Schleier schliessen es, der Browser gibt den
// Fokus dem Auslöser zurück. Kein Wischen.
import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Blatt({
  titel,
  marke,
  fuss,
  onSchliessen,
  children,
}: {
  titel: string;
  /** Zeichen vor dem Titel (z. B. Phasenmarke), ohne eigene Aussage */
  marke?: ReactNode;
  /** Fusszeile, z. B. die Legende der Klassen */
  fuss?: ReactNode;
  onSchliessen: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="hv-bodenblatt"
      aria-labelledby={id}
      onClose={() => {
        // nur melden, wenn das Blatt wirklich zu ist: unter StrictMode schliesst das Aufräumen des Effekts kurz und
        // öffnet wieder, das Ereignis «close» trifft dann am offenen Blatt ein (Prüfer Runde 1 Befund 1)
        if (!ref.current?.open) onSchliessen();
      }}
      onClick={(ev) => {
        // Tipp auf den Schleier: das Ziel ist das dialog selbst, nicht sein Inhalt
        if (ev.target === ref.current) ref.current.close();
      }}
    >
      <div className="hv-bodenblatt-flaeche">
        <header className="hv-bodenblatt-kopf">
          <h2 id={id} className="hv-bodenblatt-titel">
            {marke}
            {titel}
          </h2>
          <button
            type="button"
            className="hv-bodenblatt-schliessen"
            aria-label="Schliessen"
            onClick={() => ref.current?.close()}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>
        <div className="hv-bodenblatt-inhalt">{children}</div>
        {fuss ? <p className="hv-bodenblatt-fuss">{fuss}</p> : null}
      </div>
    </dialog>
  );
}
