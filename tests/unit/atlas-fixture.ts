// Fixture «Anlage Atlas» (Issue #327, Plan 327 Testliste Unit; Konzept v1.15 E46 5.4, 5.8, R2.2; Entscheid 0043).
// Reines TypeScript ohne vitest-, node:- oder Deno-Abhängigkeit und ohne Import aus src/: Vitest
// (tests/unit/atlas-*.test.ts), Playwright (tests/e2e/atlas.spec.ts) und Deno
// (supabase/functions/push-taeglich/sammel_test.ts) importieren sie relativ. Keine Personendaten; «Genoveser» ist ein
// Handelsname, «Filter reinigen» ein erfundener Aufgabenname.
//
// Zwei Formen, weil die bestehenden Tests zwei Fixture-Familien haben:
// 1. Regal-Form (tests/fixtures/regal.ts, tests/fixtures/saeen.ts): Regal R echt mit Anzuchtboxen A1 bis A4 und
//    dazu die Anlage AT «Atlas» (echt, direktsaat_je_loch, erfasst 15.12.2026): Bereich Ebene 1 (DWC), Gefäss 1.1
//    DWC 8 l ohne feste Dosis und ohne Luftpumpe, Gefässmodell «Atlas 17», Deckel «Atlas 17» mit Lochbild 6, 5, 6
//    und Topf 40 mm, 17 Töpfe 1.1.1 bis 1.1.17, Etikett AT-1.1, gefaess_erfasst und Gefässprüfung 1 bis 4. Keine
//    Anzuchtbox, keine Station. Wissen wie saatWissen() plus Basilikum «Genoveser» (Lichtkeimer, Keimdauer 5/7/10).
// 2. Aufgaben-Form (tests/unit/aufgaben-fixture.ts, Uhr Di 12.1.2027 09:00 Zürich): atlasAufgabenDazu() hängt die
//    Anlage AT mit AT-1.1 an leer() an (R echt und X demo bleiben).
//
// Sollwerte für den Zielbereich (Testdaten, keine Fachwerte), v_sollwert der Phasen:
//   Genoveser (Basilikum): Keimung pH 5.8–6.5, EC 0.5–0.9; Anzucht pH 5.8–6.5, EC 0.9–1.6;
//     Wachstum pH 5.5–6.5, EC 1.0–1.6, Wassertemperatur 18–24 °C.
//   Mooskrause (Petersilie): Keimung pH 6.2–6.8, EC 0.4–0.8, Wassertemperatur 20–22 °C; Anzucht pH 5.8–6.3,
//     EC 0.8–1.2; Wachstum pH 5.8–6.5, EC 1.2–1.8. Alle EC «gesamt».
// Damit gilt: Genoveser Wachstum allein → pH 5.5–6.5, EC 1.0–1.6, 18–24 °C; mit einem Keimling Mooskrause, wenn er
// zählt → pH 6.2–6.5, EC 1.0–0.8 (leer), 20–22 °C; mit Mooskrause in der Anzucht → pH 5.8–6.3, EC 1.0–1.2, 18–24 °C;
// Mooskrause allein in der Phase Anzucht → pH 5.8–6.3, EC 0.8–1.2, ohne Temperatur.
import * as af from './aufgaben-fixture.ts';
import { ANLAGE_R, uid, type Teile } from '../fixtures/regal.ts';
import { netztopfPlatz, saatTeile, SORTE } from '../fixtures/saeen.ts';

type Zeile = Record<string, unknown>;
const o = { storniert_am: null };
const gueltig = { gueltig_bis: null };

// ---------------------------------------------------------------------------------------------------------------
// 1. Regal-Form
// ---------------------------------------------------------------------------------------------------------------

