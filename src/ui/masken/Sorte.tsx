// Sortenansicht (UC4; Konzept 11.3 «Tim sieht jeden ergänzten Wert mit Herkunft», R1.3, R12.3; Plan 37). Seit Plan 353
// (Entscheid 0045): erst das Wissen, dann die Verwaltung. Reihenfolge Kopf, Steckbrief, Phasen, Saatmenge, Quellen
// (zu), Vorrat, Tütenfotos (zu, ohne Foto offen). Am Wert steht die Evidenzklasse; die Quelle zeigt ein Tipp auf die
// Phasenzeile oder die Kennzahl im Blatt «<Phase> · Herkunft» und die Liste «Quellen». «Recherche starten», solange
// die Sorte unvollständig ist. Karte «Vorrat» mit Packungen, «Kein Saatgut mehr» und «Wieder vorrätig» (Plan 215 A11).
import { useState } from 'react';
import { rechercheStarten } from '../../daten/ki.ts';
import { neueClientId } from '../../daten/schreiben.ts';
import { wissenSchreiben } from '../../daten/wissen.ts';
import type { RechercheErgebnis } from '../../domain/ki/recherche.ts';
import { mitGemuese } from '../../domain/sorten/titel.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { PHASE_NAME, type Phase } from '../../domain/phasen/profil.ts';
import {
  herkunftJePhase,
  KLASSEN_LEGENDE,
  phasentabelle,
  quellenliste,
  steckbrief,
} from '../../domain/sorten/ansicht.ts';
import { sortenDetail, type SortenDetail } from '../../domain/sorten/liste.ts';
import {
  aktuelleTuetenfotos,
  tuetenfotoVorgang,
  type TuetenfotoSeite,
  type TuetenfotoZeile,
} from '../../domain/sorten/tuetenfoto.ts';
import {
  vorratAus,
  vorratVerlauf,
  vorratVorgang,
  type PackungZeit,
  type VorratEreignisZeile,
  type VorratTyp,
  type VorratVerlaufEintrag,
} from '../../domain/sorten/vorrat.ts';
import { kalendertag, ZEITZONE } from '../../domain/zeit.ts';
import { APP_VERSION } from '../../konstanten.ts';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { Blatt } from '../bausteine/Blatt.tsx';
import { Button } from '../bausteine/Button.tsx';
import { Card } from '../bausteine/Card.tsx';
import { Kennzahl } from '../bausteine/Kennzahl.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Kamera } from '../bausteine/Kamera.tsx';
import { Phasenmarke, Phasentabelle, Phasenwechsel } from '../bausteine/Phasentabelle.tsx';
import { PhotoField } from '../bausteine/PhotoField.tsx';
import { Quellenzeile } from '../bausteine/Quellenzeile.tsx';
import { KameraSymbol, PfeilSymbol } from '../bausteine/Sortenzeile.tsx';
import { Symbol } from '../bausteine/Symbol.tsx';
import { StatusBadge } from '../bausteine/StatusBadge.tsx';
import { useBuendel } from '../buendel.tsx';
import { RechercheHinweis } from '../RechercheHinweis.tsx';
import { hashZu } from '../router.ts';
import { fotoVorgangSenden, tuetenfotoHochladen, vorratSenden } from '../saatgutSpeichern.ts';
import { useSpeichersperre } from '../speichersperre.ts';
import { useTuetenbild } from '../tuetenbildLink.ts';
import { TuetenfotoAnzeige } from '../TuetenfotoAnzeige.tsx';
import '../sorten.css';

