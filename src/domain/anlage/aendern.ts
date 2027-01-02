// Gefäss ändern, Box- oder Deckeltausch und Leeren (UC3 Ändern, R8.3, R9.3, Ablauf «Gefäss leeren»; Plan 21).
// Ohne Update im Schreibweg: Korrektur = Storno plus neue Zeile, neue Belegung = Storno, geschlossene Kopie und
// neue Zeile ab jetzt (Plan 21 A1). Rein: IDs und jetzt von aussen.
import type { Schritt, Verstoss, Vorgang } from '../datenpfad/erfassung.ts';
import type { Betriebsart } from './anlegen.ts';
import {
  belegungFelder,
  intervallePruefen,
  toepfe,
  toepfeAngleichen,
  topfgroesseErlaubt,
  TOPFGROESSE_GRUND,
  volumenPasst,
  type Intervalle,
} from './erfassen.ts';
import { deckelBelegung, topfOrt } from '../pflanzung/topf.ts';
import { sorteDesSatzes } from '../sorten/titel.ts';
import {
  deckeltyp,
  gefaessAm,
  gefaessmodell,
  zeilen,
  type AnlageZeile,
  type PlatzZeile,
  type Teile,
} from './teile.ts';

export interface Lochbild {
  topfdurchmesser_mm: number;
  loecher_je_reihe: readonly number[];
}

/** gleich = gleiche Lochzahl und gleiche Topfgrösse; die Aufteilung in Reihen zählt nicht (Plan 21 A8) */
export function lochbildGleich(a: Lochbild, b: Lochbild): boolean {
  const zahl = (l: Lochbild) => l.loecher_je_reihe.reduce((x, y) => x + y, 0);
  return a.topfdurchmesser_mm === b.topfdurchmesser_mm && zahl(a) === zahl(b);
}

export interface PflanzeAmPlatz {
  art: 'pflanzung' | 'reservierung';
  pflanzungId: string;
  satzId: string;
}

/**
 * Aktive Pflanzungen am Platz (Ortsereignis, sonst Ort des Satzes) und aktive Reservierungen auf Töpfe mit
 * Heimplatz hier (Plan 21 «Pflanzen am Platz»).
 */
export function pflanzenAmPlatz(teile: Teile, platzId: string): PflanzeAmPlatz[] {
  const saetze = zeilen<{
    id: string;
    anzuchtort_platz_id: string | null;
    direktsaat_platz_id: string | null;
    storniert_am: string | null;
  }>(teile, 'satz').filter((s) => s.storniert_am === null);
  const satzOrt = new Map(saetze.map((s) => [s.id, s.anzuchtort_platz_id ?? s.direktsaat_platz_id]));
  const zustaende = zeilen<{
    pflanzung_id: string;
    satz_id: string;
    status: string;
    platz_id: string | null;
  }>(teile, 'v_pflanzung_zustand').filter((p) => p.status === 'aktiv');
  const ergebnis: PflanzeAmPlatz[] = zustaende
    .filter((p) => (p.platz_id ?? satzOrt.get(p.satz_id)) === platzId)
    .map((p) => ({ art: 'pflanzung', pflanzungId: p.pflanzung_id, satzId: p.satz_id }));
  const toepfeHier = new Set(
    zeilen<{ id: string; heim_platz_id: string; storniert_am: string | null }>(teile, 'netztopf')
      .filter((n) => n.storniert_am === null && n.heim_platz_id === platzId)
      .map((n) => n.id),
  );
  // Töpfe mit Heimplatz hier, die mit einer aktiven Pflanzung anderswo stehen (Prüfer Runde 1, Befund 7)
  for (const z of zustaende)
    if (
      (z as { netztopf_id?: string | null }).netztopf_id &&
      toepfeHier.has(String((z as { netztopf_id?: string | null }).netztopf_id)) &&
      !ergebnis.some((e) => e.pflanzungId === z.pflanzung_id)
    )
      ergebnis.push({ art: 'pflanzung', pflanzungId: z.pflanzung_id, satzId: z.satz_id });
  const satzVon = new Map(
    zeilen<{ id: string; satz_id: string }>(teile, 'pflanzung').map((p) => [p.id, p.satz_id]),
  );
  for (const z of zustaende) if (!satzVon.has(z.pflanzung_id)) satzVon.set(z.pflanzung_id, z.satz_id);
  for (const r of zeilen<{ pflanzung_id: string; netztopf_id: string; storniert_am?: string | null }>(
    teile,
    'v_reservierung_aktiv',
  ))
    if ((r.storniert_am ?? null) === null && toepfeHier.has(r.netztopf_id))
      ergebnis.push({
        art: 'reservierung',
        pflanzungId: r.pflanzung_id,
        satzId: satzVon.get(r.pflanzung_id) ?? '',
      });
  return ergebnis;
}

