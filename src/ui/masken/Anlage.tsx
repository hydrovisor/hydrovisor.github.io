// Anlagenübersicht als Regalbild (UC1, 05_masken.md 4 «Anlage»; Plan 20, Plan 355): Kontext Schreibtisch; das Regal
// zeichnet der Baustein Regalbild wie in «Anlagen» und Heute. Auswahl, sobald es mehr als eine Anlage gibt (A5). Ein
// Tipp öffnet Gefäss oder Messen.
// Darunter (darf scrollen) die eigenen wiederkehrenden Aufgaben der Anlage (Plan 249) und die Pflege-Intervalle je
// Betriebsart (Plan 326).
import { Symbol } from '../bausteine/Symbol.tsx';
import { useMemo, useState } from 'react';
import { kuerzelAenderbar } from '../../domain/anlage/kuerzel.ts';
import { anlagenAus } from '../../domain/anlage/teile.ts';
import { mitFuellzustand, regalFelder } from '../../domain/anlage/regalbild.ts';
import { einstellungenAus } from '../../domain/aufgaben.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { Regalbild } from '../bausteine/Regalbild.tsx';
import { useBuendel } from '../buendel.tsx';
import { aufgabenSicher } from './Aufgabenliste.tsx';
import { EigeneAufgaben } from './EigeneAufgaben.tsx';
import { PflegeIntervalle } from './PflegeIntervalle.tsx';
import { hashZu } from '../router.ts';

const DATENART = { echt: '', demo: 'Demo', test: 'Test' } as const;

export function Anlage({ kuerzel }: { kuerzel?: string }) {
  const { buendel, liest } = useBuendel();
  const [jetzt] = useState(() => new Date(Date.now()));
  const teile = buendel?.teile;
  const anlagen = anlagenAus(teile);
  const anlage = anlagen.find((a) => a.kuerzel === kuerzel) ?? anlagen[0];
  // fällige Aufgaben wie in Heute und «Anlagen»; die Felder des Regalbilds zeigen sie je Ort (Plan 345, Plan 355)
  const faellig = useMemo(
    () =>
      teile
        ? aufgabenSicher(() => verteilteAufgaben(teile, einstellungenAus(teile), jetzt, ZEITZONE), [])
        : [],
    [teile, jetzt],
  );
  // Entscheid 0046: nur hier tragen die Felder den Füllzustand als Fristbalken und den Prüfstatus als Marke
  const faecher =
    teile && anlage
      ? mitFuellzustand(regalFelder(teile, anlage.id, faellig), teile, anlage.id, jetzt, ZEITZONE)
      : [];
  return (
    <main className="hv-seite hv-anlage">
      <header className="hv-seite-kopf">
        <h1 className="hv-anlage-titel">{anlage ? `Anlage ${anlage.kuerzel}` : 'Anlage'}</h1>
        <a className="hv-btn hv-btn-ghost hv-btn-compact" href={hashZu({ name: 'heute' })}>
          <Symbol name="heute" />
          Zu Heute
        </a>
      </header>
      {anlagen.length > 1 ? (
        <nav className="hv-anlage-wahl" aria-label="Anlagen">
          {anlagen.map((a) => (
            <a
              key={a.id}
              className={`hv-btn hv-btn-compact ${a.id === anlage?.id ? 'hv-btn-primary' : 'hv-btn-secondary'}`}
              aria-current={a.id === anlage?.id ? 'page' : undefined}
              href={hashZu({ name: 'anlage', kuerzel: a.kuerzel })}
            >
              {a.kuerzel}
              {DATENART[a.datenart] ? ` · ${DATENART[a.datenart]}` : ''}
            </a>
          ))}
        </nav>
      ) : null}
      {!anlage ? (
        <p>{liest ? 'Daten werden geladen' : 'Noch keine Anlage erfasst'}</p>
      ) : (
        <Regalbild name={anlage.name} faecher={faecher} />
      )}
      {anlage ? (
        <p className="hv-anlage-info">
          {anlage.name} · Kürzel {anlage.kuerzel}
          {kuerzelAenderbar(teile, anlage.id)
            ? ' (änderbar bis zum ersten Etikettendruck)'
            : ' (fest seit dem ersten Etikettendruck)'}
        </p>
      ) : null}
      {anlage ? (
        <div className="hv-anlage-zweispaltig">
          <a
            className="hv-btn hv-btn-secondary"
            href={hashZu({ name: 'gefaess-neu', kuerzel: anlage.kuerzel })}
          >
            <Symbol name="plus" />
            Gefäss erfassen
          </a>
          <a
            className="hv-btn hv-btn-secondary"
            href={hashZu({ name: 'etiketten', kuerzel: anlage.kuerzel })}
          >
            <Symbol name="drucken" />
            Etiketten drucken
          </a>
        </div>
      ) : null}
      {anlage ? <EigeneAufgaben teile={teile} anlageId={anlage.id} jetzt={jetzt} /> : null}
      {anlage ? <PflegeIntervalle teile={teile} anlageId={anlage.id} /> : null}
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'anlage-neu' })}>
        <Symbol name="plus" />
        Anlage anlegen
      </a>
    </main>
  );
}