export const ANLAGE_AT = uid('6a', 1);
export const BEREICH_AT = uid('6e', 1);
/** Platz AT-1.1 */
export const PLATZ_AT = uid('6b', 1);
export const GEFAESS_AT = uid('6c', 1);
export const MODELL_ATLAS = uid('6d', 1);
export const DECKEL_ATLAS = uid('6f', 1);
/** Deckel «Atlas 17»: vorne 6, Mitte 5, hinten 6 (Issue #327) */
export const LOECHER_ATLAS: readonly number[] = [6, 5, 6];
/** Netztopf AT-1.1.n */
export const topfAt = (loch: number) => uid('61', loch);
/** erfasst_am der Anlagen: R älter als AT */
export const R_ERFASST = '2026-11-01T10:00:00.000Z';
export const AT_ERFASST = '2026-12-15T10:00:00.000Z';

export const SORTE_GENOVESER = uid('26', 7);
export const PACKUNG_GENOVESER = uid('29', 7);
/** Petersilie aus saatWissen() (Dunkelkeimer, ohne «Umsetzen ab», Kulturform schnitt) */
export const SORTE_MOOSKRAUSE = SORTE.mooskrause;
export const ART_BASILIKUM = 'ocimum_basilicum';

export interface AtlasOptionen {
  /** anlage.direktsaat_je_loch; Vorgabe true */
  direktsaatJeLoch?: boolean | null;
  /** ohne Platz, Gefäss, Etikett, Töpfe und Ereignisse (Start von «Gefäss erfassen») */
  ohneGefaess?: boolean;
  /** Zeitpunkt von gefaess_erfasst, Gefässprüfung und gueltig_von; Vorgabe 20.12.2026 */
  erfasstAm?: string;
}

/** Anlage AT mit Bereich, Vorlagen und (ohne ohneGefaess) dem Gefäss 1.1 mit 17 Töpfen 40 mm, in Betrieb */
export function atlasTeile(e: AtlasOptionen = {}): Teile {
  const erfasst = e.erfasstAm ?? '2026-12-20T09:00:00.000Z';
  const t: Teile = {
    anlage: [
      {
        id: ANLAGE_AT,
        client_id: ANLAGE_AT,
        kuerzel: 'AT',
        name: 'Atlas',
        datenart: 'echt',
        aktiv: true,
        standort: 'indoor',
        ec_wasser_annahme: 0.5,
        direktsaat_je_loch: e.direktsaatJeLoch === undefined ? true : e.direktsaatJeLoch,
        erfasst_am: AT_ERFASST,
        ...o,
      },
    ],
    bereich: [
      {
        id: BEREICH_AT,
        anlage_id: ANLAGE_AT,
        nummer: 1,
        name: 'Ebene 1',
        standard_betriebsart: 'dwc',
        nutzbare_hoehe_mm: 610,
        ...o,
      },
    ],
    gefaessmodell: [
      {
        id: MODELL_ATLAS,
        client_id: MODELL_ATLAS,
        name: 'Atlas 17',
        form: 'rechteckig',
        // (A) Innenmasse nicht im Repository (Plan 327 F1); 300 × 220 × 200 mm = 13.2 l > 8 l
        innen_l_mm: 300,
        innen_b_mm: 220,
        innen_h_mm: 200,
        nennvolumen_l: 8,
        betriebsvolumen_l: 8,
        ...o,
      },
    ],
    deckeltyp: [
      {
        id: DECKEL_ATLAS,
        client_id: DECKEL_ATLAS,
        name: 'Atlas 17',
        topfdurchmesser_mm: 40,
        loecher_je_reihe: [...LOECHER_ATLAS],
        service_oeffnung: false,
        ...o,
      },
    ],
  };
  if (e.ohneGefaess) return t;
  t['platz'] = [
    {
      id: PLATZ_AT,
      client_id: PLATZ_AT,
      anlage_id: ANLAGE_AT,
      bereich_id: BEREICH_AT,
      kennung: '1.1',
      rolle: 'gefaess',
      position: 1,
      aktiv: true,
      ...o,
    },
  ];
  t['etikett'] = [
    {
      id: uid('62', 1),
      client_id: uid('62', 1),
      code: 'AT-1.1',
      platz_id: PLATZ_AT,
      format: '70x42_3',
      gedruckt_am: null,
      ...o,
    },
  ];
  t['gefaess'] = [
    {
      id: GEFAESS_AT,
      client_id: GEFAESS_AT,
      platz_id: PLATZ_AT,
      gefaessmodell_id: MODELL_ATLAS,
      deckeltyp_id: DECKEL_ATLAS,
      betriebsart: 'dwc',
      feste_dosis: false,
      luftpumpe: null,
      betriebsvolumen_l: 8,
      intervall_messen_d: 2,
      intervall_nachfuellen_d: 2,
      intervall_wechseln_d: 14,
      naechster_wechsel_am: null,
      gueltig_von: erfasst,
      gueltig_bis: null,
      ...o,
    },
  ];
  t['netztopf'] = Array.from({ length: 17 }, (_, i) => ({
    id: topfAt(i + 1),
    client_id: topfAt(i + 1),
    anlage_id: ANLAGE_AT,
    kennung: `1.1.${i + 1}`,
    groesse_mm: 40,
    heim_platz_id: PLATZ_AT,
    heim_loch_nr: i + 1,
    aktiv: true,
    ...o,
  }));
  const ereignis = (n: number, typ: string, daten: Zeile) => ({
    id: uid('63', n),
    client_id: uid('63', n),
    typ,
    platz_id: PLATZ_AT,
    daten,
    gilt_ab: erfasst,
    ...o,
  });
  t['ereignis'] = [
    ereignis(1, 'gefaess_erfasst', {}),
    ...[1, 2, 3, 4].map((schritt) =>
      ereignis(
        schritt + 1,
        'gefaesspruefung',
        schritt === 4 ? { schritt, ok: true, volumen_gezaehlt_l: 8 } : { schritt, ok: true },
      ),
    ),
  ];
  t['v_gefaess_status'] = [{ gefaess_id: GEFAESS_AT, status: 'in_betrieb' }];
  t['v_fuellzustand'] = [{ platz_id: PLATZ_AT, fuellzustand: 'leer', letzter_ansatz: null }];
  return t;
}

