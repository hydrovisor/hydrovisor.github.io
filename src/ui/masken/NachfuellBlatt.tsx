// Blatt «Nachfüllen» auf der Gefässseite (Entscheid 0051, Plan 369; Konzept R4.9, R4.11, 8.1 Regel 2, 11.4): Liter
// wählen, Micro, Grow und Bloom abmessen, «Nachgefüllt». Geht jederzeit; mit einer Messung, die nicht von heute ist,
// heisst das Ergebnis «Schätzung». Eine fällige Aufgabe «Messen und nachfüllen» erledigt nur die Messung.
import { useMemo, useRef, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import type { Teile } from '../../domain/teile.ts';
import { einstellungenAus } from '../../domain/aufgaben.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { rueckgaengigVorgang, type Vorgang } from '../../domain/datenpfad/erfassung.ts';
import type { Komponente } from '../../domain/einstellungen/einstellungen.ts';
import { HINWEIS } from '../../domain/rechner.ts';
import type { Ausgang } from '../../domain/rechner-nachfuellen.ts';
import { nachfuellBlatt, nachfuellVorgang } from '../../domain/rundgang/nachfuellen.ts';
import { kalendertag, tagKurz, uhrzeit, ZEITZONE } from '../../domain/zeit.ts';
import { Blatt } from '../bausteine/Blatt.tsx';
import { Button } from '../bausteine/Button.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Stepper } from '../bausteine/Stepper.tsx';
import { jetzt } from '../bundeldaten.ts';
import { useMelden } from '../meldung.tsx';
import { hashZu } from '../router.ts';
import { aufgabenSicher } from './Aufgabenliste.tsx';

/** Reihenfolge der Zugabe (R4.6): Micro, Grow, Bloom */
const FLASCHEN: readonly { komponente: Komponente; name: string }[] = [
  { komponente: 'micro_hard_water', name: 'Micro' },
  { komponente: 'grow', name: 'Grow' },
  { komponente: 'bloom', name: 'Bloom' },
];
/** Start 2.0 l, gezählt in halben Litern */
const START = 4;

const alterText = (tage: number) => (tage === 1 ? 'gestern' : `vor ${String(tage)} Tagen`);

function herkunft(a: Exclude<Ausgang, { art: 'keine' }>): string {
  if (a.art === 'messung') return `heute ${uhrzeit(new Date(a.giltAb), ZEITZONE)} gemessen`;
  if (a.quelle === 'messung') return `${alterText(a.alterTage)} gemessen`;
  return `gerechnet am ${tagKurz(kalendertag(new Date(a.giltAb), ZEITZONE))}`;
}

export function NachfuellBlatt({
  code,
  kennung,
  platzId,
  teile,
  onSchliessen,
}: {
  code: string;
  kennung: string;
  platzId: string;
  teile: Teile;
  onSchliessen: () => void;
}) {
  const melden = useMelden();
  const [zeit] = useState(() => jetzt());
  const [gewaehlt, setGewaehlt] = useState(START);
  const [haken, setHaken] = useState<ReadonlySet<Komponente>>(new Set());
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string>();
  // derselbe Vorgang bis zum Erfolg: die Wiederholung sendet dieselben Client-UUIDs (TO2)
  const vorgang = useRef<Vorgang>(undefined);
  const sperre = useRef(false);

  const { maxLiter } = useMemo(
    () => nachfuellBlatt(teile, platzId, 0, zeit, ZEITZONE),
    [teile, platzId, zeit],
  );
  const max = Math.max(1, Math.floor(maxLiter * 2));
  const halbe = Math.min(gewaehlt, max);
  const liter = halbe / 2;
  const b = useMemo(
    () => nachfuellBlatt(teile, platzId, liter, zeit, ZEITZONE),
    [teile, platzId, liter, zeit],
  );
  const messenFaellig = useMemo(
    () =>
      aufgabenSicher(() => verteilteAufgaben(teile, einstellungenAus(teile), zeit, ZEITZONE), []).some(
        (a) => a.typ === 'messen_nachfuellen' && a.ort?.platzId === platzId,
      ),
    [teile, platzId, zeit],
  );
  const { ausgang, ergebnis } = b;

  async function speichern() {
    if (sperre.current || !ergebnis) return;
    sperre.current = true;
    setSendet(true);
    try {
      const t = jetzt();
      const v =
        vorgang.current ??
        nachfuellVorgang(
          {
            platzId,
            liter,
            ergebnis,
            volumenL: maxLiter,
            ecWasser: b.ecWasser,
            ...(b.ecErwartet !== undefined ? { ecErwartet: b.ecErwartet } : {}),
          },
          neueClientId,
          t,
        );
      vorgang.current = v;
      const r = await schreiben(v, { jetzt: t, zeitzone: ZEITZONE });
      if (r.status !== 'gespeichert') {
        setFehler(r.status === 'nicht_gespeichert' ? r.fehler.text : 'Schon anders gespeichert');
        return;
      }
      melden({ text: `Nachgefüllt: ${liter.toFixed(1)} l ${code}`, rueckgaengig: rueckgaengigVorgang(v) });
      onSchliessen();
    } finally {
      sperre.current = false;
      setSendet(false);
    }
  }

  const messen = (
    <a className="hv-btn hv-btn-secondary hv-btn-compact" href={hashZu({ name: 'messen', code })}>
      Messen
    </a>
  );
  const schaetzung = ausgang.art === 'schaetzung';

  return (
    <Blatt titel={`Nachfüllen · ${kennung}`} onSchliessen={onSchliessen}>
      <div className="hv-dosis-liter">
        <Stepper
          label="Liter"
          wert={halbe}
          min={1}
          max={max}
          // nach einem Fehlversuch bleibt die Menge fest, sonst passt sie nicht mehr zum gesendeten Vorgang
          gesperrt={sendet || fehler !== undefined}
          onWert={(neu) => {
            setGewaehlt(neu);
            setHaken(new Set());
          }}
          anzeige={(w) => `${(w / 2).toFixed(1)} l`}
        />
      </div>
      {ausgang.art === 'keine' ? (
        <Notice
          kompakt
          tone="warn"
          title={
            ausgang.grund === 'keine_messung'
              ? 'Keine EC gemessen, die Mengen lassen sich nicht rechnen'
              : 'Seit dem letzten Nachfüllen nicht gemessen'
          }
          action={messen}
        />
      ) : (
        <div className={schaetzung ? 'hv-dosis-jetzt hv-dosis-schaetzung' : 'hv-dosis-jetzt'}>
          <p className="hv-num">
            {schaetzung ? 'Schätzung' : 'Lösung jetzt'} <strong>EC {(ausgang.ec / 100).toFixed(2)}</strong>
            <small>{herkunft(ausgang)}</small>
            {b.letzte ? (
              <small>
                {[
                  b.letzte.ph !== undefined ? `pH ${b.letzte.ph.toFixed(2)}` : undefined,
                  b.letzte.temperatur !== undefined ? `${b.letzte.temperatur.toFixed(1)} °C` : undefined,
                ]
                  .filter((x) => x !== undefined)
                  .join(' · ')}
              </small>
            ) : null}
          </p>
          {schaetzung || messenFaellig ? messen : null}
        </div>
      )}
      {ergebnis?.nurWasser ? <p className="hv-dosis-danach">Nur Wasser, kein Dünger</p> : null}
      {ergebnis && !ergebnis.nurWasser ? (
        <ul className="hv-dosis" aria-label="Mengen">
          {FLASCHEN.map(({ komponente: c, name }) => {
            const mittel = ergebnis.messmittel[c];
            return (
              <li key={c}>
                <button
                  type="button"
                  className="hv-dosis-zeile"
                  aria-pressed={haken.has(c)}
                  onClick={() =>
                    setHaken((alt) => {
                      const neu = new Set(alt);
                      if (!neu.delete(c)) neu.add(c);
                      return neu;
                    })
                  }
                >
                  <span className="hv-dosis-flasche">
                    {name}{' '}
                    <span className="hv-dosis-spritze">
                      {mittel.spritzeMl === null
                        ? mittel.text
                        : `${mittel.aufzuege > 1 ? `${String(mittel.aufzuege)} × ` : ''}${String(mittel.spritzeMl)}-ml-Spritze`}
                    </span>
                  </span>{' '}
                  <span className="hv-dosis-menge">{(ergebnis.mengen[c] / 10).toFixed(1)} ml</span>
                  <span className="hv-dosis-haken" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </svg>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {ergebnis?.hinweise
        .filter((h) => h.code !== 'nur_wasser')
        .map((h) => (
          <p key={h.code} className="hv-nachfuellen-jetzt">
            <small>{h.text || HINWEIS[h.code]}</small>
          </p>
        ))}
      {messenFaellig ? (
        <p className="hv-nachfuellen-jetzt">
          <small>
            «Messen und nachfüllen» ist heute fällig und gilt erst mit einer Messung als erledigt.
          </small>
        </p>
      ) : null}
      <div className="hv-dosis-fuss">
        {fehler ? <Notice kompakt tone="danger" title={fehler} /> : null}
        {b.ecErwartet !== undefined ? (
          <p className="hv-dosis-danach">{`EC danach etwa ${(b.ecErwartet / 100).toFixed(2)}`}</p>
        ) : null}
        <Button block disabled={sendet || !ergebnis} onClick={() => void speichern()}>
          Nachgefüllt
        </Button>
      </div>
    </Blatt>
  );
}
