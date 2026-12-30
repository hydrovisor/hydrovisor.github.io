// Maske «Gefäss» (UC1, 05_masken.md 3.3; Plan 20, Plan 343): Kontext Regal. Ohne Scrollen sichtbar (360 × 780): Kopf,
// Messanzeigen, Frist der Lösung, Lochbild mit Legende und Hauptknopf; darunter der Verlauf mit drei kleinen
// Kurven (pH, EC, °C mit Zielband, #346) und der Zahlenreihe mit Ereignismarkern hinter «Alle Werte anzeigen».
import { useMemo, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import { leerenVorgang } from '../../domain/anlage/aendern.ts';
import { gefaessAnsicht, type Gefaessansicht } from '../../domain/anlage/gefaess.ts';
import { gefaessKopf, type Gefaesskopf } from '../../domain/anlage/gefaesskopf.ts';
import { ereignisseAm, ms, type Teile } from '../../domain/anlage/teile.ts';
import { verlaufskurven } from '../../domain/messung/verlaufskurve.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ortAufloesen } from '../../domain/ort.ts';
import { einstellungenAus } from '../../domain/aufgaben.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { aufgabenSicher } from './Aufgabenliste.tsx';
import { Aufgabenzeile, useAufgabenAktionen } from '../Aufgabenzeilen.tsx';
import { ZEITZONE } from '../../domain/zeit.ts';
import { kuerzlichBeendet } from '../../domain/phasen/ende.ts';
import { pflanzungVonSatz } from '../../domain/phasen/fragen.ts';
import { PROFILENDE, type Kulturform } from '../../domain/phasen/profil.ts';
import { deckelReihen, lochArt, lochName, lochText } from '../../domain/pflanzung/topf.ts';
import { wuerfelRaster } from '../../domain/anzucht/wuerfel.ts';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { Button } from '../bausteine/Button.tsx';
import { Deckel } from '../bausteine/Deckel.tsx';
import { Fristbalken } from '../bausteine/Fristbalken.tsx';
import { MesswertKachel } from '../bausteine/Tile.tsx';
import { Verlaufskurven } from '../bausteine/Verlaufskurve.tsx';
import { Wuerfelraster } from '../bausteine/Wuerfelraster.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { StatusBadge } from '../bausteine/StatusBadge.tsx';
import { useBuendel } from '../buendel.tsx';
import { jetzt } from '../bundeldaten.ts';
import { hashZu } from '../router.ts';
import { NachfuellBlatt } from './NachfuellBlatt.tsx';

function Kopf({ titel, unter, status }: { titel: string; unter?: string; status?: string | undefined }) {
  return (
    <header className="hv-gefaess-kopf">
      <div>
        <h1 className="hv-gefaess-kennung">{titel}</h1>
        {unter ? <p className="hv-gefaess-unter">{unter}</p> : null}
        {/* Prüfstatus als Wort unter den Merkmalen (Plan 343 A7) */}
        {status ? <p className="hv-gefaess-unter">{status}</p> : null}
      </div>
      <a className="hv-btn hv-btn-ghost hv-btn-compact" href={hashZu({ name: 'heute' })}>
        Zu Heute
      </a>
    </header>
  );
}

export function Gefaess({ code }: { code: string }) {
  const { buendel, liest } = useBuendel();
  const [zeitpunkt, setZeitpunkt] = useState(() => jetzt());
  const [nachfuellen, setNachfuellen] = useState(false);
  const [werteOffen, setWerteOffen] = useState(false);
  const a = buendel ? gefaessAnsicht(buendel.teile, code, zeitpunkt, ZEITZONE) : undefined;
  if (!a)
    return (
      <main className="hv-seite hv-gefaess" data-density="regal">
        <Kopf titel={code} />
        <p>{liest ? 'Daten werden geladen' : `Ort ${code} nicht bekannt`}</p>
      </main>
    );
  const kopf = gefaessKopf(buendel?.teile, a, zeitpunkt, ZEITZONE);
  // Füllstand nur, wo er gemessen wird (Kratky, R4.10)
  const mitFuellstand = a.verlauf.some((v) => v.fuellstand !== '–');
  // Kurven seit dem letzten Ansatz (VV-AK1); mit weniger als zwei Messungen nur die Zahlenreihe (VV-AK2)
  const platzId = ortAufloesen(a.code, (buendel?.teile ?? {}) as Record<string, readonly unknown[]>)?.platzId;
  const kurven = buendel && platzId ? verlaufskurven(buendel.teile, platzId, zeitpunkt, ZEITZONE) : undefined;
  // Das neueste Ereignis (Ansatz, Tausch, Umsetzen) bleibt sichtbar, auch wenn die Zahlenreihe zu ist (A9, UC6-AK3)
  const ereignis = a.verlauf
    .map((v) => ({ tag: v.tag, zeit: v.zeit, text: v.marker.filter((m) => m !== 'unsicher').join(' · ') }))
    .find((v) => v.text !== '');
  return (
    <main className="hv-seite hv-gefaess" data-density="regal">
      <Kopf titel={a.kennung} unter={`Anlage ${a.kuerzel} · ${a.merkmale}`} status={a.pruefstatus} />
      {a.entfernt ? <Notice tone="warn" title={a.entfernt} kompakt /> : null}
      <section className="hv-gefaess-zustand" aria-label="Zustand">
        {a.rolle === 'gefaess' ? (
          <>
            {/* letzte Messung als drei Messanzeigen wie in der Messmaske (Plan 343, VG-AK1) */}
            <div className="hv-gefaess-anzeigen">
              {kopf.anzeigen.map((m) => (
                <MesswertKachel
                  key={m.groesse}
                  bezeichnung={m.bezeichnung}
                  {...(m.wert !== undefined ? { wert: m.wert } : {})}
                  {...(m.ton ? { ton: m.ton } : { kompakt: true })}
                  {...(m.spur ? { spur: m.spur } : {})}
                  status={m.status}
                  name={m.name}
                />
              ))}
            </div>
            {kopf.messung ? (
              <p className="hv-gefaess-zeile hv-gefaess-messzeit">
                <span>{kopf.messung.wann}</span>
                {kopf.messung.unsicher ? (
                  <StatusBadge
                    tone="uncertain"
                    {...(kopf.messung.grund ? { grund: kopf.messung.grund } : {})}
                  />
                ) : null}
              </p>
            ) : null}
            {a.ecGerechnet ? <p className="hv-gefaess-zeile hv-num">{a.ecGerechnet}</p> : null}
          </>
        ) : null}
        {kopf.frist ? (
          <Fristbalken
            titel={kopf.frist.titel}
            tag={kopf.frist.tag}
            von={kopf.frist.von}
            warnAb={kopf.frist.warnAb}
            marke={kopf.frist.marke}
          />
        ) : a.loesung ? (
          <p className="hv-gefaess-zeile">{a.loesung}</p>
        ) : null}
        {a.deckel.length > 0 && buendel ? (
          <DeckelAnsicht a={a} kopf={kopf} teile={buendel.teile} />
        ) : a.pflanzen.length > 0 && buendel ? (
          <Legende a={a} kopf={kopf} teile={buendel.teile} marken={false} />
        ) : a.rolle === 'gefaess' || a.rolle === 'anzuchtort' ? (
          <p className="hv-gefaess-zeile">Keine Pflanzen</p>
        ) : null}
        {a.rolle === 'gefaess' ? (
          <dl className="hv-angaben hv-gefaess-angaben">
            <dt>Zielbereich</dt>
            <dd className="hv-num">
              {/* genau einmal, nach dem Band der Bewertung (Plan 337 A4) */}
              {a.zielbereichKopf ?? 'noch kein Zielbereich'}
            </dd>
            <dt>Dosis</dt>
            <dd className="hv-num">
              {a.dosis.length > 0
                ? a.dosis.map((d) => `${d.komponente} ${d.mlProL}`).join(' · ') + ' ml/L'
                : 'noch keine Dosis'}
            </dd>
          </dl>
        ) : null}
      </section>
      {a.hauptknopf && !a.entfernt ? (
        <div className={a.nachfuellen ? 'hv-gefaess-paar' : undefined}>
          <a
            className="hv-btn hv-btn-primary hv-btn-block hv-gefaess-haupt"
            href={hashZu({ name: 'messen', code: a.hauptknopf.code })}
          >
            {a.hauptknopf.text}
          </a>
          {a.nachfuellen ? (
            <Button variant="secondary" onClick={() => setNachfuellen(true)}>
              Nachfüllen
            </Button>
          ) : null}
        </div>
      ) : null}
      {nachfuellen && buendel && platzId ? (
        <NachfuellBlatt
          code={a.code}
          kennung={a.kennung}
          platzId={platzId}
          teile={buendel.teile}
          onSchliessen={() => {
            setNachfuellen(false);
            // das eben Gespeicherte liegt nach dem Öffnen der Seite; ohne neue Uhr zählt es noch nicht
            setZeitpunkt(jetzt());
          }}
        />
      ) : null}
      {a.nebenknoepfe.length > 0 && buendel ? <Nebenknoepfe a={a} teile={buendel.teile} /> : null}
      {a.rolle === 'anzuchtort' && buendel ? <BoxAnsicht a={a} teile={buendel.teile} /> : null}
      {/* Offene Aufgaben dürfen scrollen; Kopf, Zustand mit Lochbild und Hauptknopf bleiben oben (UC1-AK2, VG-AK4) */}
      {buendel ? <OffeneAufgaben code={a.code} teile={buendel.teile} jetzt={zeitpunkt} /> : null}
      {buendel ? <KuerzlichBeendet code={a.code} teile={buendel.teile} jetzt={zeitpunkt} /> : null}
      {a.verlauf.length > 0 ? (
        <section aria-labelledby="verlauf-titel" className="hv-gefaess-verlauf">
          <h2 id="verlauf-titel" className="hv-gefaess-h2">
            Verlauf{kurven ? ` · ${kurven.zeitraum}` : ''}
          </h2>
          {kurven ? (
            <>
              <Verlaufskurven kurven={kurven.kurven} />
              {ereignis ? (
                <p className="hv-gefaess-unter">
                  Letztes Ereignis: {ereignis.tag} {ereignis.zeit} · {ereignis.text}
                </p>
              ) : null}
              <Aufklappzeile titel="Alle Werte" offen={werteOffen} onWechsel={setWerteOffen} />
            </>
          ) : null}
          {!kurven || werteOffen ? (
            <table className="hv-verlauf hv-num">
              <thead>
                <tr>
                  <th scope="col">Tag</th>
                  <th scope="col">pH</th>
                  <th scope="col">EC</th>
                  <th scope="col">°C</th>
                  {mitFuellstand ? <th scope="col">Füllstand</th> : null}
                </tr>
              </thead>
              <tbody>
                {a.verlauf.map((v, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {v.tag} {v.zeit}
                      {v.marker.length > 0 ? (
                        <span className="hv-verlauf-marker"> {v.marker.join(' · ')}</span>
                      ) : null}
                    </th>
                    <td>{v.ph}</td>
                    <td>{v.ec}</td>
                    <td>{v.temp}</td>
                    {mitFuellstand ? <td>{v.fuellstand}</td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}

/** Nebenknöpfe (Plan 21): Prüfen und Ändern führen in ihre Masken, Leeren und Wiederherstellen schreiben sofort */
function Nebenknoepfe({ a, teile }: { a: Gefaessansicht; teile: Teile }) {
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string>();
  // je Handlung derselbe Vorgang bis zum Erfolg: eine Wiederholung sendet dieselbe Client-UUID (Prüfer Runde 1, Befund 3)
  const [vorgaenge, setVorgaenge] = useState<Record<string, Vorgang>>({});
  const platzId = ortAufloesen(a.code, (teile ?? {}) as Record<string, readonly unknown[]>)?.platzId;
  async function senden(art: string, bauen: () => Vorgang) {
    const vorgang = vorgaenge[art] ?? bauen();
    setVorgaenge((v) => ({ ...v, [art]: vorgang }));
    setSendet(true);
    const antwort = await schreiben(vorgang, { jetzt: jetzt(), zeitzone: ZEITZONE });
    setSendet(false);
    setFehler(antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : undefined);
    if (antwort.status === 'gespeichert')
      setVorgaenge((v) => Object.fromEntries(Object.entries(v).filter(([k]) => k !== art)));
  }
  return (
    <nav className="hv-gefaess-neben" aria-label="Weitere Handlungen">
      {a.nebenknoepfe.map((k) =>
        k.art === 'pruefen' ? (
          <a key={k.art} className="hv-btn hv-btn-secondary" href={hashZu({ name: 'pruefen', code: a.code })}>
            {k.text}
          </a>
        ) : k.art === 'wechseln' ? (
          <a key={k.art} className="hv-btn hv-btn-secondary" href={hashZu({ name: 'ansatz', code: a.code })}>
            {k.text}
          </a>
        ) : k.art === 'aendern' ? (
          <a
            key={k.art}
            className="hv-btn hv-btn-secondary"
            href={hashZu({ name: 'gefaess-aendern', code: a.code })}
          >
            {k.text}
          </a>
        ) : k.art === 'saeen' ? (
          <a
            key={k.art}
            className="hv-btn hv-btn-secondary"
            href={hashZu(
              a.rolle === 'anzuchtort'
                ? { name: 'saeen', box: a.code, von: 'gefaess' }
                : { name: 'saeen', ziel: a.code, von: 'gefaess' },
            )}
          >
            {k.text}
          </a>
        ) : k.art === 'leeren' ? (
          <Button
            key={k.art}
            variant="secondary"
            disabled={sendet || !platzId}
            onClick={() =>
              platzId && void senden('leeren', () => leerenVorgang(platzId, neueClientId(), jetzt()))
            }
          >
            {k.text}
          </Button>
        ) : (
          <Button
            key={k.art}
            variant="secondary"
            disabled={sendet || !platzId}
            onClick={() => {
              // Wiederherstellen = Storno des Ereignisses entfernt (Plan 21 A10)
              const e = platzId
                ? ereignisseAm(teile, platzId, 'entfernt').sort((x, y) => ms(y.gilt_ab) - ms(x.gilt_ab))[0]
                : undefined;
              const clientId = (e as { client_id?: string | null } | undefined)?.client_id ?? e?.id;
              if (clientId)
                void senden('wiederherstellen', () => [
                  { art: 'storno', tabelle: 'ereignis', clientId, grund: 'rueckgaengig' },
                ]);
            }}
          >
            {k.text}
          </Button>
        ),
      )}
      {fehler ? <Notice tone="danger" title={fehler} kompakt /> : null}
    </nav>
  );
}

/**
 * Offene Aufgaben des Orts (05_masken.md 3.3, Plan 113) aus derselben Liste wie Heute (verteilteAufgaben(), R5.1,
 * R5.6), nur Text: keine Links und Knöpfe, damit der Hauptknopf der einzige Link «… Messen» bleibt (UC1-AK2)
 */
function OffeneAufgaben({ code, teile, jetzt: zeit }: { code: string; teile: Teile; jetzt: Date }) {
  const platzId = ortAufloesen(code, teile as Record<string, readonly unknown[]>)?.platzId;
  // dieselbe Liste wie Heute (R5.1, R5.6); die ganze Liste geht an den Baustein, weil die Kurzprüfung eines Orts die
  // Ebene wie der Rundgang rechnet (Plan 225)
  const faellig = useMemo(
    () => aufgabenSicher(() => verteilteAufgaben(teile, einstellungenAus(teile), zeit, ZEITZONE), []),
    [teile, zeit],
  );
  const aktionen = useAufgabenAktionen(faellig, zeit);
  const liste = platzId
    ? faellig.filter((x) => x.ort?.platzId === platzId && !aktionen.weg.has(x.schluessel))
    : [];
  if (liste.length === 0 && !aktionen.fehler) return null;
  return (
    <section className="hv-gefaess-beendet" aria-label="Offene Aufgaben">
      <h2 className="hv-gefaess-h2">Offene Aufgaben</h2>
      {aktionen.fehler ? <Notice kompakt tone="warn" title={aktionen.fehler} /> : null}
      <ul className="hv-aufgaben">
        {liste.map((x) => (
          <Aufgabenzeile key={x.schluessel} a={x} wo="gefaess" aktionen={aktionen} />
        ))}
      </ul>
    </section>
  );
}

/** Beendete Pflanzungen der letzten 7 Tage mit Link zur Pflanzenansicht (Plan 38 A10, Wiederherstellen) */
function KuerzlichBeendet({ code, teile, jetzt: zeit }: { code: string; teile: Teile; jetzt: Date }) {
  const platzId = ortAufloesen(code, teile as Record<string, readonly unknown[]>)?.platzId;
  const liste = platzId ? kuerzlichBeendet(teile, platzId, zeit, ZEITZONE) : [];
  if (liste.length === 0) return null;
  return (
    <section className="hv-gefaess-beendet">
      <h2 className="hv-gefaess-h2">Kürzlich beendet</h2>
      <ul className="hv-aufgaben" aria-label="Kürzlich beendet">
        {liste.map((b) => (
          <li key={b.pflanzungId} className="hv-aufgabe hv-aufgabe-umbruch">
            <a
              className="hv-btn hv-btn-secondary hv-btn-compact"
              href={hashZu({ name: 'pflanze', pflanzung: b.pflanzungId })}
            >
              {b.text}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Phase der Sicht noch vor dem Profilende (R1.2): nur dann ein Knopf «Phase» (A, Plan 35) */
function phaseOffen(teile: Teile, satzId: string): boolean {
  const satz = (teile?.['satz'] ?? []).find((x) => (x as { id: string }).id === satzId) as
    { kulturform: string } | undefined;
  const zustand = (teile?.['v_pflanzung_zustand'] ?? []).find(
    (z) =>
      (z as { satz_id: string; status: string }).satz_id === satzId &&
      (z as { status: string }).status === 'aktiv',
  ) as { phase: string } | undefined;
  if (!satz || !zustand) return false;
  return zustand.phase !== (PROFILENDE[satz.kulturform as Kulturform] ?? 'wachstum');
}

/** Würfelplätze einer Anzuchtbox (Issue #319, Entscheid 0041): Raster, Sorten je Marke, Pflanzungen ohne Würfelplatz */
function BoxAnsicht({ a, teile }: { a: Gefaessansicht; teile: Teile }) {
  const platzId = ortAufloesen(a.code, teile as Record<string, readonly unknown[]>)?.platzId;
  const r = useMemo(() => (platzId ? wuerfelRaster(teile, platzId) : undefined), [teile, platzId]);
  if (!r) return null;
  return (
    <section className="hv-gefaess-deckel" aria-labelledby="wuerfel-titel">
      <h2 id="wuerfel-titel" className="hv-gefaess-h2">
        {`Würfelplätze · ${String(r.raster.reihen)} × ${String(r.raster.plaetzeJeReihe)}`}
      </h2>
      <Wuerfelraster kennung={a.kennung} raster={r.raster} wuerfel={r.wuerfel} />
      {r.sorten.length > 0 || r.ohneWuerfel.length > 0 ? (
        <ul className="hv-gefaess-pflanzen" aria-label="Sorten in der Box">
          {r.sorten.map((s) => (
            <li key={s.marke} className="hv-gefaess-zeile">{`S${String(s.marke)} ${s.sorte} · ${s.text}`}</li>
          ))}
          {r.ohneWuerfel.length > 0 ? (
            <li className="hv-gefaess-zeile">
              {`Ohne Würfelplatz: ${r.ohneWuerfel.map((o) => `${o.sorte} ${String(o.anzahl)}`).join(', ')}`}
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}

/**
 * Legende zum Lochbild je Satz (Plan 343 A6): Marke mit Kürzel, Phasenfarbe und Muster, Sorte, Phase und Tag; dazu die
 * Tasten «Keimung prüfen», «Phase» und «Umsetzen». Ohne Deckel (Anzuchtbox, Plan 343 A9) ohne Marke, mit Anzahl.
 */
function Legende({
  a,
  kopf,
  teile,
  marken,
}: {
  a: Gefaessansicht;
  kopf: Gefaesskopf;
  teile: Teile;
  marken: boolean;
}) {
  return (
    <ul className="hv-legende" aria-label="Pflanzen">
      {a.pflanzen.map((p, i) => {
        const l = kopf.legende[i];
        const pflanzung = pflanzungVonSatz(teile, p.satzId);
        const offen = pflanzung ? phaseOffen(teile, p.satzId) : false;
        const titel = marken ? p.sorte : `${String(p.anzahl)} × ${p.sorte}`;
        return (
          <li key={p.satzId} className="hv-legende-zeile">
            {marken && l ? (
              <span
                className="hv-legende-marke hv-phasenfarbe"
                data-phase={l.phase}
                data-muster={l.muster}
                aria-hidden="true"
              >
                {l.kuerzel}
              </span>
            ) : null}
            <span className="hv-legende-text">
              {pflanzung && !offen ? (
                // am Profilende führt der Name zur Pflanzenansicht (Ernte, Kulturfrage; Plan 38 A10)
                <a className="hv-gefaess-satzlink" href={hashZu({ name: 'pflanze', pflanzung })}>
                  {titel}
                </a>
              ) : (
                <span>{titel}</span>
              )}
              <small>{l?.text ?? p.phase}</small>
            </span>
            {p.keimung ? (
              <a
                className="hv-btn hv-btn-secondary hv-btn-compact"
                href={hashZu({ name: 'keimung', satz: p.satzId })}
              >
                Keimung prüfen
              </a>
            ) : null}
            {/* nur solange ein Phasenwechsel möglich ist (A, Plan 35) */}
            {pflanzung && offen ? (
              <a
                className="hv-btn hv-btn-secondary hv-btn-compact"
                href={hashZu({ name: 'pflanze', pflanzung })}
              >
                Phase
              </a>
            ) : null}
            {p.umsetzen ? (
              <a
                className="hv-btn hv-btn-secondary hv-btn-compact"
                href={hashZu({ name: 'umsetzen', satz: p.satzId })}
              >
                Umsetzen
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Lochbild des Gefässes mit Pflanzen und Legende (Plan 33, Plan 343): ein belegtes Loch zeigt das Kürzel der Sorte auf
 * der Phasenfarbe und öffnet die Pflanze; ein Loch mit leerem Topf zeigt «Topf 2.1.5» und «Verschieben».
 */
function DeckelAnsicht({ a, kopf, teile }: { a: Gefaessansicht; kopf: Gefaesskopf; teile: Teile }) {
  const [gewaehlt, setGewaehlt] = useState<number>();
  const platzId = ortAufloesen(a.code, teile as Record<string, readonly unknown[]>)?.platzId;
  if (!platzId) return null;
  const loch = a.deckel.find((l) => l.lochNr === gewaehlt);
  const verschiebbar = loch?.kennung !== undefined && !loch.ziel;
  const legende = new Map(kopf.legende.map((l) => [l.satzId, l]));
  return (
    <section className="hv-gefaess-deckel" aria-label="Deckel">
      {kopf.deckelTitel ? <p className="hv-frist-titel">{kopf.deckelTitel}</p> : null}
      <div className="hv-gefaess-lochbild">
        <Deckel
          reihen={deckelReihen(teile, platzId)}
          loecher={a.deckel.map((l) => {
            const sorte = l.pflanzungId && l.satzId ? legende.get(l.satzId) : undefined;
            const text = sorte ? `${l.fremd ? '↔' : ''}${sorte.kuerzel}` : lochText(l);
            return {
              nr: l.lochNr,
              zustand: l.zustand,
              zustandName: lochName(l) || 'kein Topf',
              ...(text !== undefined ? { text } : {}),
              ...(sorte ? { pflanze: { phase: sorte.phase, muster: sorte.muster } } : {}),
              // gewählter Quelltopf umrandet (Runde 1 Befund 5)
              ...(l.lochNr === gewaehlt
                ? { art: 'markiert' as const }
                : lochArt(l)
                  ? { art: lochArt(l) }
                  : {}),
            };
          })}
          onLoch={(nr) => {
            const ziel = a.deckel.find((l) => l.lochNr === nr);
            // belegtes Loch: zur Pflanze wie bisher der Textlink (VG-AK3); dort steht «Verschieben»
            if (ziel?.pflanzungId)
              window.location.hash = hashZu({ name: 'pflanze', pflanzung: ziel.pflanzungId });
            else setGewaehlt(nr === gewaehlt ? undefined : nr);
          }}
        />
        {a.pflanzen.length > 0 ? <Legende a={a} kopf={kopf} teile={teile} marken /> : null}
      </div>
      {loch && verschiebbar ? (
        <div className="hv-gefaess-topf">
          <span>{`Topf ${loch.kennung ?? ''}${loch.sorte ? ` · ${loch.sorte}` : ''}`}</span>
          <a
            className="hv-btn hv-btn-secondary hv-btn-compact"
            href={hashZu({ name: 'verschieben', topf: `${a.kuerzel}-${loch.kennung ?? ''}` })}
          >
            Verschieben
          </a>
        </div>
      ) : null}
    </section>
  );
}
