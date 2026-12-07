// Baustein Phasentabelle (design-system/components/Phasentabelle.md, Plan 353): Phasenstreifen im Verhältnis der
// typischen Dauer und je Phase eine Zeile mit Dauer, pH und EC; unter jedem Wert die Evidenzklasse, «Prüfauftrag» als
// Wort. Jede Zeile ist als Ganzes eine Taste (Herkunft auf Tipp). Phasen tragen immer ihren Buchstaben, nie nur Farbe.
import type { Phase } from '../../domain/phasen/profil.ts';

export interface TabellenZelle {
  art: 'wert' | 'entfaellt' | 'fehlt';
  wert?: string | undefined;
  klasse?: string | undefined;
  pruefauftrag: boolean;
}

export interface TabellenZeile {
  phase: Phase;
  /** voller Name für den Namen der Taste */
  name: string;
  /** Name in der Spalte «Phase» */
  kurz: string;
  buchstabe: string;
  bbch?: string | undefined;
  dauer: TabellenZelle;
  ph: TabellenZelle;
  ec: TabellenZelle;
  /** typische Dauer in Tagen für den Streifen; 0, wenn unbekannt */
  anteil: number;
}

/** Kästchen mit dem Buchstaben der Phase in ihrer Farbe (auch im Kopf des Blatts «Herkunft») */
export function Phasenmarke({ phase, buchstabe }: { phase: Phase; buchstabe: string }) {
  return (
    <span className="hv-phasenmarke hv-phasenfarbe" data-phase={phase} aria-hidden="true">
      {buchstabe}
    </span>
  );
}

function Zelle({ groesse, zelle }: { groesse: string; zelle: TabellenZelle }) {
  return (
    <span className="hv-phasentabelle-zelle">
      <span className="hv-visually-hidden">{groesse} </span>
      {zelle.art === 'wert' ? (
        <>
          <span className="hv-phasentabelle-wert">{zelle.wert}</span>
          <span className="hv-phasentabelle-klasse">Klasse {zelle.klasse}</span>
        </>
      ) : (
        <span className="hv-phasentabelle-leer">{zelle.art === 'fehlt' ? 'fehlt' : 'entfällt'}</span>
      )}
      {zelle.pruefauftrag ? <span className="hv-phasentabelle-pruef">Prüfauftrag</span> : null}
    </span>
  );
}

export function Phasentabelle({
  zeilen,
  onZeile,
}: {
  zeilen: readonly TabellenZeile[];
  /** Tipp auf eine Zeile; `taste` ist die Zeile selbst (der Fokus kehrt beim Schliessen des Blatts dorthin zurück) */
  onZeile: (phase: Phase) => void;
}) {
  const ohneDauer = zeilen.every((z) => z.anteil <= 0);
  return (
    <>
      <div className="hv-phasenstreifen-block" aria-hidden="true">
        <div className="hv-phasenstreifen">
          {zeilen.map((z) => (
            <span
              key={z.phase}
              className="hv-phasenfarbe"
              data-phase={z.phase}
              style={{ flex: `${String(ohneDauer ? 1 : Math.max(z.anteil, 1))} 1 0` }}
            >
              {z.buchstabe}
            </span>
          ))}
        </div>
        <span className="hv-phasenstreifen-text">Verhältnis der typischen Dauer</span>
      </div>
      <div className="hv-phasentabelle">
        <div className="hv-phasentabelle-kopf" aria-hidden="true">
          <span>Phase</span>
          <span>
            Dauer
            <br />
            Tage
          </span>
          <span>pH</span>
          <span>
            EC
            <br />
            mS/cm
          </span>
        </div>
        {zeilen.map((z) => (
          <button
            key={z.phase}
            type="button"
            className="hv-phasentabelle-zeile"
            data-phase={z.phase}
            onClick={() => onZeile(z.phase)}
          >
            <span className="hv-phasentabelle-phase">
              <span className="hv-phasentabelle-name">
                <Phasenmarke phase={z.phase} buchstabe={z.buchstabe} />
                <span aria-hidden="true">{z.kurz}</span>
                <span className="hv-visually-hidden">{z.name}</span>
              </span>
              {z.bbch ? <span className="hv-phasentabelle-bbch">BBCH {z.bbch}</span> : null}
            </span>
            <Zelle groesse="Dauer" zelle={z.dauer} />
            <Zelle groesse="pH" zelle={z.ph} />
            <Zelle groesse="EC" zelle={z.ec} />
            <span className="hv-visually-hidden">, Herkunft anzeigen</span>
          </button>
        ))}
        <p className="hv-phasentabelle-hinweis">Tipp auf eine Zeile zeigt Herkunft und Quelle.</p>
      </div>
    </>
  );
}

export function Phasenwechsel({ kuerzel, text }: { kuerzel: string; text: string }) {
  return (
    <div className="hv-phasenwechsel">
      <span className="hv-phasenwechsel-kuerzel">{kuerzel}</span>
      <span>{text}</span>
    </div>
  );
}
