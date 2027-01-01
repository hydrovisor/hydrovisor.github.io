// Assistent «Gefäss erfassen» (UC3, 05_masken.md 4; Plan 21): Kontext Schreibtisch, höchstens vier Schritte
// (Platz, Box, Deckel, Zusammenfassung). Speichern ist ein Vorgang über schreiben(); eine Wiederholung sendet
// dieselben Client-UUIDs (Konzept 11.4, TO2). U-05 (#168): W öffnet nach dem Speichern die Messmaske (B16);
// «Speichern und nächstes erfassen» beginnt mit derselben Rolle wieder bei Schritt 1 (B17).
import { Symbol } from '../bausteine/Symbol.tsx';
import { useRef, useState } from 'react';
import { neueClientId, schreiben, type Schreibergebnis } from '../../daten/schreiben.ts';
import type { Betriebsart } from '../../domain/anlage/anlegen.ts';
import {
  erfassenPruefen,
  erfassenVorgang,
  erfassenVorschlag,
  INTERVALLE,
  positionen,
  standardLesen,
  toepfe,
  type ErfassenEingabe,
  type Intervalle,
  type Rolle,
} from '../../domain/anlage/erfassen.ts';
import {
  anlagenAus,
  bereicheAus,
  zeilen,
  type DeckeltypZeile,
  type GefaessmodellZeile,
} from '../../domain/anlage/teile.ts';
import type { Verstoss, Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { Button } from '../bausteine/Button.tsx';
import { Deckel } from '../bausteine/Deckel.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Stepper } from '../bausteine/Stepper.tsx';
import { TextField } from '../bausteine/TextField.tsx';
import { useBuendel } from '../buendel.tsx';
import { jetzt } from '../bundeldaten.ts';
import { hashZu, oeffnen } from '../router.ts';
import { vorlagenAusTeilen } from '../../domain/vorlagen/bestand.ts';
import { BoxFormular, DeckelFormular } from './Vorlagen.tsx';
import { DeckelWahl } from './DeckelWahl.tsx';
import { deckelAuswahl, deckelBeschreibung, deckelVorwahl } from '../../domain/vorlagen/deckelpassung.ts';

const BETRIEBSARTEN: { wert: Betriebsart; text: string }[] = [
  { wert: 'dwc', text: 'DWC' },
  { wert: 'konstantpegel', text: 'Konstantpegel' },
  { wert: 'kratky_belueftet', text: 'Kratky belüftet' },
  { wert: 'kratky', text: 'Kratky' },
];
const ROLLEN: { wert: Rolle; text: string }[] = [
  { wert: 'gefaess', text: 'Gefäss' },
  { wert: 'anzuchtort', text: 'Anzuchtbox' },
  { wert: 'messstelle', text: 'Messstelle W' },
];
const PUMPEN = ['P1', 'P2', 'P3', 'P4'] as const;
type Pumpe = (typeof PUMPEN)[number] | null;

/** Ziel nach dem Speichern: Maske des Orts (W: Messmaske), Etiketten oder nächster Ort im Assistenten */
type Nach = 'maske' | 'drucken' | 'naechstes';
type Neu = Extract<Vorgang[number], { art: 'neu' }>;

/** Wahlgruppe als fieldset mit legend (TextField.md «Auswahl und Wahlgruppe») */
function Wahl<T extends string | number | null>({
  titel,
  name,
  werte,
  wert,
  setzen,
  gesperrt,
}: {
  titel: string;
  name: string;
  werte: { wert: T; text: string }[];
  wert: T | undefined;
  setzen: (w: T) => void;
  gesperrt?: (w: T) => boolean;
}) {
  return (
    <fieldset className="hv-anlage-feldgruppe">
      <legend>{titel}</legend>
      {werte.map((w) => (
        <label key={String(w.wert)} className="hv-anlage-wahlfeld">
          <input
            type="radio"
            name={name}
            checked={wert === w.wert}
            disabled={gesperrt?.(w.wert) ?? false}
            onChange={() => setzen(w.wert)}
          />
          {w.text}
        </label>
      ))}
    </fieldset>
  );
}

const zahl = (t: string) => (t.trim() === '' ? NaN : Number(t.replace(',', '.')));
const intervallText = (n: number | null) => (n === null ? '' : String(n));
const intervallZahl = (t: string) => (t.trim() === '' ? null : Math.trunc(zahl(t)));

export function GefaessNeu({ kuerzel, rolle: startRolle }: { kuerzel?: string; rolle?: Rolle }) {
  const { buendel } = useBuendel();
  const teile = buendel?.teile;
  const anlagen = anlagenAus(teile);
  const anlage =
    anlagen.find((a) => a.kuerzel === kuerzel) ??
    (anlagen.filter((a) => a.datenart === 'echt').length === 1
      ? anlagen.find((a) => a.datenart === 'echt')
      : anlagen[0]);
  const bereiche = anlage ? bereicheAus(teile, anlage.id).sort((a, b) => a.nummer - b.nummer) : [];
  const modelle = zeilen<GefaessmodellZeile>(teile, 'gefaessmodell').filter((m) => m.storniert_am === null);
  const deckel = zeilen<DeckeltypZeile>(teile, 'deckeltyp').filter((d) => d.storniert_am === null);

  const [schritt, setSchritt] = useState(1);
  const [rolle, setRolle] = useState<Rolle>(startRolle ?? 'gefaess');
  const [bereichId, setBereichId] = useState<string>();
  const [position, setPosition] = useState<number>();
  const [betriebsart, setBetriebsart] = useState<Betriebsart>();
  const [festeDosis, setFesteDosis] = useState(false);
  const [luftpumpe, setLuftpumpe] = useState<Pumpe>(null);
  const [modellWahl, setModellId] = useState<string>();
  const [volumen, setVolumen] = useState<string>();
  const [deckelWahl, setDeckelId] = useState<string>();
  // #185: Box und Deckel lassen sich im Assistenten selbst erfassen; gibt es genau eine Vorlage (etwa die eben
  // erfasste), ist sie gewählt, damit «Weiter» ohne weiteren Tipp frei ist
  const modellId = modellWahl ?? (modelle.length === 1 ? modelle[0]?.id : undefined);
  const box = modelle.find((m) => m.id === modellId);
  const [vorlageOffen, setVorlageOffen] = useState(false);
  const [vorlageMeldung, setVorlageMeldung] = useState<string>();
  const vorlageFertig = (text: string) => {
    setVorlageOffen(false);
    setVorlageMeldung(text);
  };
  // keine veraltete Wahl, aber nur die eigene: eine neue Box setzt Box und Volumen zurück, ein neuer Deckel nur den
  // Deckel (Prüfer #185, Runde 1 Befund 1 und Nachprüfung); bei einer einzigen Vorlage wählt der Rückfall sie
  const boxFertig = (text: string) => {
    vorlageFertig(text);
    setModellId(undefined);
    setVolumen(undefined);
    setDeckelId(undefined);
  };
  const deckelFertig = (text: string) => {
    vorlageFertig(text);
    setDeckelId(undefined);
  };
  const [intervalle, setIntervalle] = useState<Intervalle>();
  // Raster der Anzuchtbox (Issue #319, Entscheid 0041): Vorgabe 5 × 5 aus dem Vorschlag
  const [reihenWahl, setReihen] = useState<number>();
  const [plaetzeWahl, setPlaetze] = useState<number>();
  const [fehler, setFehler] = useState<Verstoss[]>([]);
  const [vorgang, setVorgang] = useState<{ schluessel: string; schritte: Vorgang }>();
  const [ergebnis, setErgebnis] = useState<Schreibergebnis>();
  const [sendet, setSendet] = useState(false);
  /** zuletzt mit «Speichern und nächstes erfassen» gespeicherter Ort (B17) */
  const [gespeichert, setGespeichert] = useState<{ code: string; warten: readonly Neu[] }>();
  /** wohin nach dem Speichern; «Erneut senden» wiederholt dasselbe Ziel */
  const nachRef = useRef<Nach>('maske');

  const teil = {
    rolle,
    ...(bereichId ? { bereichId } : {}),
    ...(position !== undefined ? { position } : {}),
    ...(betriebsart ? { betriebsart } : {}),
    ...(modellId ? { gefaessmodellId: modellId } : {}),
    festeDosis,
  };
  // Entscheid 0021: nur Deckel, die zur Box passen; ohne Tipp gewählt ist der einzige passende oder der für die
  // Kennung vorgesehene (Konzept 5.4). Die Kennung hängt nicht vom Deckel ab, nur die Töpfe.
  const ohneDeckel = anlage ? erfassenVorschlag(teile, anlage.id, teil) : undefined;
  // Plan 327 A12: in einer Anlage mit Direktsaat je Loch gilt «vorgesehen für 1.1» der Regal-Deckel nicht
  const kennung =
    rolle === 'gefaess' && anlage?.direktsaat_je_loch !== true ? ohneDeckel?.kennung : undefined;
  const deckelId = deckelWahl ?? deckelVorwahl(deckelAuswahl(deckel, box, kennung));
  const vorschlag =
    anlage && deckelId ? erfassenVorschlag(teile, anlage.id, { ...teil, deckeltypId: deckelId }) : ohneDeckel;
  const art = betriebsart ?? vorschlag?.betriebsart ?? 'dwc';
  const pos = position ?? (typeof vorschlag?.position === 'number' ? vorschlag.position : undefined);
  // Standard der Anlage, ohne Einstellung die Startwerte (R5.2a, Plan 326)
  const iv =
    intervalle ?? vorschlag?.intervalle ?? (anlage ? standardLesen(teile, anlage.id, art) : INTERVALLE[art]);
  const volumenText =
    volumen ?? (vorschlag?.betriebsvolumenL !== undefined ? String(vorschlag.betriebsvolumenL) : '');
  const reihen = reihenWahl ?? vorschlag?.reihen ?? 5;
  const plaetzeJeReihe = plaetzeWahl ?? vorschlag?.plaetzeJeReihe ?? 5;
  const bereich = bereiche.find((b) => b.id === bereichId);
  const gewaehlterDeckel = deckel.find((d) => d.id === deckelId);

  function eingabe(): ErfassenEingabe | undefined {
    if (!anlage) return undefined;
    if (rolle === 'messstelle') return { rolle, anlageId: anlage.id };
    if (rolle === 'anzuchtort') {
      if (!vorschlag?.kennung || !vorschlag.typ) return undefined;
      return {
        rolle,
        anlageId: anlage.id,
        bereichId: vorschlag.bereichId ?? null,
        kennung: vorschlag.kennung,
        typ: vorschlag.typ,
        position: vorschlag.position === 'hinten' ? 'hinten' : 'vorne',
        platzzahl: reihen * plaetzeJeReihe,
        reihen,
        plaetzeJeReihe,
      };
    }
    if (!bereichId || pos === undefined || !modellId || !deckelId) return undefined;
    return {
      rolle,
      anlageId: anlage.id,
      bereichId,
      position: pos,
      betriebsart: art,
      festeDosis: art === 'konstantpegel' && festeDosis,
      luftpumpe,
      gefaessmodellId: modellId,
      // auf Hundertstel wie die Spalte numeric(5,2) (Prüfer Runde 1, Befund 5)
      betriebsvolumenL: Math.round(zahl(volumenText) * 100) / 100,
      deckeltypId: deckelId,
      intervalle: iv,
    };
  }

  const fehlerZu = (feld: string) => fehler.find((f) => f.feld === feld)?.grund;
  // B17 (Prüfer Runde 1, Befund 1): Vorschlag und Prüfung rechnen aus dem Bündel; bis es den eben gespeicherten Ort
  // enthält, würde der Assistent dieselbe Kennung noch einmal vorschlagen. Deshalb bis dahin warten.
  // #170: gewartet wird auf alle neuen Zeilen des Vorgangs (gleiche Client-UUIDs), nicht nur auf die Kennung; ein
  // schon bestehender Platz (Gefäss früher entfernt) stünde sonst zu früh im Bündel
  const nachgeladen =
    !gespeichert ||
    gespeichert.warten.every((w) =>
      zeilen<{ client_id?: string | null }>(teile, w.tabelle).some((z) => z.client_id === w.felder.client_id),
    );
  const weiterMoeglich = !nachgeladen
    ? false
    : schritt === 1
      ? rolle !== 'gefaess' || (bereichId !== undefined && pos !== undefined)
      : schritt === 2
        ? modellId !== undefined
        : schritt === 3
          ? deckelId !== undefined
          : false;

  function weiter() {
    setFehler([]);
    setVorlageOffen(false);
    setVorlageMeldung(undefined);
    setGespeichert(undefined);
    // Anzuchtbox und Messstelle direkt zur Zusammenfassung
    setSchritt(rolle === 'gefaess' ? schritt + 1 : 4);
  }

  /**
   * Nächsten Ort beginnen (B17): Rolle, Bereich und Luftpumpe bleiben (die Gefässe einer Ebene teilen meist die
   * Pumpe, Konzept 5.2); Position schlägt die App neu vor, Box, Deckel und Intervalle sind leer.
   */
  function neuBeginnen(code: string, schritte: Vorgang) {
    // nur Tabellen im Bündel; Ereignisse, Etiketten und Netztöpfe reichen dafür nicht aus
    const warten = schritte.filter(
      (x): x is Neu => x.art === 'neu' && ['platz', 'gefaess', 'anzuchtort'].includes(x.tabelle),
    );
    setGespeichert({ code, warten });
    setSchritt(1);
    setPosition(undefined);
    setBetriebsart(undefined);
    setFesteDosis(false);
    setModellId(undefined);
    setVolumen(undefined);
    setDeckelId(undefined);
    setIntervalle(undefined);
    setVorgang(undefined);
    setErgebnis(undefined);
    setFehler([]);
  }

  async function speichern(nach: Nach = nachRef.current) {
    nachRef.current = nach;
    const e = eingabe();
    if (!e || !anlage || !nachgeladen) return;
    const f = erfassenPruefen(teile, e);
    setFehler(f);
    if (f.length > 0) return;
    const schluessel = JSON.stringify(e);
    const aktuell =
      vorgang && vorgang.schluessel === schluessel
        ? vorgang
        : { schluessel, schritte: erfassenVorgang(teile, e, neueClientId, jetzt()) };
    setVorgang(aktuell);
    setSendet(true);
    const antwort = await schreiben(aktuell.schritte, { jetzt: jetzt(), zeitzone: ZEITZONE });
    setSendet(false);
    setErgebnis(antwort);
    if (antwort.status !== 'gespeichert' || !vorschlag?.code) return;
    if (nach === 'naechstes') {
      neuBeginnen(vorschlag.code, aktuell.schritte);
      return;
    }
    oeffnen(
      // «Speichern und Etikett drucken» öffnet die Etiketten mit diesem Code (Plan 21 A6, Plan 22); W die
      // Messmaske für das Leitungswasser (B16, Einrichtung Punkt 4)
      nach === 'drucken'
        ? { name: 'etiketten', kuerzel: anlage.kuerzel, codes: [vorschlag.code] }
        : rolle === 'messstelle'
          ? { name: 'messen', code: vorschlag.code }
          : { name: 'gefaess', code: vorschlag.code },
    );
  }

  const schreibfehler = ergebnis?.status === 'nicht_gespeichert' ? ergebnis.fehler : undefined;
  const topfListe = vorschlag?.toepfe ?? [];

  return (
    <main className="hv-seite">
      <header className="hv-seite-kopf">
        <h1 className="hv-seite-titel">Gefäss erfassen</h1>
        <a
          className="hv-btn hv-btn-ghost hv-btn-compact"
          href={hashZu({ name: 'anlage', ...(anlage ? { kuerzel: anlage.kuerzel } : {}) })}
        >
          <Symbol name="anlage" />
          Zur Anlage
        </a>
      </header>
      <p className="hv-anlage-info">Schritt {schritt} von 4</p>
      {gespeichert && schritt === 1 ? (
        <Notice
          tone={nachgeladen ? 'ok' : 'info'}
          title={
            nachgeladen
              ? `${gespeichert.code} gespeichert`
              : `${gespeichert.code} gespeichert, Stand wird geladen`
          }
          kompakt
        />
      ) : null}
      {!anlage ? (
        <Notice tone="warn" title="Zuerst eine Anlage anlegen" />
      ) : schritt === 1 && !nachgeladen ? null : schritt === 1 ? (
        // #172: bis zum Nachladen keine Wahlfelder; der alte Vorschlag sähe wie eine gültige Auswahl aus
        <div className="hv-formular">
          <p>
            Anlage {anlage.kuerzel} · {anlage.name}
          </p>
          <Wahl
            titel="Rolle"
            name="rolle"
            werte={ROLLEN}
            wert={rolle}
            setzen={(w) => {
              setRolle(w);
              setFehler([]);
            }}
          />
          {rolle === 'gefaess' ? (
            <>
              <Wahl
                titel="Bereich"
                name="bereich"
                werte={bereiche.map((b) => ({ wert: b.id, text: b.name }))}
                wert={bereichId}
                setzen={(w) => {
                  setBereichId(w);
                  setPosition(undefined);
                  setBetriebsart(undefined);
                  setIntervalle(undefined);
                }}
              />
              {bereich ? (
                <Wahl
                  titel="Position"
                  name="position"
                  werte={positionen(bereich.nummer).map((p) => ({ wert: p, text: String(p) }))}
                  wert={pos}
                  setzen={setPosition}
                />
              ) : null}
              <Wahl
                titel="Betriebsart"
                name="betriebsart"
                werte={BETRIEBSARTEN}
                wert={art}
                setzen={(w) => {
                  setBetriebsart(w);
                  setIntervalle(undefined);
                }}
              />
              {art === 'konstantpegel' ? (
                <label className="hv-anlage-wahlfeld">
                  <input
                    type="checkbox"
                    checked={festeDosis}
                    onChange={(e) => setFesteDosis(e.target.checked)}
                  />
                  Feste Dosis (Station)
                </label>
              ) : null}
              <Wahl
                titel="Luftpumpe"
                name="luftpumpe"
                werte={[{ wert: null, text: 'keine' }, ...PUMPEN.map((p) => ({ wert: p, text: p }))]}
                wert={luftpumpe}
                setzen={setLuftpumpe}
              />
              {vorschlag?.kennung ? <p>Kennung {vorschlag.kennung}</p> : null}
            </>
          ) : vorschlag?.kennung ? (
            <>
              <p>Kennung {vorschlag.kennung}</p>
              {rolle === 'anzuchtort' ? (
                <>
                  {/* Plan 319 A12: das Produkt bleibt bei höchstens 100 Würfeln */}
                  <Stepper
                    label="Reihen"
                    wert={reihen}
                    min={1}
                    max={Math.min(20, Math.floor(100 / plaetzeJeReihe))}
                    onWert={setReihen}
                    hinweis="von links nach rechts"
                  />
                  <Stepper
                    label="Plätze je Reihe"
                    wert={plaetzeJeReihe}
                    min={1}
                    max={Math.min(20, Math.floor(100 / reihen))}
                    onWert={setPlaetze}
                    hinweis="von vorne nach hinten"
                  />
                  <p aria-live="polite">{`${String(reihen * plaetzeJeReihe)} Würfel`}</p>
                </>
              ) : null}
            </>
          ) : (
            <Notice tone="warn" title={vorschlag?.hinweise[0] ?? 'Keine freie Kennung'} />
          )}
        </div>
      ) : schritt === 2 ? (
        <div className="hv-formular">
          {modelle.length === 0 ? (
            <Notice title="Noch keine Box-Vorlage: hier erfassen, sie gilt danach für alle Gefässe" />
          ) : (
            <Wahl
              titel="Box"
              name="box"
              werte={modelle.map((m) => ({
                wert: m.id,
                text: `${m.name} · ${Number(m.betriebsvolumen_l)} l`,
              }))}
              wert={modellId}
              setzen={(w) => {
                setModellId(w);
                setVolumen(undefined);
                // Entscheid 0021: die Deckel hängen von der Box ab
                setDeckelId(undefined);
              }}
            />
          )}
          {/* #185: bei offenem Box-Formular gilt dessen Betriebsvolumen, nicht zwei Felder untereinander */}
          {modelle.length > 0 && !vorlageOffen ? (
            <TextField
              label="Betriebsvolumen"
              unit="l"
              inputMode="decimal"
              value={volumenText}
              error={fehlerZu('betriebsvolumen')}
              onChange={(e) => setVolumen(e.target.value)}
            />
          ) : null}
          {vorlageMeldung ? <Notice kompakt tone="ok" title={vorlageMeldung} /> : null}
          {modelle.length === 0 || vorlageOffen ? (
            <BoxFormular
              bestand={vorlagenAusTeilen(teile).modelle}
              fertig={boxFertig}
              abbrechen={() => setVorlageOffen(false)}
            />
          ) : (
            <Button symbol="plus" variant="secondary" onClick={() => setVorlageOffen(true)}>
              Neue Box erfassen
            </Button>
          )}
        </div>
      ) : schritt === 3 ? (
        <div className="hv-formular">
          {deckel.length === 0 ? (
            <Notice title="Noch kein Deckel: hier erfassen, er gilt danach für alle Gefässe" />
          ) : (
            <DeckelWahl deckel={deckel} box={box} kennung={kennung} wert={deckelId} setzen={setDeckelId} />
          )}
          {gewaehlterDeckel ? (
            <>
              <p>Töpfe {gewaehlterDeckel.topfdurchmesser_mm / 10} cm, Loch 1 vorne links</p>
              <Deckel
                reihen={[...gewaehlterDeckel.loecher_je_reihe]}
                loecher={toepfe('x', gewaehlterDeckel, false).map((t) => ({
                  nr: t.lochNr,
                  zustand: 'frei' as const,
                }))}
              />
            </>
          ) : null}
          {vorlageMeldung ? <Notice kompakt tone="ok" title={vorlageMeldung} /> : null}
          {deckel.length === 0 || vorlageOffen ? (
            <DeckelFormular
              bestand={vorlagenAusTeilen(teile).deckel}
              fertig={deckelFertig}
              abbrechen={() => setVorlageOffen(false)}
            />
          ) : (
            <Button symbol="plus" variant="secondary" onClick={() => setVorlageOffen(true)}>
              Neuen Deckel erfassen
            </Button>
          )}
        </div>
      ) : (
        <div className="hv-formular">
          <dl className="hv-angaben">
            <dt>Kennung</dt>
            <dd>{vorschlag?.kennung ?? '–'}</dd>
            <dt>Etikett-Code</dt>
            <dd>{vorschlag?.code ?? '–'}</dd>
            {rolle === 'anzuchtort' ? (
              <>
                <dt>Typ</dt>
                <dd>{vorschlag?.typ === 'box_dunkel' ? 'Dunkelkeimer, schwarz' : 'Lichtkeimer, weiss'}</dd>
                <dt>Position</dt>
                <dd>{vorschlag?.position === 'hinten' ? 'hinten' : 'vorne'}</dd>
                <dt>Würfel</dt>
                <dd>{`${String(reihen)} Reihen × ${String(plaetzeJeReihe)} Plätze = ${String(reihen * plaetzeJeReihe)}`}</dd>
              </>
            ) : null}
            {rolle === 'gefaess' ? (
              <>
                <dt>Box</dt>
                <dd>{modelle.find((m) => m.id === modellId)?.name ?? '–'}</dd>
                <dt>Deckel</dt>
                <dd>
                  {gewaehlterDeckel
                    ? `${gewaehlterDeckel.name} (${deckelBeschreibung(gewaehlterDeckel)})`
                    : '–'}
                </dd>
                <dt>Volumen</dt>
                <dd>{(Math.round(zahl(volumenText) * 100) / 100).toString()} l</dd>
                <dt>Töpfe</dt>
                <dd>
                  {topfListe.length === 0
                    ? 'keine eigenen'
                    : `${topfListe[0]?.kennung} bis ${topfListe[topfListe.length - 1]?.kennung}`}
                </dd>
              </>
            ) : null}
          </dl>
          {rolle === 'gefaess' ? (
            <div className="hv-anlage-zweispaltig">
              <TextField
                label="Messen alle"
                unit="Tage"
                inputMode="numeric"
                value={intervallText(iv.messenD)}
                onChange={(e) => setIntervalle({ ...iv, messenD: intervallZahl(e.target.value) ?? 0 })}
              />
              <TextField
                label="Nachfüllen alle"
                unit="Tage"
                inputMode="numeric"
                value={intervallText(iv.nachfuellenD)}
                onChange={(e) => setIntervalle({ ...iv, nachfuellenD: intervallZahl(e.target.value) })}
              />
              <TextField
                label="Wechseln alle"
                unit="Tage"
                inputMode="numeric"
                value={intervallText(iv.wechselnD)}
                onChange={(e) => setIntervalle({ ...iv, wechselnD: intervallZahl(e.target.value) })}
              />
            </div>
          ) : null}
          {vorschlag?.hinweise.map((h) => (
            <Notice key={h} title={h} />
          ))}
          {fehler.map((f) => (
            <Notice key={f.feld + f.grund} tone="danger" title={f.grund} />
          ))}
          <Button symbol="haken" block disabled={sendet} onClick={() => void speichern('maske')}>
            Speichern
          </Button>
          <Button
            symbol="haken"
            block
            variant="secondary"
            disabled={sendet}
            onClick={() => void speichern('drucken')}
          >
            Speichern und Etikett drucken
          </Button>
          {rolle !== 'messstelle' ? (
            <Button
              symbol="haken"
              block
              variant="secondary"
              disabled={sendet}
              onClick={() => void speichern('naechstes')}
            >
              Speichern und nächstes erfassen
            </Button>
          ) : null}
        </div>
      )}
      {anlage && schritt < 4 ? (
        <div className="hv-messen-speichern">
          {schritt > 1 ? (
            <Button
              symbol="zurueck"
              variant="secondary"
              onClick={() => {
                setVorlageOffen(false);
                setVorlageMeldung(undefined);
                setSchritt(rolle === 'gefaess' ? schritt - 1 : 1);
              }}
            >
              Zurück
            </Button>
          ) : null}
          <Button
            symbol="weiter"
            className="hv-messen-speichern-knopf"
            disabled={!weiterMoeglich}
            onClick={weiter}
          >
            Weiter
          </Button>
        </div>
      ) : null}
      {schreibfehler ? (
        <Notice
          tone="danger"
          action={
            schreibfehler.wiederholbar ? (
              <Button
                symbol="erneut"
                variant="secondary"
                size="compact"
                disabled={sendet}
                onClick={() => void speichern()}
              >
                Erneut senden
              </Button>
            ) : undefined
          }
        >
          {schreibfehler.text}
        </Notice>
      ) : null}
    </main>
  );
}
