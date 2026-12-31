// Fall des Auftrags zu Issue #388 (Plan 388 Testliste, Entscheid 0058): Anzuchtbox A3 (box_dunkel) mit Vilma F1 auf den
// Würfeln 1 und 2 (1.1, 1.2), Prairie Fire soll auf 1.3 und 1.4. Baut auf tests/fixtures/saeen.ts auf, ohne diese Datei
// zu ändern (Plan 388 A11). Sortennamen aus data/stammdaten/sorten.csv, keine Personendaten. Gemeinsam für Unit und E2E.
//
// Werte, auf die die Tests rechnen:
// - WAHL_JETZT Do 7.1.2027 09:00 Zürich; Vilma gesät am 4.1. (Tag 3), Phase Keimung, ohne Prüfung: die Keimprüfung ist
//   offen (keimungOffen(), Grundlage von gefaessAnsicht().pflanzen[].keimung und damit von «Keimung prüfen»).
// - Vilma F1 (Tomate, dunkel nach Entscheid 0056, Keimdauer wie Ochsenherz) mit Packung 0.85; Prairie Fire (Chili,
//   dunkel, Keimdauer wie Cayenne) mit Packung 0.7: ohne Ziel schlägt R12 genau 2 Schwämme vor (Empfehlung der Art
//   2/3/1), R6.4 vergibt daneben die ganz freie Reihe 2: 2.1 und 2.2 (Würfel 6 und 7) wie in Tims Fall.
// - Option `nichtFaellig` (A12, Abweichung vom Plan, siehe Kopf von tests/unit/wuerfelwahl.test.ts): «Keimung prüfen»
//   hängt nicht am Saatdatum, sondern an offenen Schwämmen (keimungOffen()); ein Saatdatum am selben Tag liesse die
//   Prüfung offen. Die Option setzt Vilma daher in die Phase Anzucht (gekeimt, noch in der Box, ohne Prüfwert): dann
//   ist keine Prüfung offen, der Text heisst «Anzucht · Tag 3».
// - Option `ohneWuerfelplatz`: Satz Cayenne in A3 vom 5.1. mit 2 Pflanzungen ohne wuerfel_nr (Altbestand); Phase
//   Keimung, Prüfung offen.
import { platzId, uid, type Teile } from './regal.ts';
import { inDerBox, PACKUNG, saatTeile, SORTE } from './saeen.ts';

type Zeile = Record<string, unknown>;

export const WAHL_JETZT = new Date('2027-01-07T08:00:00Z');
export const VILMA_SAAT = '2027-01-04';

export const SORTE_W = { vilma: uid('26', 40), prairie: uid('26', 41) } as const;
export const PACKUNG_W = { vilma: uid('29', 40), prairie: uid('29', 41) } as const;
export const SATZ_W = { vilma: uid('27', 40), cayenne: uid('27', 41) } as const;
/** Pflanzungen aus inDerBox(): uid('28', satzNr · 100 + k) */
export const PFLANZUNG_W = {
  vilma11: uid('28', 4001),
  vilma12: uid('28', 4002),
  cayenne1: uid('28', 4101),
  cayenne2: uid('28', 4102),
} as const;

export const A3 = platzId('A3');

interface Neusorte {
  zeile: number;
  id: string;
  packung: string;
  name: string;
  art_id: string;
  keimdauer: [number, number, number];
  keimtemp: [number, number, number];
  rate: number;
}

const NEU: Neusorte[] = [
  {
    zeile: 40,
    id: SORTE_W.vilma,
    packung: PACKUNG_W.vilma,
    name: 'Vilma F1',
    art_id: 'solanum_lycopersicum',
    keimdauer: [5, 7, 10],
    keimtemp: [20, 24, 28],
    rate: 0.85,
  },
  {
    zeile: 41,
    id: SORTE_W.prairie,
    packung: PACKUNG_W.prairie,
    name: 'Prairie Fire',
    art_id: 'capsicum_annuum',
    keimdauer: [7, 10, 14],
    keimtemp: [22, 26, 30],
    rate: 0.7,
  },
];

