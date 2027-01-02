// Baustein Reiterband (design-system/components/Reiterband.md, Plan 416, Entscheid 0066): gleichartige Ansichten
// nebeneinander in einem Band, das waagrecht scrollt (Wischen); darüber je Ansicht ein Reiter als gleichwertiger Tipp.
// Nur für Ansichten, nie für Eingaben: kein Wechsel speichert etwas.
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export interface Bandseite {
  schluessel: string;
  /** Wort im Reiter */
  name: string;
  /** zweite Zeile des Reiters, etwa «1 überfällig» */
  stand: string;
  /** hebt die zweite Zeile hervor; das Wort trägt den Zustand, nie nur die Farbe */
  warnt?: boolean | undefined;
  /** zugänglicher Name des Reiters, wenn das Wort gekürzt ist */
  titel?: string | undefined;
  inhalt: ReactNode;
}

/** sanft schieben, ausser das Gerät verlangt weniger Bewegung */
const schiebeArt = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

/** Stand des Bands in Seiten, 0 bis n − 1, beim Wischen mit Nachkommastellen */
const standVon = (el: HTMLElement): number => {
  const hoechstens = Math.max(0, el.children.length - 1);
  return el.clientWidth > 0 ? Math.min(hoechstens, Math.max(0, el.scrollLeft / el.clientWidth)) : 0;
};

/** Höhe des Bands und Strich unter dem Reiter folgen dem Finger: zwischen zwei Seiten anteilig */
function nachfuehren(el: HTMLElement, strich: HTMLElement | null): void {
  const stand = standVon(el);
  const links = Math.floor(stand);
  const hoehe = (i: number) => (el.children[i] as HTMLElement | undefined)?.offsetHeight ?? 0;
  const a = hoehe(links);
  const b = links + 1 < el.children.length ? hoehe(links + 1) : a;
  el.style.height = `${String(a + (b - a) * (stand - links))}px`;
  if (strich) strich.style.transform = `translateX(${String(stand * 100)}%)`;
}

