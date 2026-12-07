// Verlaufskurven im Gefäss (Issue #346, Plan 346; VV-AK3): Messungen → Punkte, Linienstücke, Band, Marken, Richtung,
// Lage und zugänglicher Name. Rein: `jetzt` und Zeitzone als Parameter, Werte in ganzen Hundertsteln (G3).
// x und y sind Anteile von 0 bis 1 (x: Zeit auf der Achse, y: 0 unten, 1 oben auf der Skala); das Zeichnen
// übernimmt der Baustein `Verlaufskurve`.
import { inHundertstel, type Band, type Hundertstel } from '../bewertung/bewertung.ts';
import { bewertungsband } from '../bewertung/sollband.ts';
import type { Teile } from '../teile.ts';
import { kalendertag, tagKurz, type Zeitzone } from '../zeit.ts';
import type { Groesse } from './eingabe.ts';

export interface KurvenWert {
  /** Zeitpunkt der Messung in Millisekunden */
  zeit: number;
  /** fehlt der Wert, unterbricht er die Linie */
  wert: Hundertstel | undefined;
  unsicher: boolean;
}

export interface KurvenPunkt {
  x: number;
  y: number;
  wert: Hundertstel;
  unsicher: boolean;
  /** der Wert liegt ausserhalb der Skala und steht an ihrem Rand */
  geklemmt?: 'oben' | 'unten';
}

export type Richtung = 'steigt' | 'faellt' | 'gleich';
export type Lage = 'im' | 'ueber' | 'unter';

export interface Kurve {
  groesse: Groesse;
  skala: Band;
  /** Zielbereich als Anteil der Skala; ohne Zielbereich kein Band */
  band?: { von: number; bis: number };
  punkte: KurvenPunkt[];
  /** Stücke aufeinanderfolgender Punkte; ein fehlender Wert beginnt ein neues Stück */
  linien: KurvenPunkt[][];
  marken: { x: number; text: string }[];
  letzter: { wert: Hundertstel; text: string };
  richtung?: Richtung;
  lage?: Lage;
  /** «pH 6.00, steigt, im Zielbereich» */
  name: string;
}

const BEZEICHNUNG: Readonly<Record<Groesse, string>> = { ph: 'pH', ec: 'EC', temperatur: 'Wassertemperatur' };
const EINHEIT: Readonly<Record<Groesse, string>> = { ph: '', ec: ' mS/cm', temperatur: ' °C' };
const RICHTUNG_TEXT: Readonly<Record<Richtung, string>> = {
  steigt: 'steigt',
  faellt: 'fällt',
  gleich: 'gleich',
};
const LAGE_TEXT: Readonly<Record<Lage, string>> = {
  im: 'im Zielbereich',
  ueber: 'über dem Zielbereich',
  unter: 'unter dem Zielbereich',
};

/** Stellen wie in der Tabelle des Verlaufs: pH und EC zwei, °C eine */
export function kurvenText(groesse: Groesse, wert: Hundertstel): string {
  return (wert / 100).toFixed(groesse === 'temperatur' ? 1 : 2);
}

/** Skala: Band ± eine Bandbreite wie die Spur der Messmaske (Plan 26 A19); ohne Band die Werte mit Rand (A4) */
function skalaAus(werte: readonly Hundertstel[], band: Band | undefined): Band {
  if (band) {
    const breite = Math.max(band.max - band.min, 10);
    return { min: band.min - breite, max: band.max + breite };
  }
  const min = Math.min(...werte);
  const max = Math.max(...werte);
  const rand = Math.max(Math.round((max - min) / 4), 10);
  return { min: min - rand, max: max + rand };
}

export function kurve(
  groesse: Groesse,
  werte: readonly KurvenWert[],
  band: Band | undefined,
  marken: readonly { zeit: number; text: string }[],
  achse: { von: number; bis: number },
): Kurve | undefined {
  const reihe = [...werte].sort((a, b) => a.zeit - b.zeit);
  const vorhanden = reihe.flatMap((w) => (w.wert === undefined ? [] : [w.wert]));
  const letzterWert = vorhanden.at(-1);
  if (letzterWert === undefined) return undefined;

  const skala = skalaAus(vorhanden, band);
  const hoehe = skala.max - skala.min;
  const dauer = achse.bis - achse.von;
  const x = (zeit: number) => (dauer > 0 ? Math.min(1, Math.max(0, (zeit - achse.von) / dauer)) : 0.5);
  const y = (wert: Hundertstel) => Math.min(1, Math.max(0, (wert - skala.min) / hoehe));

  const punkte: KurvenPunkt[] = [];
  const linien: KurvenPunkt[][] = [];
  let stueck: KurvenPunkt[] | undefined;
  for (const w of reihe) {
    if (w.wert === undefined) {
      stueck = undefined;
      continue;
    }
    const punkt: KurvenPunkt = {
      x: x(w.zeit),
      y: y(w.wert),
      wert: w.wert,
      unsicher: w.unsicher,
      ...(w.wert > skala.max
        ? { geklemmt: 'oben' as const }
        : w.wert < skala.min
          ? { geklemmt: 'unten' as const }
          : {}),
    };
    punkte.push(punkt);
    if (!stueck) {
      stueck = [];
      linien.push(stueck);
    }
    stueck.push(punkt);
  }

  const vorletzter = vorhanden.at(-2);
  const richtung: Richtung | undefined =
    vorletzter === undefined
      ? undefined
      : letzterWert > vorletzter
        ? 'steigt'
        : letzterWert < vorletzter
          ? 'faellt'
          : 'gleich';
  const lage: Lage | undefined = !band
    ? undefined
    : letzterWert > band.max
      ? 'ueber'
      : letzterWert < band.min
        ? 'unter'
        : 'im';
  const text = kurvenText(groesse, letzterWert);
  const name = [
    `${BEZEICHNUNG[groesse]} ${text}${EINHEIT[groesse]}`,
    ...(richtung ? [RICHTUNG_TEXT[richtung]] : []),
    ...(lage ? [LAGE_TEXT[lage]] : []),
  ].join(', ');

  return {
    groesse,
    skala,
    ...(band ? { band: { von: y(band.min), bis: y(band.max) } } : {}),
    punkte,
    linien,
    marken: marken
      .filter((m) => m.zeit >= achse.von && m.zeit <= achse.bis)
      .map((m) => ({ x: x(m.zeit), text: m.text })),
    letzter: { wert: letzterWert, text },
    ...(richtung ? { richtung } : {}),
    ...(lage ? { lage } : {}),
    name,
  };
}