/** Wissen für Basilikum «Genoveser» in Bündelform (art, sorte, saatempfehlung, v_sollwert Keimung, Packung) */
function basilikumWissen(): Teile {
  const keim = (groesse: string, w: Zeile) => ({
    sorte_id: SORTE_GENOVESER,
    phase: 'keimung',
    groesse,
    wert_min: null,
    wert_typ: null,
    wert_max: null,
    text_wert: null,
    herkunft_ebene: 'art',
    ...w,
  });
  return {
    art: [
      {
        id: uid('35', 6),
        art_id: ART_BASILIKUM,
        name_de: 'Basilikum',
        kulturformen_erlaubt: ['schnitt', 'dauerkultur_blatt'],
        kulturform_vorgabe: 'dauerkultur_blatt',
        umsetzen_ab_d: 21,
        umsetzen_bis_d: 28,
        standard_keimfaehigkeit: 0.8,
        ...gueltig,
      },
    ],
    sorte: [
      {
        id: uid('25', 7),
        sorte_id: SORTE_GENOVESER,
        name: 'Genoveser',
        art_id: ART_BASILIKUM,
        kulturtyp: 'blatt',
        ...gueltig,
      },
    ],
    saatempfehlung: [
      {
        id: uid('36', 8),
        ebene: 'art',
        art_id: ART_BASILIKUM,
        sorte_id: null,
        kulturform: 'dauerkultur_blatt',
        samen_je_schwamm: 3,
        obergrenze_samen: 4,
        pflanzen_stehen_lassen: 1,
        klasse_saatmenge: 'C',
        ...gueltig,
      },
    ],
    v_sollwert: [
      keim('keimart', { text_wert: 'licht' }),
      keim('dauer', { wert_min: 5, wert_typ: 7, wert_max: 10 }),
      keim('keimtemp', { wert_min: 20, wert_typ: 24, wert_max: 28 }),
    ],
    saatgut: [
      {
        id: PACKUNG_GENOVESER,
        client_id: PACKUNG_GENOVESER,
        sorte_id: SORTE_GENOVESER,
        kaufdatum: '2026-11-20',
        bestand_korn: 100,
        keimfaehigkeit_packung: 0.8,
        erfasst_am: '2026-11-20T10:00:00Z',
        ...o,
      },
    ],
    v_keimrate: [{ saatgut_id: PACKUNG_GENOVESER, gesaet: 0, gekeimt: 0, rate_geglaettet: 0.8 }],
  };
}

