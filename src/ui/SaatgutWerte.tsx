// Werte einer Tüte prüfen und korrigieren (Issue #380, Plan 380, Entscheid 0055): sechs Zeilen mit Symbol, Begriff und
// Wert (Wertzeile.md); Antippen öffnet ein Blatt mit genau diesem Wert. Die Maske SaatgutErfassen hält den Zustand.
import { useId, useState, type ReactNode } from 'react';
import { KEIMART_TEXT } from '../domain/sorten/ansicht.ts';
import type { ArtZeile, Kulturtyp, SortenFormular } from '../domain/sorten/erfassung.ts';
import { nameOhneAutor } from '../domain/sorten/zuordnung.ts';
import type { SymbolName } from '../domain/symbole.ts';
import { Blatt } from './bausteine/Blatt.tsx';
import { Button } from './bausteine/Button.tsx';
import { Choice } from './bausteine/Choice.tsx';
import { Symbol } from './bausteine/Symbol.tsx';
import { TextField } from './bausteine/TextField.tsx';

export type WertId = 'sorte' | 'gemuese' | 'keimart' | 'keimtemperatur' | 'keimdauer' | 'aussaat';
export type NeueArt = NonNullable<SortenFormular['neueArt']>;
export interface GruppeZeile {
  kulturgruppe_id: string;
  name?: string;
  leitkultur_art_id: string | null;
}
export interface Feldfehler {
  feld: string;
  text: string;
}
/** Eingabe eines Blatts; nur die genannten Teile ändern sich */
export type Aenderung =
  | { wert: 'sorte'; name: string }
  | { wert: 'gemuese'; artId?: string; neueArt?: NeueArt; kulturtyp?: Kulturtyp }
  | { wert: 'keimart'; keimart: string }
  | { wert: 'keimtemperatur' | 'keimdauer' | 'aussaat'; spanne: string };

const MONATE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];
const KULTURTYPEN: { wert: Kulturtyp; titel: string }[] = [
  { wert: 'blatt', titel: 'Blatt' },
  { wert: 'knolle', titel: 'Knolle' },
  { wert: 'frucht', titel: 'Frucht' },
];

const teileVon = (spanne: string | undefined): [string, string] => {
  const [von = '', bis = von] = (spanne ?? '').split('-').map((x) => x.trim());
  return [von, bis];
};
const spanneText = (spanne: string | undefined, einheit: string): string | undefined => {
  const [von, bis] = teileVon(spanne);
  if (von === '') return undefined;
  return `${von === bis ? von : `${von}–${bis}`}${einheit}`;
};
const monat = (w: string): string => MONATE[Number(w) - 1] ?? w;

export interface WerteProps {
  formular: SortenFormular;
  arten: readonly ArtZeile[];
  gruppen: readonly GruppeZeile[];
  /** Name und Art gehören schon zu einer vorhandenen Sorte */
  nameVergeben?: boolean | undefined;
  /** ohne KI (von Hand): fehlende Werte heissen «offen» statt «nicht auf der Tüte» */
  vonHand?: boolean | undefined;
  /** nach einem Teilerfolg stehen die Angaben fest */
  gesperrt?: boolean | undefined;
  onWaehlen: (wert: WertId) => void;
}

