// Säen #/saeen?box=…&ziel=…&von=gefaess (UC5, Konzept 6.1, 05 3.6; Plan 23, Plan 323, Entscheid 0042): zwei Schritte
// am Regal (Anlage mit Direktsaat je Loch: Schritt 2 «Ins Loch» ohne Box, Plan 327) – (1) «Was säst du?» Sorten mit Kulturform und Keimart, (2) «In die Box» mit Box nach Keimart,
// Würfelraster (Würfel wählbar, Plan 388, Entscheid 0058), Mengen, Stationsvorschau und aufklappbar «Ziel jetzt reservieren» (Zieltöpfe im Malmodus), sonst
// «Ziel später». Ein Tipp auf «Säen speichern» schreibt den ganzen Vorgang über schreiben(); «Rückgängig machen»
// storniert ihn. Regal-Dichte, keine Systemtastatur. Der Scan einer Anzuchtbox (Box ohne von) zählt als Einstieg
// «scan» (A3).
import { Fragment, useMemo, useRef, useState } from 'react';
import { neueClientId, schreiben } from '../../daten/schreiben.ts';
import { anlagenAus, anzuchtortAm, plaetzeAus, type Teile } from '../../domain/anlage/teile.ts';
import { mitGemuese } from '../../domain/sorten/titel.ts';
import { boxBelegung } from '../../domain/anzucht/kapazitaet.ts';
import { wuerfelRaster, wuerfelText } from '../../domain/anzucht/wuerfel.ts';
import { naechsteWahl, saatRasterWahl } from '../../domain/anzucht/wuerfelwahl.ts';
import type { Vorgang } from '../../domain/datenpfad/erfassung.ts';
import { ortAufloesen } from '../../domain/ort.ts';
import {
  duplizierbareSaetze,
  satzDuplizieren,
  type SatzKopieWahl,
} from '../../domain/pflanzung/duplizieren.ts';
import {
  boxenAus,
  boxPasst,
  gueltigeLoecher,
  gueltigeWahl,
  KULTURFORM_NAME,
  saatEingabePruefen,
  saatErgebnis,
  saatRueckgaengig,
  saatVorgang,
  saatWuerfelZeilen,
  saatVorschlag,
  sortenAuswahl,
  sortenFuerBox,
  umsetzFensterSorte,
  zielgefaesse,
  zieltoepfe,
  type SaatEingabe,
  type SatzVorschlag,
  type Zieltopf,
} from '../../domain/pflanzung/saeen.ts';
import { mitFreiemLochZuerst, zielliste, zielVorwahl } from '../../domain/pflanzung/zielliste.ts';
import { sortenPassung, type SortePassung } from '../../domain/passung/kontext.ts';
import {
  GRUND_KURZ,
  haeufigsterGrund,
  passungText,
  type Einstufung,
  type GrundCode,
  type Passung,
} from '../../domain/passung/passung.ts';
import type { Kulturform } from '../../domain/phasen/profil.ts';
import { lochbild } from '../../domain/vorlagen/lochbild.ts';
import { kalendertag, tagKurz, tagPlus, tageZwischen, ZEITZONE } from '../../domain/zeit.ts';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { Button } from '../bausteine/Button.tsx';
import { Choice } from '../bausteine/Choice.tsx';
import { Deckel, type Loch } from '../bausteine/Deckel.tsx';
import { Notice } from '../bausteine/Notice.tsx';
import { Stepper } from '../bausteine/Stepper.tsx';
import { Symbol } from '../bausteine/Symbol.tsx';
import { Wuerfelraster } from '../bausteine/Wuerfelraster.tsx';
import { Anlagenauswahl, useAnlagenwahl } from '../anlagenwahl.tsx';
import { useBuendel } from '../buendel.tsx';
import { jetzt } from '../bundeldaten.ts';
import { useEingabeOffen, useLeisteAus } from '../leisteKontext.tsx';
import { hashZu } from '../router.ts';
import { NachSpeichern, RueckgaengigTaste } from '../NachSpeichern.tsx';

import { SaeenSortenwahl, type SortenAnsicht } from './SaeenSortenwahl.tsx';

const KEIMART: Record<string, string> = {
  licht: 'Lichtkeimer',
  dunkel: 'Dunkelkeimer',
  indifferent: 'Keimart beliebig',
};
const BOXTYP: Record<string, string> = { box_licht: 'Lichtkeimer', box_dunkel: 'Dunkelkeimer' };
const SPERRE_MS = 400;
const ZUSTAND_A13 = { frei: 'frei', gewaehlt: 'gewählt' } as const;

interface Menge {
  samen?: number | undefined;
  schwaemme?: number | undefined;
  pflanzen?: number | undefined;
  /** Plan 278: Versatz des Umsetztags in Tagen ab dem Vorschlag (Vorgabe 0) */
  umsetzen?: number | undefined;
}

const zahl2 = (x: number) => x.toFixed(2);
const spanne = (s: { min?: number; typ?: number; max?: number }, einheit: string) =>
  s.typ !== undefined
    ? `${s.min ?? s.typ} bis ${s.max ?? s.typ} ${einheit} (typisch ${s.typ})`
    : s.min !== undefined
      ? `ab ${s.min} ${einheit}`
      : undefined;

