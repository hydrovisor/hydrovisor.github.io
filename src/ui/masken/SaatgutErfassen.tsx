// Ablauf «Neues Saatgut» im Saatgut-Manager (Issue #380, Plan 380, Entscheid 0055; vorher «Tüte erfassen», Plan 211):
// Kamera sofort, nach der Rückseite liest die KI von selbst, «Stimmt das?» zeigt die Werte, «Speichern» schliesst ab.
// Kennt die App die Art nicht, steht der Vorschlag der KI als «neue Art» da und gilt erst mit «Speichern». Fotos gehen
// in tuetenfoto (Plan 207), nach dem Speichern einer neuen Sorte startet die Recherche von selbst (E8). Alle weiteren
// Angaben (Merkmale, Kaufdatum, Saatempfehlung) bleiben in der Maske «Neue Sorte».
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { rechercheStarten, tueteLesen } from '../../daten/ki.ts';
import { neueClientId } from '../../daten/schreiben.ts';
import type { RechercheErgebnis } from '../../domain/ki/recherche.ts';
import type { Artzuordnung } from '../../domain/ki/schema.ts';
import {
  erfassungBauen,
  formularNachKi,
  formularPruefen,
  leeresFormular,
  neueArtId,
  vorhandeneSorte,
  type ArtZeile,
  type KiLauf,
  type SorteZeile,
  type SortenFormular,
} from '../../domain/sorten/erfassung.ts';
import { mitGemuese } from '../../domain/sorten/titel.ts';
import type { TuetenfotoSeite } from '../../domain/sorten/tuetenfoto.ts';
import { artZuordnen, kulturtypHerleiten, nameOhneAutor } from '../../domain/sorten/zuordnung.ts';
import type { SymbolName } from '../../domain/symbole.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { APP_VERSION } from '../../konstanten.ts';
import { Button } from '../bausteine/Button.tsx';
import { Kamera } from '../bausteine/Kamera.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Symbol } from '../bausteine/Symbol.tsx';
import { useBuendel } from '../buendel.tsx';
import { RechercheHinweis } from '../RechercheHinweis.tsx';
import { hashZu } from '../router.ts';
import { erfassungSenden, tuetenfotoHochladen, type Speicherstand } from '../saatgutSpeichern.ts';
import {
  SaatgutWertBlatt,
  SaatgutWerte,
  type Aenderung,
  type Feldfehler,
  type GruppeZeile,
  type WertId,
} from '../SaatgutWerte.tsx';

type Ansicht = 'kamera' | 'liest' | 'pruefen' | 'unlesbar' | 'kein_netz' | 'nicht_moeglich' | 'fertig';
type Fotos = Partial<Record<TuetenfotoSeite, Foto>>;

interface Foto {
  datei: File;
  url: string;
}
interface Hochgeladen {
  datei: File;
  pfad: string;
}
type Hochladung =
  | { pfade: { seite: TuetenfotoSeite; pfad: string }[] }
  | { fehler: 'lesbar'; defekt: TuetenfotoSeite[] }
  | { fehler: 'hochladen' };

const SEITEN = ['vorne', 'hinten'] as const;
const SEITENNAME: Record<TuetenfotoSeite, string> = { vorne: 'Vorderseite', hinten: 'Rückseite' };

/** Uhr der Oberfläche (G2: Date.now() nur hier) */
const jetzt = () => new Date(Date.now());

function neueIds() {
  return { sorteId: neueClientId(), saatgutId: neueClientId() };
}

const ohneSeiten = (fotos: Fotos, weg: readonly TuetenfotoSeite[]): Fotos =>
  Object.fromEntries(Object.entries(fotos).filter(([s]) => !weg.includes(s as TuetenfotoSeite)));

/** Welches Blatt gehört zu welchem Fehler aus formularPruefen */
function blattZuFehler(feld: string): WertId | undefined {
  if (feld === 'name') return 'sorte';
  if (feld === 'art' || feld === 'kulturtyp' || feld.startsWith('neueArt.')) return 'gemuese';
  return undefined;
}