export function SaatgutWerte(p: WerteProps) {
  const { tuete, neueArt, artId } = p.formular;
  const fehlt = p.vonHand ? 'offen' : 'nicht auf der Tüte';
  const gruppe = p.gruppen.find((g) => g.kulturgruppe_id === neueArt?.kulturgruppeId);
  const [von, bis] = teileVon(tuete.aussaatfenster);
  const keimart = tuete.keimart?.trim() ?? '';
  const zeilen: {
    id: WertId;
    symbol: SymbolName;
    begriff: string;
    wert?: string | undefined;
    pflicht?: boolean;
    marke?: string | undefined;
    zusatz?: string | undefined;
  }[] = [
    {
      id: 'sorte',
      symbol: 'etikett',
      begriff: 'Sorte',
      wert: tuete.name?.trim(),
      pflicht: true,
      zusatz: p.nameVergeben ? 'Hast du schon. Gib einen anderen Namen ein.' : undefined,
    },
    {
      id: 'gemuese',
      symbol: 'blaetter',
      begriff: 'Gemüse',
      wert: neueArt ? neueArt.nameDe.trim() : p.arten.find((a) => a.art_id === artId)?.name_de,
      pflicht: true,
      marke: neueArt ? 'neue Art' : undefined,
      zusatz: neueArt
        ? [neueArt.nameWiss, gruppe?.name ?? neueArt.kulturgruppeId].filter(Boolean).join(' · ')
        : undefined,
    },
    {
      id: 'keimart',
      symbol: keimart === 'dunkel' ? 'dunkel' : 'licht',
      begriff: 'Keimart',
      wert: KEIMART_TEXT[keimart]?.wort ?? keimart,
    },
    {
      id: 'keimtemperatur',
      symbol: 'temperatur',
      begriff: 'Keimtemperatur',
      wert: spanneText(tuete.keimtemperatur, ' °C'),
    },
    { id: 'keimdauer', symbol: 'dauer', begriff: 'Keimdauer', wert: spanneText(tuete.keimdauer, ' Tage') },
    {
      id: 'aussaat',
      symbol: 'kalender',
      begriff: 'Aussaat',
      wert: von === '' ? undefined : von === bis ? monat(von) : `${monat(von)}–${monat(bis)}`,
    },
  ];
  const id = useId();
  return (
    <ul className="hv-wertliste" aria-label="Angaben der Tüte">
      {zeilen.map((z) => {
        const leer = !z.wert;
        const text = z.wert || (z.pflicht ? 'fehlt' : fehlt);
        return (
          <li key={z.id}>
            <button
              type="button"
              className="hv-wertzeile"
              data-offen={leer ? (z.pflicht ? 'pflicht' : 'ja') : undefined}
              aria-label={`${z.begriff}: ${text}, ändern`}
              aria-describedby={
                [z.marke && `${id}-${z.id}-marke`, z.zusatz && `${id}-${z.id}-zusatz`]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              disabled={p.gesperrt}
              onClick={() => p.onWaehlen(z.id)}
            >
              <Symbol name={z.symbol} />
              <span className="hv-wertzeile-text">
                <span className="hv-wertzeile-begriff">{z.begriff}</span>
                <span className="hv-wertzeile-wert">
                  <span>{text}</span>
                  {z.marke ? (
                    <span id={`${id}-${z.id}-marke`} className="hv-badge hv-badge-info">
                      {z.marke}
                    </span>
                  ) : null}
                </span>
                {z.zusatz ? (
                  <span id={`${id}-${z.id}-zusatz`} className="hv-wertzeile-zusatz">
                    {z.zusatz}
                  </span>
                ) : null}
              </span>
              <Symbol name="stift" className="hv-wertzeile-stift" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

interface BlattProps {
  formular: SortenFormular;
  arten: readonly ArtZeile[];
  gruppen: readonly GruppeZeile[];
  /** Vorschlag der KI für «Neue Art» */
  vorschlag?: NeueArt | undefined;
  /** hergeleiteter Kulturtyp zu einer Art, damit das Blatt nach einem Wechsel zeigt, was gilt */
  kulturtypZu: (wahl: { artId?: string | undefined; neueArt?: NeueArt | undefined }) => Kulturtyp | undefined;
  fehler: readonly Feldfehler[];
  onUebernehmen: (a: Aenderung) => void;
  onSchliessen: () => void;
}

/** Blatt zu einem Wert; bei `key={wert}` beginnt es mit dem Stand des Formulars */
export function SaatgutWertBlatt({ wert, ...p }: BlattProps & { wert: WertId }) {
  switch (wert) {
    case 'sorte':
      return <SorteBlatt {...p} />;
    case 'gemuese':
      return <GemueseBlatt {...p} />;
    case 'keimart':
      return <KeimartBlatt {...p} />;
    case 'keimtemperatur':
      return <SpanneBlatt {...p} wert={wert} titel="Keimtemperatur" einheit="°C" min={0} max={45} />;
    case 'keimdauer':
      return <SpanneBlatt {...p} wert={wert} titel="Keimdauer" einheit="Tage" min={1} max={400} ganz />;
    case 'aussaat':
      return <AussaatBlatt {...p} />;
  }
}

function Auswahl({
  label,
  wert,
  onWahl,
  fehler,
  children,
}: {
  label: string;
  wert: string;
  onWahl: (wert: string) => void;
  fehler?: string | undefined;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className={fehler ? 'hv-field hv-field-error' : 'hv-field'}>
      <label className="hv-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="hv-field-box">
        <select
          id={id}
          className="hv-field-input"
          value={wert}
          aria-invalid={fehler ? true : undefined}
          aria-describedby={fehler ? `${id}-msg` : undefined}
          onChange={(ev) => onWahl(ev.target.value)}
        >
          {children}
        </select>
      </div>
      {fehler ? (
        <p id={`${id}-msg`} className="hv-field-msg hv-field-msg-error">
          {fehler}
        </p>
      ) : null}
    </div>
  );
}

function SorteBlatt({ formular, fehler, onUebernehmen, onSchliessen }: BlattProps) {
  const [name, setName] = useState(formular.tuete.name ?? '');
  return (
    <Blatt titel="Sorte" onSchliessen={onSchliessen}>
      <form
        className="hv-wertblatt"
        onSubmit={(ev) => {
          ev.preventDefault();
          onUebernehmen({ wert: 'sorte', name: name.trim() });
        }}
      >
        <TextField
          label="Name der Sorte"
          value={name}
          autoComplete="off"
          error={fehler.find((f) => f.feld === 'name')?.text}
          onChange={(ev) => setName(ev.target.value)}
        />
        <Button symbol="haken" type="submit" block>
          Übernehmen
        </Button>
      </form>
    </Blatt>
  );
}

const NEU = 'neu';

function GemueseBlatt(p: BlattProps) {
  const start = p.formular;
  const [wahl, setWahl] = useState(start.neueArt ? NEU : (start.artId ?? ''));
  const [neu, setNeu] = useState<NeueArt>(
    start.neueArt ?? p.vorschlag ?? { nameDe: '', nameWiss: '', kulturgruppeId: '' },
  );
  const [kulturtyp, setKulturtyp] = useState<Kulturtyp>();
  const startWahl = start.neueArt ? NEU : (start.artId ?? '');
  const gewechselt =
    wahl !== startWahl || (wahl === NEU && neu.kulturgruppeId !== (start.neueArt?.kulturgruppeId ?? ''));
  const gezeigt =
    kulturtyp ??
    (gewechselt ? p.kulturtypZu(wahl === NEU ? { neueArt: neu } : { artId: wahl }) : start.kulturtyp);
  const f = (feld: string) => p.fehler.find((x) => x.feld === feld)?.text;
  return (
    <Blatt titel="Gemüse" onSchliessen={p.onSchliessen}>
      <form
        className="hv-wertblatt"
        onSubmit={(ev) => {
          ev.preventDefault();
          p.onUebernehmen({
            wert: 'gemuese',
            ...(wahl === NEU
              ? { neueArt: { ...neu, nameDe: neu.nameDe.trim(), nameWiss: nameOhneAutor(neu.nameWiss) } }
              : wahl
                ? { artId: wahl }
                : {}),
            ...(kulturtyp ? { kulturtyp } : {}),
          });
        }}
      >
        <Auswahl label="Art" wert={wahl} onWahl={setWahl} fehler={f('art')}>
          <option value="">Art wählen</option>
          {p.arten.map((a) => (
            <option key={a.art_id} value={a.art_id}>
              {a.name_de}
            </option>
          ))}
          <option value={NEU}>Neue Art</option>
        </Auswahl>
        {wahl === NEU ? (
          <>
            <TextField
              label="Deutscher Name"
              value={neu.nameDe}
              autoComplete="off"
              error={f('neueArt.nameDe')}
              onChange={(ev) => setNeu({ ...neu, nameDe: ev.target.value })}
            />
            <TextField
              label="Botanischer Name"
              value={neu.nameWiss}
              autoComplete="off"
              error={f('neueArt.nameWiss')}
              onChange={(ev) => setNeu({ ...neu, nameWiss: ev.target.value })}
            />
            <Auswahl
              label="Pflanzengruppe"
              wert={neu.kulturgruppeId}
              onWahl={(w) => setNeu({ ...neu, kulturgruppeId: w })}
              fehler={f('neueArt.kulturgruppeId')}
            >
              <option value="">Pflanzengruppe wählen</option>
              {p.gruppen.map((g) => (
                <option key={g.kulturgruppe_id} value={g.kulturgruppe_id}>
                  {g.name ?? g.kulturgruppe_id}
                </option>
              ))}
            </Auswahl>
          </>
        ) : null}
        <p className="hv-field-label" aria-hidden="true">
          Kulturtyp
        </p>
        <Choice
          label="Kulturtyp"
          zeile
          einzeln
          segmente
          optionen={KULTURTYPEN}
          gewaehlt={gezeigt ? [gezeigt] : []}
          onWahl={(w) => setKulturtyp(w as Kulturtyp)}
        />
        {f('kulturtyp') ? <p className="hv-field-msg hv-field-msg-error">{f('kulturtyp')}</p> : null}
        <Button symbol="haken" type="submit" block>
          Übernehmen
        </Button>
      </form>
    </Blatt>
  );
}

const KEIMARTEN: { wert: string; text: string; symbol?: SymbolName }[] = [
  { wert: 'licht', text: 'Lichtkeimer', symbol: 'licht' },
  { wert: 'dunkel', text: 'Dunkelkeimer', symbol: 'dunkel' },
  { wert: '', text: 'Keine Angabe' },
];

function KeimartBlatt({ formular, onUebernehmen, onSchliessen }: BlattProps) {
  const jetzt = formular.tuete.keimart ?? '';
  return (
    <Blatt titel="Keimart" onSchliessen={onSchliessen}>
      <div className="hv-wertblatt">
        {KEIMARTEN.map((k) => (
          <Button
            key={k.text}
            block
            variant={k.wert === jetzt ? 'primary' : 'secondary'}
            aria-pressed={k.wert === jetzt}
            onClick={() => onUebernehmen({ wert: 'keimart', keimart: k.wert })}
          >
            {k.symbol ? <Symbol name={k.symbol} /> : null}
            {k.text}
          </Button>
        ))}
      </div>
    </Blatt>
  );
}

function SpanneBlatt({
  formular,
  wert,
  titel,
  einheit,
  min,
  max,
  ganz,
  onUebernehmen,
  onSchliessen,
}: BlattProps & {
  wert: 'keimtemperatur' | 'keimdauer';
  titel: string;
  einheit: string;
  min: number;
  max: number;
  ganz?: boolean;
}) {
  const [[von, bis], setSpanne] = useState(() => teileVon(formular.tuete[wert]));
  const [fehler, setFehler] = useState<string>();
  function pruefen() {
    const a = von.trim().replace(',', '.');
    const b = bis.trim().replace(',', '.');
    if (a === '' && b === '') return onUebernehmen({ wert, spanne: '' });
    const unten = a || b;
    const oben = b || a;
    const muster = ganz ? /^\d+$/ : /^\d+(\.\d+)?$/;
    const gut = (w: string) => muster.test(w) && Number(w) >= min && Number(w) <= max;
    if (!gut(unten) || !gut(oben) || Number(unten) > Number(oben)) {
      setFehler(`${ganz ? 'Ganze Zahlen' : 'Zahlen'} von ${String(min)} bis ${String(max)}, kleinere zuerst`);
      return;
    }
    onUebernehmen({ wert, spanne: Number(unten) === Number(oben) ? unten : `${unten}-${oben}` });
  }
  const modus = ganz ? 'numeric' : 'decimal';
  return (
    <Blatt titel={titel} onSchliessen={onSchliessen}>
      <form
        className="hv-wertblatt"
        onSubmit={(ev) => {
          ev.preventDefault();
          pruefen();
        }}
      >
        <div className="hv-wertblatt-paar">
          <TextField
            label="von"
            unit={einheit}
            inputMode={modus}
            autoComplete="off"
            value={von}
            onChange={(ev) => setSpanne([ev.target.value, bis])}
          />
          <TextField
            label="bis"
            unit={einheit}
            inputMode={modus}
            autoComplete="off"
            value={bis}
            onChange={(ev) => setSpanne([von, ev.target.value])}
          />
        </div>
        {fehler ? (
          <p className="hv-field-msg hv-field-msg-error" role="alert">
            {fehler}
          </p>
        ) : null}
        <Button symbol="haken" type="submit" block>
          Übernehmen
        </Button>
      </form>
    </Blatt>
  );
}

function AussaatBlatt({ formular, onUebernehmen, onSchliessen }: BlattProps) {
  const [[von, bis], setSpanne] = useState(() => teileVon(formular.tuete.aussaatfenster));
  const monate = (
    <>
      <option value="">keine Angabe</option>
      {MONATE.map((m, i) => (
        <option key={m} value={String(i + 1)}>
          {m}
        </option>
      ))}
    </>
  );
  return (
    <Blatt titel="Aussaat" onSchliessen={onSchliessen}>
      <form
        className="hv-wertblatt"
        onSubmit={(ev) => {
          ev.preventDefault();
          const a = von || bis;
          const b = bis || von;
          onUebernehmen({ wert: 'aussaat', spanne: a === b ? a : `${a}-${b}` });
        }}
      >
        <div className="hv-wertblatt-paar">
          <Auswahl label="von" wert={von} onWahl={(w) => setSpanne([w, bis])}>
            {monate}
          </Auswahl>
          <Auswahl label="bis" wert={bis} onWahl={(w) => setSpanne([von, w])}>
            {monate}
          </Auswahl>
        </div>
        <Button symbol="haken" type="submit" block>
          Übernehmen
        </Button>
      </form>
    </Blatt>
  );
}
