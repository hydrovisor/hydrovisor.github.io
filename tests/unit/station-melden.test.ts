// Station verständlich melden (Issue #405, Plan 405 Texte, Signaturen, AK; ST-AK1 bis ST-AK4, ST-AK9; R6.1, 8.1 Regel 10).
// Injizierte Uhr 2027-01-07T08:00:00Z (Säen) bzw. 2027-01-11T08:00:00Z (Keimung, KEIM_JETZT), Zeitzone Europe/Zurich.
// Regal R aus tests/fixtures/saeen.ts: Stationen 4.1 (D6, 6 × 5 cm), 4.2 und 4.3 (S8, je 4 × 8 cm), 4.4 und 4.5 (S5, je
// 13 × 5 cm) = 32 Plätze 5 cm und 8 Plätze 8 cm. «Ohne Station» = feste_dosis falsch an den genannten Gefässen.
// Sortennamen in stationsVorschau() wie saatVorschlag() sie übergibt (mit Gemüse); keine Personendaten.
//
// Vertrag (Plan 405 «Signaturen und Datenfluss»):
//   keineStationText({ anlageOhneStation, groesse?, sorten? }): string
//   stationsVorschau(): Atlas (direktsaat_je_loch) → keine Zeile, keine Warnung; Sätze einer Grösse ohne Plätze weder
//     zu_wenig_platz noch stationsgrenze noch Keimtag; zusammen genau eine Warnung keine_station (ohne jede Station
//     «in dieser Anlage», sonst je fehlender Grösse mit ihren Sorten); Zeilentext nur mit Grössen mit Plätzen.
//   stationsVorbelegung(): ohneStation: true ohne Station der Grösse; zuweisung [], ohnePlatz = Kandidaten, kein inBoxBis.
//   stationFehltText(vorschlaege), stationFehltSatzText(groesse); stationVollText() überspringt ohneStation.
//   keimungOffen(): gekeimte ohne Stationsplatz halten den Knopf nur mit Station der Grösse offen.
//   pflanzenAnsicht().umsetzen: auch ohne Reservierung, wenn gekeimt in der Box und keine Station der Grösse (ST-AK9).
import { describe, expect, it } from 'vitest';
import {
  fruehestesSaatdatum,
  keineStationText,
  stationsVorbelegung,
  stationsVorschau,
  type GeplanterSatz,
} from '../../src/domain/anzucht/kapazitaet.ts';
import { pflanzenAnsicht } from '../../src/domain/phasen/ansicht.ts';
import {
  keimBoxVorgang,
  stationFehltSatzText,
  stationFehltText,
  stationVollText,
} from '../../src/domain/pflanzung/keimbox.ts';
import { keimungOffen } from '../../src/domain/pflanzung/keimung.ts';
import { saatVorschlag, type SaatEingabe } from '../../src/domain/pflanzung/saeen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { KEIM_JETZT, keimBoxSatz, keimBoxTeile, keimTeile, keimungDazu, P } from '../fixtures/keimung.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, aufStation, saatTeile, SORTE, STATION_5CM } from '../fixtures/saeen.ts';
import { pflanzSichtenNachrechnen, pflanzVorgangAnwenden } from '../fixtures/sichten.ts';
import { ANLAGE_AT, ART_BASILIKUM, atlasSaatTeile, SORTE_MOOSKRAUSE } from './atlas-fixture.ts';

const Z = ZEITZONE;
const JETZT = new Date('2027-01-07T08:00:00Z');
const HEUTE = '2027-01-07';
const KEIM_HEUTE = '2027-01-11';
const GRENZE = { stationsgrenzeAb: '2027-02-04' };

const STATIONEN_5CM = ['4.1', '4.4', '4.5'];
const STATIONEN_8CM = ['4.2', '4.3'];
const ALLE_STATIONEN = [...STATIONEN_5CM, ...STATIONEN_8CM];

const OHNE_STATION =
  'Keine Station in dieser Anlage: Keimlinge bleiben bis zum Umsetzen in der Box. Station einrichten: Gefäss ändern, «Feste Dosis (Station)».';
const ohneGroesse = (cm: '5 cm' | '8 cm', sorten: string) =>
  `Keine Station mit ${cm} für ${sorten}: Keimlinge bleiben bis zum Umsetzen in der Box. Station einrichten: Gefäss ändern, «Feste Dosis (Station)».`;

