// Abschnitt «Pflege-Intervalle» der Maske Anlage (Plan 326 Oberfläche; Konzept 5.3 E45, Entscheid 0043; R5.2a, R5.2b):
// Kontext Schreibtisch, Standarddichte 48 dp, keine Systemtastatur (nur Stepper und Wahl). Je Betriebsart der Anlage
// eine Card mit dem Standard für Messen, Nachfüllen und Lösung wechseln; «Auf bestehende Gefässe anwenden» zeigt die
// Vorschau alt → neu und schreibt Standard und Gefässe in einem Vorgang über schreiben() (11.4). Danach lädt das
// Bündel von selbst nach.
import { useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import type { Betriebsart } from '../../domain/anlage/anlegen.ts';
import type { Intervalle } from '../../domain/anlage/erfassen.ts';
import { betriebsartName } from '../../domain/anlage/gefaess.ts';
import {
  anwendenBetroffen,
  anwendenVorgang,
  anwendenVorschau,
  betriebsartenDerAnlage,
  intervalleText,
  istKratky,
  standardLesen,
  standardPruefen,
  standardVorgang,
  standardZeile,
  type VorschauZeile,
} from '../../domain/anlage/intervalle.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { Button } from '../bausteine/Button.tsx';
import { Card } from '../bausteine/Card.tsx';
import { Choice } from '../bausteine/Choice.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { StatusBadge } from '../bausteine/StatusBadge.tsx';
import { Stepper } from '../bausteine/Stepper.tsx';

/** Uhr der Oberfläche; die Fachfunktionen erhalten jetzt als Parameter */
const jetzt = () => new Date(Date.now());
const tage = (n: number) => (n === 1 ? '1 Tag' : `${n} Tage`);
const gefaesse = (n: number) => (n === 1 ? '1 Gefäss' : `${n} Gefässe`);

/** «5.12.» in Zürich */
function tagMonat(iso: string): string {
  const teile = new Intl.DateTimeFormat('de-CH', {
    timeZone: ZEITZONE,
    day: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(iso));
  const teil = (typ: string) => teile.find((t) => t.type === typ)?.value ?? '';
  return `${teil('day')}.${teil('month')}.`;
}

type Feld = keyof Intervalle;
const FELDER: readonly { feld: Feld; label: string }[] = [
  { feld: 'messenD', label: 'Messen alle' },
  { feld: 'nachfuellenD', label: 'Nachfüllen alle' },
  { feld: 'wechselnD', label: 'Lösung wechseln alle' },
];

function Vorschau({
  zeilen,
  betriebsart,
  ueberschreiben,
}: {
  zeilen: readonly VorschauZeile[];
  betriebsart: Betriebsart;
  ueberschreiben: boolean;
}) {
  if (zeilen.length === 0) return <p className="hv-anlage-info">Kein Gefäss mit dieser Betriebsart</p>;
  return (
    <ul className="hv-pflege-vorschau" aria-label="Vorschau der Gefässe">
      {zeilen.map((z) => {
        const alt = intervalleText(z.alt, betriebsart);
        const neu = intervalleText(z.neu, betriebsart);
        return (
          <li key={z.platzId}>
            <span className="hv-pflege-kennung">{z.kennung}</span>
            {z.station ? ' · Station' : ''}
            {z.gleich ? ` · schon ${neu}` : ` · ${alt}`}
            {!z.gleich && (!z.eigenerWert || ueberschreiben) ? ` → ${neu}` : ''}
            {z.eigenerWert && !z.gleich ? (
              <>
                {' · '}
                <StatusBadge tone="neutral">eigener Wert</StatusBadge>
                {ueberschreiben ? '' : ' · bleibt'}
              </>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Betriebsartkarte({
  teile,
  anlageId,
  betriebsart,
}: {
  teile: Teile;
  anlageId: string;
  betriebsart: Betriebsart;
}) {
  const standard = standardLesen(teile, anlageId, betriebsart);
  const [eingabe, setEingabe] = useState<Partial<Intervalle>>({});
  const [anwenden, setAnwenden] = useState(false);
  const [ueberschreiben, setUeberschreiben] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string>();
  const [meldung, setMeldung] = useState<string>();
  // Wiederholung nach einem Fehler sendet dieselben Client-UUIDs (TO2, 8.1 Regel 3)
  const [entwurf, setEntwurf] = useState<{ schluessel: string; vorgang: Vorgang; anzahl: number }>();

  const kratky = istKratky(betriebsart);
  const neu: Intervalle = {
    messenD: eingabe.messenD ?? standard.messenD,
    nachfuellenD: kratky ? null : (eingabe.nachfuellenD ?? standard.nachfuellenD),
    wechselnD: kratky ? null : (eingabe.wechselnD ?? standard.wechselnD),
  };
  const vorschau = anwendenVorschau(teile, anlageId, betriebsart, neu);
  const betroffen = anwenden ? anwendenBetroffen(vorschau, { ueberschreiben }) : [];
  const mitEigenem = vorschau.some((z) => z.eigenerWert && !z.gleich);
  const geaendert = FELDER.some(({ feld }) => neu[feld] !== standard[feld]);
  const zeile = standardZeile(teile, anlageId, betriebsart);
  const ungueltig = standardPruefen(betriebsart, neu).length > 0;

  function setzen(feld: Feld, wert: number) {
    setEingabe((e) => ({ ...e, [feld]: wert }));
    setMeldung(undefined);
  }

  async function speichern() {
    const schluessel = JSON.stringify([betriebsart, neu, anwenden, ueberschreiben]);
    let gebunden = entwurf?.schluessel === schluessel ? entwurf : undefined;
    if (!gebunden) {
      // ein Vorgang: zuerst der Standard, dann die Gefässe; der bisherige Standard ist der Stand vor dem Tipp (A6)
      const vorgang: Vorgang = [
        ...standardVorgang(teile, anlageId, betriebsart, neu, neueClientId),
        ...(anwenden
          ? anwendenVorgang(teile, anlageId, betriebsart, neu, { ueberschreiben }, neueClientId, jetzt())
          : []),
      ];
      gebunden = { schluessel, vorgang, anzahl: betroffen.length };
      setEntwurf(gebunden);
    }
    const fertig = (anzahl: number) => {
      setFehler(undefined);
      setEntwurf(undefined);
      setEingabe({});
      setAnwenden(false);
      setUeberschreiben(false);
      setMeldung(anzahl > 0 ? `Gespeichert, ${gefaesse(anzahl)} angepasst` : 'Gespeichert');
    };
    if (gebunden.vorgang.length === 0) {
      fertig(0);
      return;
    }
    setSendet(true);
    setMeldung(undefined);
    try {
      const r = await schreiben(gebunden.vorgang, { jetzt: jetzt(), zeitzone: ZEITZONE });
      if (r.status === 'nicht_gespeichert') {
        setFehler(r.fehler.text);
        return;
      }
      if (r.status === 'abweichend') {
        setFehler('Nicht gespeichert: Der Eintrag besteht schon mit anderen Werten.');
        return;
      }
      fertig(gebunden.anzahl);
    } finally {
      setSendet(false);
    }
  }

  return (
    <Card
      title={`${betriebsartName(betriebsart)} · ${gefaesse(vorschau.length)}`}
      meta={zeile?.erfasst_am ? `eingestellt am ${tagMonat(zeile.erfasst_am)}` : 'Startwerte'}
    >
      <div className="hv-pflege-karte">
        {FELDER.filter(({ feld }) => !kratky || feld === 'messenD').map(({ feld, label }) => (
          <Stepper
            key={feld}
            label={label}
            wert={neu[feld] ?? 1}
            min={1}
            max={60}
            anzeige={tage}
            gesperrt={sendet}
            {...(neu[feld] !== standard[feld] ? { hinweis: `bisher ${standard[feld] ?? '–'}` } : {})}
            onWert={(wert) => setzen(feld, wert)}
          />
        ))}
        <Choice
          label="Anwenden"
          optionen={[
            {
              wert: 'anwenden',
              titel: 'Auf bestehende Gefässe anwenden',
              deaktiviert: sendet,
            },
          ]}
          gewaehlt={anwenden ? ['anwenden'] : []}
          onWahl={() => {
            setAnwenden((a) => !a);
            setMeldung(undefined);
          }}
        />
        {anwenden ? (
          <Vorschau zeilen={vorschau} betriebsart={betriebsart} ueberschreiben={ueberschreiben} />
        ) : null}
        {anwenden && mitEigenem ? (
          <Choice
            label="Eigene Werte"
            optionen={[{ wert: 'ueberschreiben', titel: 'Eigene Werte überschreiben', deaktiviert: sendet }]}
            gewaehlt={ueberschreiben ? ['ueberschreiben'] : []}
            onWahl={() => setUeberschreiben((u) => !u)}
          />
        ) : null}
        <Button
          variant="primary"
          block
          disabled={sendet || ungueltig || (!geaendert && betroffen.length === 0 && !fehler)}
          onClick={() => void speichern()}
        >
          {fehler
            ? 'Erneut senden'
            : betroffen.length > 0
              ? `Speichern und auf ${gefaesse(betroffen.length)} anwenden`
              : 'Speichern'}
        </Button>
        {meldung ? <Notice tone="ok">{meldung}</Notice> : null}
        {fehler ? <Notice tone="danger">{fehler}</Notice> : null}
      </div>
    </Card>
  );
}

export function PflegeIntervalle({ teile, anlageId }: { teile: Teile; anlageId: string }) {
  const betriebsarten = betriebsartenDerAnlage(teile, anlageId);
  return (
    <section className="hv-eigene-aufgaben" aria-labelledby="pflege-intervalle-titel">
      <h2 id="pflege-intervalle-titel" className="hv-gefaess-h2">
        Pflege-Intervalle
      </h2>
      <p className="hv-anlage-info">Gilt für neue Gefässe. Ohne Einstellung gelten die Startwerte.</p>
      {betriebsarten.map((b) => (
        <Betriebsartkarte key={`${anlageId}-${b}`} teile={teile} anlageId={anlageId} betriebsart={b} />
      ))}
    </section>
  );
}
