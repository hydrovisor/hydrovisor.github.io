// Heute (Kontext Regal, docs/spec/05_masken.md 3.1): Kopf, Hinweise, Ortskarten aus der Aufgaben-Rechnung (Plan 27,
// Plan 30; seit Plan 334 dicht: eine Zeile je Aufgabe), darunter Phasenkarten, Einrichtungs-Checkliste (Plan 18) und Push-Hinweis (UX1, Plan 223), unten im Daumenbereich «Rundgang starten (n Orte)» und «Stromausfall
// erfassen» (Plan 30).
import { useState } from 'react';
import { useAblaufOffen } from '../../ablauf/offen.ts';
import { standAnzeige } from '../../domain/datenpfad/buendel.ts';
import { kalibrierStand, kalibrierText } from '../../domain/kalibrierung/stand.ts';
import { messFaelligkeit, type Messfaelligkeit } from '../../domain/messung/faelligkeit.ts';
import { heuteGruppiert, nachAnlage } from '../../domain/anlage/gruppen.ts';
import { einstellungenAus, type Aufgabe } from '../../domain/aufgaben.ts';
import { aufschubVorgang } from '../../domain/aufgaben-aufschub.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import { Button } from '../bausteine/Button.tsx';
import { rundgangAnlage, rundgangPlan } from '../../domain/rundgang/plan.ts';
import { Aufgabenliste, aufgabenSicher } from './Aufgabenliste.tsx';
import { Ablaeufe } from './Ablaeufe.tsx';
import { Phasenkarten } from './Phasenkarten.tsx';
import { Erntekarten } from './Erntekarten.tsx';
import { umsetzAufgaben } from '../../domain/anzucht/umsetzen.ts';
import { messbareOrte } from '../../domain/ort.ts';
import { tagKurz, ZEITZONE } from '../../domain/zeit.ts';
import { OrtKachel } from '../bausteine/Tile.tsx';
import { kalibrierdaten, messgeraet, messungenIm, zustandVon } from '../bundeldaten.ts';
import { Notice } from '../bausteine/Notice.tsx';
import { Einrichtung } from './Einrichtung.tsx';
import { Anlagenauswahl, useAnlagenwahl, type Anlagenwahl } from '../anlagenwahl.tsx';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { useBuendel } from '../buendel.tsx';
import { Logo } from '../bausteine/Logo.tsx';
import { useNeueVersion } from '../dienst.tsx';
import { hinweisNeueVersionZeigen } from '../neueVersion.ts';
import { NeueVersionHinweis } from '../NeueVersion.tsx';
import { usePushStand } from '../pushZustand.ts';
import { hashZu } from '../router.ts';
import { orteOffenGemerkt, orteOffenMerken, useHeutePosition } from '../heutePosition.ts';
import { useMelden } from '../meldung.tsx';
import { rueckgaengigVorgang } from '../../domain/datenpfad/erfassung.ts';

/** Text der Messfälligkeit in der Ortskachel (Übergang bis zu den Karten in I1b) */
function faelligText(f: Messfaelligkeit, rolle: string): string {
  // die Messstelle W hat bis I1b-02 keine eigene Fälligkeit (Runde 1 Befund 9)
  if (rolle === 'messstelle') return 'Messstelle';
  if (f.art === 'keine')
    return f.grund === 'leer' ? 'leer · bereit' : f.grund === 'ruht' ? 'ruht' : 'kein Gefäss';
  if (!f.faellig) return `nächste Messung ${tagKurz(f.faelligAm)}`;
  if (f.tageUeberfaellig === 0) return 'Messen fällig';
  return `seit ${f.tageUeberfaellig} ${f.tageUeberfaellig === 1 ? 'Tag' : 'Tagen'} fällig`;
}

const DATUM = new Intl.DateTimeFormat('de-CH', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Zurich',
});

