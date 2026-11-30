// Baustein Würfelraster (design-system/components/Wuerfelraster.md, Issue #319): Anzuchtbox als Anzeige ohne
// Tippfläche. Reihe 1 links (Kärtchen R1 hinten), Platz 1 vorne unten; Lage aus wuerfelplatz() (gleiche Ordnung wie
// lochbild(), E9).
import { wuerfelplatz, type Raster, type WuerfelAnzeige } from '../../domain/anzucht/wuerfel.ts';

export function Wuerfelraster({
  kennung,
  raster,
  wuerfel,
}: {
  kennung: string;
  raster: Raster;
  wuerfel: readonly WuerfelAnzeige[];
}) {
  const { reihen, plaetzeJeReihe: plaetze } = raster;
  return (
    <div className="hv-deckel-rahmen">
      <div
        className="hv-wuerfelraster"
        role="group"
        aria-label={`Anzuchtbox ${kennung}`}
        style={{ gridTemplateColumns: `repeat(${String(reihen)}, var(--size-loch))` }}
      >
        <p className="hv-wuerfelraster-kante" style={{ gridRow: 1 }}>
          hinten
        </p>
        {Array.from({ length: reihen }, (_, i) => (
          <span
            key={`kopf-${String(i)}`}
            className="hv-wuerfelraster-kopf"
            aria-hidden="true"
            style={{ gridColumn: i + 1, gridRow: 2 }}
          >
            R{i + 1}
          </span>
        ))}
        {wuerfel.map((w) => {
          const lage = wuerfelplatz(w.nr, raster);
          const belegt = w.sorte !== undefined && w.neu !== true;
          return (
            <div
              key={w.nr}
              role="img"
              className={
                w.neu ? 'hv-wuerfel hv-wuerfel-neu' : belegt ? 'hv-wuerfel hv-wuerfel-belegt' : 'hv-wuerfel'
              }
              aria-label={`Würfel ${w.text}, ${w.neu ? `neu für ${w.sorte ?? ''}` : (w.sorte ?? 'frei')}`}
              data-reihe={lage.reihe}
              data-platz={lage.platz}
              // Platz 1 vorne = unterste Zeile; Zeilen 1 und 2 sind Kante und Köpfe
              style={{ gridColumn: lage.reihe, gridRow: 2 + plaetze - lage.platz + 1 }}
            >
              <span>{w.text}</span>
              {w.neu ? <span className="hv-wuerfel-marke">neu</span> : null}
              {!w.neu && w.marke !== undefined ? (
                <span className="hv-wuerfel-marke">
                  {(w.marken ?? [w.marke]).map((m) => `S${String(m)}`).join('·')}
                </span>
              ) : null}
            </div>
          );
        })}
        <p className="hv-wuerfelraster-kante" style={{ gridRow: plaetze + 3 }}>
          vorne · Gang
        </p>
      </div>
    </div>
  );
}