export function Reiterband({
  label,
  seiten,
  gezeigt,
  onWechsel,
}: {
  /** Name der Reiterreihe für Vorlesehilfen */
  label: string;
  /** mindestens zwei Seiten; mit einer zeigt die Maske den Inhalt ohne Band */
  seiten: readonly Bandseite[];
  /** Schlüssel der gezeigten Seite */
  gezeigt: string;
  /** nach dem Einrasten auf einer anderen Seite */
  onWechsel: (schluessel: string) => void;
}) {
  const id = useId();
  const wurzel = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const strich = useRef<HTMLSpanElement>(null);
  const soll = Math.max(
    0,
    seiten.findIndex((s) => s.schluessel === gezeigt),
  );
  // Seite unter dem Finger: wechselt auf halbem Weg, damit Reiter und Bedienbarkeit dem Bild folgen
  const [aktiv, setAktiv] = useState(soll);
  const [sollVorher, setSollVorher] = useState(soll);
  if (soll !== sollVorher) {
    setSollVorher(soll);
    setAktiv(soll);
  }

  // Stellung von aussen (Öffnen, «Zurück», neue Anlage) ohne Bewegung; nach eigenem Wischen steht das Band schon dort
  useLayoutEffect(() => {
    const el = band.current;
    if (!el) return;
    if (Math.round(standVon(el)) !== soll) el.scrollTo({ left: soll * el.clientWidth, behavior: 'instant' });
    nachfuehren(el, strich.current);
  }, [soll, seiten.length]);

  // Höhe nach Inhalt (Liste aufgeklappt, neue Daten) und Stellung nach neuer Breite (Drehen, Schriftgrösse)
  useEffect(() => {
    const el = band.current;
    if (!el) return;
    let breite = el.clientWidth;
    let bild = 0;
    const waechter = new ResizeObserver(() => {
      if (el.clientWidth !== breite) {
        const seite = Math.round(el.scrollLeft / Math.max(1, breite));
        breite = el.clientWidth;
        el.scrollTo({ left: seite * breite, behavior: 'instant' });
      }
      // erst im nächsten Bild: die Höhe im selben Durchgang zu ändern, meldet Chrome als Fehler
      cancelAnimationFrame(bild);
      bild = requestAnimationFrame(() => nachfuehren(el, strich.current));
    });
    waechter.observe(el);
    for (const kind of el.children) waechter.observe(kind);
    return () => {
      cancelAnimationFrame(bild);
      waechter.disconnect();
    };
  }, [seiten.length]);

  const zeigen = (i: number) => {
    const el = band.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: schiebeArt() });
  };

  function eingerastet(el: HTMLElement) {
    const i = Math.round(standVon(el));
    setAktiv(i);
    const neu = seiten[i];
    if (!neu || neu.schluessel === gezeigt) return;
    // haftet die Reiterreihe schon oben, beginnt die neue Seite direkt darunter statt mitten im Inhalt
    const oben = wurzel.current?.getBoundingClientRect().top ?? 0;
    if (oben < 0) window.scrollBy({ top: oben, behavior: 'instant' });
    onWechsel(neu.schluessel);
  }

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    const tasten = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
    // vom Reiter mit Fokus aus: «aktiv» folgt dem Band und hinkt bei zwei schnellen Tasten nach
    const hier = tasten.findIndex((t) => t === document.activeElement);
    const ab = hier < 0 ? aktiv : hier;
    const ziel = { ArrowRight: ab + 1, ArrowLeft: ab - 1, Home: 0, End: seiten.length - 1 }[e.key];
    if (ziel === undefined || !seiten[ziel]) return;
    e.preventDefault();
    tasten[ziel]?.focus({ preventScroll: true });
    zeigen(ziel);
  }

  return (
    <div ref={wurzel} className="hv-reiterband" style={{ '--reiter-zahl': seiten.length } as CSSProperties}>
      <div role="tablist" aria-label={label} className="hv-reiter" onKeyDown={taste}>
        {seiten.map((s, i) => (
          <button
            key={s.schluessel}
            type="button"
            role="tab"
            id={`${id}-reiter-${s.schluessel}`}
            aria-controls={`${id}-seite-${s.schluessel}`}
            aria-selected={i === aktiv}
            {...(s.titel ? { 'aria-label': `${s.titel}, ${s.stand}` } : {})}
            tabIndex={i === aktiv ? 0 : -1}
            className="hv-reiter-taste"
            onClick={() => zeigen(i)}
          >
            <span className="hv-reiter-name">{s.name}</span>
            <span className="hv-reiter-stand" data-warnt={s.warnt ? '' : undefined}>
              {s.stand}
            </span>
          </button>
        ))}
        <span ref={strich} className="hv-reiter-strich" aria-hidden="true" />
      </div>
      <div
        ref={band}
        className="hv-reiterband-band"
        onScroll={(e) => {
          const el = e.currentTarget;
          // nur das Band selbst, nicht ein Bereich darin
          if (e.target !== el) return;
          nachfuehren(el, strich.current);
          setAktiv(Math.round(standVon(el)));
        }}
        onScrollEnd={(e) => {
          if (e.target === e.currentTarget) eingerastet(e.currentTarget);
        }}
      >
        {seiten.map((s, i) => (
          <div
            key={s.schluessel}
            role="tabpanel"
            id={`${id}-seite-${s.schluessel}`}
            aria-labelledby={`${id}-reiter-${s.schluessel}`}
            className="hv-reiterband-seite"
            data-seite={s.schluessel}
            // verborgene Seiten tragen Links: weder antippen noch vorlesen noch fokussieren
            inert={i !== aktiv}
          >
            {s.inhalt}
          </div>
        ))}
      </div>
    </div>
  );
}