export function Heute() {
  const [jetzt] = useState(() => Date.now());
  const ablaufOffen = useAblaufOffen();
  const { wartet } = useNeueVersion();
  const { buendel, frisch, keinZugang, liest, blockiert } = useBuendel();
  // «Stand: hh:mm» nur, solange in dieser Sitzung kein frisches Laden gelungen ist (Plan 11 D3, TO6)
  const anzeige = liest ? {} : standAnzeige({ buendel, frisch }, new Date(jetzt), ZEITZONE);
  const zeigen = hinweisNeueVersionZeigen({
    route: { name: 'heute' },
    neueVersionWartet: wartet,
    ablaufOffen,
  });
  const ablauf = ablaufOffen === undefined ? 'unbekannt' : ablaufOffen ? 'offen' : 'keiner';
  // die fälligen Aufgaben einmal je Render für Karten, Übersicht und Rundgang (Plan 30, UC8-AK9), mit den nach
  // R5.6 vorgezogenen Ansätzen (Plan 113); der Rundgang führt keine Ansätze und bleibt davon unberührt (A6)
  const teile = buendel?.teile;
  useHeutePosition(teile !== undefined);
  // Plan 327 (Konzept 5.1): ab zwei echten Anlagen wählt Tim die Anlage des Rundgangs; sonst wie bisher
  const wahl = useAnlagenwahl(teile);
  // Plan 334 (UH-AK4): mit offenem Wechselblock haftet der Fuss nicht; «Rundgang starten» steht dann direkt unter dem
  // Block vor den Aufgaben statt am Seitenende
  const [blockOffen, setBlockOffen] = useState(false);
  const faellig = teile
    ? aufgabenSicher(() => verteilteAufgaben(teile, einstellungenAus(teile), new Date(jetzt), ZEITZONE), [])
    : [];
  return (
    <main className="hv-seite hv-heute" data-density="regal" data-ablauf={ablauf}>
      {/* Kopf nur mit Logo: Anlagen, Säen, Saatgut und Mehr stehen in der Leiste unten (Entscheid 0025) */}
      <header className="hv-seite-kopf hv-heute-kopf">
        <Logo height={32} />
      </header>
      <h1 className="hv-seite-titel">Heute</h1>
      <p>{DATUM.format(jetzt)}</p>
      {buendel ? (
        <p className="hv-num" data-buendel-stand={buendel.stand} hidden={!anzeige.stand}>
          {anzeige.stand}
        </p>
      ) : null}
      {blockiert ? (
        <Notice tone="warn" title="App neu laden">
          Eine ältere Ansicht hält die lokale Datenbank offen. Schliesse sie und lade die App neu.
        </Notice>
      ) : null}
      {keinZugang ? <Notice tone="warn" title="Kein Zugang für dieses Konto" /> : null}
      {buendel && !keinZugang ? (
        <Ablaeufe jetzt={new Date(jetzt)} faellig={faellig} onBlock={setBlockOffen} />
      ) : null}
      {buendel && !keinZugang && blockOffen ? (
        <RundgangFuss jetzt={new Date(jetzt)} faellig={faellig} wahl={wahl} />
      ) : null}
      {!keinZugang && anzeige.hinweis ? <Notice title={anzeige.hinweis} /> : null}
      {zeigen ? <NeueVersionHinweis /> : null}
      {/* UX1 (Plan 223): zuerst, was heute zu tun ist; Phasenkarten, Einrichtung und Push-Hinweis darunter */}
      {buendel && !keinZugang ? <Aufgabenliste jetzt={new Date(jetzt)} faellig={faellig} /> : null}
      {buendel && !keinZugang ? <Umsetzaufgaben jetzt={new Date(jetzt)} /> : null}
      {buendel && !keinZugang ? <Erntekarten jetzt={new Date(jetzt)} /> : null}
      {buendel && !keinZugang ? <Phasenkarten jetzt={new Date(jetzt)} /> : null}
      {/* eingeklappt, solange darüber Aufgaben stehen; «Kalibrieren» steht im Kopf «Messgerät» darunter (A3) */}
      {buendel && !keinZugang ? (
        <Einrichtung eingeklappt={faellig.some((a) => a.typ !== 'kalibrieren')} />
      ) : null}
      {buendel && !keinZugang ? <PushHinweis /> : null}
      {buendel ? <Uebersicht jetzt={new Date(jetzt)} faellig={faellig} /> : null}
      {buendel && !keinZugang ? <HeuteEnde wahl={wahl} /> : null}
      {buendel && !keinZugang && !blockOffen ? (
        <RundgangFuss jetzt={new Date(jetzt)} faellig={faellig} wahl={wahl} />
      ) : null}
    </main>
  );
}

/** Seitenende (Plan 30, #151): Anlagenauswahl und «Stromausfall erfassen» im Fluss (A1: echte Anlage) */
function HeuteEnde({ wahl }: { wahl: Anlagenwahl }) {
  const { buendel } = useBuendel();
  const anlage = rundgangAnlage(buendel?.teile, wahl.zeigen ? wahl.anlage?.kuerzel : undefined);
  if (!anlage) return null;
  return (
    <div className="hv-heute-ende">
      <Anlagenauswahl wahl={wahl} />
      <a className="hv-btn hv-btn-secondary hv-btn-block" href={hashZu({ name: 'stromausfall' })}>
        {wahl.zeigen ? `Stromausfall erfassen · ${anlage.kuerzel}` : 'Stromausfall erfassen'}
      </a>
    </div>
  );
}

