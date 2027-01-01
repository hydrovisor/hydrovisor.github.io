// Keimung prüfen je Anzuchtbox #/keimung/box/<code> (Plan 227, UX5-AK3, UX5-AK4): alle fälligen Sätze der Box
// untereinander, je Satz «Alle gekeimt» vorgewählt, Abweichung je Schwamm wie in der Maske je Satz; die Keimtemperatur
// einmal je Box. Die Stationsplätze stehen als Text (ohne eigenen Schritt, Plan 227 A4). Ein Tipp auf «Keimung
// speichern» schreibt alle Sätze in einem Vorgang über schreiben(); «Rückgängig machen» storniert ihn. Regal-Dichte,
// keine Systemtastatur. Sätze derselben Sorte mit gleichem Saatdatum stehen als eine Zeile «Sorte × n»; «Abweichung»
// der Gruppe klappt ihre Sätze einzeln auf. «Station voll» steht einmal für die Box (Plan 336, UK-AK1 bis UK-AK3).
// Hat die Box fällige Sätze mit Würfelplatz, steht sie als Würfelraster: je Würfel ein Tipp gekeimt → teils → nicht
// gekeimt, Sätze ohne Würfelplatz darunter als Liste; gespeichert wird unverändert je Satz (Plan 344, VK-AK1 bis VK-AK3).
import { useLayoutEffect, useRef, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import { zeilen, type Teile } from '../../domain/anlage/teile.ts';
import {
  keimRasterZuordnung,
  keimZaehler,
  keimZustand,
  naechsterWert,
  type KeimWuerfel,
} from '../../domain/anzucht/keimraster.ts';
import { wuerfelBelegung } from '../../domain/anzucht/wuerfel.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { einstellungenAus } from '../../domain/aufgaben.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ortAufloesen } from '../../domain/ort.ts';
import {
  keimBoxSaetze,
  keimBoxVorgang,
  keimGruppen,
  stationFehltText,
  stationVollText,
  type KeimBoxErgebnis,
  type KeimGruppe,
  type KeimBoxWahl,
} from '../../domain/pflanzung/keimbox.ts';
import {
  HINWEIS_NICHT_ECHT,
  keimAnsicht,
  keimZusammenfassung,
  type KeimAnsicht,
  type KeimEingabe,
  type Schwamm,
} from '../../domain/pflanzung/keimung.ts';
import { KULTURFORM_NAME, saatRueckgaengig } from '../../domain/pflanzung/saeen.ts';
import { tagKurz, ZEITZONE } from '../../domain/zeit.ts';
import { Button } from '../bausteine/Button.tsx';
import { Choice } from '../bausteine/Choice.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { StatusIcon } from '../bausteine/StatusIcon.tsx';
import { Stepper } from '../bausteine/Stepper.tsx';
import { Symbol } from '../bausteine/Symbol.tsx';
import { Wuerfelraster } from '../bausteine/Wuerfelraster.tsx';
import { useBuendel } from '../buendel.tsx';
import { jetzt } from '../bundeldaten.ts';
import { hashZu } from '../router.ts';
import { NachSpeichern, RueckgaengigTaste, useHeuteVorher } from '../NachSpeichern.tsx';
import { fertigText, schwammName } from './keimungErgebnis.ts';