export function SaatgutErfassen({ onSchliessen }: { onSchliessen: () => void }) {
  const { buendel } = useBuendel();
  const alleArten = (buendel?.teile['art'] ?? []) as ArtZeile[];
  const arten = alleArten.filter((a) => a.gueltig_bis === null);
  const sorten = (buendel?.teile['sorte'] ?? []) as SorteZeile[];
  const gruppen = (buendel?.teile['kulturgruppe'] ?? []) as GruppeZeile[];

  const [ids, setIds] = useState(neueIds);
  const [ansicht, setAnsicht] = useState<Ansicht>('kamera');
  const [seite, setSeite] = useState<TuetenfotoSeite>('vorne');
  const [fotos, setFotos] = useState<Fotos>({});
  const [hochgeladen, setHochgeladen] = useState<Partial<Record<TuetenfotoSeite, Hochgeladen>>>({});
  const [defekt, setDefekt] = useState<TuetenfotoSeite[]>([]);
  const [ki, setKi] = useState<KiLauf>();
  const [zuordnung, setZuordnung] = useState<Artzuordnung | null>(null);
  const [kiHinweis, setKiHinweis] = useState<string>();
  const [f, setF] = useState<SortenFormular>(leeresFormular);
  /** Tim hat die Art selbst gewählt; sonst gilt der Vorschlag, auch wenn das Bündel später lädt */
  const [artVonHand, setArtVonHand] = useState(false);
  /** «Ist eine andere Sorte» getippt */
  const [andereSorte, setAndereSorte] = useState(false);
  const [blatt, setBlatt] = useState<WertId>();
  const [fehler, setFehler] = useState<Feldfehler[]>([]);
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState<string>();
  const [stand, setStand] = useState<Speicherstand>();
  const [ergebnis, setErgebnis] = useState<{ titel: string; neu: boolean }>();
  const [recherche, setRecherche] = useState<RechercheErgebnis | 'laeuft'>();
  /** aktuelle sorte_id; ein spätes Ergebnis einer früheren Tüte überschreibt nichts */
  const aktiveSorte = useRef(ids.sorteId);
  /** alle Objekt-URLs dieser Maske; frei beim Verlassen, vorher braucht sie die Anzeige */
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const alle = urls.current;
    return () => {
      for (const u of alle) URL.revokeObjectURL(u);
      alle.clear();
    };
  }, []);

  // beim Rendern abgeleitet (Plan 211, Plan 380): Art, Kulturtyp und vorhandene Sorte
  const vorschlag = artZuordnen(alleArten, gruppen, ki?.felder.art, zuordnung);
  const gewaehlteNeue = artVonHand ? f.neueArt : vorschlag.art === 'neu' ? vorschlag.neueArt : undefined;
  // nach einem Teilerfolg kann das Bündel die eben angelegte Art schon kennen: dann gilt sie als bekannt
  const angelegteArt = stand?.wissen.find((w, i) => w.aktion === 'art_neu' && i < stand.wissenErledigt)
    ?.daten['art_id'];
  const schonAngelegt =
    gewaehlteNeue &&
    angelegteArt === neueArtId(gewaehlteNeue.nameWiss) &&
    arten.some((a) => a.art_id === angelegteArt);
  const neueArt = schonAngelegt ? undefined : gewaehlteNeue;
  const artId = schonAngelegt
    ? angelegteArt
    : artVonHand
      ? f.artId
      : vorschlag.art === 'bekannt'
        ? vorschlag.artId
        : undefined;
  const kulturtypZu = (wahl: {
    artId?: string | undefined;
    neueArt?: { kulturgruppeId: string } | undefined;
  }) => kulturtypHerleiten(sorten, alleArten, gruppen, wahl);
  const kulturtyp = f.kulturtyp ?? kulturtypZu({ artId, neueArt });
  const formular: SortenFormular = { ...f, artId, neueArt, kulturtyp };
  const name = (f.tuete.name ?? '').trim();
  const gemuese = neueArt?.nameDe ?? arten.find((a) => a.art_id === artId)?.name_de;
  // die eigene, eben angelegte Sorte ist keine «vorhandene», sonst verdrängt sie nach einem Teilerfolg das Fortsetzen
  const andere = sorten.filter((s) => s.sorte_id !== ids.sorteId);
  const vorhandenId = artId && name ? vorhandeneSorte(andere, name, artId) : undefined;
  const vorhanden = andere.find((s) => s.sorte_id === vorhandenId && s.gueltig_bis === null);
  /** die Sorte steht schon in der Datenbank: ein zweiter Aufruf ändert sie nicht mehr, also gelten ihre Angaben */
  const sorteSteht =
    stand !== undefined && stand.wissen.some((w, i) => w.aktion === 'sorte_neu' && i < stand.wissenErledigt);
  const schonDa = ansicht === 'pruefen' && !!vorhanden && !andereSorte && !sorteSteht;

  const oben = () => {
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  };
  const zeigen = (a: Ansicht) => {
    setAnsicht(a);
    oben();
  };

  function zuruecksetzen() {
    const neu = neueIds();
    aktiveSorte.current = neu.sorteId;
    for (const s of SEITEN) if (fotos[s]) URL.revokeObjectURL(fotos[s].url);
    setIds(neu);
    setSeite('vorne');
    setFotos({});
    setHochgeladen({});
    setDefekt([]);
    setKi(undefined);
    setZuordnung(null);
    setKiHinweis(undefined);
    setF(leeresFormular());
    setArtVonHand(false);
    setAndereSorte(false);
    setBlatt(undefined);
    setFehler([]);
    setMeldung(undefined);
    setStand(undefined);
    setErgebnis(undefined);
    setRecherche(undefined);
    zeigen('kamera');
  }

  /** lädt jedes noch nicht hochgeladene Foto in den Ordner der neuen sorte_id (Plan 37 A16) */
  async function hochladen(quelle: Fotos): Promise<Hochladung> {
    const pfade: { seite: TuetenfotoSeite; pfad: string }[] = [];
    const neu = { ...hochgeladen };
    const kaputt: TuetenfotoSeite[] = [];
    let netz = false;
    for (const s of SEITEN) {
      const foto = quelle[s];
      if (!foto) continue;
      const schon = neu[s];
      if (schon && schon.datei === foto.datei) {
        pfade.push({ seite: s, pfad: schon.pfad });
        continue;
      }
      const r = await tuetenfotoHochladen(ids.sorteId, foto.datei);
      if ('pfad' in r) {
        neu[s] = { datei: foto.datei, pfad: r.pfad };
        pfade.push({ seite: s, pfad: r.pfad });
      } else if (r.fehler === 'lesbar') kaputt.push(s);
      else {
        netz = true;
        break;
      }
    }
    setHochgeladen(neu);
    if (netz) return { fehler: 'hochladen' };
    return kaputt.length > 0 ? { fehler: 'lesbar', defekt: kaputt } : { pfade };
  }

  /** quelle als Argument, weil setFotos erst nach dem Rendern gilt */
  async function lesen(quelle: Fotos) {
    const tuete = ids.sorteId;
    zeigen('liest');
    setDefekt([]);
    setKiHinweis(undefined);
    const hoch = await hochladen(quelle);
    if (aktiveSorte.current !== tuete) return;
    if ('fehler' in hoch) {
      if (hoch.fehler === 'lesbar') setDefekt(hoch.defekt);
      zeigen(hoch.fehler === 'lesbar' ? 'unlesbar' : 'kein_netz');
      return;
    }
    const fotopfade = hoch.pfade.map((x) => x.pfad);
    const r = await tueteLesen({ fotopfade });
    if (aktiveSorte.current !== tuete) return;
    if (r.ergebnis !== 'ok') {
      setKiHinweis(r.hinweis);
      zeigen('nicht_moeglich');
      return;
    }
    if (!r.felder.name && !r.felder.art) {
      zeigen('unlesbar');
      return;
    }
    setF(formularNachKi(leeresFormular(), r).formular);
    setKi({ ...r, fotopfade });
    setZuordnung(r.zuordnung ?? null);
    setArtVonHand(false);
    setAndereSorte(false);
    zeigen('pruefen');
  }

  function fotoAufgenommen(datei: File) {
    const alt = fotos[seite];
    if (alt) URL.revokeObjectURL(alt.url);
    const url = URL.createObjectURL(datei);
    urls.current.add(url);
    const quelle: Fotos = { ...fotos, [seite]: { datei, url } };
    setFotos(quelle);
    if (seite === 'vorne') setSeite('hinten');
    else void lesen(quelle);
  }

  /** Fotos bleiben; nur defekte Bilder fallen weg, sonst liesse sich nie speichern */
  function vonHand() {
    setFotos((alt) => ohneSeiten(alt, defekt));
    setDefekt([]);
    setKi(undefined);
    setZuordnung(null);
    zeigen('pruefen');
  }

  function neuFotografieren() {
    for (const s of SEITEN) if (fotos[s]) URL.revokeObjectURL(fotos[s].url);
    setFotos({});
    setDefekt([]);
    setSeite('vorne');
    zeigen('kamera');
  }

  /** eine schon gesendete Packung gehört zur vorhandenen Sorte; die neue Sorte bekommt eine eigene */
  function andereSorteWaehlen() {
    setIds((alt) => ({ ...alt, saatgutId: neueClientId() }));
    setStand(undefined);
    setMeldung(undefined);
    setAndereSorte(true);
  }

  function uebernehmen(a: Aenderung) {
    setBlatt(undefined);
    setFehler([]);
    setMeldung(undefined);
    if (a.wert === 'gemuese') {
      const nameDe = a.neueArt?.nameDe ?? arten.find((x) => x.art_id === a.artId)?.name_de;
      const gleich = a.neueArt
        ? JSON.stringify(a.neueArt) === JSON.stringify(neueArt)
        : a.artId === artId && !neueArt;
      if (!gleich) setArtVonHand(true);
      setF((alt) => ({
        ...alt,
        ...(gleich
          ? {}
          : {
              artId: a.artId,
              neueArt: a.neueArt,
              // der Endwert im Feldprotokoll nennt Tims Wahl (Plan 380 A4)
              tuete: { ...alt.tuete, art: nameDe ?? '' },
              // ein früher gewählter Kulturtyp gehört zur alten Art
              kulturtyp: undefined,
            }),
        ...(a.kulturtyp ? { kulturtyp: a.kulturtyp } : {}),
      }));
      return;
    }
    const teil =
      a.wert === 'sorte'
        ? { name: a.name }
        : a.wert === 'keimart'
          ? { keimart: a.keimart }
          : a.wert === 'aussaat'
            ? { aussaatfenster: a.spanne }
            : { [a.wert]: a.spanne };
    setF((alt) => ({ ...alt, tuete: { ...alt.tuete, ...teil } }));
  }

  async function speichern(modus: 'neu' | 'packung') {
    if (sendet) return;
    const ziel = modus === 'packung' ? vorhanden : undefined;
    if (modus === 'packung' && !ziel) return;
    if (modus === 'neu' && !sorteSteht) {
      const alle: Feldfehler[] = formularPruefen(formular, alleArten, gruppen);
      if (vorhanden)
        alle.unshift({
          feld: 'name',
          text: `${mitGemuese(gemuese, vorhanden.name)} hast du schon. Gib einen anderen Namen ein`,
        });
      const erster = alle.map((x) => blattZuFehler(x.feld)).find((x) => x !== undefined);
      setFehler(alle);
      if (erster) {
        setBlatt(erster);
        return;
      }
    }
    setSendet(true);
    setMeldung(undefined);
    // nach dem ersten Senden bleibt der Stand: dieselbe Packung mit denselben client_id, auch wenn das Bündel die neue
    // Art oder Sorte inzwischen kennt (Plan 380, Gegenprüfung 1)
    let aktuell = stand;
    const fest = sorteSteht || (modus === 'packung' && stand?.wissen.length === 0);
    if (!fest) {
      const hoch = await hochladen(fotos);
      if ('fehler' in hoch) {
        setSendet(false);
        if (hoch.fehler === 'lesbar') {
          setFotos((alt) => ohneSeiten(alt, hoch.defekt));
          setMeldung('Ein Foto ist nicht lesbar und fehlt jetzt. Speichere ohne dieses Foto.');
        } else setMeldung('Nicht gespeichert: Prüf die Verbindung und speichere erneut.');
        return;
      }
      const sorteId = ziel?.sorte_id ?? ids.sorteId;
      const schluessel = JSON.stringify({ modus, sorteId, formular, ki: ki?.dauerMs, hoch });
      if (stand?.schluessel !== schluessel) {
        const e = erfassungBauen(
          formular,
          { sorteId, saatgutId: ids.saatgutId, clientIds: neueClientId, fotos: hoch.pfade },
          ki,
          { jetzt: jetzt(), zeitzone: ZEITZONE, appVersion: APP_VERSION },
        );
        aktuell = {
          schluessel,
          wissen: modus === 'packung' ? [] : e.wissen,
          vorgang: e.vorgang,
          wissenErledigt: 0,
        };
      }
    }
    if (!aktuell) return setSendet(false);
    const r = await erfassungSenden(aktuell);
    setStand(r.stand);
    setSendet(false);
    if (r.status === 'nicht_gespeichert') {
      setMeldung(r.meldung);
      return;
    }
    setErgebnis({
      titel: ziel ? 'Packung hinzugefügt' : `${mitGemuese(gemuese, name)} gespeichert`,
      neu: !ziel,
    });
    zeigen('fertig');
    if (!ziel) {
      const sorteId = ids.sorteId;
      setRecherche('laeuft');
      const r2 = await rechercheStarten(sorteId);
      if (aktiveSorte.current === sorteId) setRecherche(r2);
    }
  }

  const bilder = (
    <div className="hv-tuetenpaar">
      {SEITEN.map((s) => {
        const foto = fotos[s];
        return foto ? <img key={s} src={foto.url} alt={SEITENNAME[s]} /> : null;
      })}
    </div>
  );
  const hatFotos = !!fotos.vorne || !!fotos.hinten;
  const schliessen = (
    <button
      type="button"
      className="hv-bodenblatt-schliessen"
      aria-label="Schliessen"
      disabled={sendet}
      onClick={onSchliessen}
    >
      <Symbol name="plus" className="hv-symbol-kreuz" />
    </button>
  );
  const vonHandTaste = (
    <Button variant="secondary" block onClick={vonHand}>
      <Symbol name="stift" />
      Von Hand ausfüllen
    </Button>
  );
  const meldungen = (
    <>
      {sendet ? <p role="status">Wird gespeichert</p> : null}
      {meldung ? <Notice tone="danger">{meldung}</Notice> : null}
    </>
  );

  if (ansicht === 'kamera')
    return (
      <Kamera
        titel="Neues Saatgut"
        schritt={SEITENNAME[seite]}
        seiten={[
          {
            name: 'Vorderseite',
            aktuell: seite === 'vorne',
            fertig: !!fotos.vorne,
            onClick: () => setSeite('vorne'),
          },
          {
            name: 'Rückseite',
            aktuell: seite === 'hinten',
            fertig: !!fotos.hinten,
            onClick: fotos.vorne ? () => setSeite('hinten') : undefined,
          },
        ]}
        fussAktion={
          seite === 'vorne'
            ? { text: 'Von Hand', symbol: 'stift', onClick: vonHand }
            : { text: 'Ohne Rückseite', symbol: 'haken', onClick: () => void lesen(fotos) }
        }
        onFoto={fotoAufgenommen}
        onSchliessen={onSchliessen}
      />
    );

  if (ansicht === 'liest')
    return (
      <Seite titel="Tüte wird gelesen" kopf={schliessen}>
        {bilder}
        <p className="hv-visually-hidden" role="status">
          Die KI liest die Angaben der Tüte.
        </p>
        <div className="hv-laufbalken" aria-hidden="true" />
        <div className="hv-wertliste" aria-hidden="true">
          {(['etikett', 'blaetter', 'licht', 'temperatur', 'dauer', 'kalender'] as const).map((s) => (
            <div key={s} className="hv-wertzeile">
              <Symbol name={s} />
              <span className="hv-wertzeile-platz" />
            </div>
          ))}
        </div>
      </Seite>
    );

  if (ansicht === 'unlesbar')
    return (
      <Seite
        titel="Tüte nicht lesbar"
        kopf={schliessen}
        symbol="unlesbar"
        fuss={
          <>
            <Button block onClick={neuFotografieren}>
              <Symbol name="kamera" />
              Neu fotografieren
            </Button>
            {vonHandTaste}
          </>
        }
      >
        {bilder}
      </Seite>
    );

  if (ansicht === 'kein_netz' || ansicht === 'nicht_moeglich')
    return (
      <Seite
        titel={ansicht === 'kein_netz' ? 'Kein Netz' : 'Lesen gerade nicht möglich'}
        kopf={schliessen}
        symbol={ansicht === 'kein_netz' ? 'kein_netz' : 'unlesbar'}
        fuss={
          <>
            <Button symbol="erneut" block onClick={() => void lesen(fotos)}>
              Erneut lesen
            </Button>
            {vonHandTaste}
          </>
        }
      >
        {bilder}
        <p className="hv-mitte">Deine Fotos bleiben hier.</p>
        {kiHinweis ? <p className="hv-mitte">{kiHinweis}</p> : null}
      </Seite>
    );

  if (ansicht === 'fertig' && ergebnis)
    return (
      <Seite
        titel={ergebnis.titel}
        symbol="haken"
        ton="ok"
        fuss={
          <>
            <a className="hv-btn hv-btn-primary hv-btn-block" href={hashZu({ name: 'saeen' })}>
              <Symbol name="saeen" />
              Jetzt säen
            </a>
            <Button variant="secondary" block onClick={zuruecksetzen}>
              <Symbol name="kamera" />
              Nächste Tüte
            </Button>
            <Button symbol="saatgut" variant="ghost" block onClick={onSchliessen}>
              Zum Saatgut
            </Button>
          </>
        }
      >
        {bilder}
        {ergebnis.neu ? <RechercheHinweis recherche={recherche} /> : null}
      </Seite>
    );

  if (schonDa)
    return (
      <Seite
        titel={`${mitGemuese(gemuese, vorhanden.name)} hast du schon`}
        mitte
        kopf={schliessen}
        fuss={
          <>
            {meldungen}
            <Button block disabled={sendet} onClick={() => void speichern('packung')}>
              <Symbol name="plus" />
              Packung hinzufügen
            </Button>
            <Button variant="secondary" block disabled={sendet} onClick={andereSorteWaehlen}>
              <Symbol name="stift" />
              Ist eine andere Sorte
            </Button>
          </>
        }
      >
        {bilder}
      </Seite>
    );

  return (
    <Seite
      titel={ki ? 'Stimmt das?' : 'Angaben zur Tüte'}
      kopf={schliessen}
      fuss={
        <>
          {meldungen}
          <Button block disabled={sendet} onClick={() => void speichern('neu')}>
            <Symbol name="haken" />
            Speichern
          </Button>
        </>
      }
    >
      {hatFotos ? bilder : null}
      <SaatgutWerte
        formular={formular}
        arten={arten}
        gruppen={gruppen}
        nameVergeben={!!vorhanden && !sorteSteht}
        vonHand={!ki}
        gesperrt={sendet || sorteSteht}
        onWaehlen={(w) => {
          setFehler([]);
          setBlatt(w);
        }}
      />
      {!ki && !hatFotos ? (
        <a className="hv-btn hv-btn-ghost hv-btn-block" href={hashZu({ name: 'sorte-neu' })}>
          <Symbol name="plus" />
          Alle Angaben erfassen
        </a>
      ) : null}
      {blatt ? (
        <SaatgutWertBlatt
          key={blatt}
          wert={blatt}
          formular={formular}
          arten={arten}
          gruppen={gruppen}
          vorschlag={
            zuordnung
              ? {
                  nameDe: zuordnung.name_de,
                  nameWiss: nameOhneAutor(zuordnung.name_wiss),
                  kulturgruppeId: zuordnung.kulturgruppe,
                }
              : undefined
          }
          kulturtypZu={kulturtypZu}
          fehler={fehler}
          onUebernehmen={uebernehmen}
          onSchliessen={() => setBlatt(undefined)}
        />
      ) : null}
    </Seite>
  );
}

function Seite({
  titel,
  kopf,
  symbol,
  mitte = !!symbol,
  ton = 'warn',
  fuss,
  children,
}: {
  titel: string;
  kopf?: ReactNode;
  /** grosses Zeichen über dem Titel; der Titel sagt dasselbe als Text */
  symbol?: SymbolName;
  /** Inhalt in der Mitte der Fläche mit grossen Fotos */
  mitte?: boolean;
  ton?: 'ok' | 'warn';
  fuss?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="hv-seite hv-erfassen">
      <header className="hv-seite-kopf">
        <h1 className="hv-seite-titel">{titel}</h1>
        {kopf}
      </header>
      <div className={mitte ? 'hv-erfassen-inhalt hv-erfassen-mitte' : 'hv-erfassen-inhalt'}>
        {symbol ? (
          <span className={`hv-zeichen hv-zeichen-${ton}`} aria-hidden="true">
            <Symbol name={symbol} />
          </span>
        ) : null}
        {children}
      </div>
      {fuss ? <footer className="hv-erfassen-fuss">{fuss}</footer> : null}
    </main>
  );
}