/**
 * «Rundgang starten»: fest im Daumenbereich über der Leiste (Konzept 6.3, E11; #151); mit offenem Wechselblock im
 * Fluss direkt unter dem Block (Plan 334). Direktes Kind von main: sticky haftet nur innerhalb des Elternblocks.
 */
function RundgangFuss({
  jetzt,
  faellig,
  wahl,
}: {
  jetzt: Date;
  faellig: readonly Aufgabe[];
  wahl: Anlagenwahl;
}) {
  const { buendel } = useBuendel();
  const teile = buendel?.teile;
  const anlage = rundgangAnlage(teile, wahl.zeigen ? wahl.anlage?.kuerzel : undefined);
  if (!teile || !anlage) return null;
  const n = aufgabenSicher(() => rundgangPlan(teile, faellig, anlage.id, jetzt, ZEITZONE).orteZahl, 0);
  if (n === 0) return null;
  return (
    <nav className="hv-heute-fuss" aria-label="Rundgang">
      <a
        className="hv-btn hv-btn-primary hv-btn-block"
        href={hashZu({ name: 'rundgang', kuerzel: anlage.kuerzel })}
      >
        {`Rundgang starten${wahl.zeigen ? ` · ${anlage.kuerzel}` : ''} (${String(n)} ${n === 1 ? 'Ort' : 'Orte'})`}
      </a>
    </nav>
  );
}

/** Push-Stand (Plan 13, R5.5, UC0-AK5): Hinweis «Push nicht eingerichtet» oder «Letzte Erinnerung …» */
function PushHinweis() {
  const { stand } = usePushStand();
  if (!stand || stand.art === 'nicht_unterstuetzt') return null;
  const einrichten = (
    <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'push' })}>
      Push einrichten
    </a>
  );
  if (stand.art === 'nicht_eingerichtet')
    return <Notice tone="warn" title="Push nicht eingerichtet" action={einrichten} kompakt />;
  if (stand.warnung48h)
    return (
      <Notice
        tone="warn"
        title="Seit 48 Stunden keine Erinnerung zugestellt"
        action={
          <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'push' })}>
            Push prüfen
          </a>
        }
      >
        Akku-Optimierung für Chrome prüfen.
      </Notice>
    );
  return stand.letzteZustellung ? <p>Letzte Erinnerung: {stand.letzteZustellung} zugestellt</p> : null;
}