/** feste Dosis an den genannten Gefässen ausschalten (aktive Zeile); verändert und liefert `t` */
function ohneFesteDosis(t: Teile, kennungen: readonly string[] = ALLE_STATIONEN): Teile {
  const plaetze = new Set(kennungen.map((k) => platzId(k)));
  for (const g of t['gefaess'] ?? []) if (plaetze.has(String(g['platz_id']))) g['feste_dosis'] = false;
  return t;
}

const leer = () => saatTeile(JETZT, { ohneSatzIn23: true });

const salat = (e: Partial<GeplanterSatz> = {}): GeplanterSatz => ({
  sorte: 'Salat Lollo Rossa',
  artId: 'lactuca_sativa',
  saatdatum: HEUTE,
  keimdauerTyp: 4,
  umsetzenAm: '2027-01-28',
  schwaemme: 7,
  zieltoepfe: 5,
  direktsaat: false,
  ...e,
});

const chili = (e: Partial<GeplanterSatz> = {}): GeplanterSatz => ({
  sorte: 'Chili Prairie Fire',
  artId: 'capsicum_annuum',
  saatdatum: HEUTE,
  keimdauerTyp: 10,
  umsetzenAm: '2027-02-11',
  schwaemme: 4,
  zieltoepfe: 2,
  direktsaat: false,
  ...e,
});

const tomate = (e: Partial<GeplanterSatz> = {}): GeplanterSatz => ({
  sorte: 'Tomate Ochsenherz',
  artId: 'solanum_lycopersicum',
  saatdatum: HEUTE,
  keimdauerTyp: 7,
  umsetzenAm: '2027-02-04',
  schwaemme: 3,
  zieltoepfe: 2,
  direktsaat: false,
  ...e,
});

type Vorschau = ReturnType<typeof stationsVorschau>;
const warnungen = (v: Vorschau, art: string) => v.warnungen.filter((w) => w.art === art);
const alleTexte = (v: Vorschau) => [...v.zeilen.map((z) => z.text), ...v.warnungen.map((w) => w.text)];

