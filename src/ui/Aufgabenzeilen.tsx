// Aufgabenzeile für Heute und die Maske Gefäss (Plan 225 Entscheid 6; design-system/components/Aufgabenzeile.md): Symbol
// der Aufgabenart, Titel, Fälligkeit als Marke (Plan 342) und die Tasten aus aufgabenTasten(); in Heute dicht (Plan
// 334): eine Haupttaste in der Zeile, die übrigen hinter «Mehr». Die Kurzprüfung zeigt ihre Punkte als Felder aus
// pruefFelder() und meldet Abweichungen in der Zeile (Plan 342). Der Hook hält den Zustand der Liste: gedrückte
// Zeilen bis zum neuen Bündel ausgeblendet, Sperre während des Sendens und 400 ms danach (U13), Meldung mit «Rückgängig
// machen» über die Meldezeile (Plan 224). Geschrieben wird nur über schreiben() (11.4).
import { useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { neueClientId, schreiben } from '../daten/schreiben.ts';
import { aufschubVorgang, deckelVorgang, erledigtVorgang } from '../domain/aufgaben-aufschub.ts';
import { faelligMarke, zeilenText } from '../domain/aufgaben-marke.ts';
import {
  aufgabenTasten,
  tastenSymbol,
  tastenTeilen,
  type Aktion,
  type AufgabenTaste,
} from '../domain/aufgaben-tasten.ts';
import type { Aufgabe } from '../domain/aufgaben.ts';
import { rueckgaengigVorgang, type Vorgang } from '../domain/datenpfad/erfassung.ts';
import type { KeimBox } from '../domain/pflanzung/keimbox.ts';
import { KURZ_ABWEICHUNG } from '../domain/rundgang/abweichung.ts';
import {
  befundZeilen,
  HAUPTPUNKTE,
  ortKurzpruefung,
  pruefFelder,
  pruefTaste,
  pruefVorgang,
  type PruefFeld,
} from '../domain/rundgang/kurzpruefung.ts';
import type { RundgangEbene } from '../domain/rundgang/plan.ts';
import { AUFGABEN_NAME, AUFGABEN_SYMBOL, type SymbolName } from '../domain/symbole.ts';
import { kalendertag, ZEITZONE } from '../domain/zeit.ts';
import { Button } from './bausteine/Button.tsx';
import { StatusIcon } from './bausteine/StatusIcon.tsx';
import { Symbol } from './bausteine/Symbol.tsx';
import { useBuendel } from './buendel.tsx';
import { useMelden } from './meldung.tsx';
import { hashZu } from './router.ts';

const SPERRE_MS = 400;
const uhrJetzt = () => new Date(Date.now());

const KEINE: ReadonlySet<string> = new Set();

/** Text der Meldung: was gespeichert wurde, mit Aufgabe und Ort (Plan 224 A3, Plan 225 Entscheid 8) */
function meldungText(
  a: Aufgabe,
  aktion: Aktion,
  ebene: RundgangEbene | undefined,
  abweichungen: ReadonlySet<string>,
): string {
  const ort = a.ort ? ` ${a.ort.code}` : '';
  if (aktion === 'pruefung_melden') {
    // wie die Maske Kurzprüfung, dazu die Massnahmen der Abschlussliste (Plan 342 A14)
    const n = abweichungen.size;
    const massnahmen = ebene ? [...new Set(befundZeilen(ebene, abweichungen).map((z) => z.massnahme))] : [];
    return [
      `Kurzprüfung gespeichert:${ort} mit ${String(n)} Abweichung${n === 1 ? '' : 'en'}`,
      ...massnahmen,
    ].join(' · ');
  }
  if (aktion === 'deckel')
    return `${a.typ === 'deckel_oeffnen' ? 'Deckel geöffnet' : 'Abdeckung entfernt'}:${ort}`;
  if (aktion === 'pruefung_ok') return `${a.typ === 'wurzeln_pruefen' ? 'Wurzeln' : 'Kurzprüfung'} ok:${ort}`;
  if (aktion === 'pruefung_auffaellig')
    return `Wurzeln auffällig:${ort} · ${KURZ_ABWEICHUNG['wurzeln']?.massnahme ?? 'Wurzeln prüfen'}`;
  const vorsatz =
    aktion === 'erledigt'
      ? 'Erledigt'
      : aktion === 'morgen'
        ? 'Auf morgen verschoben'
        : aktion === 'ueberspringen'
          ? 'Übersprungen'
          : 'Pegel ok gespeichert';
  return `${vorsatz}: ${a.titel}${ort}`;
}

export interface AufgabenAktionen {
  /** bis zum neuen Bündel ausgeblendete Aufgaben (Schlüssel) */
  weg: ReadonlySet<string>;
  /** «Pegel ok» bis zum neuen Bündel nur einmal je Schlüssel */
  pegel: ReadonlySet<string>;
  fehler: string | undefined;
  sendet: boolean;
  /** Felder der Kurzprüfung je Schlüssel der Aufgabe, aus der Regel (Plan 342, VH-AK4) */
  felder: ReadonlyMap<string, readonly PruefFeld[]>;
  /** Kalendertag in Zürich für die Marke der Fälligkeit */
  heute: string;
  /** `abweichungen`: Schlüssel der gedrückten Felder bei «<Feld> melden» */
  ausfuehren: (a: Aufgabe, aktion: Aktion, abweichungen?: ReadonlySet<string>) => void;
  /** «Morgen» für alle Sätze einer Boxzeile: je Satz ein Aufschub, ein Vorgang (Plan 227 A7, R5.3) */
  ausfuehrenBox: (box: KeimBox, aktion: 'morgen') => void;
}

/**
 * Zustand und Schreibweg der Aufgabenzeilen. `faellig` ist die ganze Liste von Heute (auch in der Maske Gefäss): die
 * Kurzprüfung eines Orts rechnet daraus die Ebene wie der Rundgang.
 */
export function useAufgabenAktionen(faellig: readonly Aufgabe[], jetzt: Date): AufgabenAktionen {
  const { buendel } = useBuendel();
  const melden = useMelden();
  const teile = buendel?.teile;
  const [weg, setWeg] = useState<ReadonlySet<string>>(new Set());
  const [pegel, setPegel] = useState<ReadonlySet<string>>(new Set());
  const [fehler, setFehler] = useState<string>();
  const [sendet, setSendet] = useState(false);
  const sperre = useRef(false);

  const { felder, ebenen } = useMemo(() => {
    const felder = new Map<string, readonly PruefFeld[]>();
    const ebenen = new Map<string, RundgangEbene>();
    if (!teile) return { felder, ebenen };
    for (const a of faellig) {
      if (a.typ !== 'kurzpruefung' || !a.ort) continue;
      try {
        const ebene = ortKurzpruefung(teile, faellig, a.ort.platzId, jetzt, ZEITZONE, HAUPTPUNKTE);
        const f = ebene ? pruefFelder(ebene) : [];
        if (ebene && f.length > 0) {
          felder.set(a.schluessel, f);
          ebenen.set(a.schluessel, ebene);
        }
      } catch (f) {
        console.error('Kurzprüfung', f);
      }
    }
    return { felder, ebenen };
  }, [teile, faellig, jetzt]);

  function vorgangFuer(a: Aufgabe, aktion: Aktion, abweichungen: ReadonlySet<string>): Vorgang {
    const t = uhrJetzt();
    if (aktion === 'pruefung_melden')
      return teile ? pruefVorgang(teile, faellig, a, { abweichungen }, neueClientId, t, ZEITZONE) : [];
    if (aktion === 'erledigt') return erledigtVorgang(a, neueClientId(), t);
    if (aktion === 'deckel') return deckelVorgang(a, neueClientId(), t);
    if (aktion === 'pruefung_ok' || aktion === 'pruefung_auffaellig')
      return teile
        ? pruefVorgang(
            teile,
            faellig,
            a,
            aktion === 'pruefung_ok' ? 'ok' : 'auffaellig',
            neueClientId,
            t,
            ZEITZONE,
          )
        : [];
    return aufschubVorgang(a, aktion, neueClientId(), t, ZEITZONE);
  }

  /** «Pegel ok» blendet nicht aus (gilt einen Tag, keine Erledigung, A7) */
  async function senden(a: Aufgabe, aktion: Aktion, abweichungen: ReadonlySet<string>) {
    if (sperre.current) return;
    const vorgang = vorgangFuer(a, aktion, abweichungen);
    if (vorgang.length === 0) {
      // die Aufgabe ist inzwischen erledigt oder bietet die Aktion nicht mehr an: sagen statt schweigen
      setFehler('Nicht mehr fällig, Heute neu laden');
      return;
    }
    sperre.current = true;
    setSendet(true);
    let ok = false;
    try {
      const r = await schreiben(vorgang, { jetzt: uhrJetzt(), zeitzone: ZEITZONE });
      if (r.status === 'nicht_gespeichert') {
        setFehler(r.fehler.text);
        return;
      }
      ok = true;
      setFehler(undefined);
      const merken = aktion === 'pegel_ok' ? setPegel : setWeg;
      merken((alt) => new Set([...alt, a.schluessel]));
      melden({
        text: meldungText(a, aktion, ebenen.get(a.schluessel), abweichungen),
        rueckgaengig: rueckgaengigVorgang(vorgang),
        // nach dem Storno steht die Zeile bzw. die Taste wieder da, auch bevor das Bündel neu geladen ist
        nachRueckgaengig: () => merken((alt) => new Set([...alt].filter((s) => s !== a.schluessel))),
      });
    } finally {
      const frei = () => {
        sperre.current = false;
        setSendet(false);
      };
      // nach Erfolg noch 400 ms gesperrt: die nachgerückte Zeile liegt unter dem Finger (U13)
      if (ok) setTimeout(frei, SPERRE_MS);
      else frei();
    }
  }

  async function sendenBox(box: KeimBox, aktion: 'morgen') {
    if (sperre.current) return;
    const t = uhrJetzt();
    const vorgang: Vorgang = box.aufgaben.flatMap((a) => [
      ...aufschubVorgang(a, aktion, neueClientId(), t, ZEITZONE),
    ]);
    if (vorgang.length === 0) {
      setFehler('Nicht mehr fällig, Heute neu laden');
      return;
    }
    const schluessel = box.aufgaben.map((a) => a.schluessel);
    sperre.current = true;
    setSendet(true);
    let ok = false;
    try {
      const r = await schreiben(vorgang, { jetzt: uhrJetzt(), zeitzone: ZEITZONE });
      if (r.status === 'nicht_gespeichert') {
        setFehler(r.fehler.text);
        return;
      }
      ok = true;
      setFehler(undefined);
      setWeg((alt) => new Set([...alt, ...schluessel]));
      melden({
        text: `Auf morgen verschoben: ${box.titel} ${box.code}`,
        rueckgaengig: rueckgaengigVorgang(vorgang),
        nachRueckgaengig: () => setWeg((alt) => new Set([...alt].filter((s) => !schluessel.includes(s)))),
      });
    } finally {
      const frei = () => {
        sperre.current = false;
        setSendet(false);
      };
      if (ok) setTimeout(frei, SPERRE_MS);
      else frei();
    }
  }

  return {
    weg,
    pegel,
    fehler,
    sendet,
    felder,
    heute: kalendertag(jetzt, ZEITZONE),
    ausfuehren: (a, aktion, abweichungen) => void senden(a, aktion, abweichungen ?? KEINE),
    ausfuehrenBox: (box, aktion) => void sendenBox(box, aktion),
  };
}

/** Marke der Fälligkeit mit dem Text dahinter (Plan 342, VH-AK2): Wort statt Satz, überfällig mit Warnsymbol */
function Faelligkeit({ a, heute, text }: { a: Aufgabe; heute: string; text: string }) {
  const m = faelligMarke(a, heute);
  return (
    <>
      <span className={m.warn ? 'hv-marke hv-marke-warn' : 'hv-marke'}>
        {m.warn ? <StatusIcon ton="warn" /> : null}
        {m.text}
      </span>
      {text ? ` ${text}` : null}
    </>
  );
}

/** weicher Trennstrich für Wörter, die in ein Feld von 68 dp bzw. die Taste daneben nicht passen */
const TRENNUNG: Readonly<Record<string, string>> = {
  Topfboden: 'Topf\u00ADboden',
  Luftzone: 'Luft\u00ADzone',
};
const getrennt = (text: string) =>
  text
    .split(' ')
    .map((w) => TRENNUNG[w] ?? w)
    .join(' ');

/**
 * Felder der Kurzprüfung mit ihrer Haupttaste (Plan 342, VH-AK3; Aufgabenzeile.md «Kurzprüfung als Felder»): nicht
 * gedrückt heisst «stimmt», ein Tipp markiert die Abweichung; die Taste heisst «Alles ok» bzw. «<Feld> melden».
 */
function Kurzfelder({
  a,
  felder,
  aktionen,
}: {
  a: Aufgabe;
  felder: readonly PruefFeld[];
  aktionen: AufgabenAktionen;
}) {
  const [abw, setAbw] = useState<ReadonlySet<string>>(KEINE);
  const umschalten = (schluessel: string) =>
    setAbw((alt) => {
      const neu = new Set(alt);
      if (neu.has(schluessel)) neu.delete(schluessel);
      else neu.add(schluessel);
      return neu;
    });
  // nur Felder, die es noch gibt: entfallen Licht und Lüfter mit einem neuen Bündel, zählt ihr Tipp nicht mehr
  const gedrueckt: ReadonlySet<string> = new Set(
    felder.filter((f) => abw.has(f.schluessel)).map((f) => f.schluessel),
  );
  const taste = pruefTaste(felder, gedrueckt);
  return (
    <>
      <div className="hv-kurzfelder" role="group" aria-label="Etwas stimmt nicht? Feld antippen">
        {felder.map((f) => {
          const ab = gedrueckt.has(f.schluessel);
          return (
            <button
              key={f.schluessel}
              type="button"
              className="hv-kurzfeld"
              aria-pressed={ab}
              aria-label={ab ? f.wortAbweichung : f.wort}
              disabled={aktionen.sendet}
              onClick={() => umschalten(f.schluessel)}
            >
              {ab ? <StatusIcon ton="danger" /> : <Symbol name={f.symbol} />}
              <span>{getrennt(ab ? f.wortAbweichung : f.wort)}</span>
            </button>
          );
        })}
      </div>
      <span className="hv-aufgabe-knoepfe">
        <Button
          variant="secondary"
          symbol={tastenSymbol({
            art: 'schreiben',
            aktion: gedrueckt.size === 0 ? 'pruefung_ok' : 'pruefung_melden',
          })}
          aria-label={taste}
          disabled={aktionen.sendet}
          onClick={() =>
            aktionen.ausfuehren(a, gedrueckt.size === 0 ? 'pruefung_ok' : 'pruefung_melden', gedrueckt)
          }
        >
          <span>{getrennt(taste)}</span>
        </Button>
      </span>
    </>
  );
}

/** kurz genug für die Titelzeile bei 360 dp; die Gruppe der Felder heisst «Etwas stimmt nicht? Feld antippen» */
const KURZ_HINWEIS = 'Nicht ok? Antippen';

/**
 * Dichte Zeile in Heute (Plan 334; Aufgabenzeile.md «dicht»): links das Symbol, daneben der Text als Aufklapptaste mit
 * «Mehr» bzw. «Weniger», rechts genau eine Haupttaste; die Nebentasten stehen aufgeklappt unter der Zeile im selben
 * Eintrag. Das Symbol steht ausserhalb der Taste, damit sein Name für Hilfstechnik sichtbar bleibt (Plan 342).
 */
export function DichteZeile({
  titel,
  unter,
  haupt,
  neben,
  gesperrt,
  gewicht,
  symbol,
}: {
  titel: string;
  unter: ReactNode;
  haupt: ReactNode;
  /** Nebentasten; ohne sie zeigt «Mehr» nur den ganzen Untertext */
  neben?: ReactNode;
  gesperrt: boolean;
  gewicht?: string | undefined;
  /** Symbol der Aufgabenart mit zugänglichem Namen */
  symbol: { name: SymbolName; titel: string };
}) {
  const [offen, setOffen] = useState(false);
  const id = useId();
  return (
    <li
      className="hv-aufgabe hv-aufgabe-dicht hv-aufgabe-symbol"
      data-gewicht={gewicht}
      data-offen={offen ? '' : undefined}
    >
      <Symbol name={symbol.name} titel={symbol.titel} />
      <button
        type="button"
        className="hv-aufgabe-mehr"
        aria-expanded={offen}
        aria-controls={offen && neben ? id : undefined}
        aria-label={`${titel} ${offen ? 'Weniger' : 'Mehr'}`}
        aria-describedby={`${id}-unter`}
        disabled={gesperrt}
        onClick={() => setOffen(!offen)}
      >
        {/* «Mehr» steht neben dem Titel: die Unterzeile gehört ganz der Marke und beginnt unter dem Symbol (Plan 342) */}
        <span className="hv-aufgabe-kopfzeile">
          <span className="hv-aufgabe-titel">{titel}</span>
          <span className="hv-aufklapp-aktion">{offen ? 'Weniger' : 'Mehr'}</span>
        </span>
        <span className="hv-aufgabe-unterzeile">
          <small id={`${id}-unter`} className="hv-aufgabe-unter">
            {unter}
          </small>
        </span>
      </button>
      <span className="hv-aufgabe-knoepfe">{haupt}</span>
      {offen && neben ? (
        <div className="hv-aufgabe-neben" id={id}>
          {neben}
        </div>
      ) : null}
    </li>
  );
}

export function Aufgabenzeile({
  a,
  wo,
  aktionen,
  anlage,
}: {
  a: Aufgabe;
  /** Kürzel der Anlage hinter dem Titel: Aufgaben ohne Ort ab zwei echten Anlagen (Konzept 5.1, Plan 327) */
  anlage?: string | undefined;
  wo: 'heute' | 'gefaess';
  aktionen: AufgabenAktionen;
}) {
  const { sendet } = aktionen;
  // solange gesendet wird und 400 ms danach sind auch die Links ohne Wirkung: ein Doppeltipper auf die nachgerückte
  // Zeile wechselt sonst die Maske und beendet die Meldung samt «Rückgängig machen» (U13)
  const linkSperre = sendet
    ? { 'aria-disabled': true, onClick: (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() }
    : {};
  const symbol = { name: AUFGABEN_SYMBOL[a.typ], titel: AUFGABEN_NAME[a.typ] };
  const unter = <Faelligkeit a={a} heute={aktionen.heute} text={zeilenText(a)} />;
  const titel = anlage ? `${a.titel} · ${anlage}` : a.titel;
  const felder = aktionen.felder.get(a.schluessel);
  const tasten = aufgabenTasten(a, wo, aktionen.pegel.has(a.schluessel));
  const taste = (t: AufgabenTaste) =>
    t.art === 'schreiben' ? (
      <Button
        key={t.text}
        symbol={tastenSymbol(t)}
        variant={t.betont ? 'secondary' : 'ghost'}
        disabled={sendet}
        onClick={() => aktionen.ausfuehren(a, t.aktion)}
      >
        {t.text}
      </Button>
    ) : (
      <a
        key={t.text}
        className={`hv-btn ${t.betont ? 'hv-btn-secondary' : 'hv-btn-ghost'}`}
        href={hashZu(t.ziel)}
        {...linkSperre}
      >
        <Symbol name={tastenSymbol(t)} />
        {t.text}
      </a>
    );
  if (felder && wo === 'heute')
    // Kurzprüfung mit Feldern: schmale Titelzeile, darunter Felder und Haupttaste in einer Zeile, kein «Mehr» (A6)
    return (
      <li className="hv-aufgabe hv-aufgabe-dicht hv-aufgabe-kurz" data-gewicht={a.gewicht}>
        <div className="hv-aufgabe-kurz-kopf">
          <Symbol name={symbol.name} titel={symbol.titel} />
          <span className="hv-aufgabe-titel">{titel}</span>
          <small>{KURZ_HINWEIS}</small>
        </div>
        <Kurzfelder a={a} felder={felder} aktionen={aktionen} />
      </li>
    );
  if (wo === 'heute') {
    const { haupt, neben } = tastenTeilen(tasten);
    return (
      <DichteZeile
        titel={titel}
        unter={unter}
        haupt={haupt ? taste(haupt) : null}
        neben={neben.length > 0 ? neben.map(taste) : undefined}
        gesperrt={sendet}
        gewicht={a.gewicht}
        symbol={symbol}
      />
    );
  }
  return (
    <li
      className={
        felder
          ? 'hv-aufgabe hv-aufgabe-umbruch hv-aufgabe-symbol hv-aufgabe-kurz'
          : 'hv-aufgabe hv-aufgabe-umbruch hv-aufgabe-symbol'
      }
      data-gewicht={a.gewicht}
    >
      <Symbol name={symbol.name} titel={symbol.titel} />
      {/* in Heute steht der Ort im Kopf der Ortskarte, in der Maske Gefäss im Kopf der Maske */}
      <span className="hv-aufgabe-text">
        <span className="hv-aufgabe-titel">{titel}</span>
        <br />
        <small className="hv-aufgabe-unter hv-aufgabe-unter-ganz">{felder ? KURZ_HINWEIS : unter}</small>
      </span>
      {felder ? (
        <Kurzfelder a={a} felder={felder} aktionen={aktionen} />
      ) : (
        <span className="hv-aufgabe-knoepfe">{tasten.map(taste)}</span>
      )}
    </li>
  );
}

/** Sammelzeile «Keimung prüfen · n Sätze» einer Anzuchtbox (Plan 227; Aufgabenzeile.md «Sammelzeile»), dicht (Plan 334) */
export function KeimBoxZeile({ box, aktionen }: { box: KeimBox; aktionen: AufgabenAktionen }) {
  const { sendet } = aktionen;
  const linkSperre = sendet
    ? { 'aria-disabled': true, onClick: (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() }
    : {};
  return (
    <DichteZeile
      titel={box.titel}
      symbol={{ name: AUFGABEN_SYMBOL.keimung_pruefen, titel: AUFGABEN_NAME.keimung_pruefen }}
      unter={<Faelligkeit a={box.aelteste} heute={aktionen.heute} text={box.sorten} />}
      gesperrt={sendet}
      gewicht={box.aufgaben[0]?.gewicht}
      haupt={
        <a
          className="hv-btn hv-btn-secondary"
          href={hashZu({ name: 'keimung-box', code: box.code })}
          {...linkSperre}
        >
          <Symbol name="keimung" />
          Prüfen
        </a>
      }
      neben={
        box.morgenErlaubt ? (
          <Button
            symbol="spaeter"
            variant="ghost"
            disabled={sendet}
            onClick={() => aktionen.ausfuehrenBox(box, 'morgen')}
          >
            Morgen
          </Button>
        ) : undefined
      }
    />
  );
}
