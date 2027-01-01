// Weiterführung nach dem Speichern (Plan 224 Entscheid 7; UX2-AK4, AK5; design-system/components/Button.md): Haupttaste
// «Nächste Aufgabe: <Titel> <Ort>» in der Reihenfolge von Heute, darunter «Zu Heute»; ohne weitere Aufgabe nur «Zu
// Heute». Seit Plan 401 untereinander, jede Taste mit Symbol; `haupt` stellt eine eigene Hauptaktion davor («Weiter säen»).
import { useEffect, useState, type MouseEvent } from 'react';
import { folgeAufgabe, heuteFolge, type AufgabenZiel } from '../domain/aufgaben-folge.ts';
import { verteilteAufgaben } from '../domain/aufgaben-verteilung.ts';
import { einstellungenAus } from '../domain/aufgaben.ts';
import { folgeAnzeige } from '../domain/pflanzung/keimbox.ts';
import type { Teile } from '../domain/anlage/teile.ts';
import { ZEITZONE } from '../domain/zeit.ts';
import type { SymbolName } from '../domain/symbole.ts';
import { Button } from './bausteine/Button.tsx';
import { Symbol } from './bausteine/Symbol.tsx';
import { useBuendel } from './buendel.tsx';
import { hashZu, type Route } from './router.ts';

const SPERRE_MS = 400;

function sicher<T>(rechnen: () => T, sonst: T): T {
  try {
    return rechnen();
  } catch (fehler) {
    console.error('Folgeaufgabe', fehler);
    return sonst;
  }
}

function folgeJetzt(teile: Teile): string[] {
  const jetzt = new Date(Date.now());
  return heuteFolge(
    teile,
    verteilteAufgaben(teile, einstellungenAus(teile), jetzt, ZEITZONE),
    jetzt,
    ZEITZONE,
  ).map((e) => e.schluessel);
}

/**
 * Schlüsselfolge von Heute beim Öffnen der Maske (einmal, sobald das Bündel da ist): damit behält eine Aufgabe ihren
 * Platz in der Reihenfolge, auch wenn sie nach dem Speichern aus dem Bündel verschwindet.
 */
export function useHeuteVorher(): readonly string[] {
  const { buendel } = useBuendel();
  const teile = buendel?.teile;
  const [vorher, setVorher] = useState<readonly string[]>();
  if (vorher === undefined && teile) setVorher(sicher(() => folgeJetzt(teile), []));
  return vorher ?? [];
}

/** false in den ersten 400 ms nach dem Erscheinen: ein Doppeltipper auf «Speichern» trifft keine neue Taste (U13) */
function useFreiNachErscheinen(): boolean {
  const [frei, setFrei] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFrei(true), SPERRE_MS);
    return () => clearTimeout(t);
  }, []);
  return frei;
}

/** «Rückgängig» als letzte Taste der Bestätigung, in jeder Maske an derselben Stelle (Konzept 6.3, Plan 401) */
export function RueckgaengigTaste({
  gesperrt = false,
  onRueckgaengig,
}: {
  gesperrt?: boolean;
  onRueckgaengig: () => void;
}) {
  const frei = useFreiNachErscheinen();
  return (
    <Button
      variant="ghost"
      symbol="rueckgaengig"
      block
      aria-label="Rückgängig machen"
      disabled={gesperrt || !frei}
      onClick={onRueckgaengig}
    >
      Rückgängig
    </Button>
  );
}

interface NachSpeichernProps {
  /** die Maske, in der eben gespeichert wurde; ohne Bezug (Säen) die erste Aufgabe von Heute */
  bezug?: AufgabenZiel;
  vorher?: readonly string[];
  /** nach «Rückgängig machen»: die Aufgabe ist wieder offen, nur «Zu Heute» (A8) */
  nurHeute?: boolean;
  /**
   * eben gespeicherte Box (Plan 227): bis das Bündel neu geladen ist, gelten ihre Sätze noch als fällig; eine Folge
   * in dieselbe Box oder zu einem ihrer Sätze wird nicht angeboten
   */
  erledigteBox?: { code: string; saetze: readonly string[] };
  /** Plan 401: Hauptaktion der Maske vor der nächsten Aufgabe (Säen: «Weiter säen») */
  haupt?: { text: string; symbol: SymbolName; route: Route };
}

export function NachSpeichern({
  bezug,
  vorher = [],
  nurHeute = false,
  erledigteBox,
  haupt,
}: NachSpeichernProps) {
  const { buendel } = useBuendel();
  const teile = buendel?.teile;
  const [jetzt] = useState(() => Date.now());
  // die Tasten erscheinen dort, wo eben «Speichern» getippt wurde: 400 ms ohne Wirkung (U13, A5)
  const frei = useFreiNachErscheinen();
  // «Keimung prüfen» eines Satzes in einer Box mit Boxzeile führt in die Maske je Box (Plan 227)
  const folge =
    teile && !nurHeute
      ? sicher(() => {
          const f = folgeAufgabe(
            teile,
            new Date(jetzt),
            ZEITZONE,
            bezug ? { ziel: bezug, vorher } : undefined,
          );
          if (!f) return undefined;
          const a = folgeAnzeige(
            f,
            verteilteAufgaben(teile, einstellungenAus(teile), new Date(jetzt), ZEITZONE),
          );
          const dieselbe =
            erledigteBox !== undefined &&
            ((a.ziel.name === 'keimung-box' && a.ziel.code === erledigteBox.code) ||
              (a.ziel.name === 'keimung' && erledigteBox.saetze.includes(a.ziel.satz)));
          return dieselbe ? undefined : a;
        }, undefined)
      : undefined;
  const sperre = frei
    ? {}
    : { 'aria-disabled': true, onClick: (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() };
  return (
    <div className="hv-weiter">
      {haupt ? (
        <a className="hv-btn hv-btn-primary" href={hashZu(haupt.route)} {...sperre}>
          <Symbol name={haupt.symbol} />
          {haupt.text}
        </a>
      ) : null}
      {folge ? (
        <a
          className={`hv-btn hv-weiter-folge ${haupt ? 'hv-btn-secondary' : 'hv-btn-primary'}`}
          href={hashZu(folge.ziel)}
          {...sperre}
        >
          <Symbol name="weiter" />
          <span>
            <small>Nächste Aufgabe: </small>
            {`${folge.titel}${folge.ort ? ` ${folge.ort}` : ''}`}
          </span>
        </a>
      ) : null}
      <a
        className={`hv-btn ${haupt || folge ? 'hv-btn-secondary' : 'hv-btn-primary'}`}
        href={hashZu({ name: 'heute' })}
        {...sperre}
      >
        <Symbol name="heute" />
        Zu Heute
      </a>
    </div>
  );
}