export function Saeen({
  box,
  ziel,
  sorte,
  von,
  wuerfel,
  loecher: adressLoecher,
}: {
  box?: string;
  ziel?: string;
  /** Plan 388: vorgewählte Sorte, Start in Schritt 2 */
  sorte?: string;
  von?: 'gefaess';
  /** Plan 388: in der Box gewählte Würfel, gehen an die erste gewählte Sorte */
  wuerfel?: number[];
  /** Plan 390: im Gefäss gewählte Löcher, werden Zieltöpfe der ersten gewählten Sorte */
  loecher?: number[];
}) {
  const { buendel, liest } = useBuendel();
  const teile = buendel?.teile;
  const [begonnen] = useState(() => jetzt());
  const [schritt, setSchritt] = useState<1 | 2>(1);
  // Leiste unten nur in Schritt 1; Schritt 2 ist Ablauf (Entscheid 0025, Plan 212 A2)
  useLeisteAus(schritt > 1);
  const [gewaehlt, setGewaehlt] = useState<string[]>([]);
  useEingabeOffen(gewaehlt.length > 0);
  const [kulturform, setKulturform] = useState<Record<string, string>>({});
  const [zielWahl, setZielWahl] = useState<string>();
  // UX6 (Plan 228 R1): Vorwahl als Zustand, nur beim Übergang von Schritt 1 nach 2 gesetzt
  const [vorwahl, setVorwahl] = useState<string>();
  // nach dem Schrittwechsel aus der Zielliste bestimmen: «Diese säen» setzt Sorte und Schritt im selben Tipp
  const [vorwahlOffen, setVorwahlOffen] = useState(false);
  const [aktiv, setAktiv] = useState(1);
  const [toepfe, setToepfe] = useState<Map<string, number>>(new Map());
  // Plan 323: «Ziel jetzt reservieren» aufgeklappt; ohne Wahl offen nur bei einem Gefäss aus der Adresse
  const [zielOffenWahl, setZielOffenWahl] = useState<boolean>();
  const [rueck, setRueck] = useState(0);
  const [mengen, setMengen] = useState<Record<string, Menge>>({});
  const [boxen, setBoxen] = useState<Record<string, string>>({});
  // Plan 388 (Entscheid 0058): feste Würfel je Sorte; ohne Eintrag gilt der Vorschlag nach R6.4
  const [wuerfelWahl, setWuerfelWahl] = useState<Record<string, number[]>>({});
  // je Box die Sorte, für die ein Tipp im Raster gilt; ohne Eintrag die erste in der Box
  const [rasterAktiv, setRasterAktiv] = useState<Record<string, string>>({});
  // Würfel aus der Adresse, bis sie beim Übergang in Schritt 2 einer Sorte gehören (Plan 388 A2)
  const [adressWahl, setAdressWahl] = useState(wuerfel);
  // die Sorte, die sie erhalten hat; nur ihre Würfel gehen beim Abwählen an die nächste Sorte
  const [adressSorte, setAdressSorte] = useState<string>();
  // Löcher aus der Adresse (Plan 390 A4): gelten, bis Tim im Deckel tippt oder das Ziel wechselt; offen heisst, der
  // nächste Übergang in Schritt 2 setzt sie als Töpfe
  const [lochWahl, setLochWahl] = useState(adressLoecher);
  const [lochWahlOffen, setLochWahlOffen] = useState(adressLoecher !== undefined);
  const [lochHinweise, setLochHinweise] = useState<string[]>([]);
  const [sorteOffen, setSorteOffen] = useState(sorte !== undefined);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string[]>([]);
  // Plan 36: Gruppe «Nicht empfohlen» in Schritt 1 aufgeklappt
  const [nichtOffen, setNichtOffen] = useState(false);
  // Plan 205: Ansicht in Schritt 1 (Kacheln je Gemüse, Sorten eines Gemüses, Detail der Sorte)
  const [ansicht, setAnsicht] = useState<SortenAnsicht>({ typ: 'gemuese' });
  // Teil des Vorgangs schon gespeichert: Eingabe fest, nur derselbe Vorgang erneut (Prüfer Runde 1, Befund 8)
  const [teilweise, setTeilweise] = useState(false);
  const [fertig, setFertig] = useState<{ vorgang: Vorgang; text: string; zurueck?: boolean }>();
  // Plan 25: «Satz duplizieren» – Original, Hinweise und Satzgrösse, solange seine Sorte gewählt ist (A14)
  const [kopie, setKopie] = useState<{
    satzId: string;
    sorteId: string;
    hinweise: string[];
    satzgroesse?: string;
  }>();
  // gleicher Vorgang bei Wiederholung derselben Eingabe (TO2)
  const letzter = useRef<{ schluessel: string; vorgang: Vorgang } | undefined>(undefined);

  const orte = (teile ?? {}) as Record<string, readonly unknown[]>;
  const boxOrt = box && teile ? ortAufloesen(box, orte) : undefined;
  const zielOrtRoh = ziel && teile ? ortAufloesen(ziel, orte) : undefined;
  // Plan 323 A13: ?ziel= mit einer Box wirkt wie ?box=
  const scanBox =
    boxOrt?.rolle === 'anzuchtort' ? boxOrt : zielOrtRoh?.rolle === 'anzuchtort' ? zielOrtRoh : undefined;
  const zielOrt = zielOrtRoh?.rolle === 'anzuchtort' ? undefined : zielOrtRoh;
  const scanTyp = scanBox ? anzuchtortAm(teile, scanBox.platzId)?.typ : undefined;
  const ortPlatzId = scanBox?.platzId ?? zielOrt?.platzId;
  // ohne useMemo: billig, und der React Compiler memoisiert selbst (Plan 323)
  // Plan 327 (Konzept 5.1): ein Ort aus der Adresse bestimmt die Anlage, sonst die Anlagenauswahl (Vorgabe Hauptanlage)
  const wahl = useAnlagenwahl(teile);
  const anlage =
    (ortPlatzId
      ? anlagenAus(teile).find((a) => plaetzeAus(teile, a.id).some((p) => p.id === ortPlatzId))
      : undefined) ??
    wahl.anlage ??
    anlagenAus(teile)[0];
  const anlageId = anlage?.id;
  // Direktsaat je Loch (Konzept 5.8, E46): ohne Box, Schritt 2 ist «Ins Loch», das Ziel ist immer offen
  const jeLochAnlage = anlage?.direktsaat_je_loch === true;
  const zielOffen = jeLochAnlage || (zielOffenWahl ?? zielOrt !== undefined);

  // Plan 215: nur vorrätige Sorten; aufgebrauchte holt «Wieder vorrätig» unter Saatgut zurück
  const sorten = useMemo(() => (teile ? sortenAuswahl(teile, jetzt()) : []), [teile]);
  const alleAufgebraucht =
    sorten.length === 0 &&
    ((teile?.['sorte'] ?? []) as { gueltig_bis?: string | null }[]).some((z) => !z.gueltig_bis);
  const ziele = useMemo(() => (teile && anlageId ? zielgefaesse(teile, anlageId) : []), [teile, anlageId]);
  // gewählt oder aus der Adresse; Schritt 1 rechnet die Passung nur damit, nicht mit der Vorwahl (Plan 228 R2)
  const zielBasis =
    zielWahl ??
    ziele.find((z) => z.platzId === zielOrt?.platzId)?.platzId ??
    // Plan 327: das einzige Gefäss einer Anlage mit Direktsaat je Loch ist vorgewählt
    (jeLochAnlage && ziele.length === 1 ? ziele[0]?.platzId : undefined);
  // Plan 323 (A11): Einklappen behält gewählte Töpfe; die Vorwahl gilt, sobald der Teil offen war
  const zielPlatzId = zielBasis ?? (schritt > 1 && (zielOffen || toepfe.size > 0) ? vorwahl : undefined);
  const zielG = ziele.find((z) => z.platzId === zielPlatzId);
  const heute = kalendertag(jetzt(), ZEITZONE);
  const saatdatum = tagPlus(heute, -rueck);
  /** Anzeigename mit Gemüse («Chili Prairie Fire», Entscheid 0061) */
  const titelVon = (id: string | undefined) => {
    const s = sorten.find((x) => x.sorteId === id);
    return s ? mitGemuese(s.artName, s.name) : undefined;
  };
  const kulturformVon = (id: string) => {
    const s = sorten.find((x) => x.sorteId === id);
    return (kulturform[id] ?? s?.wieLetztesMal ?? s?.vorgabe) as Kulturform;
  };
  // UX6 (Plan 228): Ziele mit Urteil der bestehenden Passung für die gewählten Sorten, geordnet
  const zielUrteile = useMemo(
    () =>
      teile && schritt === 2 && zielOffen
        ? zielliste(
            teile,
            ziele,
            gewaehlt.flatMap((id) => {
              const s = sorten.find((x) => x.sorteId === id);
              return s ? [{ ...s, kulturform: kulturformVon(id) }] : [];
            }),
            saatdatum,
            jetzt(),
            ZEITZONE,
          )
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- kulturformVon liest nur sorten und kulturform
    [teile, schritt, zielOffen, ziele, gewaehlt, sorten, kulturform, saatdatum],
  );
  if (vorwahlOffen && schritt === 2 && zielOffen && teile) {
    const neu = zielVorwahl(zielUrteile);
    setVorwahlOffen(false);
    // wechselt die Vorwahl (z. B. nach Rückdatieren und 2 → 1 → 2), gehören gewählte Töpfe zum alten Ziel (Prüfer Befund 1)
    if (!zielBasis && neu !== vorwahl) setToepfe(new Map());
    setVorwahl(neu);
  }
  // Plan 36 (R3.1, R3.2): Einstufung je Sorte im Zielgefäss am Umsetzdatum, gewählte Kulturform
  const passungen = useMemo(
    () =>
      teile && zielBasis
        ? sortenPassung(
            teile,
            sorten.map((s) => ({
              ...s,
              kulturform: (kulturform[s.sorteId] ?? s.wieLetztesMal ?? s.vorgabe) as Kulturform,
            })),
            zielBasis,
            saatdatum,
            jetzt(),
            ZEITZONE,
          )
        : undefined,
    [teile, sorten, kulturform, zielBasis, saatdatum],
  );
  // Plan 388: Sorte aus der Adresse einmal übernehmen, sobald das Bündel sie als vorrätig zeigt; sonst Schritt 1 (A10)
  if (sorteOffen && sorte && (gewaehlt.length > 0 || sorten.some((s) => s.sorteId === sorte))) {
    setSorteOffen(false);
    if (gewaehlt.length === 0) {
      setGewaehlt([sorte]);
      setVorwahlOffen(zielOffen);
      setSchritt(2);
    }
  }
  // Würfel aus der Box an die erste Sorte ohne eigene Wahl; die Box gilt auch bei anderer Keimart (Plan 388 A2, A4). Erst
  // nach dem Schrittwechsel: «Diese säen» setzt Sorte und Schritt im selben Tipp
  const ersteOhneWahl = gewaehlt.find((id) => !wuerfelWahl[id]);
  if (schritt === 2 && adressWahl && scanBox && ersteOhneWahl) {
    setWuerfelWahl({ ...wuerfelWahl, [ersteOhneWahl]: adressWahl });
    setBoxen({ ...boxen, [ersteOhneWahl]: scanBox.platzId });
    setAdressWahl(undefined);
    setAdressSorte(ersteOhneWahl);
  }
  if (
    schritt === 2 &&
    lochWahlOffen &&
    lochWahl &&
    teile &&
    gewaehlt.length > 0 &&
    zielG?.direktsaat &&
    zielG.platzId === zielOrt?.platzId
  ) {
    const l = gueltigeLoecher(teile, zielG.platzId, lochWahl, saatdatum);
    setLochWahlOffen(false);
    setToepfe(new Map(l.toepfe.map((id) => [id, 1])));
    setAktiv(1);
    setLochHinweise(l.hinweise);
  }
  /** die Wahl im Deckel oder ein anderes Ziel löst die Löcher aus der Adresse ab */
  function lochWahlLoesen() {
    setLochWahl(undefined);
    setLochHinweise([]);
  }
  /** Box des Satzes: gewechselt oder gewählt, sonst die des Einstiegs, wenn sie zur Keimart passt (Plan 323 A6) */
  const boxIdVon = (id: string) =>
    boxen[id] ??
    (scanBox && scanTyp && boxPasst(sorten.find((s) => s.sorteId === id)?.keimart, scanTyp)
      ? scanBox.platzId
      : undefined);
  // Während und nach einem Teilerfolg bleibt die Wahl, wie sie gesendet wurde: die eigenen Würfel sind dann belegt
  const wahlFest = sendet || teilweise;
  const wahlEingabe = gewaehlt.flatMap((id) => {
    const boxPlatzId = boxIdVon(id);
    const nummern = wuerfelWahl[id];
    return boxPlatzId && nummern ? [{ sorteId: id, boxPlatzId, wuerfel: nummern }] : [];
  });
  const wahlStand =
    teile && anlageId && !wahlFest
      ? gueltigeWahl(teile, anlageId, wahlEingabe)
      : { wahl: new Map(wahlEingabe.map((w) => [w.sorteId, w.wuerfel])), hinweise: [] };
  const kopieAktiv = kopie && gewaehlt.includes(kopie.sorteId) ? kopie : undefined;
  const einstieg: SaatEingabe['einstieg'] = kopieAktiv
    ? 'duplizieren'
    : von === 'gefaess'
      ? 'gefaess'
      : // Plan 323 A13: «scan» nur bei ?box=; ?ziel= mit einer Box (Keimung, Nachsaat) bleibt «heute» (Prüfer Befund 1)
        boxOrt?.rolle === 'anzuchtort'
        ? 'scan'
        : 'heute';

  /** Plan 278: gewählter Umsetztag aus dem Versatz, nur im Fenster und nur, wenn er vom Vorschlag abweicht */
  function umsetzWahl(sorteId: string, versatz: number | undefined): { umsetzenGeplantAm?: string } {
    const f = teile && versatz ? umsetzFensterSorte(teile, sorteId, saatdatum) : undefined;
    if (!f || !versatz) return {};
    return {
      umsetzenGeplantAm: tagPlus(f.vorschlag, Math.min(versatz, tageZwischen(f.vorschlag, f.letzter))),
    };
  }

  const eingabe: SaatEingabe | undefined = anlageId
    ? {
        anlageId,
        einstieg,
        begonnenAm: begonnen,
        saatdatum,
        // Plan 323 A12: ein Ziel ohne gewählte Töpfe gilt als «Ziel später»
        ...(zielPlatzId && (toepfe.size > 0 || jeLochAnlage) ? { zielPlatzId } : {}),
        saetze: gewaehlt.map((id, i) => {
          const s = sorten.find((x) => x.sorteId === id);
          const m = mengen[id] ?? {};
          const zieltopfIds = !zielPlatzId ? [] : [...toepfe].filter(([, n]) => n === i + 1).map(([t]) => t);
          // Plan 323 A6: ohne Box wählt boxFuer() nach Keimart
          const boxId = boxIdVon(id);
          const fest = wahlStand.wahl.get(id);
          return {
            sorteId: id,
            kulturform: kulturform[id] ?? s?.wieLetztesMal ?? s?.vorgabe ?? '',
            ...(boxId ? { boxPlatzId: boxId } : {}),
            zieltopfIds,
            ...(zieltopfIds.length === 0 ? { pflanzenOhneZiel: m.pflanzen ?? 1 } : {}),
            ...(m.samen !== undefined ? { samenJeSchwamm: m.samen } : {}),
            // Plan 388: gewählte Würfel bestimmen die Zahl der Schwämme; Direktsaat hat keine
            ...(fest && !(zieltopfIds.length > 0 && zielG?.direktsaat)
              ? { wuerfel: fest }
              : m.schwaemme !== undefined
                ? { schwaemme: m.schwaemme }
                : {}),
            ...(zieltopfIds.length > 0 && !zielG?.direktsaat ? umsetzWahl(id, m.umsetzen) : {}),
            ...(kopieAktiv && kopieAktiv.sorteId === id ? { kopiertVon: kopieAktiv.satzId } : {}),
          };
        }),
      }
    : undefined;
  const vorschlag =
    teile && eingabe && schritt === 2 ? saatVorschlag(teile, eingabe, jetzt(), ZEITZONE) : undefined;

  const titel = (
    <h1 className="hv-seite-titel">{wahl.zeigen && anlage ? `Säen · ${anlage.kuerzel}` : 'Säen'}</h1>
  );
  const kopf = (
    <header className="hv-seite-kopf">
      {titel}
      <a className="hv-btn hv-btn-ghost hv-btn-compact" href={hashZu({ name: 'heute' })}>
        <Symbol name="heute" />
        Zu Heute
      </a>
    </header>
  );
  // Plan 401: Ort und Schritt in einer Zeile; aus der Box gewählte Würfel, bis sie einer Sorte gehören, sonst die Keimart
  const ortText = scanBox
    ? adressWahl && teile
      ? `${scanBox.kennung} · Würfel ${wuerfelText(adressWahl, wuerfelRaster(teile, scanBox.platzId).raster)} · `
      : `${scanBox.kennung} · ${scanTyp === 'box_dunkel' ? 'Dunkelkeimer' : 'Lichtkeimer'} · `
    : '';

  if (fertig) {
    const ergebnis = saatErgebnis(teile ?? {}, fertig.vorgang);
    return (
      <main className="hv-seite hv-saeen" data-density="regal">
        <header className="hv-seite-kopf">{titel}</header>
        {fertig.zurueck ? (
          <p className="hv-saeen-bestaetigung">Rückgängig gemacht</p>
        ) : (
          <div className="hv-saeen-erfolg">
            <Notice tone="ok" title={ergebnis.titel}>
              {/* Plan 319: Würfelplätze je Satz, damit die Kärtchen beschriftet werden können (WP-AK7) */}
              {[...saatWuerfelZeilen(teile, fertig.vorgang), fertig.text, ...ergebnis.keimt].map((z) => (
                <p key={z}>{z}</p>
              ))}
            </Notice>
          </div>
        )}
        {fehler.length > 0 ? <Notice kompakt tone="danger" title={fehler.join(' · ')} /> : null}
        {/* Plan 401 (Entscheid 0060): weiter säen zuerst, Rückgängig zuletzt */}
        <NachSpeichern
          nurHeute={fertig.zurueck === true}
          haupt={{
            text: 'Weiter säen',
            symbol: 'saeen',
            route: {
              name: 'anlagen',
              ...(anlage?.standort === 'outdoor' ? { standort: 'outdoor' as const } : {}),
              ...(anlage ? { anzucht: anlage.kuerzel } : {}),
            },
          }}
        />
        {fertig.zurueck ? null : (
          <RueckgaengigTaste gesperrt={sendet} onRueckgaengig={() => void zuruecknehmen()} />
        )}
      </main>
    );
  }

  if (!teile || !anlageId) {
    return (
      <main className="hv-seite hv-saeen" data-density="regal">
        {kopf}
        <p>{liest || !teile ? 'Daten werden geladen' : 'Keine Anlage erfasst'}</p>
      </main>
    );
  }

  /** Plan 25: Maske aus einem Satz vorbelegen und in Schritt 2 springen */
  function duplizieren(wahl: SatzKopieWahl) {
    if (!teile) return;
    const v = satzDuplizieren(teile, wahl.satzId, begonnen, jetzt(), ZEITZONE);
    const s = v?.eingabe.saetze[0];
    if (!v || !s) return;
    setGewaehlt([s.sorteId]);
    setKulturform({ [s.sorteId]: s.kulturform });
    setBoxen(s.boxPlatzId ? { [s.sorteId]: s.boxPlatzId } : {});
    // Plan 388 A5: die Würfel des Originals sind belegt, das Duplikat beginnt mit dem Vorschlag
    setWuerfelWahl({});
    setAdressWahl(undefined);
    setAdressSorte(undefined);
    setMengen({
      [s.sorteId]: {
        samen: s.samenJeSchwamm,
        ...(s.schwaemme !== undefined ? { schwaemme: s.schwaemme } : {}),
        ...(s.pflanzenOhneZiel !== undefined ? { pflanzen: s.pflanzenOhneZiel } : {}),
      },
    });
    lochWahlLoesen();
    setZielWahl(v.ziel?.platzId);
    setVorwahlOffen(true);
    setToepfe(new Map(s.zieltopfIds.map((id) => [id, 1])));
    // Plan 323: ein Duplikat mit Töpfen öffnet «Ziel jetzt reservieren»
    setZielOffenWahl(s.zieltopfIds.length > 0);
    setRueck(0);
    setAktiv(1);
    setKopie({
      satzId: wahl.satzId,
      sorteId: s.sorteId,
      hinweise: v.hinweise,
      ...(v.satzgroesse ? { satzgroesse: v.satzgroesse.text } : {}),
    });
    setSchritt(2);
  }

  const kopieHinweise = kopieAktiv
    ? [...kopieAktiv.hinweise, ...(kopieAktiv.satzgroesse ? [kopieAktiv.satzgroesse] : [])].map((h) => (
        <Notice
          key={h}
          kompakt
          tone={h.includes('belegt') || h.includes('nicht') || h.includes('fehlt') ? 'warn' : 'info'}
          title={h}
        />
      ))
    : null;

  /** Übergang Schritt 1 → 2: Vorwahl einmal bestimmen, wenn das Ziel offen ist (Plan 228 R1, A6; Plan 323) */
  function zuSchritt2() {
    setVorwahl(undefined);
    setVorwahlOffen(zielOffen);
    setSchritt(2);
  }

  /** Plan 323: «Ziel jetzt reservieren» auf- oder zuklappen; beim ersten Öffnen die Vorwahl bestimmen */
  function zielTeil(offen: boolean) {
    setZielOffenWahl(offen);
    if (offen && !vorwahl && !zielBasis) setVorwahlOffen(true);
  }

  function sorteUmschalten(id: string) {
    setGewaehlt((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
    // Abwählen der Sorte des Duplikats verwirft die Kopie (Plan 25 A14, Runde 1 Befund 4)
    if (kopie?.sorteId === id && gewaehlt.includes(id)) setKopie(undefined);
    // Plan 388: Abwählen gibt die Würfel frei; die aus der Box gewählten gehen an die nächste Sorte
    const frei = gewaehlt.includes(id) ? wuerfelWahl[id] : undefined;
    if (frei) {
      if (id === adressSorte) {
        if (frei.length > 0) setAdressWahl(frei);
        setAdressSorte(undefined);
      }
      setBoxen((alt) => ohneSchluessel(alt, id));
      setWuerfelWahl((alt) => ohneSchluessel(alt, id));
    }
    setToepfe(new Map());
    setLochWahlOffen(lochWahl !== undefined);
    setAktiv(1);
  }

  /** Tipp im Würfelraster (Plan 388 A1): die Box des Rasters wird die Box des Satzes */
  function wuerfelTippen(sorteId: string, boxPlatzId: string, nr: number) {
    setWuerfelWahl((alt) => ({ ...alt, [sorteId]: naechsteWahl(wahlStand.wahl.get(sorteId), nr) }));
    setBoxen((alt) => ({ ...alt, [sorteId]: boxPlatzId }));
  }

  /** «Box wechseln» verwirft die Würfelwahl des Satzes (Plan 388 A4) */
  function boxWechseln(sorteId: string, boxPlatzId: string) {
    if (teilweise) return;
    if (boxPlatzId !== vorschlag?.saetze.find((s) => s.sorteId === sorteId)?.box?.platzId) {
      setWuerfelWahl((alt) => ohneSchluessel(alt, sorteId));
      if (sorteId === adressSorte) setAdressSorte(undefined);
    }
    setBoxen((alt) => ({ ...alt, [sorteId]: boxPlatzId }));
  }

  /** Malmodus: freies Loch an die aktive Sorte, eigenes wieder weg, fremdes umfärben */
  function lochTippen(netztopfId: string) {
    lochWahlLoesen();
    setToepfe((alt) => {
      const neu = new Map(alt);
      if (neu.get(netztopfId) === aktiv) neu.delete(netztopfId);
      else neu.set(netztopfId, aktiv);
      return neu;
    });
  }

  /** Topf passt zum Satz: nicht belegt oder reserviert, bei Anzucht 8 cm (Konzept 5.8, A5) */
  function passt(t: Zieltopf): boolean {
    if (t.zustand === 'belegt' || t.zustand === 'reserviert') return false;
    return zielG?.direktsaat === true || t.groesseMm === 80;
  }

  /** A13: ohne «Umsetzen ab» der Art keine Zieltöpfe bei Anzucht (Prüfer Runde 1, Befund 6) */
  const aktiveSorte = sorten.find((s) => s.sorteId === gewaehlt[aktiv - 1]);
  const aktivMalbar =
    zielG?.direktsaat === true || (aktiveSorte !== undefined && umsetzenBekannt(teile, aktiveSorte.artId));

  /** Umsetzdatum der aktiven Sorte (R11.2): Malmodus, «Alle freien» und Reihentipp prüfen gleich (Runde 1 Befund 2) */
  function umsetzenAktiv(): string | undefined {
    if (zielG?.direktsaat) return saatdatum;
    const wahl = aktiveSorte ? umsetzWahl(aktiveSorte.sorteId, mengen[aktiveSorte.sorteId]?.umsetzen) : {};
    if (wahl.umsetzenGeplantAm) return wahl.umsetzenGeplantAm;
    const ab = umsetzenAbVon(teile, aktiveSorte?.artId);
    return ab === undefined ? undefined : tagPlus(saatdatum, ab);
  }

  function freiePassende() {
    if (!teile || !zielG || !aktivMalbar) return [];
    return zieltoepfe(teile, zielG.platzId, toepfe, umsetzenAktiv(), zielG.direktsaat).filter(
      (t) => t.zustand === 'frei' && passt(t),
    );
  }

  function alleFreien() {
    const frei = freiePassende();
    if (frei.length === 0) return;
    lochWahlLoesen();
    setToepfe((alt) => {
      const neu = new Map(alt);
      for (const t of frei) neu.set(t.netztopfId, aktiv);
      return neu;
    });
  }

  function reiheTippen(reihe: number) {
    if (!teile || !zielG || !aktivMalbar) return;
    const nr = new Set(
      lochbild(zielG.reihen)
        .filter((l) => l.reihe === reihe)
        .map((l) => l.nr),
    );
    const inReihe = zieltoepfe(teile, zielG.platzId, toepfe, umsetzenAktiv(), zielG.direktsaat).filter(
      (t) => nr.has(t.lochNr) && passt(t),
    );
    const frei = inReihe.filter((t) => t.zustand === 'frei');
    lochWahlLoesen();
    setToepfe((alt) => {
      const neu = new Map(alt);
      if (frei.length > 0) for (const t of frei) neu.set(t.netztopfId, aktiv);
      else for (const t of inReihe) if (neu.get(t.netztopfId) === aktiv) neu.delete(t.netztopfId);
      return neu;
    });
  }

  async function speichern() {
    if (!teile || !eingabe || sendet) return;
    if (teilweise && letzter.current) {
      await senden(letzter.current.vorgang);
      return;
    }
    const verstoesse = saatEingabePruefen(teile, eingabe, jetzt(), ZEITZONE);
    if (verstoesse.length > 0) {
      setFehler(verstoesse.map((v) => v.grund));
      return;
    }
    const schluessel = JSON.stringify({ ...eingabe, begonnenAm: undefined });
    const vorgang =
      letzter.current?.schluessel === schluessel
        ? letzter.current.vorgang
        : saatVorgang(teile, eingabe, neueClientId, jetzt(), ZEITZONE);
    letzter.current = { schluessel, vorgang };
    await senden(vorgang);
  }

  async function senden(vorgang: Vorgang) {
    setSendet(true);
    const antwort = await schreiben(vorgang, { jetzt: jetzt(), zeitzone: ZEITZONE });
    // Sperre 400 ms gegen Doppeltipp (Aktionsknopf, NumPad.md)
    setTimeout(() => setSendet(false), SPERRE_MS);
    if (antwort.status !== 'gespeichert') {
      setFehler([antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Nicht gespeichert']);
      if (antwort.status === 'nicht_gespeichert' && antwort.bestaetigt > 0) setTeilweise(true);
      return;
    }
    const saetze = vorgang.filter((s) => s.tabelle === 'satz').length;
    const schwaemme = vorgang.filter((s) => s.tabelle === 'pflanzung').length;
    setFehler([]);
    setFertig({
      vorgang,
      text: `Gespeichert: ${saetze} ${saetze === 1 ? 'Satz' : 'Sätze'}, ${schwaemme} ${schwaemme === 1 ? 'Schwamm' : 'Schwämme'}`,
    });
  }

  async function zuruecknehmen() {
    if (!fertig) return;
    setSendet(true);
    const antwort = await schreiben(saatRueckgaengig(fertig.vorgang), { jetzt: jetzt(), zeitzone: ZEITZONE });
    setSendet(false);
    if (antwort.status === 'gespeichert') setFertig({ ...fertig, zurueck: true });
    else
      setFehler([antwort.status === 'nicht_gespeichert' ? antwort.fehler.text : 'Nicht rückgängig gemacht']);
  }

  const schrittText = (
    <p className="hv-saeen-schritt">
      {scanBox ? <span className="hv-visually-hidden">Anzuchtbox </span> : null}
      {`${ortText}Schritt ${String(schritt)} von 2`}
    </p>
  );

  if (schritt === 1) {
    const kopien = duplizierbareSaetze(teile, anlageId);
    // ohne Gefäss am Zielplatz liefert sortenPassung() nichts: dann alle Sorten ohne Stufe (Sicherheit Runde 1 Befund 6)
    // Plan 323: bei Start aus einer Box passende Keimart zuerst, unpassende mit «gehört in …» (BZ-AK2)
    const fuerBox =
      scanBox && !passungen?.length ? sortenFuerBox(teile, anlageId, sorten, scanBox.platzId) : [];
    const reihenfolge = passungen?.length ? nachStufe(passungen) : fuerBox.length > 0 ? fuerBox : sorten;
    const vorrang = new Set(fuerBox.filter((x) => x.passtInBox).map((x) => x.sorteId));
    const boxHinweise = new Map(
      fuerBox.flatMap((x) => (x.boxHinweis ? [[x.sorteId, x.boxHinweis] as const] : [])),
    );
    const nichtEmpfohlen = (passungen ?? [])
      .filter((p) => p.passung.einstufung === 'nicht_empfohlen')
      .map((p) => p.sorteId);
    // Plan 363 (Entscheid 0048): ist alles «Nicht empfohlen», bleibt die Liste offen und nennt den häufigsten Grund
    const passungZahl = passungen?.length ?? 0;
    const alleNichtEmpfohlen = passungZahl > 0 && nichtEmpfohlen.length === passungZahl;
    const hauptgrund = alleNichtEmpfohlen
      ? haeufigsterGrund((passungen ?? []).map((p) => p.passung))
      : undefined;
    const passungVon = (id: string) => passungen?.find((p) => p.sorteId === id)?.passung;
    // Plan 205: im Detail der Sorte keine Leiste «Weiter» und kein «Satz duplizieren»
    const imDetail = ansicht.typ === 'sorte';
    return (
      <main className="hv-seite hv-saeen" data-density="regal">
        {kopf}
        {/* Plan 327: Anlagenauswahl ab zwei echten Anlagen; ein Ort aus der Adresse geht vor */}
        {ortPlatzId ? null : (
          <Anlagenauswahl
            wahl={{
              ...wahl,
              waehlen: (k) => {
                wahl.waehlen(k);
                setZielWahl(undefined);
                setVorwahl(undefined);
                setToepfe(new Map());
              },
            }}
          />
        )}
        {schrittText}
        {passungen && zielG ? (
          <p className="hv-saeen-zeile">
            Für {zielG.kennung} ·{' '}
            {jeLochAnlage ? 'gerechnet in der Phase Wachstum' : 'gerechnet am Umsetztag der Sorte'}
          </p>
        ) : null}
        {hauptgrund && zielG && !imDetail ? (
          <Notice tone="warn" title={`Keine Sorte für ${zielG.kennung} empfohlen`}>
            {`Häufigster Grund: ${GRUND_KURZ[hauptgrund.code]} (${String(hauptgrund.anzahl)} von ${String(passungZahl)}). Säen geht trotzdem.`}
          </Notice>
        ) : null}
        {/* #174: ohne Sorten (Seed ohne W0) nicht nur eine leere Liste mit gesperrtem «Weiter» */}
        {teile && alleAufgebraucht ? (
          <Notice
            title="Alle Sorten aufgebraucht"
            action={
              <a className="hv-btn hv-btn-secondary hv-btn-compact" href={hashZu({ name: 'sorten' })}>
                <Symbol name="saatgut" />
                Zum Saatgut
              </a>
            }
          >
            Unter Saatgut holst du eine Sorte mit «Wieder vorrätig» zurück.
          </Notice>
        ) : null}
        {teile && sorten.length === 0 && !alleAufgebraucht ? (
          <Notice
            title="Noch keine Sorten"
            action={
              <a className="hv-btn hv-btn-secondary hv-btn-compact" href={hashZu({ name: 'sorte-neu' })}>
                <Symbol name="plus" />
                Sorte erfassen
              </a>
            }
          >
            Die Sorten der ersten Runde kommen mit dem Wissen (W0) über den Seed. Einzelne Sorten erfasst du
            selbst.
          </Notice>
        ) : null}
        {teile ? (
          <SaeenSortenwahl
            teile={teile}
            sorten={reihenfolge}
            ansicht={ansicht}
            setAnsicht={setAnsicht}
            gewaehlt={gewaehlt}
            umschalten={sorteUmschalten}
            kulturformVon={(s) => kulturform[s.sorteId] ?? s.wieLetztesMal ?? s.vorgabe}
            setKulturform={(id, k) => setKulturform((alt) => ({ ...alt, [id]: k }))}
            stufe={(id) => passungVon(id)?.einstufung}
            passungText={(id) => passungZusatz(passungVon(id))}
            boxHinweis={(id) => boxHinweise.get(id)}
            {...(vorrang.size > 0 ? { vorrang } : {})}
            nichtEmpfohlen={alleNichtEmpfohlen ? [] : nichtEmpfohlen}
            nichtOffen={nichtOffen}
            setNichtOffen={setNichtOffen}
            weiter={zuSchritt2}
          />
        ) : null}
        {/* Plan 25 A15: unter der Sortenwahl, damit die Sortenwahl zuerst kommt */}
        {kopien.length > 0 && ansicht.typ === 'gemuese' ? (
          <section className="hv-saeen-satz" aria-label="Satz duplizieren">
            <h2 className="hv-saeen-satz-titel">Satz duplizieren</h2>
            {kopien.map((k) => (
              <div key={k.satzId} className="hv-saeen-box hv-saeen-kopie">
                <p>{k.text}</p>
                <Button
                  symbol="kopieren"
                  variant="secondary"
                  aria-label={`${k.name} vom ${tagKurz(k.saatdatum)} duplizieren`}
                  onClick={() => duplizieren(k)}
                >
                  Duplizieren
                </Button>
              </div>
            ))}
          </section>
        ) : null}
        {imDetail ? null : (
          <div className="hv-saeen-fuss">
            <Button symbol="weiter" block disabled={gewaehlt.length === 0} onClick={zuSchritt2}>
              Weiter
            </Button>
          </div>
        )}
      </main>
    );
  }

  // Schritt 2 «In die Box» (Plan 323)
  {
    // Zustand als Text, nie nur über Farbe (Prüfer Runde 1, Befunde 4, 5 und 9)
    // Plan 25 (R11.2): Zieltöpfe am Umsetzdatum der aktiven Sorte; Nachfolge-Töpfe sind wählbar
    const umsetzenAm = umsetzenAktiv();
    const fensterAktiv =
      teile && aktiveSorte && zielG && !zielG.direktsaat
        ? umsetzFensterSorte(teile, aktiveSorte.sorteId, saatdatum)
        : undefined;
    const versatzAktiv = fensterAktiv
      ? Math.min(
          mengen[aktiveSorte?.sorteId ?? '']?.umsetzen ?? 0,
          tageZwischen(fensterAktiv.vorschlag, fensterAktiv.letzter),
        )
      : 0;
    const toepfeZiel = zielG ? zieltoepfe(teile, zielG.platzId, toepfe, umsetzenAm, zielG.direktsaat) : [];
    const mitTopf: Loch[] = toepfeZiel.map((t): Loch => {
      const name = t.marke ? titelVon(gewaehlt[(t.marke as number) - 1]) : undefined;
      if (t.zustand === 'belegt' || t.zustand === 'reserviert')
        return {
          nr: t.lochNr,
          zustand: t.zustand,
          text: t.zustand === 'belegt' ? 'bel.' : 'res.',
          nichtWaehlbar: true,
        };
      if (!passt(t))
        return {
          nr: t.lochNr,
          zustand: 'frei',
          text: `${t.groesseMm / 10} cm`,
          nichtWaehlbar: true,
          zustandName: `${t.groesseMm / 10} cm, passt nicht`,
        };
      return {
        nr: t.lochNr,
        zustand: t.zustand,
        ...(t.marke && name ? { marke: { ziffer: t.marke, name } } : {}),
        // Nachfolge-Topf: Datum statt Nummer, Zustand als Text (Status nie nur über Farbe)
        ...(t.belegtBis && t.zustand === 'frei'
          ? {
              // «bis 4.3.» statt «4.3.»: ein Datum allein sieht aus wie die Kennung eines Gefässes (U-04, B15)
              text: `bis ${tagKurz(t.belegtBis)}`,
              zustandName: `frei als Nachfolge, belegt bis ${tagKurz(t.belegtBis)}`,
            }
          : {}),
        // A13: die aktive Sorte kann ohne «Umsetzen ab» nicht malen (Runde 3, Befunde 2 und 3)
        ...(!aktivMalbar && (t.zustand === 'frei' || t.zustand === 'gewaehlt')
          ? { nichtWaehlbar: true, zustandName: `${ZUSTAND_A13[t.zustand]}, Umsetzdatum fehlt` }
          : {}),
      };
    });
    const ohneTopf: Loch[] = zielG
      ? lochbild(zielG.reihen)
          .filter((l) => !toepfeZiel.some((t) => t.lochNr === l.nr))
          .map((l) => ({
            nr: l.nr,
            zustand: 'frei',
            text: '–',
            nichtWaehlbar: true,
            zustandName: 'kein Topf',
          }))
      : [];
    const loecher = [...mitTopf, ...ohneTopf];
    const anlageKuerzel = anlagenAus(teile).find((a) => a.id === anlageId)?.kuerzel ?? '';
    const freiAnzahl = toepfeZiel.filter((t) => t.zustand === 'frei' && passt(t)).length;
    const hinweisUmsetzen =
      zielG && !zielG.direktsaat
        ? gewaehlt
            .map((id) => sorten.find((s) => s.sorteId === id))
            .filter((s) => s && !umsetzenBekannt(teile, s.artId))
            .map((s) => titelVon(s?.sorteId))
        : [];
    // Schritt 2: Satzkarten mit Box und Würfeln, Gesät, Vorschau, «Ziel jetzt reservieren»
    const saetze = vorschlag?.saetze ?? [];
    const boxListe = boxenAus(teile, anlageId);
    const boxVoll = [...new Set(saetze.map((s) => s.box?.platzId).filter((x): x is string => !!x))]
      .map((id) => {
        const neu = saetze.filter((s) => s.box?.platzId === id).reduce((a, s) => a + s.schwaemme, 0);
        const b = boxBelegung(teile, id, neu);
        const kennung = boxListe.find((x) => x.platzId === id)?.kennung ?? '';
        return b.belegt > b.platzzahl ? `${kennung}: ${b.belegt} von ${b.platzzahl} Würfeln` : '';
      })
      .filter(Boolean);
    // Plan 388 A3: je Box zuerst das Raster, dann ihre Satzkarten in Eingabefolge; Sätze ohne Box stehen für sich
    const gruppen: { boxId?: string; saetze: SatzVorschlag[] }[] = [];
    for (const s of saetze) {
      const boxId = s.direktsaat || jeLochAnlage ? undefined : s.box?.platzId;
      const g = boxId ? gruppen.find((x) => x.boxId === boxId) : undefined;
      if (g) g.saetze.push(s);
      else gruppen.push({ ...(boxId ? { boxId } : {}), saetze: [s] });
    }
    const menge = (id: string, m: Menge) =>
      teilweise ? undefined : setMengen((alt) => ({ ...alt, [id]: { ...alt[id], ...m } }));
    // Plan 323 (A11): der Titel nennt gewählte Töpfe
    const zielTitel =
      zielG && toepfe.size > 0
        ? `Ziel jetzt reservieren · ${zielG.kennung}, ${toepfe.size} ${toepfe.size === 1 ? 'Zieltopf' : 'Zieltöpfe'}`
        : 'Ziel jetzt reservieren';

    const zielBlock = (
      <>
        {/* Prüfer #324 Befund 2: nach einem Teilerfolg bleibt die Zielwahl fest wie die übrigen Eingaben */}
        {zielOffen && teilweise ? <p className="hv-saeen-zeile">{zielTitel}</p> : null}
        {zielOffen && !teilweise ? (
          <>
            {jeLochAnlage ? null : <p className="hv-saeen-zeile">Anlage {anlageKuerzel}</p>}
            {jeLochAnlage && ziele.length === 1 ? null : (
              <Choice
                einzeln
                label="Zielgefäss"
                raster
                // Plan 323 (BZ-AK4): Ziele ohne freies Loch unten und nicht wählbar
                optionen={mitFreiemLochZuerst(zielUrteile).map((u) => ({
                  wert: u.ziel.platzId,
                  titel: u.ziel.kennung,
                  ...(u.freieLoecher > 0 ? {} : { deaktiviert: true }),
                  ...(u.einstufung ? { stufe: u.einstufung } : {}),
                  // Plan 228 A12: «Direktsaat» steht beim Deckel des gewählten Ziels, damit die Kacheln kurz bleiben
                  zusatz: [u.einstufung ? '' : u.wort, u.freiText, u.ziel.hinweis ?? '']
                    .filter(Boolean)
                    .join(' · '),
                }))}
                gewaehlt={zielPlatzId ? [zielPlatzId] : []}
                onWahl={(id) => {
                  lochWahlLoesen();
                  setZielWahl(id);
                  setToepfe(new Map());
                }}
              />
            )}
            {zielG ? (
              <>
                {zielG.hinweis ? <Notice kompakt tone="warn" title={zielG.hinweis} /> : null}
                {zielG.direktsaat && !jeLochAnlage ? (
                  <p className="hv-saeen-zeile">{zielG.kennung} · Direktsaat</p>
                ) : null}
                {hinweisUmsetzen.length > 0 ? (
                  <Notice
                    kompakt
                    tone="warn"
                    title={`${hinweisUmsetzen.join(', ')}: Umsetzdatum fehlt in der Wissensbasis, Ziel später`}
                  />
                ) : null}
                {gewaehlt.length > 1 ? (
                  <Choice
                    einzeln
                    label="Sorte zum Malen"
                    zeile
                    optionen={gewaehlt.map((id, i) => ({
                      wert: String(i + 1),
                      titel: `S${i + 1} ${titelVon(id) ?? ''}`,
                    }))}
                    gewaehlt={[String(aktiv)]}
                    onWahl={(w) => setAktiv(Number(w))}
                  />
                ) : null}
                <Deckel
                  reihen={zielG.reihen}
                  loecher={loecher}
                  onLoch={(nr) => {
                    const t = toepfeZiel.find((x) => x.lochNr === nr);
                    if (t && passt(t) && aktivMalbar) lochTippen(t.netztopfId);
                  }}
                  {...(aktivMalbar ? { onReihe: reiheTippen } : {})}
                  kanten
                />
                {fensterAktiv && aktiveSorte ? (
                  // Plan 278 A10: Umsetztag schon hier wählbar, damit ein Nachfolge-Topf (Folgesatz) am Plantag frei ist; unter
                  // dem Deckel, damit dieser im Bild bleibt (UX6-AK2)
                  <Stepper
                    label="Umsetzen am"
                    wert={versatzAktiv}
                    min={0}
                    max={tageZwischen(fensterAktiv.vorschlag, fensterAktiv.letzter)}
                    onWert={(w) =>
                      setMengen((alt) => ({
                        ...alt,
                        [aktiveSorte.sorteId]: { ...alt[aktiveSorte.sorteId], umsetzen: w },
                      }))
                    }
                    anzeige={(w) => tagKurz(tagPlus(fensterAktiv.vorschlag, w))}
                    hinweis={`${gewaehlt.length > 1 ? `${titelVon(aktiveSorte.sorteId) ?? ''}: ` : ''}Vorschlag ${tagKurz(fensterAktiv.vorschlag)} · ${fensterAktiv.grenze ? 'spätestens' : 'wählbar bis'} ${tagKurz(fensterAktiv.letzter)}`}
                  />
                ) : null}
                <Button
                  symbol="alle"
                  variant="secondary"
                  disabled={!aktivMalbar || freiAnzahl === 0}
                  onClick={alleFreien}
                >
                  Alle freien wählen
                </Button>
                {/* Plan 228: Passung je Sorte unter dem Deckel, damit der Deckel des Ziels im Bild bleibt */}
                {gewaehlt.map((id) => {
                  const p = zielUrteile
                    .find((u) => u.ziel.platzId === zielG.platzId)
                    ?.sorten.find((x) => x.sorteId === id);
                  return p ? (
                    <Notice
                      key={`passung-${id}`}
                      kompakt
                      tone={NOTICE_TON[p.passung.einstufung]}
                      title={`${titelVon(id) ?? p.name}: ${passungText(p.passung)}`}
                    />
                  ) : null;
                })}
              </>
            ) : null}
          </>
        ) : null}
      </>
    );

    return (
      <main className="hv-seite hv-saeen" data-density="regal">
        {kopf}
        {schrittText}
        {kopieHinweise}
        <h2 className="hv-saeen-wohin">
          {jeLochAnlage ? `Ins Loch${zielG ? ` · ${zielG.code}` : ''}` : 'In die Box'}
        </h2>
        {jeLochAnlage ? zielBlock : null}
        {gruppen.map((g) => (
          <Fragment key={g.boxId ?? g.saetze[0]?.sorteId}>
            {g.boxId ? (
              <BoxRaster
                teile={teile}
                boxId={g.boxId}
                saetze={g.saetze}
                marke={(id) => gewaehlt.indexOf(id) + 1}
                aktiv={rasterAktiv[g.boxId]}
                onAktiv={(id) => setRasterAktiv((alt) => ({ ...alt, [g.boxId as string]: id }))}
                gesperrt={wahlFest}
                onTipp={(id, nr) => wuerfelTippen(id, g.boxId as string, nr)}
              />
            ) : null}
            {g.saetze.map((s) => {
              const statt =
                scanBox && s.box && s.box.platzId !== scanBox.platzId && !boxen[s.sorteId]
                  ? `Box ${s.box.kennung} statt ${scanBox.kennung}: ${BOXTYP[s.box.typ] ?? ''}`
                  : undefined;
              return (
                <SatzKarte
                  key={s.sorteId}
                  s={s}
                  spaeter={
                    (eingabe?.saetze.find((x) => x.sorteId === s.sorteId)?.zieltopfIds.length ?? 0) === 0
                  }
                  boxListe={boxListe}
                  onBox={(id) => boxWechseln(s.sorteId, id)}
                  zielKennung={zielG?.kennung ?? ''}
                  jeLoch={jeLochAnlage}
                  gesperrt={teilweise}
                  onMenge={(m) => menge(s.sorteId, m)}
                  {...(statt ? { statt } : {})}
                />
              );
            })}
          </Fragment>
        ))}
        <Stepper
          label="Gesät"
          wert={-rueck}
          min={-30}
          max={0}
          gesperrt={teilweise}
          onWert={(w) => (teilweise ? undefined : setRueck(-w))}
          // Plan 304 (A1): Wert nur das Datum, damit er bei 360 dp zwischen «−» und «+» passt; Zusatz darunter
          anzeige={(w) => tagKurz(tagPlus(heute, w))}
          hinweis={rueck === 0 ? 'Heute' : rueck === 1 ? 'vor 1 Tag' : `vor ${rueck} Tagen`}
        />
        {vorschlag?.vorschau.zeilen.map((z) => (
          <p key={z.tag} className="hv-saeen-station">
            {z.text}
          </p>
        ))}
        {vorschlag?.vorschau.warnungen.map((w) => (
          <Notice key={w.text} kompakt tone={w.art === 'keine_station' ? 'info' : 'warn'} title={w.text} />
        ))}
        {boxVoll.map((t) => (
          <Notice key={t} kompakt tone="warn" title={t} />
        ))}
        {[...wahlStand.hinweise, ...lochHinweise].map((h) => (
          <Notice key={h} kompakt tone="warn" title={h} />
        ))}
        {vorschlag?.hinweise.map((h) => (
          <Notice key={h} kompakt tone="info" title={h} />
        ))}
        {jeLochAnlage ? null : (
          <h2 className="hv-saeen-wohin">
            <Aufklappzeile
              titel={zielTitel}
              offen={zielOffen}
              onWechsel={(o) => (teilweise ? undefined : zielTeil(o))}
            />
          </h2>
        )}
        {jeLochAnlage ? null : zielBlock}
        {fehler.length > 0 ? <Notice kompakt tone="danger" title={fehler.join(' · ')} /> : null}
        {teilweise ? (
          <Notice
            kompakt
            tone="warn"
            title="Teil gespeichert: Eingaben bleiben fest, «Säen speichern» sendet den Rest"
          />
        ) : null}
        <div className="hv-saeen-fuss">
          <Button
            variant="secondary"
            symbol="zurueck"
            disabled={teilweise}
            onClick={() => {
              // Plan 205: zurück zu den Kacheln, nicht ins Detail der zuletzt gewählten Sorte (Runde 1 Befund 7)
              setAnsicht({ typ: 'gemuese' });
              setSchritt(1);
            }}
          >
            Zurück
          </Button>
          <Button symbol="haken" disabled={sendet || saetze.length === 0} onClick={() => void speichern()}>
            Säen speichern
          </Button>
        </div>
      </main>
    );
  }
}

function ohneSchluessel<T>(alt: Record<string, T>, schluessel: string): Record<string, T> {
  return Object.fromEntries(Object.entries(alt).filter(([k]) => k !== schluessel));
}

/** Würfelraster einer Box in Schritt 2 (Plan 388): freie Würfel und die der aktiven Sorte sind wählbar */
function BoxRaster({
  teile,
  boxId,
  saetze,
  marke,
  aktiv,
  onAktiv,
  gesperrt,
  onTipp,
}: {
  teile: Teile;
  boxId: string;
  saetze: readonly SatzVorschlag[];
  /** Nummer der Sorte im Vorgang («S1») */
  marke: (sorteId: string) => number;
  aktiv: string | undefined;
  onAktiv: (sorteId: string) => void;
  gesperrt: boolean;
  onTipp: (sorteId: string, nr: number) => void;
}) {
  const satz = saetze.find((s) => s.sorteId === aktiv) ?? saetze[0];
  if (!satz) return null;
  const basis = wuerfelRaster(teile, boxId);
  return (
    <div className="hv-saeen-raster">
      {saetze.length > 1 ? (
        <Choice
          einzeln
          label="Sorte für die Würfel"
          zeile
          optionen={saetze.map((s) => ({ wert: s.sorteId, titel: `S${marke(s.sorteId)} ${s.name}` }))}
          gewaehlt={[satz.sorteId]}
          onWahl={onAktiv}
        />
      ) : null}
      <Wuerfelraster
        kennung={satz.box?.kennung ?? ''}
        raster={basis.raster}
        wahl={{
          wuerfel: saatRasterWahl({
            basis,
            saetze: saetze.map((s) => ({
              marke: marke(s.sorteId),
              sorte: s.name,
              nummern: s.wuerfel ?? [],
              fest: s.wuerfelFest === true,
            })),
            aktiv: marke(satz.sorteId),
          }),
          gesperrt,
          onTipp: (nr) => onTipp(satz.sorteId, nr),
        }}
      />
    </div>
  );
}

function umsetzenAbVon(teile: Teile, artId: string | undefined): number | undefined {
  const d = ((teile?.['art'] ?? []) as { art_id: string; umsetzen_ab_d: number | null }[]).find(
    (a) => a.art_id === artId,
  )?.umsetzen_ab_d;
  return d === null || d === undefined ? undefined : Number(d);
}

const NOTICE_TON: Readonly<Record<Einstufung, 'info' | 'warn' | 'danger'>> = {
  empfohlen: 'info',
  moeglich: 'warn',
  nicht_empfohlen: 'danger',
};
/** Zeilen ohne Stammwert (A2): «nicht geprüft: Höhe, Licht» */
const GEPRUEFT_NAME: Readonly<Record<GrundCode, string>> = {
  P1: 'System',
  P2: 'pH und EC',
  P3: 'Loch',
  P4: 'Licht',
  P5: 'Höhe',
  P6: 'Wärme',
  P7: 'Pythium',
  P8: 'Kulturdauer',
  P9: 'Schatten',
  P10: 'EC-Mitte',
  P11: 'Liter',
};

function passungZusatz(p: Passung | undefined): string {
  if (!p) return '';
  const offen = [...new Set(p.nichtGeprueft.map((c) => GEPRUEFT_NAME[c]))];
  return [...p.texte, ...p.hinweise, offen.length > 0 ? `nicht geprüft: ${offen.join(', ')}` : '']
    .filter(Boolean)
    .join(' · ');
}

/** Reihenfolge der Passung; «Wie letztes Mal» bleibt in seiner Stufe zuoberst */
function nachStufe(liste: readonly SortePassung[]): SortePassung[] {
  const stufen: Einstufung[] = ['empfohlen', 'moeglich', 'nicht_empfohlen'];
  return stufen.flatMap((st) => {
    const gruppe = liste.filter((p) => p.passung.einstufung === st);
    return [...gruppe.filter((p) => p.wieLetztesMal), ...gruppe.filter((p) => !p.wieLetztesMal)];
  });
}

function umsetzenBekannt(teile: Teile, artId: string | undefined): boolean {
  const art = ((teile?.['art'] ?? []) as { art_id: string; umsetzen_ab_d: number | null }[]).find(
    (a) => a.art_id === artId,
  );
  return art?.umsetzen_ab_d !== null && art?.umsetzen_ab_d !== undefined;
}

function SatzKarte({
  s: roh,
  spaeter: ohneTopf,
  jeLoch,
  zielKennung,
  gesperrt,
  boxListe,
  onBox,
  onMenge,
  statt,
}: {
  s: SatzVorschlag;
  spaeter: boolean;
  /** Plan 323 A6: Box nach Keimart statt der Box des Einstiegs */
  statt?: string;
  zielKennung: string;
  /** Plan 327: Direktsaat je Loch, ohne Box, Schwämme und «Ziel später» */
  jeLoch?: boolean;
  gesperrt: boolean;
  boxListe: ReturnType<typeof boxenAus>;
  onBox: (platzId: string) => void;
  onMenge: (m: Menge) => void;
}) {
  const [boxOffen, setBoxOffen] = useState(false);
  // je Loch gibt es weder Box noch «Ziel später»: ohne gewähltes Loch zeigt die Karte «Loch wählen»
  const s = jeLoch ? { ...roh, direktsaat: true } : roh;
  const spaeter = ohneTopf && !jeLoch;
  const fest = s.wuerfelFest === true;
  const ziel = jeLoch
    ? ohneTopf
      ? 'Loch wählen'
      : `${s.zieltoepfe} ${s.zieltoepfe === 1 ? 'Loch' : 'Löcher'}`
    : spaeter
      ? 'Ziel später'
      : `${s.zieltoepfe} ${s.zieltoepfe === 1 ? 'Zieltopf' : 'Zieltöpfe'}`;
  const keimrate = s.keimrate
    ? `Keimrate ${zahl2(s.keimrate.p)} (${s.keimrate.herkunft === 'beobachtet' ? 'beobachtet' : s.keimrate.herkunft === 'packung' ? 'Packung' : 'Art'})${
        s.vorschlag.schwammKeimrate !== undefined
          ? ` · Schwamm-Keimrate ${zahl2(s.vorschlag.schwammKeimrate)}`
          : ''
      }`
    : 'Keimrate unbekannt';
  const keim = [s.keimart ? KEIMART[s.keimart] : '', spanne(s.keimtemp, '°C'), spanne(s.keimdauer, 'Tage')]
    .filter(Boolean)
    .join(' · ');
  const deckel =
    s.box?.typ === 'box_dunkel' ? 'Deckel zu' : s.direktsaat && s.keimart === 'dunkel' ? 'abdecken' : '';
  return (
    <section className="hv-card hv-saeen-satz" aria-label={s.name}>
      <p className="hv-saeen-satz-titel">
        {s.name} · {KULTURFORM_NAME[s.kulturform] ?? s.kulturform} · {ziel}
      </p>
      {s.direktsaat ? (
        <p>{jeLoch ? `Direkt ins Loch · ${zielKennung}` : `Direktsaat in ${zielKennung}`}</p>
      ) : (
        <div className="hv-saeen-box">
          <div className="hv-saeen-boxtext">
            <p>{s.box ? `Box ${s.box.kennung} · ${BOXTYP[s.box.typ] ?? ''}` : 'Keine Anzuchtbox'}</p>
            {/* #321: Würfel in eigener Zeile, damit die Boxzeile neben «Box wechseln» nicht umbricht */}
            {s.box && s.wuerfelText ? <p>{`Würfel ${s.wuerfelText}`}</p> : null}
            {fest && s.schwaemme === 0 ? <p>Keine Würfel gewählt</p> : null}
          </div>
          {boxListe.length > 1 && !boxOffen && !gesperrt ? (
            <Button symbol="ziel" variant="ghost" size="compact" onClick={() => setBoxOffen(true)}>
              Box wechseln
            </Button>
          ) : null}
        </div>
      )}
      {boxOffen && !gesperrt ? (
        <Choice
          einzeln
          label={`Anzuchtbox ${s.name}`}
          zeile
          optionen={boxListe.map((b) => ({ wert: b.platzId, titel: `${b.kennung} · ${BOXTYP[b.typ]}` }))}
          gewaehlt={s.box ? [s.box.platzId] : []}
          onWahl={(id) => {
            onBox(id);
            setBoxOffen(false);
          }}
        />
      ) : null}
      {statt ? <p className="hv-saeen-hinweis">{statt}</p> : null}
      {s.box?.hinweis ? <p className="hv-saeen-hinweis">{s.box.hinweis}</p> : null}
      {fest ? (
        // Plan 388: die gewählten Würfel ergeben Pflanzen und Schwämme, der Vorschlag nach R12 bleibt als Vergleich
        <p className="hv-saeen-zeile">
          {`${s.schwaemme} Würfel · Vorschlag ${s.vorschlag.schwaemme} ${s.vorschlag.schwaemme === 1 ? 'Schwamm' : 'Schwämme'}`}
        </p>
      ) : null}
      {spaeter && !s.direktsaat && !fest ? (
        <Stepper
          label="Pflanzen"
          gesperrt={gesperrt}
          wert={s.zieltoepfe}
          min={1}
          max={25}
          onWert={(w) => onMenge({ pflanzen: w, schwaemme: undefined })}
        />
      ) : null}
      {s.direktsaat || fest ? null : (
        <Stepper
          label="Schwämme"
          gesperrt={gesperrt}
          wert={s.schwaemme}
          min={Math.max(1, spaeter ? 1 : s.zieltoepfe)}
          max={Math.min(100, Math.max(25, s.schwaemme))}
          onWert={(w) => onMenge({ schwaemme: w })}
          hinweis={`Vorschlag ${s.vorschlag.schwaemme}`}
        />
      )}
      <Stepper
        label="Samen je Schwamm"
        gesperrt={gesperrt}
        wert={s.samenJeSchwamm}
        min={1}
        max={Math.max(20, s.samenJeSchwamm)}
        onWert={(w) => onMenge({ samen: w })}
        hinweis={`Vorschlag ${s.vorschlag.samenJeSchwamm}`}
      />
      <p className="hv-saeen-zeile">{keimrate}</p>
      {s.empfehlung && s.empfehlung.pflanzenStehenLassen > 1 ? (
        <p className="hv-saeen-zeile">{s.empfehlung.pflanzenStehenLassen} Pflanzen stehen lassen</p>
      ) : null}
      {keim ? <p className="hv-saeen-zeile">{keim}</p> : null}
      {deckel ? <p className="hv-saeen-zeile">{deckel}</p> : null}
      {s.umsetzen ? (
        // Plan 323 A8: der Stepper «Umsetzen am» steht im aufgeklappten Teil, die Karte nennt den Tag
        <p className="hv-saeen-zeile">Umsetzen am {tagKurz(s.umsetzen.gewaehlt)}</p>
      ) : !s.direktsaat && s.umsetzenAm ? (
        <p className="hv-saeen-zeile">Umsetzen ab {tagKurz(s.umsetzenAm)}</p>
      ) : null}
      {s.passung && !spaeter ? <p className="hv-saeen-zeile">{passungText(s.passung)}</p> : null}
    </section>
  );
}