/** Vilma F1 und Prairie Fire mit Sollwerten (Keimart dunkel) und je einer Packung in die Teile */
export function sortenW(t: Teile): void {
  for (const s of NEU) {
    (t['sorte'] ??= []).push({
      id: uid('25', s.zeile),
      sorte_id: s.id,
      name: s.name,
      art_id: s.art_id,
      kulturtyp: 'frucht',
      gueltig_bis: null,
    });
    const sollwert = (groesse: string, w: Zeile) => ({
      sorte_id: s.id,
      phase: 'keimung',
      groesse,
      wert_min: null,
      wert_typ: null,
      wert_max: null,
      text_wert: null,
      herkunft_ebene: 'sorte',
      ...w,
    });
    (t['v_sollwert'] ??= []).push(
      sollwert('keimart', { text_wert: 'dunkel' }),
      sollwert('dauer', { wert_min: s.keimdauer[0], wert_typ: s.keimdauer[1], wert_max: s.keimdauer[2] }),
      sollwert('keimtemp', { wert_min: s.keimtemp[0], wert_typ: s.keimtemp[1], wert_max: s.keimtemp[2] }),
    );
    (t['saatgut'] ??= []).push({
      id: s.packung,
      client_id: s.packung,
      sorte_id: s.id,
      kaufdatum: '2026-10-17',
      bestand_korn: 100,
      keimfaehigkeit_packung: s.rate,
      erfasst_am: '2026-11-20T10:00:00Z',
      storniert_am: null,
    });
    (t['v_keimrate'] ??= []).push({ saatgut_id: s.packung, gesaet: 0, gekeimt: 0, rate_geglaettet: s.rate });
  }
}

/** Würfelnummern an Pflanzungen setzen (pflanzung.wuerfel_nr, Startplatz R6.3) */
export function wuerfelSetzen(t: Teile, pflanzungen: readonly string[], nummern: readonly number[]): void {
  pflanzungen.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = nummern[i] ?? null;
  });
}

/**
 * Satz in einer Box mit Pflanzungen auf den gegebenen Würfeln (Phase Keimung, noch in der Box). satzNr ≤ 98 und
 * höchstens 99 Würfel (Schema der UUID in inDerBox()).
 */
export function belegen(
  t: Teile,
  e: { satzNr: number; sorteId: string; nummern: readonly number[]; box?: string; saatdatum?: string },
): string[] {
  const ids = inDerBox(t, {
    satzNr: e.satzNr,
    sorteId: e.sorteId,
    saatdatum: e.saatdatum ?? '2027-01-05',
    schwaemme: e.nummern.length,
    box: e.box ?? 'A3',
  });
  wuerfelSetzen(t, ids, e.nummern);
  return ids;
}

/** Fall des Auftrags: Regal R am 7.1.2027 ohne den Satz in 2.3, A3 mit Vilma F1 auf 1.1 und 1.2 */
export function a3MitVilma({
  ohneWuerfelplatz = false,
  nichtFaellig = false,
}: { ohneWuerfelplatz?: boolean; nichtFaellig?: boolean } = {}): Teile {
  const t = saatTeile(WAHL_JETZT, { ohneSatzIn23: true });
  sortenW(t);
  belegen(t, { satzNr: 40, sorteId: SORTE_W.vilma, nummern: [1, 2], saatdatum: VILMA_SAAT });
  const vilma = (t['satz'] ?? []).find((s) => s['id'] === SATZ_W.vilma);
  if (vilma) Object.assign(vilma, { kulturform: 'dauerkultur_frucht', saatgut_id: PACKUNG_W.vilma });
  if (nichtFaellig)
    for (const z of t['v_pflanzung_zustand'] ?? [])
      if (z['satz_id'] === SATZ_W.vilma)
        Object.assign(z, { phase: 'anzucht', phase_seit: '2027-01-06T11:00:00.000Z' });
  if (ohneWuerfelplatz) {
    inDerBox(t, { satzNr: 41, sorteId: SORTE.cayenne, saatdatum: '2027-01-05', schwaemme: 2, box: 'A3' });
    const cayenne = (t['satz'] ?? []).find((s) => s['id'] === SATZ_W.cayenne);
    if (cayenne) Object.assign(cayenne, { kulturform: 'dauerkultur_frucht', saatgut_id: PACKUNG.cayenne });
  }
  return t;
}

/** Raster einer Box der Teile umstellen (reihen, plaetze_je_reihe, platzzahl wie in anzuchtort) */
export function rasterSetzen(
  t: Teile,
  box: string,
  r: { reihen: number | null; plaetze_je_reihe: number | null; platzzahl: number },
): void {
  const a = (t['anzuchtort'] ?? []).find((z) => z['platz_id'] === platzId(box));
  if (a) Object.assign(a, r);
}
