// Abschnitt «Pflege-Intervalle» der Maske Anlage (Plan 326 Oberfläche; Konzept 5.3 E45, Entscheid 0043; R5.2a, R5.2b):
// Kontext Schreibtisch, Standarddichte 48 dp, keine Systemtastatur (nur Stepper und Wahl). Je Betriebsart der Anlage
// eine Card mit dem Standard für Messen, Nachfüllen und Lösung wechseln; «Auf bestehende Gefässe anwenden» zeigt die
// Vorschau alt → neu und schreibt Standard und Gefässe in einem Vorgang über schreiben() (11.4). Danach lädt das
// Bündel von selbst nach; nach einem Teilerfolg stösst die Card das Nachladen selbst an (Plan 330).
import { useEffect, useRef, useState } from 'react';
import { buendelNeuLaden, neueClientId, schreiben } from '../../daten/schreiben.ts';
import type { Betriebsart } from '../../domain/anlage/anlegen.ts';
import type { Intervalle } from '../../domain/anlage/erfassen.ts';
import { betriebsartName } from '../../domain/anlage/gefaess.ts';
import {
  anwendenBetroffen,
  anwendenVorgang,
  anwendenVorschau,
  bestaetigtVor,
  betriebsartenDerAnlage,
  entwurfWaehlen,
  intervalleText,
  istKratky,
  sperreHaelt,
  sperreNachSpeichern,
  standardLesen,
  standardPruefen,
  standardVorgang,
  standardZeile,
  type Speichersperre,
  type VorschauZeile,
} from '../../domain/anlage/intervalle.ts';
import type { Teile } from '../../domain/anlage/teile.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { useBuendel } from '../buendel.tsx';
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
  const { ladefehler } = useBuendel();
  // Stand des Zählers beim Setzen der Sperre, nicht beim Tipp: ein Ladefehler während des Sendens löst sie sonst
  // sofort (Prüfer #330, Befund 1)
  const ladefehlerJetzt = useRef(ladefehler);
  useEffect(() => {
    ladefehlerJetzt.current = ladefehler;
  }, [ladefehler]);
  const [eingabe, setEingabe] = useState<Partial<Intervalle>>({});
  const [anwenden, setAnwenden] = useState(false);
  const [ueberschreiben, setUeberschreiben] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string>();
  const [meldung, setMeldung] = useState<string>();
  // Wiederholung nach einem Fehler sendet dieselben Client-UUIDs (TO2, 8.1 Regel 3)
  const [entwurf, setEntwurf] = useState<{ schluessel: string; vorgang: Vorgang; anzahl: number }>();
  // Teilerfolg: Eingabe fest, bis «Erneut senden» gelingt; ein neuer Vorgang verlöre Gefässe, deren Storno schon
  // geschrieben ist (Prüfer Runde 1, Befund 1; Stepper.md «gesperrt»; Plan 330 R1)
  const [teilweise, setTeilweise] = useState(false);
  // nach dem Speichern gesperrt, bis das Bündel die geschriebene Zeile enthält, sonst baute ein zweiter Tipp auf dem
  // alten Stand; nach einem Fehler beim Nachladen wieder frei (Plan 330 R2)
  const [sperre, setSperre] = useState<Speichersperre>();
  const fest = sendet || teilweise || sperreHaelt(sperre, teile, ladefehler);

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
    setFehler(undefined);
  }

  async function speichern() {
    const schluessel = JSON.stringify([betriebsart, neu, anwenden, ueberschreiben]);
    let gebunden = entwurfWaehlen(entwurf, schluessel, teilweise);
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
    const fertig = (anzahl: number, geschrieben: Speichersperre | undefined) => {
      setFehler(undefined);
      setEntwurf(undefined);
      setTeilweise(false);
      // die Eingabe bleibt stehen, bis das neue Bündel den Standard liefert (kein Rücksprung der Stepper)
      setSperre(geschrieben);
      setAnwenden(false);
      setUeberschreiben(false);
      setMeldung(anzahl > 0 ? `Gespeichert, ${gefaesse(anzahl)} angepasst` : 'Gespeichert');
    };
    if (gebunden.vorgang.length === 0) {
      fertig(0, undefined);
      return;
    }
    // ein Teil des Vorgangs ist geschrieben: Eingabe fest, und das Bündel lädt nach, damit die Card nach Verlassen
    // und Rückkehr auf dem neuen Stand baut (Plan 330 R1, R4; wie Vorlagen.tsx)
    const teilerfolg = () => {
      setTeilweise(true);
      buendelNeuLaden();
    };
    setSendet(true);
    setMeldung(undefined);
    try {
      const r = await schreiben(gebunden.vorgang, { jetzt: jetzt(), zeitzone: ZEITZONE });
      if (r.status === 'nicht_gespeichert') {
        setFehler(r.fehler.text);
        if (r.bestaetigt > 0) teilerfolg();
        return;
      }
      if (r.status === 'abweichend') {
        setFehler('Nicht gespeichert: Der Eintrag besteht schon mit anderen Werten.');
        if (bestaetigtVor(gebunden.vorgang, r.clientId) > 0) teilerfolg();
        return;
      }
      fertig(gebunden.anzahl, sperreNachSpeichern(gebunden.vorgang, ladefehlerJetzt.current));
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
            gesperrt={fest}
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
              deaktiviert: fest,
            },
          ]}
          gewaehlt={anwenden ? ['anwenden'] : []}
          onWahl={() => {
            setAnwenden((a) => !a);
            setMeldung(undefined);
            setFehler(undefined);
          }}
        />
        {/* nach einem Teilerfolg rechnet die Vorschau auf dem nachgeladenen Stand und passt nicht mehr zum
            gebundenen Vorgang: stattdessen ein Satz (Plan 330 R1) */}
        {teilweise ? (
          <p className="hv-anlage-info">Ein Teil ist schon gespeichert. «Erneut senden» schreibt den Rest.</p>
        ) : anwenden ? (
          <Vorschau zeilen={vorschau} betriebsart={betriebsart} ueberschreiben={ueberschreiben} />
        ) : null}
        {anwenden && mitEigenem && !teilweise ? (
          <Choice
            label="Eigene Werte"
            optionen={[{ wert: 'ueberschreiben', titel: 'Eigene Werte überschreiben', deaktiviert: fest }]}
            gewaehlt={ueberschreiben ? ['ueberschreiben'] : []}
            onWahl={() => {
              setUeberschreiben((u) => !u);
              setFehler(undefined);
            }}
          />
        ) : null}
        <Button
          symbol={fehler ? 'erneut' : 'haken'}
          variant="primary"
          block
          disabled={sendet || ungueltig || (!fehler && (fest || (!geaendert && betroffen.length === 0)))}
          onClick={() => void speichern()}
          // eindeutiger Name je Card: die Maske hat weitere Knöpfe «Speichern» (Eigene Aufgaben)
          {...(!fehler && betroffen.length === 0
            ? { 'aria-label': `Speichern: ${betriebsartName(betriebsart)}` }
            : {})}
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
    <section className="hv-pflege-intervalle" aria-labelledby="pflege-intervalle-titel">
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