/** Sorten der Sätze mit Gemüse, ohne Wiederholung */
export function sortenDer(teile: Teile, satzIds: readonly string[]): string[] {
  return [...new Set(satzIds.map((id) => sorteDesSatzes(teile, id) ?? 'Satz'))];
}

/**
 * Töpfe ohne Pflanze zwischen diesem und einem anderen Gefäss, mit Kennung und Ort. Das Angleichen der Töpfe ergäbe mit
 * einem fremden hier zwei Töpfe im selben Loch oder nähme ihm das Loch; ein eigener anderswo verschwände still von dort
 * (Plan 405 A2, Plan 407).
 */
function toepfeUnterwegs(teile: Teile, platzId: string): string[] {
  return deckelBelegung(teile, platzId).flatMap((l) => {
    const ort = l.netztopfId && l.zustand !== 'belegt' ? topfOrt(teile, l.netztopfId) : undefined;
    if (!ort) return [];
    if (ort.platzId === platzId && ort.heimPlatzId !== platzId)
      return [`Topf ${ort.kennung} steht noch in Loch ${String(l.lochNr)}`];
    return l.abwesend && ort.platzId !== platzId
      ? [`Topf ${l.abwesend.replace(' auf ', ' steht noch auf ')}`]
      : [];
  });
}

/** Deckel auf ein anderes Lochbild nur ohne Pflanzen und ohne Töpfe zwischen zwei Gefässen (R8.3, UC3-AK6, Plan 407) */
export function deckeltauschPruefen(teile: Teile, platzId: string, deckeltypId: string): Verstoss[] {
  const alt = gefaessAm(teile, platzId);
  const vorher = alt?.deckeltyp_id ? deckeltyp(teile, alt.deckeltyp_id) : undefined;
  const nachher = deckeltyp(teile, deckeltypId);
  if (!nachher) return [{ feld: 'deckel', grund: 'Wähle einen Deckel oder eine Platte.' }];
  if (vorher && lochbildGleich(vorher, nachher)) return [];
  const pflanzen = pflanzenAmPlatz(teile, platzId);
  if (pflanzen.length === 0) {
    const unterwegs = toepfeUnterwegs(teile, platzId);
    return unterwegs.length > 0
      ? [{ feld: 'deckel', grund: `Deckeltausch gesperrt: ${unterwegs.join(', ')}` }]
      : [];
  }
  const sorten = sortenDer(
    teile,
    pflanzen.map((p) => p.satzId),
  );
  return [
    { feld: 'deckel', grund: `Deckeltausch gesperrt: im Gefäss stehen Pflanzen (${sorten.join(', ')})` },
  ];
}

const umschaltenGesperrt = (grund: string): Verstoss => ({
  feld: 'feste_dosis',
  grund: `Station umschalten gesperrt: ${grund}`,
});

/**
 * Feste Dosis (Station) ein- oder ausschalten (Plan 405, ST-AK6): Das Gefäss wechselt die Rolle zwischen Zielgefäss und
 * Station. Gesperrt, solange Pflanzen, Reservierungen oder fremde Töpfe am Gefäss hängen, auch bei 5 cm: ein Sämling
 * stünde sonst ohne Topf im Zielgefäss. Leer, wenn der Wert dem Stand gleicht.
 */
export function festeDosisPruefen(teile: Teile, platzId: string, festeDosis: boolean): Verstoss[] {
  const alt = gefaessAm(teile, platzId);
  if (!alt || (alt.feste_dosis ?? false) === festeDosis) return [];
  const anlageId = zeilen<PlatzZeile>(teile, 'platz').find((p) => p.id === platzId)?.anlage_id;
  const anlage = zeilen<AnlageZeile>(teile, 'anlage').find((a) => a.id === anlageId);
  if (festeDosis && anlage?.direktsaat_je_loch === true)
    return [{ feld: 'feste_dosis', grund: 'In einer Anlage mit Direktsaat je Loch gibt es keine Station.' }];
  const f: Verstoss[] = [];
  // je Satz und Art einmal, wie entfernenPruefen()
  const saetze = new Map(pflanzenAmPlatz(teile, platzId).map((p) => [`${p.satzId}|${p.art}`, p]));
  if (saetze.size > 0) {
    const wer = [...saetze.values()].map(
      (p) =>
        `${sortenDer(teile, [p.satzId])[0] ?? 'Satz'} ${p.art === 'reservierung' ? 'reserviert' : 'im Gefäss'}`,
    );
    f.push(umschaltenGesperrt(`zuerst umsetzen oder beenden (${wer.join(', ')})`));
  }
  const unterwegs = toepfeUnterwegs(teile, platzId);
  if (unterwegs.length > 0) f.push(umschaltenGesperrt(unterwegs.join(', ')));
  return f;
}

