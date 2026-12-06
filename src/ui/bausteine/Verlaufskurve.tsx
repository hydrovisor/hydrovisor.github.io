// Baustein Verlaufskurve (design-system/components/Verlaufskurve.md, Issue #346): kleine Kurve einer Messgrösse als
// SVG ohne Bibliothek. Der Baustein zeichnet nur; Punkte, Band, Marken und Name rechnet
// src/domain/messung/verlaufskurve.ts. Nie nur Farbe: Beschriftung und Zahl im Kopf, unsicher = hohler Punkt,
// ausserhalb der Skala = Dreieck, Marke gestrichelt mit Text, Legende in Worten.
import type { Kurve, KurvenPunkt } from '../../domain/messung/verlaufskurve.ts';

/** Zeichenfläche in Einheiten des viewBox: oben eine Zeile für die Beschriftung der Marke */
const BREITE = 296;
const HOEHE = 84;
const LINKS = 8;
const RECHTS = 288;
const OBEN = 24;
const UNTEN = 76;

const KOPF: Readonly<Record<Kurve['groesse'], string>> = { ph: 'pH', ec: 'EC mS/cm', temperatur: '°C' };

const px = (x: number) => LINKS + x * (RECHTS - LINKS);
const py = (y: number) => UNTEN - y * (UNTEN - OBEN);
const zahl = (n: number) => n.toFixed(1);

function Punkt({ p, letzter }: { p: KurvenPunkt; letzter: boolean }) {
  const klasse = [
    'hv-verlaufskurve-punkt',
    p.unsicher ? 'hv-verlaufskurve-unsicher' : '',
    p.geklemmt ? 'hv-verlaufskurve-geklemmt' : '',
    letzter ? 'hv-verlaufskurve-letzter' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const x = px(p.x);
  const y = py(p.y);
  const r = letzter ? 5 : 3.5;
  if (p.geklemmt) {
    // Dreieck zeigt in die Richtung, in der der Wert ausserhalb der Skala liegt
    const s = r + 1.5;
    const spitze = p.geklemmt === 'oben' ? y - s : y + s;
    const fuss = p.geklemmt === 'oben' ? y + s * 0.7 : y - s * 0.7;
    return (
      <path
        className={klasse}
        d={`M${zahl(x)} ${zahl(spitze)} L${zahl(x + s)} ${zahl(fuss)} L${zahl(x - s)} ${zahl(fuss)} Z`}
      />
    );
  }
  return <circle className={klasse} cx={zahl(x)} cy={zahl(y)} r={r} />;
}

export function Verlaufskurve({ kurve }: { kurve: Kurve }) {
  const letzter = kurve.punkte.at(-1);
  return (
    <div className="hv-verlaufskurve" data-groesse={kurve.groesse}>
      <p className="hv-verlaufskurve-kopf">
        <span>{KOPF[kurve.groesse]}</span> <b className="hv-num">{kurve.letzter.text}</b>
      </p>
      <svg
        className="hv-verlaufskurve-bild"
        viewBox={`0 0 ${String(BREITE)} ${String(HOEHE)}`}
        role="img"
        aria-label={kurve.name}
      >
        {kurve.band ? (
          <rect
            className="hv-verlaufskurve-band"
            x={-2}
            width={BREITE + 4}
            y={zahl(py(kurve.band.bis))}
            height={zahl(py(kurve.band.von) - py(kurve.band.bis))}
          />
        ) : null}
        {kurve.marken.map((m) => {
          const x = px(m.x);
          const rechts = m.x > 0.6;
          return (
            <g key={`${zahl(x)}-${m.text}`} className="hv-verlaufskurve-marke">
              <line x1={zahl(x)} x2={zahl(x)} y1={4} y2={HOEHE - 2} />
              <text x={zahl(rechts ? x - 5 : x + 5)} y={15} textAnchor={rechts ? 'end' : 'start'}>
                {m.text}
              </text>
            </g>
          );
        })}
        {kurve.linien
          .filter((l) => l.length > 1)
          .map((l) => (
            <polyline
              key={zahl(px(l[0]?.x ?? 0))}
              className="hv-verlaufskurve-linie"
              points={l.map((p) => `${zahl(px(p.x))},${zahl(py(p.y))}`).join(' ')}
            />
          ))}
        {kurve.punkte.map((p) => (
          <Punkt key={`${zahl(px(p.x))}-${String(p.wert)}`} p={p} letzter={p === letzter} />
        ))}
      </svg>
    </div>
  );
}

/** Kurven untereinander mit einer gemeinsamen Legende; die Legende nennt nur, was gezeichnet ist */
export function Verlaufskurven({ kurven }: { kurven: readonly Kurve[] }) {
  const punkte = kurven.flatMap((k) => k.punkte);
  const marken = [...new Set(kurven.flatMap((k) => k.marken.map((m) => m.text.split(' ')[0] ?? '')))];
  return (
    <div className="hv-verlaufskurven">
      {kurven.map((k) => (
        <Verlaufskurve key={k.groesse} kurve={k} />
      ))}
      <ul className="hv-verlaufskurve-legende" aria-label="Legende">
        {kurven.some((k) => k.band) ? (
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect className="hv-verlaufskurve-band" x={0} y={3} width={16} height={10} />
            </svg>
            Band = Zielbereich
          </li>
        ) : null}
        {marken.length > 0 ? (
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="hv-verlaufskurve-marke">
              <line x1={8} x2={8} y1={0} y2={16} />
            </svg>
            {marken.join(', ')}
          </li>
        ) : null}
        {punkte.some((p) => p.unsicher) ? (
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle className="hv-verlaufskurve-punkt hv-verlaufskurve-unsicher" cx={8} cy={8} r={4} />
            </svg>
            unsicher
          </li>
        ) : null}
        {punkte.some((p) => p.geklemmt) ? (
          <li>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path className="hv-verlaufskurve-punkt" d="M8 2 L14 13 L2 13 Z" />
            </svg>
            ausserhalb der Skala
          </li>
        ) : null}
      </ul>
    </div>
  );
}