const SPERRE_MS = 400;
const saetzeText = (n: number) => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`;
const schwaemmeText = (n: number) => `${n} ${n === 1 ? 'Schwamm' : 'Schwämme'}`;

type Abweichung = Record<string, Record<string, number | 'offen'>>;

interface Bestaetigung {
  vorgang: Vorgang;
  kopf: string;
  zeilen: string[];
  warnungen: string[];
  nachsaeen: string[];
  zurueck?: boolean;
}

function vorschauIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `vorschau-${n}`;
  };
}

/** fällige Sätze der Box beim Öffnen; ein Fehler der Rechnung zeigt die Maske ohne Sätze */
function faelligeSaetze(teile: NonNullable<Teile>, platzId: string): string[] {
  try {
    const t = jetzt();
    return keimBoxSaetze(verteilteAufgaben(teile, einstellungenAus(teile), t, ZEITZONE), platzId);
  } catch (fehler) {
    console.error('Aufgaben-Rechnung', fehler);
    return [];
  }
}

/** «1–6», «7, 9–12»: Löcher als Bereiche */
function lochText(loecher: readonly number[]): string {
  const sortiert = [...loecher].sort((a, b) => a - b);
  const teile: string[] = [];
  let von: number | undefined;
  let bis: number | undefined;
  const schliessen = () => {
    if (von !== undefined && bis !== undefined) teile.push(von === bis ? `${von}` : `${von}–${bis}`);
  };
  for (const n of sortiert) {
    if (bis !== undefined && n === bis + 1) bis = n;
    else {
      schliessen();
      von = n;
      bis = n;
    }
  }
  schliessen();
  return teile.join(', ');
}

/**
 * Zeilen zur Station aus der Vorschau, über die Sätze zusammengefasst («Station 4.4: Loch 1–6»). «Station voll» steht
 * einmal für die Box (stationVollText(), Plan 336).
 */
function stationsZeilen(
  teile: Teile,
  vorschlaege: readonly KeimBoxErgebnis['je'][number]['vorschlag'][],
): string[] {
  const kennung = (platzId: string) =>
    zeilen<{ id: string; kennung: string }>(teile, 'platz').find((p) => p.id === platzId)?.kennung ?? '';
  const jeStation = new Map<string, number[]>();
  const reserve = new Map<string, number>();
  for (const v of vorschlaege) {
    if (!v) continue;
    for (const z of v.zuweisung) jeStation.set(z.platzId, [...(jeStation.get(z.platzId) ?? []), z.lochNr]);
    if (v.reserveBis && v.reserve.length > 0)
      reserve.set(v.reserveBis, (reserve.get(v.reserveBis) ?? 0) + v.reserve.length);
  }
  return [
    ...[...jeStation].map(([id, loecher]) => `Station ${kennung(id)}: Loch ${lochText(loecher)}`),
    ...[...reserve].map(([bis, n]) => `${schwaemmeText(n)} Reserve in der Box bis ${tagKurz(bis)}`),
  ];
}

/** Namen der Sätze: die Sorte, bei mehreren Sätzen derselben Sorte mit laufender Nummer */
function satzNamen(ansichten: readonly KeimAnsicht[]): Map<string, string> {
  const anzahl = new Map<string, number>();
  for (const a of ansichten) anzahl.set(a.sorte, (anzahl.get(a.sorte) ?? 0) + 1);
  const lauf = new Map<string, number>();
  const namen = new Map<string, string>();
  for (const a of ansichten) {
    const i = (lauf.get(a.sorte) ?? 0) + 1;
    lauf.set(a.sorte, i);
    namen.set(a.satzId, (anzahl.get(a.sorte) ?? 0) > 1 ? `${a.sorte} ${i}` : a.sorte);
  }
  return namen;
}

function summe(teile: Teile, eingaben: readonly KeimEingabe[]): { gesaet: number; gekeimt: number } {
  let gesaet = 0;
  let gekeimt = 0;
  for (const e of eingaben) {
    const z = keimZusammenfassung(teile, e);
    gesaet += z.gesaet;
    gekeimt += z.gekeimt;
  }
  return { gesaet, gekeimt };
}

/** Bestätigung der Box: Gesamtzeile, je Satz das Ergebnis mit Station, Hinweise und Keimraten je einmal (A10, A11) */
function bestaetigung(
  teile: Teile,
  ansichten: ReadonlyMap<string, KeimAnsicht>,
  namen: ReadonlyMap<string, string>,
  ergebnis: KeimBoxErgebnis,
): Bestaetigung {
  const { gesaet, gekeimt } = summe(
    teile,
    ergebnis.je.map((j) => j.eingabe),
  );
  const je: string[] = [];
  const dazu = new Set<string>();
  const warnungen = new Set<string>();
  const nachsaeen = new Set<string>();
  for (const j of ergebnis.je) {
    const a = ansichten.get(j.satzId);
    if (!a) continue;
    const f = fertigText(teile, a, j.eingabe, ergebnis.vorgang);
    const [erste = '', ...rest] = f.zeilen;
    const name = namen.get(j.satzId) ?? a.sorte;
    je.push(`${name}: ${erste.replace(/^Gespeichert: /, '')}`);
    // Keimrate und Warnung gelten je Packung: mit dem Namen des Satzes, damit zwei Sätze einer Sorte unterscheidbar sind
    for (const z of rest) dazu.add(z.startsWith('Keimrate der Packung') ? `${name}: ${z}` : z);
    if (f.warnung) warnungen.add(`${name}: ${f.warnung}`);
    for (const n of f.nachsaeen) nachsaeen.add(n);
  }
  if (ergebnis.uebersprungen.length > 0)
    je.push(`${saetzeText(ergebnis.uebersprungen.length)} offen gelassen`);
  return {
    vorgang: ergebnis.vorgang,
    kopf: `Gespeichert: ${saetzeText(ergebnis.je.length)} · ${gekeimt} von ${gesaet} Samen`,
    zeilen: [...je, ...dazu],
    warnungen: [...warnungen],
    nachsaeen: [...nachsaeen],
  };
}

export function KeimungBox({ code }: { code: string }) {
  const { buendel, liest } = useBuendel();
  const teile = buendel?.teile;
  const [saetze, setSaetze] = useState<readonly string[]>();
  const [abweichung, setAbweichung] = useState<Abweichung>({});
  // aufgeklappte Gruppen «Sorte × n» (Schlüssel aus keimGruppen())
  const [einzeln, setEinzeln] = useState<ReadonlySet<string>>(new Set());
  // Pflanzung des zuletzt getippten Würfels: für sie steht bei «teils» der Stepper unter dem Raster (Plan 344 A4)
  const [gewaehlt, setGewaehlt] = useState<string>();
  const [keimtemp, setKeimtemp] = useState<boolean>();
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string[]>([]);
  // Teil des Vorgangs schon gespeichert: Eingabe fest, nur derselbe Vorgang erneut (wie die Maske je Satz)
  const [teilweise, setTeilweise] = useState(false);
  const [fertig, setFertig] = useState<Bestaetigung>();
  const vorher = useHeuteVorher();
  // gleicher Vorgang bei Wiederholung derselben Wahl (TO2)
  const letzter = useRef<{ schluessel: string; ergebnis: KeimBoxErgebnis } | undefined>(undefined);
  const sperre = useRef(false);
  // die Maske beginnt oben: aus einer gescrollten Liste von Heute stünde sonst die Keimtemperatur über dem Bild
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const ort = teile ? ortAufloesen(code, teile) : undefined;
  const box = ort?.rolle === 'anzuchtort' ? ort : undefined;
  // die Sätze der Box einmal beim Öffnen: die Liste bleibt fest, auch wenn das Bündel nach dem Speichern neu lädt
  if (saetze === undefined && teile && box) setSaetze(faelligeSaetze(teile, box.platzId));

  const kopf = (
    <header className="hv-seite-kopf">
      <h1 className="hv-seite-titel">Keimung prüfen</h1>
      <a className="hv-btn hv-btn-ghost hv-btn-compact" href={hashZu({ name: 'heute' })}>
        <Symbol name="heute" />
        Zu Heute
      </a>
    </header>
  );

  if (!teile) {
    return (
      <main className="hv-seite hv-keimung" data-density="regal" aria-busy="true">
        <header className="hv-seite-kopf">
          <p className="hv-seite-titel">Keimung prüfen</p>
          <a className="hv-btn hv-btn-ghost hv-btn-compact" href={hashZu({ name: 'heute' })}>
            <Symbol name="heute" />
            Zu Heute
          </a>
        </header>
        <p>{liest ? 'Daten werden geladen' : 'Keine Daten'}</p>
      </main>
    );
  }

  if (!box) {
    return (
      <main className="hv-seite hv-keimung" data-density="regal">
        {kopf}
        <p>Box nicht bekannt</p>
      </main>
    );
  }

  const liste = saetze ?? [];
  const unterkopf = <p className="hv-keimung-satz">{`${box.code} · ${saetzeText(liste.length)}`}</p>;

  if (fertig) {
    return (
      <main className="hv-seite hv-keimung" data-density="regal">
        {kopf}
        {unterkopf}
        {fertig.zurueck ? (
          <p className="hv-keimung-bestaetigung">Rückgängig gemacht</p>
        ) : (
          <>
            <p className="hv-keimung-bestaetigung">{fertig.kopf}</p>
            <ul className="hv-keimung-liste">
              {fertig.zeilen.map((z) => (
                <li key={z}>{z}</li>
              ))}
            </ul>
            {fertig.warnungen.map((w) => (
              <Notice key={w} kompakt tone="warn" title={w} />
            ))}
            {fertig.nachsaeen.map((n) => (
              <Notice
                key={n}
                kompakt
                tone="info"
                title={n}
                action={
                  <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'saeen', ziel: box.code })}>
                    <Symbol name="saeen" />
                    Säen öffnen
                  </a>
                }
              />
            ))}
          </>
        )}
        {fehler.length > 0 ? <Notice kompakt tone="danger" title={fehler.join(' · ')} /> : null}
        <div className="hv-keimung-fuss hv-keimung-fuss-spalte">
          {liste.length > 0 ? (
            <NachSpeichern
              bezug={{ name: 'keimung', satz: liste[liste.length - 1] ?? '' }}
              vorher={vorher}
              nurHeute={fertig.zurueck === true}
              erledigteBox={{ code: box.code, saetze: liste }}
            />
          ) : null}
          {fertig.zurueck ? null : (
            <RueckgaengigTaste gesperrt={sendet} onRueckgaengig={() => void zuruecknehmen()} />
          )}
        </div>
      </main>
    );
  }

  const uhr = jetzt();
  const ansichten = new Map<string, KeimAnsicht>();
  for (const s of liste) {
    const a = keimAnsicht(teile, s, uhr, ZEITZONE);
    if (a) ansichten.set(s, a);
  }
  const gezeigt = liste.flatMap((s) => {
    const a = ansichten.get(s);
    return a ? [a] : [];
  });

  if (gezeigt.length === 0) {
    return (
      <main className="hv-seite hv-keimung" data-density="regal">
        {kopf}
        <p>{`Keine fällige Keimung in ${box.code}`}</p>
      </main>
    );
  }

  const namen = satzNamen(gezeigt);
  // Würfelraster (Plan 344): Sätze, deren offene Schwämme je einen eigenen Würfel haben, stehen am Raster; die übrigen
  // in der Liste. Ohne fälligen Würfel bleibt die Maske die Liste aus Plan 336.
  const zuordnung = keimRasterZuordnung({ ...wuerfelBelegung(teile, box.platzId), faellig: gezeigt });
  const mitRaster = zuordnung.wuerfel.some((w) => w.art === 'faellig');
  const amRaster = new Set(mitRaster ? zuordnung.imRaster : []);
  const inListe = gezeigt.filter((a) => !amRaster.has(a.satzId));
  // Vorschau der Stationsplätze: gerechnet wie beim Speichern, mit eigenen Zählern statt client_id; schreibt nichts
  const vorschau = keimBoxVorgang(
    teile,
    liste,
    { keimtempEingehalten: keimtemp ?? true, abweichung },
    vorschauIds(),
    uhr,
    ZEITZONE,
  );
  const jeSatz = new Map(vorschau.je.map((j) => [j.satzId, j]));
  const stationVoll = stationVollText(vorschau.je.map((j) => j.vorschlag));
  const stationFehlt = stationFehltText(vorschau.je.map((j) => j.vorschlag));
  const gesamt = summe(
    teile,
    vorschau.je.map((j) => j.eingabe),
  );
  const anteil = gesamt.gesaet > 0 ? ` (${Math.round((gesamt.gekeimt / gesamt.gesaet) * 100)} %)` : '';
  const bereiche = new Set(gezeigt.map((a) => a.keimtemp ?? ''));
  const gemeinsam = bereiche.size === 1 ? [...bereiche][0] : undefined;
  const frage = `Keimtemperatur ${gemeinsam ? `${gemeinsam} ` : ''}eingehalten?`;
  const nichtEcht = gezeigt.some((a) => a.datenart !== 'echt');
  const bereit = keimtemp !== undefined && vorschau.je.length > 0;

  async function speichern() {
    if (!teile || sendet || sperre.current) return;
    if (teilweise && letzter.current) {
      await senden(letzter.current.ergebnis);
      return;
    }
    const wahl: KeimBoxWahl = { keimtempEingehalten: keimtemp, abweichung };
    const schluessel = JSON.stringify([liste, wahl]);
    const ergebnis =
      letzter.current?.schluessel === schluessel
        ? letzter.current.ergebnis
        : keimBoxVorgang(teile, liste, wahl, neueClientId, jetzt(), ZEITZONE);
    if (ergebnis.verstoesse.length > 0 || ergebnis.vorgang.length === 0) {
      setFehler(
        ergebnis.verstoesse.length > 0
          ? ergebnis.verstoesse.map((v) => `${namen.get(v.satzId) ?? 'Satz'}: ${v.grund}`)
          : ['Nichts zu speichern'],
      );
      return;
    }
    letzter.current = { schluessel, ergebnis };
    await senden(ergebnis);
  }

  async function senden(ergebnis: KeimBoxErgebnis) {
    if (!teile) return;
    sperre.current = true;
    setSendet(true);
    const antwort = await schreiben(ergebnis.vorgang, { jetzt: jetzt(), zeitzone: ZEITZONE });
    // Sperre 400 ms gegen Doppeltipp (U13)
    setTimeout(() => {
      sperre.current = false;
      setSendet(false);
    }, SPERRE_MS);
    if (antwort.status !== 'gespeichert') {
      setFehler([antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Nicht gespeichert']);
      if (antwort.status === 'nicht_gespeichert' && antwort.bestaetigt > 0) setTeilweise(true);
      return;
    }
    setFehler([]);
    setFertig(bestaetigung(teile, ansichten, namen, ergebnis));
  }

  async function zuruecknehmen() {
    if (!fertig || sperre.current) return;
    sperre.current = true;
    setSendet(true);
    const antwort = await schreiben(saatRueckgaengig(fertig.vorgang), { jetzt: jetzt(), zeitzone: ZEITZONE });
    sperre.current = false;
    setSendet(false);
    if (antwort.status === 'gespeichert') {
      setFehler([]);
      setFertig({ ...fertig, zurueck: true });
    } else
      setFehler([antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Nicht rückgängig gemacht']);
  }

  /** Kopf eines Satzes oder einer Gruppe: Sorte, Kulturform, Saatdatum, Tag, Schwämme; Keimtemperatur und Hinweise */
  function kopfzeilen(a: KeimAnsicht, titel: string, schwaemme: number) {
    return (
      <>
        <p className="hv-keimung-satz">
          {`${titel} · ${KULTURFORM_NAME[a.kulturform] ?? a.kulturform} · gesät ${tagKurz(a.saatdatum)} · Tag ${a.tagSeitSaat} · ${schwaemmeText(schwaemme)}`}
        </p>
        {gemeinsam === undefined && a.keimtemp ? (
          <p className="hv-keimung-zeile">Keimtemperatur {a.keimtemp}</p>
        ) : null}
        {/* «Keimrate zählt nur in echten Anlagen» steht einmal im Kopf der Maske */}
        {a.hinweise
          .filter((h) => h !== HINWEIS_NICHT_ECHT)
          .map((h) => (
            <p key={h} className="hv-keimung-zeile">
              {h}
            </p>
          ))}
      </>
    );
  }

  function satzAbschnitt(a: KeimAnsicht, inGruppe = false) {
    const name = namen.get(a.satzId) ?? a.sorte;
    const offene = a.schwaemme.filter((s) => s.zustand === 'offen');
    const mitZiel = a.schwaemme.some((s) => s.zieltopf);
    const eigene = abweichung[a.satzId];
    const wert = (s: Schwamm) => eigene?.[s.pflanzungId] ?? s.samen;
    const setzen = (s: Schwamm, x: number | 'offen') =>
      setAbweichung((alt) => ({ ...alt, [a.satzId]: { ...(alt[a.satzId] ?? {}), [s.pflanzungId]: x } }));
    const eingabe: KeimEingabe = {
      satzId: a.satzId,
      keimtempEingehalten: keimtemp,
      werte: offene.map((s) => ({ pflanzungId: s.pflanzungId, gekeimt: wert(s) })),
      station: [],
    };
    return (
      <section key={a.satzId} className="hv-keimbox-satz" aria-label={name}>
        {inGruppe ? (
          // Sorte, Saatdatum, Keimtemperatur und Hinweise stehen in der Zeile der Gruppe
          <p className="hv-keimung-satz">{`${name} · ${schwaemmeText(offene.length)}`}</p>
        ) : (
          kopfzeilen(a, a.sorte, offene.length)
        )}
        <Choice
          einzeln
          zeile
          segmente
          label={name}
          optionen={[
            { wert: 'alle', titel: 'Alle gekeimt' },
            { wert: 'abweichung', titel: 'Abweichung' },
          ]}
          gewaehlt={[eigene ? 'abweichung' : 'alle']}
          onWahl={(x) => {
            if (teilweise) return;
            // zurück auf «Alle gekeimt» verwirft die Abweichung dieses Satzes (A9)
            setAbweichung((alt) => {
              const { [a.satzId]: bisher, ...rest } = alt;
              return x === 'abweichung' ? { ...rest, [a.satzId]: bisher ?? {} } : rest;
            });
          }}
        />
        {eigene ? (
          <>
            {offene.map((s) => {
              const w = wert(s);
              return (
                <div key={s.pflanzungId} className="hv-keimung-schwamm">
                  <Stepper
                    label={schwammName(s, mitZiel)}
                    wert={w === 'offen' ? s.samen : w}
                    min={0}
                    max={s.samen}
                    gesperrt={teilweise || w === 'offen'}
                    anzeige={(x) => (w === 'offen' ? 'offen' : `${x} von ${s.samen}`)}
                    onWert={(x) => setzen(s, x)}
                  />
                  <button
                    type="button"
                    className="hv-btn hv-btn-ghost hv-btn-compact hv-keimung-offen"
                    aria-pressed={w === 'offen'}
                    aria-label={`${name}: Schwamm ${s.nr} offen lassen`}
                    disabled={teilweise}
                    onClick={() => setzen(s, w === 'offen' ? s.samen : 'offen')}
                  >
                    {w === 'offen' ? 'Offen gelassen' : 'Offen lassen'}
                  </button>
                </div>
              );
            })}
            <p className="hv-keimung-zusammenfassung">{keimZusammenfassung(teile, eingabe).text}</p>
            {offene
              .filter((s) => wert(s) === 0 && s.zieltopf)
              .map((s) => (
                <Notice
                  key={s.pflanzungId}
                  kompakt
                  tone="warn"
                  title={`Schwamm ${s.nr} keimt nicht: Zieltopf ${s.zieltopf?.kennung ?? ''} wird frei`}
                />
              ))}
          </>
        ) : null}
        {stationsZeilen(teile, [jeSatz.get(a.satzId)?.vorschlag]).map((z) => (
          <p key={z} className="hv-keimbox-station">
            {z}
          </p>
        ))}
      </section>
    );
  }

  /** Zeile «Sorte × n» mit «Alle gekeimt» und «Abweichung»; aufgeklappt die Sätze einzeln (Plan 336 A2, A3) */
  function gruppenAbschnitt(g: KeimGruppe) {
    const [erster] = g.saetze;
    if (!erster) return null;
    if (g.saetze.length === 1) return satzAbschnitt(erster);
    const name = `${erster.sorte} × ${g.saetze.length}`;
    // auch offen, solange ein Satz eine Abweichung trägt: der Schlüssel kann sich mit den Hinweisen ändern (Mitternacht),
    // eine Abweichung bleibt dann sichtbar statt verdeckt gespeichert zu werden
    const auf = einzeln.has(g.schluessel) || g.saetze.some((a) => abweichung[a.satzId] !== undefined);
    const offene = g.saetze.reduce((n, a) => n + a.schwaemme.filter((s) => s.zustand === 'offen').length, 0);
    return (
      <section key={g.schluessel} className="hv-keimbox-satz hv-keimbox-gruppe" aria-label={name}>
        {kopfzeilen(erster, name, offene)}
        <Choice
          einzeln
          zeile
          segmente
          label={name}
          optionen={[
            { wert: 'alle', titel: 'Alle gekeimt' },
            { wert: 'abweichung', titel: 'Abweichung' },
          ]}
          gewaehlt={[auf ? 'abweichung' : 'alle']}
          onWahl={(x) => {
            if (teilweise) return;
            const oeffnen = x === 'abweichung';
            setEinzeln((alt) => {
              const neu = new Set(alt);
              if (oeffnen) neu.add(g.schluessel);
              else neu.delete(g.schluessel);
              return neu;
            });
            // zurück auf «Alle gekeimt» verwirft die Abweichungen aller Sätze der Gruppe (A3)
            if (!oeffnen)
              setAbweichung((alt) => {
                const weg = new Set(g.saetze.map((a) => a.satzId));
                return Object.fromEntries(Object.entries(alt).filter(([satzId]) => !weg.has(satzId)));
              });
          }}
        />
        {auf
          ? g.saetze.map((a) => satzAbschnitt(a, true))
          : stationsZeilen(
              teile,
              g.saetze.map((a) => jeSatz.get(a.satzId)?.vorschlag),
            ).map((z) => (
              <p key={z} className="hv-keimbox-station">
                {z}
              </p>
            ))}
      </section>
    );
  }

  type TippWuerfel = Extract<KeimWuerfel, { art: 'faellig' }>;
  const wuerfelWert = (w: TippWuerfel): number => {
    const x = abweichung[w.satzId]?.[w.pflanzungId];
    return typeof x === 'number' ? x : w.samen;
  };
  /** Wert eines Würfels setzen; «gekeimt» entfernt den Eintrag, damit die Wahl gleich ist wie ohne Tipp (Plan 344 A6) */
  const wuerfelSetzen = (w: TippWuerfel, n: number) =>
    setAbweichung((alt) => {
      const { [w.satzId]: bisher = {}, ...rest } = alt;
      const andere = Object.fromEntries(Object.entries(bisher).filter(([id]) => id !== w.pflanzungId));
      const satz = n >= w.samen ? andere : { ...andere, [w.pflanzungId]: n };
      return Object.keys(satz).length > 0 ? { ...rest, [w.satzId]: satz } : rest;
    });

  function rasterAbschnitt() {
    const tippbar = zuordnung.wuerfel.filter((w): w is TippWuerfel => w.art === 'faellig');
    const jePflanzung = new Map(tippbar.map((w) => [w.pflanzungId, w]));
    const wert = (pflanzungId: string) => {
      const w = jePflanzung.get(pflanzungId);
      return w ? wuerfelWert(w) : 0;
    };
    const zahl = keimZaehler(zuordnung.wuerfel, wert);
    const gewaehlter = gewaehlt === undefined ? undefined : jePflanzung.get(gewaehlt);
    const teils =
      gewaehlter && keimZustand(gewaehlter.samen, wuerfelWert(gewaehlter)) === 'teils'
        ? gewaehlter
        : undefined;
    const amRasterGezeigt = gezeigt.filter((a) => amRaster.has(a.satzId));
    // Keimtemperatur und Hinweise je Sorte, je einmal (in der Liste stehen sie im Kopf des Satzes)
    const zusatz = new Map<string, string[]>();
    for (const a of amRasterGezeigt) {
      const teileDerZeile = [
        ...(gemeinsam === undefined && a.keimtemp ? [a.keimtemp] : []),
        ...a.hinweise.filter((h) => h !== HINWEIS_NICHT_ECHT),
      ];
      zusatz.set(a.sorte, [...new Set([...(zusatz.get(a.sorte) ?? []), ...teileDerZeile])]);
    }
    const schwammVon = new Map(amRasterGezeigt.flatMap((a) => a.schwaemme.map((s) => [s.pflanzungId, s])));
    return (
      <>
        <Wuerfelraster
          kennung={box?.code ?? ''}
          raster={wuerfelBelegung(teile, box?.platzId ?? '').raster}
          tipp={{
            wuerfel: zuordnung.wuerfel,
            wert,
            gewaehlt,
            gesperrt: teilweise,
            onTipp: (w) => {
              wuerfelSetzen(w, naechsterWert(w.samen, wuerfelWert(w)));
              setGewaehlt(w.pflanzungId);
            },
          }}
        />
        {teils ? (
          <Stepper
            label={`Würfel ${teils.text}, ${teils.sorte}`}
            wert={wuerfelWert(teils)}
            min={1}
            max={teils.samen - 1}
            gesperrt={teilweise}
            anzeige={(x) => `${x} von ${teils.samen}`}
            hinweis="Samen gekeimt"
            onWert={(x) => wuerfelSetzen(teils, x)}
          />
        ) : null}
        <p className="hv-keimraster-zaehler" aria-live="polite">
          <span className="hv-marke hv-marke-ok">
            <Symbol name="keimung" />
            gekeimt {zahl.gekeimt}
          </span>
          <span className="hv-marke hv-marke-warn">teils {zahl.teils}</span>
          <span className="hv-marke hv-marke-danger">
            <StatusIcon ton="danger" />
            nicht {zahl.nicht}
          </span>
        </p>
        <ul className="hv-keimraster-legende" aria-label="Kürzel der Sorten">
          {[...zuordnung.kuerzel].map(([sorte, k]) => (
            <li key={sorte}>
              <b>{k}</b> {[sorte, ...(zusatz.get(sorte) ?? [])].join(' · ')}
            </li>
          ))}
        </ul>
        {tippbar
          .filter((w) => wuerfelWert(w) === 0 && schwammVon.get(w.pflanzungId)?.zieltopf)
          .map((w) => (
            <Notice
              key={w.pflanzungId}
              kompakt
              tone="warn"
              title={`Würfel ${w.text} keimt nicht: Zieltopf ${schwammVon.get(w.pflanzungId)?.zieltopf?.kennung ?? ''} wird frei`}
            />
          ))}
        {stationsZeilen(
          teile,
          amRasterGezeigt.map((a) => jeSatz.get(a.satzId)?.vorschlag),
        ).map((z) => (
          <p key={z} className="hv-keimbox-station">
            {z}
          </p>
        ))}
      </>
    );
  }

  const tempWort = keimtemp === undefined ? 'offen' : keimtemp ? 'eingehalten' : 'nicht eingehalten';
  const tempTitel = `Keimtemperatur${gemeinsam ? ` ${gemeinsam}` : ''}: ${tempWort}`;

  return (
    <main className="hv-seite hv-keimung hv-keimbox" data-density="regal">
      {kopf}
      {unterkopf}
      {nichtEcht ? <p className="hv-keimung-zeile">{HINWEIS_NICHT_ECHT}</p> : null}
      {mitRaster ? (
        rasterAbschnitt()
      ) : (
        <>
          <p className="hv-keimung-frage">{frage}</p>
          <Choice
            einzeln
            label={frage}
            zeile
            optionen={[
              { wert: 'ja', titel: 'Ja' },
              { wert: 'nein', titel: 'Nein' },
            ]}
            gewaehlt={keimtemp === undefined ? [] : [keimtemp ? 'ja' : 'nein']}
            onWahl={(x) => (teilweise ? undefined : setKeimtemp(x === 'ja'))}
          />
        </>
      )}
      {stationVoll ? <p className="hv-keimbox-station">{stationVoll}</p> : null}
      {stationFehlt ? <p className="hv-keimbox-station">{stationFehlt}</p> : null}
      {keimGruppen(inListe).map(gruppenAbschnitt)}
      {mitRaster ? (
        // ein Feld mit Symbol und Wort; nicht vorbelegt, weil die Antwort die Keimrate steuert (Plan 344 A5)
        <button
          type="button"
          className="hv-btn hv-btn-secondary hv-keimtemp"
          aria-label={tempTitel}
          disabled={teilweise}
          onClick={() => setKeimtemp(keimtemp !== true)}
        >
          <StatusIcon ton={keimtemp === undefined ? 'uncertain' : keimtemp ? 'ok' : 'danger'} />
          <span>{tempTitel}</span>
        </button>
      ) : null}
      {fehler.length > 0 ? <Notice kompakt tone="danger" title={fehler.join(' · ')} /> : null}
      {teilweise ? (
        <Notice
          kompakt
          tone="warn"
          title="Teil gespeichert: Eingaben bleiben fest, «Keimung speichern» sendet den Rest"
        />
      ) : null}
      <div className="hv-keimbox-fuss">
        <p className="hv-keimbox-summe" aria-live="polite">
          {`${saetzeText(vorschau.je.length)} · ${gesamt.gekeimt} von ${gesamt.gesaet} Samen${anteil}`}
        </p>
        <Button symbol="haken" disabled={sendet || !bereit} onClick={() => void speichern()}>
          Keimung speichern
        </Button>
      </div>
    </main>
  );
}