/** Hinweis zur laufenden Lösung beim Umschalten (Plan 405 A4); nur mit Lösung und abweichendem Wert */
export function festeDosisHinweis(teile: Teile, platzId: string, festeDosis: boolean): string | undefined {
  const alt = gefaessAm(teile, platzId);
  if (!alt || (alt.feste_dosis ?? false) === festeDosis) return undefined;
  const fuell = zeilen<{ platz_id: string; fuellzustand: string }>(teile, 'v_fuellzustand').find(
    (z) => z.platz_id === platzId,
  )?.fuellzustand;
  if (fuell !== 'loesung') return undefined;
  return festeDosis
    ? 'Die Lösung bleibt. Ab jetzt gilt das Kontrollband der Station, die feste Dosis ab dem nächsten Ansatz.'
    : 'Die Lösung bleibt. Ab dem nächsten Ansatz rechnet der Düngerrechner nach den Pflanzen im Gefäss.';
}

export interface Aenderung {
  intervalle?: Partial<Intervalle>;
  naechsterWechselAm?: string | null;
  betriebsvolumenL?: number;
  betriebsart?: Betriebsart;
  festeDosis?: boolean;
  luftpumpe?: 'P1' | 'P2' | 'P3' | 'P4' | null;
  gefaessmodellId?: string;
  deckeltypId?: string;
}

type Alt = NonNullable<ReturnType<typeof gefaessAm>>;

interface Belegung {
  gefaessmodell_id: string;
  deckeltyp_id: string;
  betriebsart: Betriebsart;
  feste_dosis: boolean;
  luftpumpe: string | null;
  betriebsvolumen_l: number;
  intervall_messen_d: number | null;
  intervall_nachfuellen_d: number | null;
  intervall_wechseln_d: number | null;
  naechster_wechsel_am: string | null;
}

function zusammen(alt: Alt, a: Aenderung): Belegung {
  const i = a.intervalle ?? {};
  return {
    gefaessmodell_id: a.gefaessmodellId ?? alt.gefaessmodell_id,
    deckeltyp_id: a.deckeltypId ?? alt.deckeltyp_id ?? '',
    betriebsart: a.betriebsart ?? (alt.betriebsart as Betriebsart),
    feste_dosis: a.festeDosis ?? alt.feste_dosis ?? false,
    luftpumpe: a.luftpumpe !== undefined ? a.luftpumpe : (alt.luftpumpe ?? null),
    betriebsvolumen_l: a.betriebsvolumenL ?? Number(alt.betriebsvolumen_l),
    intervall_messen_d: i.messenD !== undefined ? i.messenD : alt.intervall_messen_d,
    intervall_nachfuellen_d:
      i.nachfuellenD !== undefined ? i.nachfuellenD : (alt.intervall_nachfuellen_d ?? null),
    intervall_wechseln_d: i.wechselnD !== undefined ? i.wechselnD : alt.intervall_wechseln_d,
    naechster_wechsel_am:
      a.naechsterWechselAm !== undefined ? a.naechsterWechselAm : (alt.naechster_wechsel_am ?? null),
  };
}