interface Messzeile {
  id: string;
  platz_id: string | null;
  ph: number | string | null;
  ec: number | string | null;
  temperatur: number | string | null;
  gilt_ab: string;
  storniert_am: string | null;
}
interface Ansatzzeile {
  platz_id: string;
  typ: string;
  status?: string;
  begonnen_am: string;
  storniert_am: string | null;
}

/** höchstens die letzten 14 Tage (Issue #346, A1) */
const FENSTER_MS = 14 * 86_400_000;
const MARKE: Readonly<Record<string, string>> = { neuansatz: 'Ansatz', teilwechsel: 'Teilwechsel' };
const GROESSEN: readonly Groesse[] = ['ph', 'ec', 'temperatur'];

export interface Verlaufskurven {
  /** «24.11. bis 4.12.» */
  zeitraum: string;
  kurven: Kurve[];
}

/**
 * Kurven für pH, EC und Wassertemperatur eines Platzes über die Messungen seit dem letzten Neuansatz oder
 * Teilwechsel, höchstens die letzten 14 Tage. Weniger als zwei Messungen im Fenster: keine Kurven (A2).
 * Band aus dem Sollband der Bewertung; ohne Sollband kein Band (A5).
 */
export function verlaufskurven(
  teile: Teile,
  platzId: string,
  jetzt: Date,
  zeitzone: Zeitzone,
): Verlaufskurven | undefined {
  const bis = jetzt.getTime();
  const wechsel = ((teile['naehrloesungsansatz'] ?? []) as readonly Ansatzzeile[])
    .filter(
      (a) =>
        a.platz_id === platzId &&
        a.storniert_am === null &&
        a.status !== 'abgebrochen' &&
        MARKE[a.typ] !== undefined &&
        Date.parse(a.begonnen_am) <= bis,
    )
    .map((a) => ({ zeit: Date.parse(a.begonnen_am), typ: a.typ }))
    .sort((a, b) => a.zeit - b.zeit);
  const ab = Math.max(wechsel.at(-1)?.zeit ?? Number.NEGATIVE_INFINITY, bis - FENSTER_MS);

  const unsicher = new Set(
    ((teile['v_messung_unsicher'] ?? []) as readonly { messung_id: string }[]).map((u) => u.messung_id),
  );
  const messungen = ((teile['messung'] ?? []) as readonly Messzeile[])
    .filter((m) => m.platz_id === platzId && m.storniert_am === null)
    .map((m) => ({ m, zeit: Date.parse(m.gilt_ab) }))
    .filter((e) => e.zeit >= ab && e.zeit <= bis)
    .sort((a, b) => a.zeit - b.zeit);
  const erste = messungen[0];
  const letzte = messungen.at(-1);
  if (!erste || !letzte || messungen.length < 2) return undefined;

  const tag = (zeit: number) => tagKurz(kalendertag(new Date(zeit), zeitzone));
  const marken = wechsel
    .filter((w) => w.zeit >= ab)
    .map((w) => ({ zeit: w.zeit, text: `${MARKE[w.typ] ?? 'Ansatz'} ${tag(w.zeit)}` }));
  const achse = { von: Math.min(erste.zeit, marken[0]?.zeit ?? erste.zeit), bis: letzte.zeit };

  const sollband = bewertungsband(teile, platzId, jetzt);
  const gesetzt = (w: number | string | null): w is number | string =>
    w !== null && w !== '' && Number.isFinite(Number(w));
  const kurven = GROESSEN.flatMap((groesse) => {
    const k = kurve(
      groesse,
      messungen.map(({ m, zeit }) => {
        const roh = m[groesse];
        return { zeit, wert: gesetzt(roh) ? inHundertstel(roh) : undefined, unsicher: unsicher.has(m.id) };
      }),
      sollband?.[groesse],
      marken,
      achse,
    );
    return k ? [k] : [];
  });
  if (kurven.length === 0) return undefined;
  return { zeitraum: `${tag(achse.von)} bis ${tag(achse.bis)}`, kurven };
}