/** Übergangsliste bis I1b: Kalibrierstand des Messgeräts (nur echt, G5, RR14) und Orte mit Messfälligkeit */
function Uebersicht({ jetzt, faellig }: { jetzt: Date; faellig: readonly Aufgabe[] }) {
  const { buendel } = useBuendel();
  const geraet = messgeraet(buendel);
  const teile = buendel?.teile;
  const orte = buendel ? messbareOrte(buendel.teile) : [];
  const messungen = messungenIm(buendel);
  // «Morgen» für die fällige Kalibrierung und die Erstkalibrierung (R5.2: Morgen ja; Plan 113 Nachtrag 12, UC8-AK6)
  const kalibrieren = faellig.find(
    (a) => a.typ === 'kalibrieren' && a.bezug === geraet?.id && a.morgen.erlaubt,
  );
  const melden = useMelden();
  const [verschoben, setVerschoben] = useState<string>();
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string>();
  async function morgen(a: Aufgabe) {
    if (sendet) return;
    setSendet(true);
    try {
      const t = new Date(Date.now());
      const vorgang = aufschubVorgang(a, 'morgen', neueClientId(), t, ZEITZONE);
      const r = await schreiben(vorgang, { jetzt: t, zeitzone: ZEITZONE });
      if (r.status === 'nicht_gespeichert') setFehler(r.fehler.text);
      else {
        setFehler(undefined);
        setVerschoben(a.schluessel);
        melden({
          text: `Auf morgen verschoben: ${a.titel}`,
          rueckgaengig: rueckgaengigVorgang(vorgang),
          nachRueckgaengig: () => setVerschoben(undefined),
        });
      }
    } finally {
      setSendet(false);
    }
  }
  // erste fällige Aufgabe je Ort aus der Aufgaben-Rechnung (Plan 27), sonst die Messfälligkeit
  // Plan 334 (Stufe 2c): solange Aufgaben fällig sind, steht das Raster eingeklappt hinter «Alle Orte · n» (wie die
  // Einrichtung, UX1); die Ortskarten und die Seite «Anlagen» führen weiter zu jedem Ort
  const eingeklappt = faellig.some((a) => a.typ !== 'kalibrieren');
  const [geoeffnet, setGeoeffnet] = useState(orteOffenGemerkt);
  const orteOffen = !eingeklappt || geoeffnet;
  const ersteAufgabe = new Map<string, string>();
  for (const a of faellig)
    if (a.ort && !ersteAufgabe.has(a.ort.platzId)) ersteAufgabe.set(a.ort.platzId, a.titel);
  return (
    <>
      {geraet ? (
        <section className="hv-messen-kopf hv-heute-geraet" aria-label="Messgerät">
          <span className="hv-messen-titel">
            {kalibrierText(
              kalibrierStand(
                kalibrierdaten(buendel),
                { messgeraetId: geraet.id, datenart: 'echt' },
                jetzt,
                ZEITZONE,
              ),
            )}
          </span>
          <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'kalibrieren' })}>
            Kalibrieren
          </a>
          {kalibrieren && verschoben !== kalibrieren.schluessel ? (
            <Button variant="ghost" disabled={sendet} onClick={() => void morgen(kalibrieren)}>
              Morgen
            </Button>
          ) : null}
        </section>
      ) : null}
      {fehler ? <Notice tone="warn" title={fehler} /> : null}
      {orte.length > 0 && eingeklappt ? (
        <h2 className="hv-heute-orte-titel">
          <Aufklappzeile
            titel={`Alle Orte · ${String(orte.length)}`}
            offen={orteOffen}
            onWechsel={(offen) => {
              orteOffenMerken(offen);
              setGeoeffnet(offen);
            }}
          />
        </h2>
      ) : null}
      {orte.length === 0 ? (
        <p>Noch keine Orte erfasst</p>
      ) : !orteOffen ? null : (
        // ab zwei echten Anlagen je Anlage eine Gruppe, vorher eine Liste (UC1-AK5, Plan 20)
        (heuteGruppiert(teile) ? nachAnlage(teile, orte) : [{ anlage: undefined, orte }]).map((g) => (
          <section
            key={g.anlage?.id ?? 'alle'}
            className="hv-heute-gruppe"
            aria-label={g.anlage ? `Anlage ${g.anlage.kuerzel}` : 'Orte'}
          >
            {g.anlage ? (
              <h2 className="hv-heute-anlage">
                Anlage {g.anlage.kuerzel} · {g.anlage.name}
              </h2>
            ) : null}
            <div className="hv-orte hv-orte-heute" aria-label="Orte">
              {g.orte.map((o) => (
                <OrtKachel
                  key={o.platzId}
                  kennung={o.code}
                  zeilen={[
                    ersteAufgabe.get(o.platzId) ??
                      faelligText(
                        messFaelligkeit(
                          {
                            platzId: o.platzId,
                            intervallMessenD: o.intervallMessenD ?? null,
                            ...zustandVon(buendel, o.platzId),
                          },
                          messungen,
                          jetzt,
                          ZEITZONE,
                        ),
                        o.rolle,
                      ),
                  ]}
                  onClick={() => {
                    // Gefäss öffnet die Maske «Gefäss», W die Messmaske (UC1, Plan 20)
                    window.location.hash = hashZu(
                      o.rolle === 'messstelle'
                        ? { name: 'messen', code: o.code }
                        : { name: 'gefaess', code: o.code },
                    );
                  }}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </>
  );
}

/** Aufgabe «Umsetzen» je fälligem Satz, Übergangsliste bis zur Aufgaben-Rechnung in I1b-02 (Plan 33 A5) */
function Umsetzaufgaben({ jetzt }: { jetzt: Date }) {
  const { buendel } = useBuendel();
  const aufgaben = umsetzAufgaben(buendel?.teile, jetzt, ZEITZONE);
  if (aufgaben.length === 0) return null;
  return (
    <ul className="hv-aufgaben" aria-label="Umsetzen">
      {aufgaben.map((a) => (
        <li key={a.satzId} className="hv-aufgabe hv-aufgabe-umbruch">
          <span className="hv-aufgabe-text">{a.text}</span>
          <a
            className="hv-btn hv-btn-secondary"
            href={hashZu(
              a.wieGeplant
                ? { name: 'umsetzen', satz: a.satzId, wie: 'geplant' }
                : { name: 'umsetzen', satz: a.satzId },
            )}
          >
            {a.wieGeplant ? 'Wie geplant umsetzen' : 'Umsetzen'}
          </a>
        </li>
      ))}
    </ul>
  );
}