export function aenderungPruefen(teile: Teile, platzId: string, a: Aenderung): Verstoss[] {
  const alt = gefaessAm(teile, platzId);
  if (!alt) return [{ feld: 'gefaess', grund: 'Kein Gefäss an diesem Platz.' }];
  const b = zusammen(alt, a);
  const f: Verstoss[] = [];
  if (a.deckeltypId !== undefined && a.deckeltypId !== alt.deckeltyp_id)
    f.push(...deckeltauschPruefen(teile, platzId, a.deckeltypId));
  // R9.3 wie beim Erfassen (Plan 327, Prüfer Runde 1 Befund 1): kein 40-mm-Deckel ausserhalb des Atlas
  const deckel = b.deckeltyp_id ? deckeltyp(teile, b.deckeltyp_id) : undefined;
  const anlageId = zeilen<PlatzZeile>(teile, 'platz').find((p) => p.id === platzId)?.anlage_id ?? '';
  if (deckel && !topfgroesseErlaubt(teile, anlageId, deckel.topfdurchmesser_mm, b.feste_dosis === true))
    f.push({ feld: 'topfgroesse', grund: TOPFGROESSE_GRUND });
  const modell = gefaessmodell(teile, b.gefaessmodell_id);
  if (!modell || !volumenPasst(b.betriebsvolumen_l, modell))
    f.push({
      feld: 'betriebsvolumen',
      grund: 'Betriebsvolumen muss kleiner sein als der Innenraum der Box.',
    });
  f.push(
    ...intervallePruefen(b.betriebsart, {
      messenD: b.intervall_messen_d ?? 0,
      nachfuellenD: b.intervall_nachfuellen_d,
      wechselnD: b.intervall_wechseln_d,
    }),
  );
  if (b.feste_dosis && b.betriebsart !== 'konstantpegel')
    f.push({ feld: 'feste_dosis', grund: 'Feste Dosis nur bei Konstantpegel.' });
  // auch wenn erst die neue Betriebsart die feste Dosis ausschaltet (Plan 405)
  f.push(...festeDosisPruefen(teile, platzId, b.feste_dosis));
  return f;
}

/** neue Belegung (Konzept 8.2): Volumen, Betriebsart, feste Dosis (Plan 405 A1), Box oder Deckel; sonst Korrektur */
function neueBelegung(alt: Alt, b: Belegung): boolean {
  return (
    b.betriebsvolumen_l !== Number(alt.betriebsvolumen_l) ||
    b.betriebsart !== alt.betriebsart ||
    b.feste_dosis !== (alt.feste_dosis ?? false) ||
    b.gefaessmodell_id !== alt.gefaessmodell_id ||
    b.deckeltyp_id !== (alt.deckeltyp_id ?? '')
  );
}

const zeile = (tabelle: Schritt['tabelle'], id: string, felder: Record<string, unknown>): Schritt => ({
  art: 'neu',
  tabelle,
  felder: { client_id: id, id, ...felder },
});

export function aenderungVorgang(
  teile: Teile,
  platzId: string,
  a: Aenderung,
  ids: () => string,
  jetzt: Date,
): Vorgang {
  const alt = gefaessAm(teile, platzId);
  if (!alt) return [];
  const iso = jetzt.toISOString();
  const b = zusammen(alt, a);
  const basis = belegungFelder(alt);
  const schritte: Schritt[] = [
    { art: 'storno', tabelle: 'gefaess', clientId: alt.client_id ?? alt.id, grund: 'korrektur' },
  ];
  if (!neueBelegung(alt, b)) {
    schritte.push(
      zeile('gefaess', ids(), { ...basis, ...b, gueltig_von: alt.gueltig_von, gueltig_bis: null }),
    );
    return schritte;
  }
  schritte.push(zeile('gefaess', ids(), { ...basis, gueltig_bis: iso }));
  schritte.push(zeile('gefaess', ids(), { ...basis, ...b, gueltig_von: iso, gueltig_bis: null }));
  const deckelNeu = b.deckeltyp_id !== (alt.deckeltyp_id ?? '');
  // Töpfe nach dem Endstand: eine 8-cm-Station trägt keine eigenen (Plan 21 A5, Plan 405)
  if (deckelNeu || b.feste_dosis !== (alt.feste_dosis ?? false)) {
    const platz = zeilen<PlatzZeile>(teile, 'platz').find((p) => p.id === platzId);
    const deckel = deckeltyp(teile, b.deckeltyp_id);
    if (platz && deckel)
      schritte.push(...toepfeAngleichen(teile, platz, toepfe(platz.kennung, deckel, b.feste_dosis), ids));
  }
  // Box- oder Deckeltausch setzt den Prüfstatus zurück (R9.3)
  if (deckelNeu || b.gefaessmodell_id !== alt.gefaessmodell_id)
    schritte.push(
      zeile('ereignis', ids(), { typ: 'box_deckel_tausch', platz_id: platzId, gilt_ab: iso, daten: {} }),
    );
  return schritte;
}

/** Ablauf «Gefäss leeren» (R5.4): Ereignis geleert */
export function leerenVorgang(platzId: string, id: string, jetzt: Date): Vorgang {
  return [
    zeile('ereignis', id, { typ: 'geleert', platz_id: platzId, gilt_ab: jetzt.toISOString(), daten: {} }),
  ];
}