/** «2027-01-10» → «10.1.2027» (Anzeige) */
const datum = (iso: string | null) => {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}` : (iso ?? '');
};

const KULTURFORM_NAME: Record<string, string> = {
  keimling: 'Keimling',
  babyleaf: 'Babyleaf',
  schnitt: 'Schnitt',
  kopf: 'Kopf',
  dauerkultur_blatt: 'Dauerkultur Blatt',
  dauerkultur_frucht: 'Dauerkultur Frucht',
};

const SEITE_LABEL: Record<TuetenfotoSeite, string> = { vorne: 'Vorderseite', hinten: 'Rückseite' };

/** Uhr der Oberfläche (G2: Date.now() nur hier) */
const jetzt = () => new Date(Date.now());

/** offener Vorgang für «Speichern wiederholen» und die client_id, die das Bündel danach zeigen muss */
interface Offen {
  vorgang: Vorgang;
  seite: TuetenfotoSeite;
  clientId: string;
}

/**
 * Aufklappkarte «Tütenfotos» am Schreibtisch (Plan 207; Plan 353: zu, ohne Foto offen; die Anzeige steht im Kopf der
 * Sortenansicht): Kamera und je Seite «Tütenfoto ergänzen» oder «Foto
 * ersetzen». Wahl → verkleinern → hochladen → neue Zeile, dann Storno der alten über schreiben() (#219); scheitert das
 * Schreiben, sendet «Speichern wiederholen» denselben Vorgang (A12). Die Fotofelder bleiben gesperrt, bis das Bündel die
 * neue Zeile zeigt, höchstens bis zur Frist von useSpeichersperre (A11, #219).
 */
function TuetenfotoKarte({ sorteId, titel }: { sorteId: string; titel: string }) {
  const { buendel } = useBuendel();
  const zeilen = (buendel?.teile['tuetenfoto'] ?? []) as TuetenfotoZeile[];
  const aktuell = aktuelleTuetenfotos(zeilen, sorteId);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<string>();
  const [offen, setOffen] = useState<Offen>();
  const seiten = (aktuell.vorne ? 1 : 0) + (aktuell.hinten ? 1 : 0);
  // Ohne Foto steht der Abschnitt offen (SV-AK9), mit Foto ist er zu. Solange Tim nichts gewählt hat, folgt das dem
  // Bündel (die Fotos einer eben erfassten Sorte treffen erst nach dem Öffnen ein); sobald er aufklappt, einklappt
  // oder ein Foto aufnimmt, gilt seine Wahl, damit der Abschnitt beim Ergänzen der Rückseite nicht zufällt.
  const [wahl, setWahl] = useState<boolean>();
  const auf = wahl ?? seiten === 0;
  const setAuf = (offenNeu: boolean) => setWahl(offenNeu);
  const { wartet, erwarten } = useSpeichersperre<{ seite: TuetenfotoSeite; clientId: string }>(
    (e) => aktuell[e.seite]?.clientId === e.clientId,
  );
  const gesperrt = laeuft || wartet;

  /** Kamera in der App (Plan kamera): offen mit dem schon aufgenommenen Foto der Vorderseite */
  const [kamera, setKamera] = useState<{ vorne?: { datei: File; url: string } }>();

  async function senden(o: Offen): Promise<boolean> {
    const r = await fotoVorgangSenden(o.vorgang);
    if (r === 'gespeichert') {
      setOffen(undefined);
      erwarten({ seite: o.seite, clientId: o.clientId });
      return true;
    }
    // «abweichend»: dasselbe Senden ergäbe wieder «abweichend», kein Wiederholen anbieten
    setOffen(r.wiederholbar ? o : undefined);
    setMeldung(r.meldung);
    return false;
  }

  async function waehlen(seite: TuetenfotoSeite, datei: File): Promise<boolean> {
    setWahl(true);
    setLaeuft(true);
    setMeldung(undefined);
    setOffen(undefined);
    try {
      const hoch = await tuetenfotoHochladen(sorteId, datei);
      if ('fehler' in hoch) {
        setMeldung(
          hoch.fehler === 'lesbar'
            ? 'Foto nicht gespeichert: Das Foto ist nicht lesbar. Wähle ein anderes Foto.'
            : 'Foto nicht gespeichert. Prüf die Verbindung und wähle es erneut.',
        );
        return false;
      }
      const clientId = neueClientId();
      return await senden({
        seite,
        clientId,
        vorgang: tuetenfotoVorgang({
          sorteId,
          seite,
          pfad: hoch.pfad,
          clientId,
          ersetzt: aktuell[seite]?.clientId,
        }),
      });
    } finally {
      setLaeuft(false);
    }
  }

  async function wiederholen() {
    if (!offen) return;
    setLaeuft(true);
    setMeldung(undefined);
    await senden(offen);
    setLaeuft(false);
  }

  /** Kamera geschlossen: Vorderseite, dann Rückseite speichern; scheitert die Vorderseite, bleibt ihre Meldung stehen */
  async function reiheSpeichern(vorne: File, hinten?: File) {
    kameraSchliessen();
    if ((await waehlen('vorne', vorne)) && hinten) await waehlen('hinten', hinten);
  }

  /** Kamera zu, Vorschau der Vorderseite freigeben */
  function kameraSchliessen() {
    if (kamera?.vorne) URL.revokeObjectURL(kamera.vorne.url);
    setKamera(undefined);
  }

  function kameraFoto(datei: File) {
    if (!kamera?.vorne) setKamera({ vorne: { datei, url: URL.createObjectURL(datei) } });
    else void reiheSpeichern(kamera.vorne.datei, datei);
  }

  const vorneAufgenommen = kamera?.vorne;
  const stand = seiten === 0 ? 'noch kein Foto' : seiten === 1 ? '1 Seite' : '2 Seiten';
  return (
    <section className="hv-card hv-card-aufklapp" data-offen={auf}>
      <h3 className="hv-card-title">
        <Aufklappzeile titel={`Tütenfotos · ${stand}`} offen={auf} onWechsel={setAuf} />
      </h3>
      {auf ? (
        <>
          <Button symbol="kamera" block disabled={gesperrt} onClick={() => setKamera({})}>
            Vorder- und Rückseite aufnehmen
          </Button>
          {(['vorne', 'hinten'] as const).map((seite) => (
            <PhotoField
              key={seite}
              label={SEITE_LABEL[seite]}
              knopf={aktuell[seite] ? 'Foto ersetzen' : 'Tütenfoto ergänzen'}
              deaktiviert={gesperrt}
              onWahl={(datei) => void waehlen(seite, datei)}
            />
          ))}
        </>
      ) : null}
      {kamera ? (
        <Kamera
          titel={titel}
          schritt={vorneAufgenommen ? 'Rückseite' : 'Vorderseite'}
          hinweis={
            vorneAufgenommen
              ? 'Dreh die Tüte um und nimm die Rückseite auf.'
              : 'Halte die Vorderseite der Tüte formatfüllend in den Rahmen.'
          }
          vorschau={vorneAufgenommen?.url}
          vorschauText={vorneAufgenommen ? 'Vorderseite aufgenommen' : undefined}
          aktionen={
            vorneAufgenommen
              ? [
                  {
                    text: 'Ohne Rückseite speichern',
                    symbol: 'haken',
                    onClick: () => void reiheSpeichern(vorneAufgenommen.datei),
                  },
                ]
              : undefined
          }
          onFoto={kameraFoto}
          onSchliessen={kameraSchliessen}
        />
      ) : null}
      {gesperrt ? <p role="status">Foto wird gespeichert</p> : null}
      {meldung ? <Notice tone="danger">{meldung}</Notice> : null}
      {offen && !laeuft ? (
        <Button symbol="erneut" variant="secondary" onClick={() => void wiederholen()}>
          Speichern wiederholen
        </Button>
      ) : null}
    </section>
  );
}

/**
 * Tütenbild im Kopf (Plan 353): Vorderseite, sonst Rückseite, über einen signierten Link; die Taste darüber öffnet die
 * grosse Ansicht mit der Wahl der Seite. Ohne Foto der Platzhalter «Noch kein Tütenfoto».
 */
function KopfBild({ sorteId }: { sorteId: string }) {
  const { buendel } = useBuendel();
  const aktuell = aktuelleTuetenfotos((buendel?.teile['tuetenfoto'] ?? []) as TuetenfotoZeile[], sorteId);
  const seite: TuetenfotoSeite | undefined = aktuell.vorne ? 'vorne' : aktuell.hinten ? 'hinten' : undefined;
  const { bild, fehler } = useTuetenbild(seite ? aktuell[seite]?.pfad : undefined);
  const [gross, setGross] = useState(false);
  if (!seite || !bild) {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const name = !seite
      ? 'Noch kein Tütenfoto'
      : offline
        ? 'Foto nur mit Verbindung'
        : 'Tütenfoto wird geladen';
    return (
      <div className="hv-sorte-bild hv-sorte-bild-leer" role="img" aria-label={name}>
        <KameraSymbol />
      </div>
    );
  }
  return (
    <>
      {/* hinter dem offenen Blatt ist das Bild ohnehin nicht bedienbar (modales dialog) */}
      <div className="hv-sorte-bild" aria-hidden={gross ? true : undefined}>
        <img src={bild} alt={`Tütenfoto ${SEITE_LABEL[seite]}`} onError={fehler} />
        <span className="hv-sorte-bild-zeichen" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinejoin="round" />
          </svg>
        </span>
        <button
          type="button"
          className="hv-sorte-bild-taste"
          aria-label="Tütenfoto vergrössern"
          onClick={() => setGross(true)}
        />
      </div>
      {gross ? (
        <Blatt titel="Tütenfoto" onSchliessen={() => setGross(false)}>
          <TuetenfotoAnzeige sorteId={sorteId} ansicht="gross" start={seite} />
        </Blatt>
      ) : null}
    </>
  );
}

/** Kalendertag in Zürich als «TT.MM.JJJJ» (G2) */
function tagAnzeige(zeitpunkt: string): string {
  const [j, m, t] = kalendertag(new Date(zeitpunkt), ZEITZONE).split('-');
  return `${t ?? ''}.${m ?? ''}.${j ?? ''}`;
}

const VORRAT_TEXT: Record<VorratVerlaufEintrag['typ'], string> = {
  aufgebraucht: 'Kein Saatgut mehr',
  vorraetig: 'Wieder vorrätig',
  neue_packung: 'Neue Packung · wieder vorrätig',
};

/**
 * Card «Vorrat» (Plan 215; Plan 353: Status im Kopf, Packungen und «Packung erfassen» in derselben Karte): Status als
 * Wort, «Kein Saatgut mehr» bzw. «Wieder vorrätig» schreibt sofort ein Ereignis
 * über schreiben() (umkehrbar, ohne Rückfrage). Der Knopf bleibt gesperrt, bis das Bündel die neue Zeile zeigt, damit
 * kein doppeltes Ereignis entsteht; scheitert das Schreiben, sendet «Speichern wiederholen» denselben Vorgang (TO2).
 */
function VorratKarte({ sorteId, packungen }: { sorteId: string; packungen: SortenDetail['packungen'] }) {
  const { buendel } = useBuendel();
  const teile = buendel?.teile ?? {};
  const ereignisse = (teile['vorrat_ereignis'] ?? []) as VorratEreignisZeile[];
  const nun = jetzt();
  const stand = vorratAus(teile, sorteId, nun);
  const verlauf = vorratVerlauf(ereignisse, sorteId, nun, (teile['saatgut'] ?? []) as PackungZeit[]);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<string>();
  const [offen, setOffen] = useState<Vorgang>();
  const { wartet, erwarten } = useSpeichersperre<string>((clientId) =>
    ereignisse.some((e) => e.client_id === clientId),
  );
  const gesperrt = laeuft || wartet;

  async function senden(vorgang: Vorgang, clientId: string) {
    setLaeuft(true);
    setMeldung(undefined);
    try {
      const r = await vorratSenden(vorgang);
      if (r === 'gespeichert') {
        setOffen(undefined);
        erwarten(clientId);
        return;
      }
      setOffen(r.wiederholbar ? vorgang : undefined);
      setMeldung(r.meldung);
    } finally {
      setLaeuft(false);
    }
  }

  function erfassen(typ: VorratTyp) {
    const clientId = neueClientId();
    void senden(vorratVorgang({ sorteId, typ, clientId, jetzt: jetzt() }), clientId);
  }

  function wiederholen() {
    const schritt = offen?.[0];
    if (!offen || schritt?.art !== 'neu') return;
    void senden(offen, schritt.felder.client_id);
  }

  const packungText = (p: SortenDetail['packungen'][number]) =>
    `${p.kaufdatum ? `gekauft ${datum(p.kaufdatum)}` : 'Kaufdatum offen'}${
      p.keimfaehigkeit !== null ? ` · Keimfähigkeit ${String(Math.round(p.keimfaehigkeit * 100))} %` : ''
    }`;
  return (
    <Card
      title="Vorrat"
      kopf={
        <StatusBadge tone={stand.vorraetig ? 'info' : 'neutral'}>
          {stand.vorraetig ? 'Vorrätig' : 'Aufgebraucht'}
        </StatusBadge>
      }
    >
      {!stand.vorraetig ? (
        <p>Säen zeigt diese Sorte nicht. Eine neue Packung macht sie wieder vorrätig.</p>
      ) : null}
      {packungen.length === 0 ? <p>Noch keine Packung.</p> : null}
      {packungen.length > 1 ? <p>{`${String(packungen.length)} Packungen`}</p> : null}
      {packungen.length > 0 ? (
        <ul className="hv-packungen" aria-label="Packungen">
          {packungen.map((p) => (
            <li key={p.id}>{packungen.length === 1 ? `1 Packung · ${packungText(p)}` : packungText(p)}</li>
          ))}
        </ul>
      ) : null}
      <div className="hv-sorte-knoepfe">
        <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'sorte-neu' })}>
          <Symbol name="plus" />
          Packung erfassen
        </a>
        <Button
          symbol={stand.vorraetig ? 'beenden' : 'rueckgaengig'}
          variant="secondary"
          disabled={gesperrt}
          onClick={() => erfassen(stand.vorraetig ? 'aufgebraucht' : 'vorraetig')}
        >
          {stand.vorraetig ? 'Kein Saatgut mehr' : 'Wieder vorrätig'}
        </Button>
      </div>
      {gesperrt ? <p role="status">Wird gespeichert</p> : null}
      {meldung ? <Notice tone="danger">{meldung}</Notice> : null}
      {offen && !laeuft ? (
        <Button symbol="erneut" variant="secondary" onClick={wiederholen}>
          Speichern wiederholen
        </Button>
      ) : null}
      {verlauf.length > 0 ? (
        <ul className="hv-sorte-werte" aria-label="Verlauf">
          {verlauf.map((v, i) => (
            <li key={`${v.giltAb}-${String(i)}`}>{`${tagAnzeige(v.giltAb)} · ${VORRAT_TEXT[v.typ]}`}</li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

/** Aufklappkarte «Quellen · n» (zu): jede Quelle einmal, beste Klasse zuerst, mit ihrer Verwendung (SV-AK8) */
function QuellenKarte({ sorteId }: { sorteId: string }) {
  const { buendel } = useBuendel();
  const [auf, setAuf] = useState(false);
  const quellen = quellenliste(buendel?.teile ?? {}, sorteId);
  return (
    <section className="hv-card hv-card-aufklapp" data-offen={auf}>
      <h3 className="hv-card-title">
        <Aufklappzeile titel={`Quellen · ${String(quellen.length)}`} offen={auf} onWechsel={setAuf} />
      </h3>
      {auf ? (
        <div className="hv-quellenliste">
          {quellen.length === 0 ? <p>Noch keine Quelle hinterlegt.</p> : null}
          {quellen.map((q) => (
            <Quellenzeile key={q.quelleId} meta={q.verwendung} titel={q.titel} link={q.link} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

/** Blatt «<Phase> · Herkunft» (SV-AK7): je Quelle ein Eintrag mit Werten, Klasse, Ebene und Verlässlichkeit */
function HerkunftBlatt({
  sorteId,
  phase,
  buchstabe,
  onSchliessen,
}: {
  sorteId: string;
  phase: Phase;
  buchstabe: string;
  onSchliessen: () => void;
}) {
  const { buendel } = useBuendel();
  const eintraege = herkunftJePhase(buendel?.teile ?? {}, sorteId, phase);
  return (
    <Blatt
      titel={`${PHASE_NAME[phase]} · Herkunft`}
      marke={<Phasenmarke phase={phase} buchstabe={buchstabe} />}
      fuss={`Klassen: ${KLASSEN_LEGENDE}`}
      onSchliessen={onSchliessen}
    >
      {eintraege.length === 0 ? <p>Für diese Phase sind keine Werte hinterlegt.</p> : null}
      {eintraege.map((e) => (
        <Quellenzeile
          key={`${e.zeile}|${e.quelle?.titel ?? ''}|${e.werte.join('|')}`}
          werte={e.werte.join(' · ')}
          meta={e.zeile}
          titel={e.quelle?.titel ?? 'Keine Quelle hinterlegt'}
          link={e.quelle?.link}
        />
      ))}
    </Blatt>
  );
}

export function Sorte({ sorte }: { sorte: string }) {
  const { buendel } = useBuendel();
  const [recherche, setRecherche] = useState<RechercheErgebnis | 'laeuft'>();
  const [meldung, setMeldung] = useState<string>();
  const [herkunft, setHerkunft] = useState<Phase>();
  const teile = buendel?.teile ?? {};
  const d = buendel ? sortenDetail(teile, sorte) : undefined;

  async function bestaetigen(id: string) {
    setMeldung(undefined);
    const r = await wissenSchreiben([
      { aktion: 'saatempfehlung_bestaetigen', daten: { saatempfehlung_id: id, app_version: APP_VERSION } },
    ]);
    if (r.status === 'nicht_gespeichert') setMeldung(r.fehler.text);
  }

  const zurueck = (
    <a className="hv-sorte-zurueck" href={hashZu({ name: 'sorten' })}>
      <PfeilSymbol richtung="links" />
      Saatgut
    </a>
  );
  if (!d)
    return (
      <main className="hv-seite hv-sorte-seite">
        {zurueck}
        <h1 className="hv-seite-titel">Sorte</h1>
        <p>{buendel ? 'Diese Sorte ist nicht bekannt.' : 'Sorte wird geladen.'}</p>
      </main>
    );

  const tabelle = phasentabelle(teile, sorte);
  const kennzahlen = steckbrief(teile, sorte, d.saat);
  const vorraetig = vorratAus(teile, sorte, jetzt()).vorraetig;
  const keimung = tabelle.zeilen.some((z) => z.phase === 'keimung');
  const herkunftZeile = tabelle.zeilen.find((z) => z.phase === herkunft);
  return (
    <main className="hv-seite hv-sorte-seite">
      {zurueck}
      <header className="hv-sorte-kopf">
        <KopfBild sorteId={sorte} />
        <div className="hv-sorte-kopf-text">
          <span className="hv-saatgut-gemuese">{d.zeile.artName}</span>
          <h1 className="hv-seite-titel">{d.zeile.name}</h1>
          <div className="hv-sorte-badges">
            <StatusBadge tone={vorraetig ? 'info' : 'neutral'}>
              {vorraetig ? 'Vorrätig' : 'Aufgebraucht'}
            </StatusBadge>
            <StatusBadge tone={d.zeile.vollstaendig ? 'info' : 'neutral'}>
              {d.zeile.vollstaendig ? 'vollständig' : 'unvollständig'}
            </StatusBadge>
            {d.zeile.pruefauftraege > 0 ? (
              <span className="hv-sorte-herkunft">
                {d.zeile.pruefauftraege} {d.zeile.pruefauftraege === 1 ? 'Prüfauftrag' : 'Prüfaufträge'}
              </span>
            ) : null}
          </div>
        </div>
      </header>
      {!d.zeile.vollstaendig ? (
        <Button
          symbol="suchen"
          variant="secondary"
          disabled={recherche === 'laeuft'}
          onClick={() => {
            setRecherche('laeuft');
            void rechercheStarten(sorte).then(setRecherche);
          }}
        >
          Recherche starten
        </Button>
      ) : null}
      <RechercheHinweis recherche={recherche} />
      {meldung ? <Notice tone="danger">{meldung}</Notice> : null}

      <section className="hv-kennzahlen" aria-label="Steckbrief">
        {kennzahlen.map((k) => (
          <Kennzahl
            key={k.id}
            begriff={k.begriff}
            wert={k.wert}
            einheit={k.einheit}
            erklaerung={k.erklaerung}
            offen={k.offen}
            aktion="Herkunft anzeigen"
            onClick={k.id !== 'saatmenge' && keimung && !k.offen ? () => setHerkunft('keimung') : undefined}
          />
        ))}
      </section>

      <Card title="Phasen">
        {tabelle.zeilen.length === 0 ? (
          <p>Noch keine Phase hinterlegt.</p>
        ) : (
          <Phasentabelle zeilen={tabelle.zeilen} onZeile={setHerkunft} />
        )}
        {tabelle.wechsel.length > 0 ? (
          <>
            <h4 className="hv-sorte-zwischentitel">Wechsel zur nächsten Phase</h4>
            {tabelle.wechsel.map((w) => (
              <Phasenwechsel key={w.kuerzel} kuerzel={w.kuerzel} text={w.text} />
            ))}
          </>
        ) : null}
      </Card>
      {herkunft && herkunftZeile ? (
        <HerkunftBlatt
          key={herkunft}
          sorteId={sorte}
          phase={herkunft}
          buchstabe={herkunftZeile.buchstabe}
          onSchliessen={() => setHerkunft(undefined)}
        />
      ) : null}

      <Card title="Saatmenge">
        {d.saat.length === 0 ? <p>Noch keine Saatempfehlung.</p> : null}
        {d.saat.length > 0 ? (
          <ul className="hv-saatmenge">
            {d.saat.map((s) => (
              <li key={s.id}>
                <span className="hv-saatmenge-text">
                  <span className="hv-saatmenge-form">{KULTURFORM_NAME[s.kulturform] ?? s.kulturform}</span>
                  <span className="hv-sorte-herkunft">
                    Klasse {s.klasse}
                    {s.bestaetigtAm ? ` · bestätigt am ${datum(s.bestaetigtAm)}` : ' · noch nicht bestätigt'}
                  </span>
                  {s.bestaetigtAm ? null : (
                    <Button symbol="haken" variant="secondary" onClick={() => void bestaetigen(s.id)}>
                      Saatempfehlung bestätigen
                    </Button>
                  )}
                </span>
                <span className="hv-saatmenge-zahl">
                  <strong>{s.samen}</strong> Samen
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <QuellenKarte sorteId={sorte} />
      <VorratKarte sorteId={sorte} packungen={d.packungen} />
      <TuetenfotoKarte sorteId={sorte} titel={mitGemuese(d.zeile.artName, d.zeile.name)} />
      {/* Plan 388 (Entscheid 0058): Säen mit vorgewählter Sorte; aufgebrauchte Sorten zeigt Säen nicht (Plan 215). Unten
          haftend, damit der Steckbrief und die Phasen oben bleiben (SV-AK5) */}
      {vorraetig ? (
        <div className="hv-saeen-fuss hv-sorte-fuss">
          <a className="hv-btn hv-btn-primary" href={hashZu({ name: 'saeen', sorte })}>
            <Symbol name="saeen" />
            Säen
          </a>
        </div>
      ) : null}
    </main>
  );
}
