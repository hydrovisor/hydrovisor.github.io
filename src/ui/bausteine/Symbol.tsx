// Linien-Symbole des Design Systems (design-system/components/Symbol.md, Plan 342): Raster 24, Linie 2, runde Enden,
// `currentColor`. Die Namen stehen in src/domain/symbole.ts; `Record<SymbolName, …>` erzwingt je Namen eine Zeichnung.
import type { ReactNode } from 'react';
import type { SymbolName } from '../../domain/symbole.ts';

const p = (...d: string[]) => d.map((x) => <path key={x} d={x} />);
const k = (cx: number, cy: number, r: number) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />;
const WELLE = 'c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0';

const ZEICHNUNG: Readonly<Record<SymbolName, ReactNode>> = {
  gefaess: p('M3 8h18', 'M5 8l1.5 12h11L19 8', 'M8.5 14c1.2-1 2.3 1 3.5 0s2.3 1 3.5 0'),
  messen: p('M4 16a8 8 0 0 1 16 0', 'M12 16l4-5', 'M4 20h16'),
  messen_nachfuellen: p(
    'M3 13a7 7 0 0 1 14 0',
    'M10 13l3-4',
    'M3 17h8',
    'M18 13c1.6 2 2.8 3.4 2.8 5a2.8 2.8 0 0 1-5.6 0c0-1.6 1.2-3 2.8-5z',
  ),
  nachfuellen: p('M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z', 'M12 11v6', 'M9 14h6'),
  loesung_wechseln: p(
    'M20 4v5h-5',
    'M4 20v-5h5',
    'M5.5 9A7.5 7.5 0 0 1 20 9',
    'M18.5 15A7.5 7.5 0 0 1 4 15',
    'M12 9c1.3 1.7 2 2.6 2 3.6a2 2 0 0 1-4 0c0-1 .7-1.9 2-3.6z',
  ),
  ansatz: p('M5 4h14l-1.2 16H6.5z', 'M13.5 9H18', 'M13.5 13h4.2', 'M13.5 17h3.9'),
  kontrolle: [k(11, 11, 6.5), ...p('M20.5 20.5l-4.8-4.8', 'M8.3 11.2l1.9 1.9 3.3-3.8')],
  kurzpruefung: [
    <rect key="blatt" x={5} y={5} width={14} height={16} rx={2} />,
    <rect key="klemme" x={9} y={3} width={6} height={4} rx={1} />,
    ...p('M9 14l2.2 2.2 4-4.7'),
  ],
  belueftung: [
    <rect key="stein" x={7} y={17} width={10} height={4} rx={1} />,
    ...p('M12 17v-2.5'),
    k(12, 10.5, 1.8),
    k(7.5, 6.5, 1.4),
    k(16, 4.5, 1.6),
  ],
  wurzeln: p(
    'M12 3v8',
    'M12 11c0 4-4 4-5 9',
    'M12 11c0 4 4 4 5 9',
    'M12 12v9',
    'M7 5c2 0 4 1 5 3 1-2 3-3 5-3',
  ),
  temperatur: p('M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z', 'M12 9v8'),
  grundwasser: p('M4 10h8a5 5 0 0 1 5 5v1', 'M4 7v6', 'M10 10V5', 'M7 5h6', 'M17 19.5v1.5'),
  wuerfel: p('M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M4 7.5l8 4.5 8-4.5', 'M12 12v9'),
  deckel: [<rect key="box" x={5} y={14} width={14} height={7} rx={1} />, ...p('M3 10h18', 'M10 10V7h4v3')],
  abdeckung: p('M5 19a7 7 0 0 1 14 0', 'M3 19h18', 'M12 8V3', 'M9.5 5.5L12 3l2.5 2.5'),
  keimung: p('M12 21v-9', 'M12 12c0-4-3-6-7-6 0 4 3 6 7 6z', 'M12 14c0-3 2-5 6-5 0 3-2 5-6 5z'),
  umsetzen: p(
    'M3 14h9l-1 7H4z',
    'M7.5 14V9',
    'M7.5 9c0-2.5-1.8-4-4.5-4 0 2.5 1.8 4 4.5 4z',
    'M14 9h7',
    'M18 6l3 3-3 3',
  ),
  blaetter: p('M5 19c0-8 5-14 14-14 0 9-6 14-14 14z', 'M5 19l9-9'),
  reservierung: p('M7 3h10v18l-5-4-5 4z'),
  reinigen: p('M20 3l-7 7', 'M10 8l6 6c-2 4-6 6-13 7 1-7 3-11 7-13z', 'M9 15l-2.5 2.5'),
  eigene: p('M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z'),
  ernte: p('M4 10h16l-2 10H6z', 'M8 10l4-6 4 6'),
  pumpe: [k(8, 17, 3), k(15, 11, 2.2), k(10, 6, 1.6), k(18, 18, 1.4)],
  licht: p('M9 18h6', 'M10 21h4', 'M8 14a6 6 0 1 1 8 0c-.7.7-1 1.5-1 2.5H9c0-1-.3-1.8-1-2.5z'),
  luefter: [
    k(12, 12, 2),
    ...p(
      'M12 10c-1-4 1-7 4-7 1 3-1 6-4 7z',
      'M14 12c4-1 7 1 7 4-3 1-6-1-7-4z',
      'M12 14c1 4-1 7-4 7-1-3 1-6 4-7z',
      'M10 12c-4 1-7-1-7-4 3-1 6 1 7 4z',
    ),
  ],
  topfboden: p('M7 4h10l-2 10H9z', `M3 16${WELLE}`, `M3 20${WELLE}`),
  luftzone: p(
    'M7 3h10l-1.2 5.5H8.2z',
    'M12 11v4.5',
    'M10.6 12.4L12 11l1.4 1.4',
    'M10.6 14.1L12 15.5l1.4-1.4',
    `M3 19.5${WELLE}`,
  ),
  kamera: [...p('M4 8h3l2-2.5h6L17 8h3v11H4z'), k(12, 13, 3.5)],
  bild: p('M4 5h16v14H4z', 'M4 16l5-5 4 4 3-3 4 4'),
  stift: p('M4 20l1-4L16 5l3 3L8 19z'),
  etikett: [...p('M4 12V5h7l9 9-7 7z'), k(8.5, 9.5, 1)],
  dunkel: p('M19 14A8 8 0 1 1 10 5a6 6 0 0 0 9 9z'),
  dauer: [k(12, 12, 8), ...p('M12 8v4l3 2')],
  kalender: [
    <rect key="blatt" x={4} y={5} width={16} height={15} rx={2} />,
    ...p('M4 10h16', 'M8 3v4', 'M16 3v4'),
  ],
  plus: p('M12 5v14', 'M5 12h14'),
  haken: p('M5 12.5l4.5 4.5L19 7'),
  unlesbar: p('M4 8h3l2-2.5h6L17 8h3v11H4z', 'M9 11l6 5', 'M15 11l-6 5'),
  kein_netz: p('M4 10a12 12 0 0 1 16 0', 'M7.5 14a7 7 0 0 1 9 0', 'M12 18h.01', 'M4 4l16 16'),
  weiter: p('M5 12h14', 'M13 6l6 6-6 6'),
  zurueck: p('M15 5l-7 7 7 7'),
  naechster: p('M9 5l7 7-7 7'),
  rueckgaengig: p('M9 14L4 9l5-5', 'M4 9h10a5.5 5.5 0 0 1 0 11h-3'),
  schliessen: p('M6 6l12 12', 'M18 6L6 18'),
  // dasselbe Bild wie das Ziel «Heute» der Leiste unten (Tabbar.tsx)
  heute: [
    <rect key="blatt" x={4} y={5} width={16} height={15} rx={2} />,
    ...p('M4 9h16', 'M7 3v4', 'M17 3v4', 'M8 14l2.5 2.5L16 11'),
  ],
  vergroessern: p('M15 3h6v6', 'M9 21H3v-6', 'M21 3l-7 7', 'M3 21l7-7'),
  loeschen: p('M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5'),
  erneut: p('M19.5 13a7.5 7.5 0 1 1-2-6.2L20 9', 'M20 4v5h-5'),
  drucken: p('M7 9V4h10v5', 'M7 17H4V9h16v8h-3', 'M7 14h10v6H7z'),
  // drei Samen über der Furche
  saeen: p('M12 3v3', 'M7 7v3', 'M17 7v3', 'M12 10v3', 'M3 16c3 0 3 4 6 4h6c3 0 3-4 6-4'),
  verschieben: p(
    'M12 3v18',
    'M3 12h18',
    'M9.5 5.5L12 3l2.5 2.5',
    'M9.5 18.5L12 21l2.5-2.5',
    'M5.5 9.5L3 12l2.5 2.5',
    'M18.5 9.5L21 12l-2.5 2.5',
  ),
  teilernte: [k(6, 6, 3), k(6, 18, 3), ...p('M20 4L8.1 15.9', 'M14.8 14.8L20 20', 'M8.1 8.1L12 12')],
  beenden: [k(12, 12, 8.5), <rect key="stopp" x={9} y={9} width={6} height={6} rx={0.5} />],
  verlaengern: [
    <rect key="blatt" x={4} y={5} width={16} height={15} rx={2} />,
    ...p('M4 9h16', 'M8 3v4', 'M16 3v4', 'M12 12v5', 'M9.5 14.5h5'),
  ],
  spaeter: [k(9, 12, 6.5), ...p('M9 9v3l2 1.5', 'M17.5 12H22', 'M19.5 9.5L22 12l-2.5 2.5')],
  ueberspringen: p('M6 5l9 7-9 7z', 'M19 5v14'),
  starten: p('M8 5l11 7-11 7z'),
  melden: p('M6 21V4', 'M6 4h12l-3 4 3 4H6'),
  phase: p('M3 19h5v-4h5v-4h5V7h3'),
  bluete: [k(12, 12, 2.5), k(12, 6.5, 3), k(12, 17.5, 3), k(6.5, 12, 3), k(17.5, 12, 3)],
  strom: p('M13 3L5 14h6l-1 7 8-11h-6z'),
  alle: p('M2.5 12.5l4 4L15 8', 'M11.5 15.5l1 1L21 8'),
  kopieren: [<rect key="blatt" x={9} y={9} width={11} height={11} rx={2} />, ...p('M15 9V4H4v11h5')],
  // dasselbe Bild wie «Mehr», «Anlagen» und «Saatgut» der Leiste unten (Tabbar.tsx)
  mehr: [k(5, 12, 1.6), k(12, 12, 1.6), k(19, 12, 1.6)],
  ruhe: p('M9 6v12', 'M15 6v12'),
  push: p('M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z', 'M10 21h4'),
  suchen: [k(11, 11, 6.5), ...p('M20.5 20.5l-4.8-4.8')],
  ziel: [k(12, 12, 8.5), k(12, 12, 4), ...p('M12 12h.01')],
  leeren: p('M3 4h18', 'M5 4l1.2 9h11.6L19 4', 'M12 10v11', 'M9 18l3 3 3-3'),
  anlage: p('M4 20V5', 'M20 20V5', 'M4 9h16', 'M4 14h16', 'M4 19h16'),
  saatgut: p('M6 4h12v16H6z', 'M9 4v3h6V4', 'M9 12h6', 'M9 15h4'),
  pflanze: p(
    'M6 14h12l-1.5 7h-9z',
    'M12 14V8',
    'M12 9c0-3-2-5-6-5 0 3 2 5 6 5z',
    'M12 11c0-2.5 2-4 6-4 0 2.5-2 4-6 4z',
  ),
  anmelden: p('M14 4h5v16h-5', 'M4 12h10', 'M10.5 8.5L14 12l-3.5 3.5'),
  installieren: p('M12 3v11', 'M8 10.5l4 4 4-4', 'M4 16v4h16v-4'),
  nach_oben: p('M12 20V5', 'M6 11l6-6 6 6'),
  lesen: p('M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2z', 'M12 6.5v13'),
  einstellungen: [...p('M3 7h8', 'M17 7h4', 'M3 17h4', 'M13 17h8'), k(14, 7, 3), k(10, 17, 3)],
  dateien: p('M3 6h6l2 2.5h10V19H3z'),
};

/**
 * Symbol aus dem Satz. Mit `titel` ist es ein Bild mit zugänglichem Namen (`role="img"`), ohne `titel` Schmuck neben
 * einem Wort (`aria-hidden`). Grösse über die Schrift bzw. `--symbol-groesse` (Standard `size-icon`, 24 dp).
 */
export function Symbol({
  name,
  titel,
  className,
}: {
  name: SymbolName;
  titel?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <svg
      className={className ? `hv-symbol ${className}` : 'hv-symbol'}
      data-symbol={name}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(titel ? { role: 'img', 'aria-label': titel } : { 'aria-hidden': true })}
    >
      {ZEICHNUNG[name]}
    </svg>
  );
}