/** Zeilen anhängen (wie vereinen() in tests/fixtures/regal.ts, aber in t selbst) */
function anhaengen(t: Teile, dazu: Teile): Teile {
  for (const [name, z] of Object.entries(dazu)) t[name] = [...(t[name] ?? []), ...z];
  return t;
}

/**
 * Regal R (ohne den Satz in 2.3) mit Säen-Wissen, Basilikum und der Anlage AT. R erhält erfasst_am 1.11.2026,
 * AT 15.12.2026. v_netztopf_platz enthält alle Töpfe am Heimplatz, keine Reservierung.
 */
export function atlasSaatTeile(jetzt: Date, e: AtlasOptionen = {}): Teile {
  const t = saatTeile(jetzt, { ohneSatzIn23: true });
  for (const a of t['anlage'] ?? []) if (a['id'] === ANLAGE_R) a['erfasst_am'] = R_ERFASST;
  anhaengen(t, basilikumWissen());
  anhaengen(t, atlasTeile(e));
  t['v_netztopf_platz'] = netztopfPlatz(t);
  t['v_reservierung_aktiv'] = [];
  t['reservierung'] = [];
  t['ereignis_pflanzung'] = [];
  return t;
}

/** sorte, phase, groesse, min, max (Testdaten, siehe Kopf) */
const SOLL: [string, string, string, number, number][] = [
  [SORTE_GENOVESER, 'keimung', 'ph', 5.8, 6.5],
  [SORTE_GENOVESER, 'keimung', 'ec', 0.5, 0.9],
  [SORTE_GENOVESER, 'anzucht', 'ph', 5.8, 6.5],
  [SORTE_GENOVESER, 'anzucht', 'ec', 0.9, 1.6],
  [SORTE_GENOVESER, 'wachstum', 'ph', 5.5, 6.5],
  [SORTE_GENOVESER, 'wachstum', 'ec', 1.0, 1.6],
  [SORTE_GENOVESER, 'wachstum', 'wassertemp', 18, 24],
  [SORTE_MOOSKRAUSE, 'keimung', 'ph', 6.2, 6.8],
  [SORTE_MOOSKRAUSE, 'keimung', 'ec', 0.4, 0.8],
  [SORTE_MOOSKRAUSE, 'keimung', 'wassertemp', 20, 22],
  [SORTE_MOOSKRAUSE, 'anzucht', 'ph', 5.8, 6.3],
  [SORTE_MOOSKRAUSE, 'anzucht', 'ec', 0.8, 1.2],
  [SORTE_MOOSKRAUSE, 'wachstum', 'ph', 5.8, 6.5],
  [SORTE_MOOSKRAUSE, 'wachstum', 'ec', 1.2, 1.8],
];

/** pH-, EC- und Temperaturbänder der Phasen (v_sollwert) und ECWasser 0.5 für R und AT (v_ec_wasser) */
export function atlasSollwerte(t: Teile): Teile {
  (t['v_sollwert'] ??= []).push(
    ...SOLL.map(([sorte, phase, groesse, min, max]) => ({
      sorte_id: sorte,
      phase,
      groesse,
      wert_min: min,
      wert_typ: null,
      wert_max: max,
      text_wert: null,
      herkunft_ebene: 'art',
      evidenzklasse: 'B',
      vermerk: 'keine',
      ec_basis_quelle: groesse === 'ec' ? 'gesamt' : null,
    })),
  );
  t['v_ec_wasser'] = [
    { anlage_id: ANLAGE_R, ec: 0.5, gemessen_am: null, herkunft: 'annahme' },
    { anlage_id: ANLAGE_AT, ec: 0.5, gemessen_am: null, herkunft: 'annahme' },
  ];
  return t;
}