/** 28 Pflanzungen Salat auf den ersten 28 Plätzen 5 cm, gesät 30.12.2026: bis 20.1. auf der Station */
function volleStation5(t: Teile): Teile {
  aufStation(t, {
    satzNr: 50,
    sorteId: SORTE.lollo,
    saatdatum: '2026-12-30',
    loecher: STATION_5CM.slice(0, 28),
  });
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// ST-AK1 Anlage ohne Station
// ---------------------------------------------------------------------------------------------------------------

describe('ST-AK1 Anlage ohne Station (R6.1, 8.1 Regel 10)', () => {
  it('ST-AK1 Anlage ohne Station: eine Meldung keine_station, keine Zeile, kein Saatdatum, keine Stationsgrenze', () => {
    const t = ohneFesteDosis(leer());
    // Saat am Tag der Stationsgrenze mit mehr Zieltöpfen als die Hälfte von 0: trotzdem keine Stationsgrenze
    const v = stationsVorschau(
      t,
      ANLAGE_R,
      [chili({ saatdatum: '2027-02-04', umsetzenAm: '2027-03-11', zieltoepfe: 3 })],
      GRENZE,
    );
    expect(v.zeilen).toEqual([]);
    expect(v.warnungen).toHaveLength(1);
    expect(v.warnungen[0]).toMatchObject({ art: 'keine_station', text: OHNE_STATION });
    expect(warnungen(v, 'zu_wenig_platz')).toEqual([]);
    expect(warnungen(v, 'stationsgrenze')).toEqual([]);
    for (const text of alleTexte(v)) {
      expect(text).not.toMatch(/von 0/);
      expect(text).not.toMatch(/Saatdatum|Genug Platz|6 Wochen|höchstens/);
    }
  });

  it('ST-AK1 drei Sorten, eine Meldung', () => {
    const t = ohneFesteDosis(leer());
    const v = stationsVorschau(t, ANLAGE_R, [salat(), chili(), tomate()], GRENZE);
    expect(v.zeilen).toEqual([]);
    expect(v.warnungen.map((w) => [w.art, w.text])).toEqual([['keine_station', OHNE_STATION]]);
  });

  it('ST-AK1 keineStationText: ohne jede Station «in dieser Anlage» mit dem nächsten Schritt', () => {
    expect(keineStationText({ anlageOhneStation: true })).toBe(OHNE_STATION);
    // auch wenn die Sorten mitkommen: ohne jede Station kein Sortenname
    expect(keineStationText({ anlageOhneStation: true, sorten: ['Salat Lollo Rossa'] })).toBe(OHNE_STATION);
  });

  it('ST-AK1 Direktsaat ohne Meldung', () => {
    const t = ohneFesteDosis(leer());
    const v = stationsVorschau(t, ANLAGE_R, [salat({ direktsaat: true, zieltoepfe: 4 })], GRENZE);
    expect(v).toEqual({ zeilen: [], warnungen: [] });
    // Direktsaat neben einem Satz in der Box: weiter genau eine Meldung
    const gemischt = stationsVorschau(
      t,
      ANLAGE_R,
      [salat({ direktsaat: true, zieltoepfe: 4 }), chili()],
      GRENZE,
    );
    expect(gemischt.warnungen.map((w) => w.art)).toEqual(['keine_station']);
  });

  it('ST-AK1 Atlas vor der Lochwahl ohne Meldung', () => {
    const t = atlasSaatTeile(JETZT);
    // Satz ohne Zielloch (noch kein Direktsaat-Satz): im Atlas gibt es keine Station und keine Meldung
    const geplant = salat({
      sorte: 'Basilikum Genoveser',
      artId: ART_BASILIKUM,
      keimdauerTyp: 7,
      zieltoepfe: 0,
    });
    expect(stationsVorschau(t, ANLAGE_AT, [geplant], GRENZE)).toEqual({ zeilen: [], warnungen: [] });

    const eingabe: SaatEingabe = {
      anlageId: ANLAGE_AT,
      einstieg: 'heute',
      begonnenAm: new Date(JETZT.getTime() - 90_000),
      saatdatum: HEUTE,
      saetze: [{ sorteId: SORTE_MOOSKRAUSE, kulturform: 'schnitt', zieltopfIds: [] }],
    };
    const v = saatVorschlag(t, eingabe, JETZT, Z);
    expect(v.vorschau.zeilen).toEqual([]);
    expect(v.vorschau.warnungen).toEqual([]);
    expect(v.hinweise.some((h) => h.startsWith('Keine Station'))).toBe(false);
  });

  it('ST-AK1 saatVorschlag ohne Hinweis «Keimdauer fehlt»', () => {
    /** Chili Cayenne ohne Keimdauer in v_sollwert */
    const ohneKeimdauer = (t: Teile) => {
      t['v_sollwert'] = (t['v_sollwert'] ?? []).filter(
        (s) => !(s['sorte_id'] === SORTE.cayenne && s['groesse'] === 'dauer'),
      );
      return t;
    };
    const eingabe: SaatEingabe = {
      anlageId: ANLAGE_R,
      einstieg: 'heute',
      begonnenAm: new Date(JETZT.getTime() - 90_000),
      saatdatum: HEUTE,
      saetze: [
        {
          sorteId: SORTE.cayenne,
          kulturform: 'dauerkultur_frucht',
          boxPlatzId: platzId('A3'),
          zieltopfIds: [],
        },
      ],
    };
    const ohne = saatVorschlag(ohneFesteDosis(ohneKeimdauer(leer())), eingabe, JETZT, Z);
    expect(ohne.hinweise.filter((h) => h.includes('Keimdauer fehlt'))).toEqual([]);
    expect(ohne.vorschau.zeilen).toEqual([]);
    expect(ohne.vorschau.warnungen.map((w) => [w.art, w.text])).toEqual([['keine_station', OHNE_STATION]]);
    // mit Station bleibt der Hinweis wie bisher
    const mit = saatVorschlag(ohneKeimdauer(leer()), eingabe, JETZT, Z);
    expect(mit.hinweise.some((h) => h.endsWith(': Keimdauer fehlt, keine Stationsvorschau'))).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// ST-AK2 Nur die benötigte Topfgrösse fehlt
// ---------------------------------------------------------------------------------------------------------------

describe('ST-AK1 entfernte Station (Prüfer Runde 1, Befund 2)', () => {
  it('ST-AK1 ein entferntes Gefäss mit fester Dosis zählt nicht als Station', () => {
    const t = leer();
    const ids = new Set(
      (t['gefaess'] ?? []).filter((g) => g['feste_dosis'] === true).map((g) => g['id'] as string),
    );
    for (const s of t['v_gefaess_status'] ?? [])
      if (ids.has(s['gefaess_id'] as string)) s['status'] = 'entfernt';
    const v = stationsVorschau(t, ANLAGE_R, [chili()], GRENZE);
    expect(v.zeilen).toEqual([]);
    expect(v.warnungen.map((w) => w.art)).toEqual(['keine_station']);
  });
});

describe('ST-AK2 nur eine Topfgrösse fehlt (R6.1)', () => {
  it('ST-AK2 nur 8 cm fehlt: Meldung nennt 8 cm und Chili und Tomate; Salat behält Zeile und Warnung', () => {
    const t = ohneFesteDosis(leer(), STATIONEN_8CM);
    const v = stationsVorschau(t, ANLAGE_R, [chili(), salat(), tomate()], GRENZE);
    const k = warnungen(v, 'keine_station');
    expect(k).toHaveLength(1);
    expect(k[0]?.text).toBe(ohneGroesse('8 cm', 'Chili Prairie Fire, Tomate Ochsenherz'));
    expect(v.warnungen.map((w) => w.art)).toEqual(['keine_station']);
    // Zeile nur am Keimtag des Salats (11.1.) und nur mit 5 cm: 32 − min(7, 5 + 1) = 26
    expect(v.zeilen).toEqual([
      {
        tag: '2027-01-11',
        frei50: 26,
        plaetze50: 32,
        frei80: 0,
        plaetze80: 0,
        text: 'Station am 11.1.: frei 26 von 32 (5 cm)',
      },
    ]);
  });

  it('ST-AK2 nur 8 cm fehlt bei voller 5-cm-Station: Salat behält «Zu wenig Platz» mit frühestem Saatdatum', () => {
    const t = volleStation5(ohneFesteDosis(leer(), STATIONEN_8CM));
    const v = stationsVorschau(t, ANLAGE_R, [salat(), chili()], GRENZE);
    const zuWenig = warnungen(v, 'zu_wenig_platz');
    expect(zuWenig).toHaveLength(1);
    expect(zuWenig[0]?.text).toContain('Zu wenig Platz auf der Station am 11.1.');
    expect(zuWenig[0]?.text).toContain('Salat Lollo Rossa braucht 6, frei 4 (5 cm)');
    expect(zuWenig[0]?.text).toContain('Genug Platz bei Saat am 16.1.');
    expect(warnungen(v, 'keine_station').map((w) => w.text)).toEqual([
      ohneGroesse('8 cm', 'Chili Prairie Fire'),
    ]);
    expect(v.zeilen.map((z) => z.text)).toEqual(['Station am 11.1.: frei 0 von 32 (5 cm)']);
  });

  it('ST-AK2 nur 5 cm fehlt (Salat 5 cm und Chili 8 cm): Meldung nennt 5 cm und Salat, Chili behält die Zeile', () => {
    const t = ohneFesteDosis(leer(), STATIONEN_5CM);
    // Salat ab der Stationsgrenze mit 17 Zieltöpfen: ohne 5-cm-Station keine Stationsgrenze
    const v = stationsVorschau(
      t,
      ANLAGE_R,
      [salat({ saatdatum: '2027-02-04', umsetzenAm: '2027-02-25', schwaemme: 20, zieltoepfe: 17 }), chili()],
      GRENZE,
    );
    expect(v.warnungen.map((w) => [w.art, w.text])).toEqual([
      ['keine_station', ohneGroesse('5 cm', 'Salat Lollo Rossa')],
    ]);
    // Chili keimt am 17.1.: 8 − 2 Zieltöpfe = 6
    expect(v.zeilen).toEqual([
      {
        tag: '2027-01-17',
        frei50: 0,
        plaetze50: 0,
        frei80: 6,
        plaetze80: 8,
        text: 'Station am 17.1.: frei 6 von 8 (8 cm)',
      },
    ]);
  });

  it('ST-AK2 keineStationText: Grösse und Sorten in Eingabefolge, mit «, » getrennt', () => {
    expect(keineStationText({ anlageOhneStation: false, groesse: 80, sorten: ['Chili Prairie Fire'] })).toBe(
      ohneGroesse('8 cm', 'Chili Prairie Fire'),
    );
    expect(
      keineStationText({
        anlageOhneStation: false,
        groesse: 50,
        sorten: ['Salat Lollo Rossa', 'Rucola Rucola'],
      }),
    ).toBe(ohneGroesse('5 cm', 'Salat Lollo Rossa, Rucola Rucola'));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// ST-AK3 Volle Station wie bisher
// ---------------------------------------------------------------------------------------------------------------

describe('ST-AK3 volle Station (R6.1, Regression UC5-AK15)', () => {
  it('ST-AK3 volle Station: zu_wenig_platz mit frühestem Saatdatum und Stationsgrenze wie bisher, keine keine_station', () => {
    const t = volleStation5(leer());
    const v = stationsVorschau(t, ANLAGE_R, [salat()], GRENZE);
    const w = warnungen(v, 'zu_wenig_platz');
    expect(w).toHaveLength(1);
    expect(w[0]?.text).toContain('Zu wenig Platz auf der Station am 11.1.');
    expect(w[0]?.text).toContain('Salat Lollo Rossa braucht 6, frei 4 (5 cm)');
    expect(w[0]?.text).toContain('Genug Platz bei Saat am 16.1.');
    expect(fruehestesSaatdatum(t, ANLAGE_R, salat(), [])).toBe('2027-01-16');
    expect(warnungen(v, 'keine_station')).toEqual([]);
    // Zeile mit beiden Grössen wie bisher
    expect(v.zeilen.map((z) => z.text)).toEqual(['Station am 11.1.: frei 0 von 32 (5 cm), 8 von 8 (8 cm)']);

    // Stationsgrenze wie bisher: Tomate mit 5 Zieltöpfen ab 4.2. belegt 5 von höchstens 4
    const g = stationsVorschau(
      leer(),
      ANLAGE_R,
      [tomate({ saatdatum: '2027-02-04', umsetzenAm: '2027-03-04', schwaemme: 6, zieltoepfe: 5 })],
      GRENZE,
    );
    expect(warnungen(g, 'stationsgrenze').map((x) => x.text)).toEqual([
      'Satz Tomate Ochsenherz belegt 5 von höchstens 4 Plätzen (8 cm)',
    ]);
    expect(warnungen(g, 'keine_station')).toEqual([]);
  });

  it('ST-AK3 volle 8-cm-Station: Chili warnt mit frühestem Saatdatum, keine keine_station', () => {
    // 8 Tomaten auf 4.2 und 4.3, gesät 1.1., ohne Reservierung bis 29.1. (umsetzen_ab_d 28) auf der Station
    const t = leer();
    aufStation(t, {
      satzNr: 51,
      sorteId: SORTE.ochsenherz,
      saatdatum: '2027-01-01',
      loecher: [1, 2, 3, 4].flatMap((n): [string, number][] => [
        ['4.2', n],
        ['4.3', n],
      ]),
    });
    const v = stationsVorschau(t, ANLAGE_R, [chili()], GRENZE);
    const w = warnungen(v, 'zu_wenig_platz');
    expect(w).toHaveLength(1);
    expect(w[0]?.text).toContain('Chili Prairie Fire braucht 2, frei 0 (8 cm)');
    // Keimtag 29.1. = Saat 19.1. + 10 Tage
    expect(w[0]?.text).toContain('Genug Platz bei Saat am 19.1.');
    expect(warnungen(v, 'keine_station')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// ST-AK4 Keimung prüfen ohne passende Station
// ---------------------------------------------------------------------------------------------------------------

const gekeimt = (...l: [string, boolean][]) =>
  l.map(([pflanzungId, mitZieltopf]) => ({ pflanzungId, mitZieltopf }));
const folge = (praefix: string) => {
  let n = 0;
  return () => uid(praefix, ++n);
};
const WAHL = { keimtempEingehalten: true, abweichung: {} };

describe('ST-AK4 Keimung prüfen ohne passende Station (R6.1)', () => {
  it('ST-AK4 stationsVorbelegung ohne Station der Grösse: ohneStation, kein inBoxBis', () => {
    const t = ohneFesteDosis(keimTeile(), STATIONEN_5CM);
    const r = stationsVorbelegung(
      t,
      {
        anlageId: ANLAGE_R,
        artId: 'lactuca_sativa',
        zieltoepfe: 3,
        schonAufStation: 0,
        gekeimt: gekeimt(
          [P[6] as string, false],
          [P[1] as string, true],
          [P[2] as string, true],
          [P[4] as string, false],
          [P[3] as string, true],
        ),
      },
      KEIM_HEUTE,
    );
    expect(r.ohneStation).toBe(true);
    expect(r.zuweisung).toEqual([]);
    // Kandidaten bis zur Höchstzahl Z + 1 = 4, Zieltopf-Schwämme zuerst; die Reserve bleibt bis heute + 7
    expect(r.ohnePlatz).toEqual([P[1], P[2], P[3], P[6]]);
    expect(r.inBoxBis).toBeUndefined();
    expect(r.reserve).toEqual([P[4]]);
    expect(r.reserveBis).toBe('2027-01-18');
  });

  it('ST-AK4 stationsVorbelegung: fehlt nur 8 cm, bekommt Salat Plätze und Tomate ohneStation', () => {
    const t = ohneFesteDosis(keimTeile(), STATIONEN_8CM);
    const e = {
      anlageId: ANLAGE_R,
      zieltoepfe: 0,
      schonAufStation: 0,
      gekeimt: gekeimt([P[1] as string, false], [P[2] as string, false]),
    };
    const salatR = stationsVorbelegung(t, { ...e, artId: 'lactuca_sativa' }, KEIM_HEUTE);
    expect(salatR.ohneStation).toBeUndefined();
    expect(salatR.zuweisung.map((z) => [z.platzId, z.lochNr])).toEqual([
      [platzId('4.4'), 1],
      [platzId('4.4'), 2],
    ]);
    const tomateR = stationsVorbelegung(t, { ...e, artId: 'solanum_lycopersicum' }, KEIM_HEUTE);
    expect(tomateR.ohneStation).toBe(true);
    expect(tomateR.zuweisung).toEqual([]);
    expect(tomateR.ohnePlatz).toEqual([P[1], P[2]]);
    expect(tomateR.inBoxBis).toBeUndefined();
  });

  it('ST-AK4 stationFehltText statt stationVollText', () => {
    const t = ohneFesteDosis(keimBoxTeile(3), STATIONEN_5CM);
    const saetze = [0, 1, 2].map((i) => keimBoxSatz(i));
    const r = keimBoxVorgang(t, saetze, WAHL, folge('5a'), KEIM_JETZT, Z);
    expect(r.verstoesse).toEqual([]);
    const vorschlaege = r.je.map((j) => j.vorschlag);
    expect(vorschlaege.every((v) => v?.ohneStation === true)).toBe(true);
    expect(stationVollText(vorschlaege)).toBeUndefined();
    expect(stationFehltText(vorschlaege)).toBe(
      'Keine Station mit 5 cm in dieser Anlage: 3 Schwämme bleiben bis zum Umsetzen in der Box.',
    );
    // kein Stationsloch vergeben, kein Schwamm verloren
    expect(r.je.flatMap((j) => j.eingabe.station)).toEqual([]);

    // Einzahl
    const eins = keimBoxVorgang(
      ohneFesteDosis(keimBoxTeile(1), STATIONEN_5CM),
      [keimBoxSatz(0)],
      WAHL,
      folge('5b'),
      KEIM_JETZT,
      Z,
    );
    expect(stationFehltText(eins.je.map((j) => j.vorschlag))).toBe(
      'Keine Station mit 5 cm in dieser Anlage: 1 Schwamm bleibt bis zum Umsetzen in der Box.',
    );
  });

  it('ST-AK4 stationFehltText: beide Grössen «mit 5 und 8 cm», volle Station zählt nur in stationVollText', () => {
    const salatOhne = { ohnePlatz: ['a', 'b'], ohneStation: true as const, groesse: 50 as const };
    const chiliOhne = { ohnePlatz: ['c'], ohneStation: true as const, groesse: 80 as const };
    const voll = { ohnePlatz: ['d'], inBoxBis: '2027-01-15', groesse: 50 as const };
    const ohneSchwamm = { ohnePlatz: [] as string[], ohneStation: true as const, groesse: 80 as const };
    expect(stationFehltText([chiliOhne, undefined, salatOhne])).toBe(
      'Keine Station mit 5 und 8 cm in dieser Anlage: 3 Schwämme bleiben bis zum Umsetzen in der Box.',
    );
    expect(stationFehltText([voll, ohneSchwamm, undefined])).toBeUndefined();
    const gemischt = [voll, salatOhne];
    expect(stationVollText(gemischt)).toBe('Station voll: 1 Schwamm bleibt bis 15.1. in der Box');
    expect(stationFehltText(gemischt)).toBe(
      'Keine Station mit 5 cm in dieser Anlage: 2 Schwämme bleiben bis zum Umsetzen in der Box.',
    );
  });

  it('ST-AK4 stationFehltSatzText je Grösse', () => {
    expect(stationFehltSatzText(80)).toBe(
      'Keine Station mit 8 cm in dieser Anlage: Gekeimte Schwämme bleiben bis zum Umsetzen in der Box.',
    );
    expect(stationFehltSatzText(50)).toBe(
      'Keine Station mit 5 cm in dieser Anlage: Gekeimte Schwämme bleiben bis zum Umsetzen in der Box.',
    );
  });

  it('ST-AK4 keimungOffen ohne Station falsch für gekeimte in der Box', () => {
    const t = ohneFesteDosis(keimBoxTeile(1), STATIONEN_5CM);
    const satz = keimBoxSatz(0);
    // vor der Prüfung offen wie bisher
    expect(keimungOffen(t, satz, KEIM_JETZT, Z)).toBe(true);
    const r = keimBoxVorgang(t, [satz], WAHL, folge('5c'), KEIM_JETZT, Z);
    expect(r.vorgang.length).toBeGreaterThan(0);
    const nachher = pflanzVorgangAnwenden(t, r.vorgang, KEIM_JETZT);
    expect(keimungOffen(nachher, satz, KEIM_JETZT, Z)).toBe(false);
    // mit Station der Grösse hält der gekeimte Schwamm ohne Platz den Knopf offen wie bisher
    for (const g of nachher['gefaess'] ?? [])
      if (STATIONEN_5CM.map((k) => platzId(k)).includes(String(g['platz_id']))) g['feste_dosis'] = true;
    expect(keimungOffen(nachher, satz, KEIM_JETZT, Z)).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// ST-AK9 Umsetzen aus der Box ohne Station der Grösse
// ---------------------------------------------------------------------------------------------------------------

/** Satz Lollo Rossa (5 cm) in A1 ohne Zieltopf; Schwamm 1 gekeimt am 10.1., die übrigen offen */
function gekeimtInDerBox(ohne: readonly string[]): Teile {
  const t = ohneFesteDosis(keimTeile({ zieltoepfe: [] }), ohne);
  keimungDazu(t, P[1] as string, { gekeimt: 2, giltAb: '2027-01-10T08:00:00.000Z' });
  return pflanzSichtenNachrechnen(t);
}

describe('ST-AK9 Umsetzen ohne Zieltopf (R6.1, R6.2)', () => {
  it('ST-AK9 ohne Station der Grösse: Pflanze in der Box bietet «Umsetzen» nach der Keimung auch ohne Zieltopf', () => {
    const t = gekeimtInDerBox(STATIONEN_5CM);
    expect(t['v_reservierung_aktiv']).toEqual([]);
    expect(pflanzenAnsicht(t, P[1] as string, KEIM_JETZT, Z)?.umsetzen).toBe(true);
    // ohne jede Station ebenso
    expect(pflanzenAnsicht(gekeimtInDerBox(ALLE_STATIONEN), P[1] as string, KEIM_JETZT, Z)?.umsetzen).toBe(
      true,
    );
  });

  it('ST-AK9 vor der Keimung und mit Station der Grösse nicht', () => {
    // vor der Keimung (Schwamm 2 ohne Keimung)
    const ohne = gekeimtInDerBox(STATIONEN_5CM);
    expect(pflanzenAnsicht(ohne, P[2] as string, KEIM_JETZT, Z)?.umsetzen).toBeUndefined();
    // mit allen Stationen
    const mit = gekeimtInDerBox([]);
    expect(pflanzenAnsicht(mit, P[1] as string, KEIM_JETZT, Z)?.umsetzen).toBeUndefined();
    // fehlt nur 8 cm, hat Salat (5 cm) seine Station
    const nur8 = gekeimtInDerBox(STATIONEN_8CM);
    expect(pflanzenAnsicht(nur8, P[1] as string, KEIM_JETZT, Z)?.umsetzen).toBeUndefined();
    // Keimung mit 0 gekeimten Samen zählt nicht
    const null0 = ohneFesteDosis(keimTeile({ zieltoepfe: [] }), STATIONEN_5CM);
    keimungDazu(null0, P[3] as string, { gekeimt: 0, giltAb: '2027-01-10T08:00:00.000Z' });
    pflanzSichtenNachrechnen(null0);
    expect(pflanzenAnsicht(null0, P[3] as string, KEIM_JETZT, Z)?.umsetzen).toBeUndefined();
  });
});
