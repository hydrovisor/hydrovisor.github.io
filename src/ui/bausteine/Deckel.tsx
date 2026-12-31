// Baustein Deckel (design-system/components/Deckel.md): Loch 1 vorne links, spaltenweise von vorne nach hinten; Nummern,
// Reihen und Randlöcher aus lochbild() (eine Quelle mit Vorlagen und Assistent, Plan 19)
import { lochbild } from '../../domain/vorlagen/lochbild.ts';
import { Symbol } from './Symbol.tsx';

export interface Loch {
  nr: number;
  text?: string;
  zustand: 'frei' | 'belegt' | 'reserviert' | 'gewaehlt';
  /** Malmodus (Säen): Ziffer und Name der Sorte im gewählten Loch */
  marke?: { ziffer: number; name: string };
  /** nicht wählbar (belegt, reserviert, kein Topf, falsche Grösse, Sorte ohne «Umsetzen ab»): aria-disabled, kein Tipp */
  nichtWaehlbar?: boolean;
  /** Zustandswort im zugänglichen Namen statt des Zustands, z. B. «kein Topf» oder «5 cm, passt nicht» */
  zustandName?: string;
  /** Plan 33: Topf ausser Heimplatz (gestrichelt), Heimtopf abwesend (gepunktet), gewählter Quelltopf (Umrandung) */
  art?: 'fremd' | 'abwesend' | 'markiert' | undefined;
  /** Pflanze im Loch (#343): Phasenschlüssel für die Phasenfarbe und Muster je Sorte (0 = voll); `text` ist das Kürzel */
  pflanze?: { phase: string; muster: number } | undefined;
  /** Auswahl in der Maske «Gefäss» (#390): aria-pressed; gewählt zusätzlich mit Haken */
  gedrueckt?: boolean;
}

const ZUSTAND_TEXT = {
  frei: 'frei',
  belegt: 'belegt',
  reserviert: 'reserviert',
  gewaehlt: 'gewählt',
} as const;

export function Deckel({
  reihen,
  loecher,
  onLoch,
  onReihe,
  kanten,
  serviceOeffnung,
}: {
  /** Löcher je Reihe von vorne nach hinten, z. B. [2, 2, 2] */
  reihen: number[];
  loecher: Loch[];
  onLoch?: (nr: number) => void;
  /** Reihenkopf links jeder Reihe (1 = vorne) */
  onReihe?: (reihe: number) => void;
  /** Beschriftung «hinten» oben und «vorne · Gang» unten */
  kanten?: boolean;
  /** Marke «Service-Öffnung» an der Vorderkante */
  serviceOeffnung?: boolean;
}) {
  const alle = lochbild(reihen);
  // breiter Deckel (Deckel.md, Plan 327): mehr als 4 Löcher in einer Reihe → 48 dp, ohne Reihenköpfe
  const breit = Math.max(0, ...reihen) > 4;
  return (
    <div className="hv-deckel-rahmen">
      {/* column-reverse: das erste Kind liegt unten (vorne) */}
      <div className={breit ? 'hv-deckel hv-deckel-breit' : 'hv-deckel'} role="group" aria-label="Deckel">
        {kanten || serviceOeffnung ? (
          <div className="hv-deckel-reihe">
            {serviceOeffnung ? <span className="hv-deckel-service">Service-Öffnung</span> : null}
            {kanten ? <p className="hv-deckel-kante">vorne · Gang</p> : null}
          </div>
        ) : null}
        {reihen.map((_, i) => (
          <div key={i} className="hv-deckel-reihe">
            {onReihe && !breit ? (
              <button
                type="button"
                className="hv-deckel-reihenkopf"
                aria-label={`Reihe ${i + 1} wählen`}
                onClick={() => onReihe(i + 1)}
              >
                R{i + 1}
              </button>
            ) : null}
            {alle
              .filter((l) => l.reihe === i + 1)
              .map((l) => {
                const loch = loecher.find((x) => x.nr === l.nr) ?? { nr: l.nr, zustand: 'frei' as const };
                const grund = loch.zustand === 'frei' ? 'hv-loch' : `hv-loch hv-loch-${loch.zustand}`;
                const art = 'art' in loch ? loch.art : undefined;
                const klasse = art ? `${grund} hv-loch-${art}` : grund;
                const marke = 'marke' in loch ? loch.marke : undefined;
                const pflanze = 'pflanze' in loch ? loch.pflanze : undefined;
                const gedrueckt = 'gedrueckt' in loch ? loch.gedrueckt : undefined;
                const gesperrt = 'nichtWaehlbar' in loch && loch.nichtWaehlbar === true;
                const wort =
                  ('zustandName' in loch ? loch.zustandName : undefined) ?? ZUSTAND_TEXT[loch.zustand];
                const name = marke ? `Loch ${l.nr}, ${wort} für ${marke.name}` : `Loch ${l.nr}, ${wort}`;
                return (
                  <button
                    key={l.nr}
                    type="button"
                    className={
                      marke
                        ? `${klasse} hv-loch-marke`
                        : pflanze
                          ? `${klasse} hv-loch-pflanze hv-phasenfarbe`
                          : klasse
                    }
                    data-phase={pflanze?.phase}
                    data-muster={pflanze?.muster}
                    aria-label={name}
                    aria-pressed={gedrueckt}
                    aria-disabled={gesperrt ? true : undefined}
                    data-reihe={l.reihe}
                    data-randloch={l.randloch ? 'ja' : 'nein'}
                    data-gangkante={l.gangkante ? 'ja' : 'nein'}
                    onClick={() => (gesperrt ? undefined : onLoch?.(l.nr))}
                  >
                    {marke ? `S${marke.ziffer}` : (loch.text ?? l.nr)}
                    {gedrueckt && loch.zustand === 'gewaehlt' ? <Symbol name="haken" /> : null}
                  </button>
                );
              })}
          </div>
        ))}
        {kanten ? <p className="hv-deckel-kante">hinten</p> : null}
      </div>
    </div>
  );
}