export const atlasSatzId = (nr: number) => uid('67', nr);
/** Pflanzung i (1 bis 9) des Satzes nr (1 bis 99) */
export const atlasPflanzungId = (nr: number, i: number) => uid('68', nr * 10 + i);

export interface AtlasSatz {
  nr: number;
  sorteId: string;
  kulturform: string;
  saatdatum: string;
  /** Löcher in AT-1.1 (je Loch eine Pflanzung) */
  loecher: number[];
  /** bestätigte Phase (v_pflanzung_zustand.phase) */
  phase: string;
}

/**
 * Satz mit Direktsaat je Loch in AT-1.1 wie nach Plan 327 A3: satz.direktsaat_platz_id = AT-1.1, je Pflanzung ein
 * Ortsereignis verschieben (Teil ereignis_pflanzung) ohne Herkunft mit gilt_ab = Saatzeit, keine Reservierung;
 * v_pflanzung_zustand mit Platz, Loch und Topf. Gibt die Pflanzungen zurück.
 */
export function atlasSatz(t: Teile, s: AtlasSatz): string[] {
  const satz = atlasSatzId(s.nr);
  const gilt = `${s.saatdatum}T09:00:00.000Z`;
  (t['satz'] ??= []).push({
    id: satz,
    client_id: satz,
    sorte_id: s.sorteId,
    saatgut_id: null,
    kulturform: s.kulturform,
    anzuchtort_platz_id: null,
    direktsaat_platz_id: PLATZ_AT,
    anzahl_schwaemme: s.loecher.length,
    samen_je_schwamm: 1,
    saatdatum: s.saatdatum,
    gilt_ab: gilt,
    ...o,
  });
  return s.loecher.map((loch, k) => {
    const p = atlasPflanzungId(s.nr, k + 1);
    (t['pflanzung'] ??= []).push({ id: p, client_id: p, satz_id: satz, gilt_ab: gilt, ...o });
    (t['v_pflanzung_zustand'] ??= []).push({
      pflanzung_id: p,
      satz_id: satz,
      phase: s.phase,
      phase_seit: s.phase === 'keimung' ? null : `${s.saatdatum}T10:00:00.000Z`,
      status: 'aktiv',
      netztopf_id: topfAt(loch),
      platz_id: PLATZ_AT,
      loch_nr: loch,
    });
    const e = uid('69', s.nr * 10 + k + 1);
    (t['ereignis_pflanzung'] ??= []).push({
      id: e,
      client_id: e,
      typ: 'verschieben',
      pflanzung_id: p,
      satz_id: null,
      netztopf_id: topfAt(loch),
      platz_id: null,
      daten: { von_platz_id: null, von_loch_nr: null, nach_platz_id: PLATZ_AT, nach_loch_nr: loch },
      gilt_ab: gilt,
      ...o,
    });
    return p;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Aufgaben-Form (tests/unit/aufgaben-fixture.ts)
// ---------------------------------------------------------------------------------------------------------------

export const AT_A = {
  anlage: af.uid('a0', 'AT'),
  bereich: af.uid('b0', 'AT1'),
  modell: af.uid('a3', 'atlas17'),
  deckel: af.uid('a4', 'Atlas17'),
  /** platzId('AT-1.1') */
  platz: af.platzId('AT-1.1'),
  gefaess: af.gefaessId('AT-1.1'),
} as const;

/**
 * Anlage AT (echt, direktsaat_je_loch, erfasst 15.12.2026) mit Bereich, Vorlagen, Gefäss AT-1.1 (DWC 8 l, 2/2/14,
 * ohne Luftpumpe, in Betrieb, gefaess_erfasst am `erfasst`) und 17 Töpfen 40 mm an leer() anhängen.
 */
export function atlasAufgabenDazu(t: af.Teile, erfasst = af.zh('2026-12-20')): string {
  const liste = (name: string) => (t[name] ??= []);
  liste('anlage').push({
    id: AT_A.anlage,
    client_id: AT_A.anlage,
    kuerzel: 'AT',
    name: 'Atlas',
    datenart: 'echt',
    aktiv: true,
    standort: 'indoor',
    direktsaat_je_loch: true,
    erfasst_am: AT_ERFASST,
    ...o,
  });
  liste('bereich').push({ id: AT_A.bereich, anlage_id: AT_A.anlage, nummer: 1, name: 'Ebene 1', ...o });
  liste('gefaessmodell').push({ id: AT_A.modell, name: 'Atlas 17', betriebsvolumen_l: 8, ...o });
  liste('deckeltyp').push({
    id: AT_A.deckel,
    name: 'Atlas 17',
    topfdurchmesser_mm: 40,
    loecher_je_reihe: [...LOECHER_ATLAS],
    ...o,
  });
  liste('platz').push({
    id: AT_A.platz,
    client_id: AT_A.platz,
    anlage_id: AT_A.anlage,
    bereich_id: AT_A.bereich,
    kennung: '1.1',
    rolle: 'gefaess',
    aktiv: true,
    ...o,
  });
  liste('gefaess').push({
    id: AT_A.gefaess,
    client_id: AT_A.gefaess,
    platz_id: AT_A.platz,
    gefaessmodell_id: AT_A.modell,
    deckeltyp_id: AT_A.deckel,
    betriebsart: 'dwc',
    feste_dosis: false,
    luftpumpe: null,
    betriebsvolumen_l: 8,
    intervall_messen_d: 2,
    intervall_nachfuellen_d: 2,
    intervall_wechseln_d: 14,
    naechster_wechsel_am: null,
    gueltig_von: erfasst,
    gueltig_bis: null,
    ...o,
  });
  af.platzEreignisDazu(t, 'AT-1.1', 'gefaess_erfasst', erfasst);
  liste('v_gefaess_status').push({ gefaess_id: AT_A.gefaess, status: 'in_betrieb' });
  for (let loch = 1; loch <= 17; loch += 1) {
    const id = af.netztopfId(`AT-1.1.${loch}`);
    liste('netztopf').push({
      id,
      client_id: id,
      anlage_id: AT_A.anlage,
      kennung: `1.1.${loch}`,
      groesse_mm: 40,
      heim_platz_id: AT_A.platz,
      heim_loch_nr: loch,
      aktiv: true,
      ...o,
    });
  }
  return AT_A.platz;
}

/**
 * Satz mit Direktsaat je Loch in AT-1.1 (Aufgaben-Form): satzDazu() mit direktsaat 'AT-1.1' und je Pflanzung ein
 * verschieben ohne Herkunft mit Topf (Plan 327 A3) am Saattag 09:00 Zürich. Gibt die Pflanzungen zurück.
 */
export function atlasSatzDazu(
  t: af.Teile,
  s: { nr: number; sorte: 'lollo' | 'koriander'; saat: string; loecher: number[] },
): string[] {
  const ids = af.satzDazu(t, {
    nr: s.nr,
    sorte: s.sorte,
    direktsaat: 'AT-1.1',
    saat: s.saat,
    schwaemme: s.loecher.length,
  });
  ids.forEach((p, k) => {
    const loch = s.loecher[k] as number;
    const e = af.verschiebenDazu(t, p, 'AT-1.1', af.zh(s.saat), loch);
    const zeile = (t['ereignis_pflanzung'] ?? []).find((z) => z['id'] === e);
    if (zeile) zeile['netztopf_id'] = af.netztopfId(`AT-1.1.${loch}`);
  });
  return ids;
}

/** eigene Aufgabe (Zeile eigene_aufgabe, ohne Ort) an einer Anlage */
export function eigeneAufgabeDazu(
  t: af.Teile,
  e: { id: string; anlageId: string; name: string; intervall: number; erfasst: string },
): string {
  (t['eigene_aufgabe'] ??= []).push({
    id: e.id,
    client_id: e.id,
    anlage_id: e.anlageId,
    name: e.name,
    intervall_d: e.intervall,
    letzte_erledigung: null,
    erfasst_am: e.erfasst,
    app_version: 'test',
    ersetzt_id: null,
    storniert_am: null,
  });
  return e.id;
}
