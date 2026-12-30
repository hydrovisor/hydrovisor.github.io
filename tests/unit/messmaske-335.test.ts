// Issue #335 (Plan 335): Ersetzen eines vollständigen Felds nach dem Antippen (UM-AK1), neutraler Temperaturhinweis
// (UM-AK3), Grund der Marke «unsicher» (UM-AK4). Injizierte Uhr, Zeitzone Europe/Zurich.
import { describe, expect, it } from 'vitest';
import { bewerten } from '../../src/domain/bewertung/bewertung.ts';
import { hinweise } from '../../src/domain/bewertung/hinweise.ts';
import type { Sollband } from '../../src/domain/bewertung/sollband.ts';
import {
  istUnsicher,
  unsicherGrund,
  unsicherText,
  type Kalibrierdaten,
} from '../../src/domain/kalibrierung/stand.ts';
import {
  eingabeAus,
  eingabeStart,
  eingabeTippen,
  feldWaehlen,
  type Messeingabe,
  type Taste,
} from '../../src/domain/messung/eingabe.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';

const FELDER = ['ph', 'ec', 'temperatur'] as const;
const tippe = (e: Messeingabe, ...tasten: Taste[]) => tasten.reduce(eingabeTippen, e);

describe('UM-AK1 vollständiges Feld nach dem Antippen überschreiben', () => {
  const voll = () => eingabeAus(FELDER, { ph: 590, ec: 120, temperatur: 140 });

  it('UM-AK1 °C «1.4» antippen, «1 9 . 5» ergibt 19.5 ohne «leeren»', () => {
    const e = tippe(feldWaehlen(voll(), 'temperatur'), '1', '9', '.', '5');
    expect(e.text.temperatur).toBe('19.5');
    expect(e.text.ph).toBe('5.90');
    expect(e.text.ec).toBe('1.20');
  });

  it('UM-AK1 die erste Ziffer ersetzt, die nächsten hängen an (pH 5.90 → «6» → «6.2» → «6.20»)', () => {
    const eins = tippe(feldWaehlen(voll(), 'ph'), '6');
    expect(eins.text.ph).toBe('6');
    expect(eins.aktiv).toBe('ph');
    const zwei = tippe(eins, '2');
    expect(zwei.text.ph).toBe('6.2');
    expect(zwei.aktiv).toBe('ph');
    const drei = tippe(zwei, '0');
    expect(drei.text.ph).toBe('6.20');
    expect(drei.aktiv).toBe('ec');
  });

  it('UM-AK1 der Punkt als erste Taste beginnt ebenfalls neu («0.»)', () => {
    expect(tippe(feldWaehlen(voll(), 'ec'), '.', '8').text.ec).toBe('0.8');
  });

  it('UM-AK1 Rücktaste auf dem angetippten Feld löscht nur die letzte Stelle; danach hängen Ziffern an', () => {
    const e = tippe(feldWaehlen(voll(), 'temperatur'), 'zurueck');
    expect(e.text.temperatur).toBe('1.');
    expect(tippe(e, '7').text.temperatur).toBe('1.7');
  });

  it('UM-AK1 −0.1 und +0.1 ändern den bestehenden Wert und heben das Ersetzen auf', () => {
    const minus = tippe(feldWaehlen(voll(), 'ph'), 'minus');
    expect(minus.text.ph).toBe('5.80');
    // das Feld ist voll und nicht mehr vorgemerkt: eine Ziffer wird wie bisher nicht angenommen
    expect(tippe(minus, '3').text.ph).toBe('5.80');
    expect(tippe(feldWaehlen(voll(), 'ph'), 'plus').text.ph).toBe('6.00');
  });

  it('UM-AK1 «leeren» und Rücktaste stellen den alten Wert wieder her', () => {
    const e = tippe(feldWaehlen(voll(), 'ec'), 'leeren');
    expect(e.text.ec).toBe('');
    expect(tippe(e, 'zurueck').text.ec).toBe('1.20');
  });

  it('UM-AK1 ein unvollständiges Feld nimmt Ziffern nach dem Antippen wie bisher an', () => {
    const e = tippe(eingabeStart(FELDER), '5', '9', '0', '1');
    expect(e.text.ec).toBe('1');
    expect(tippe(feldWaehlen(e, 'ec'), '2', '5').text.ec).toBe('1.25');
  });

  it('UM-AK1 der automatische Wechsel und «weiter» auf ein volles Feld ersetzen nichts', () => {
    const auto = tippe(feldWaehlen(voll(), 'ph'), '6', '2', '0');
    expect(auto.aktiv).toBe('ec');
    expect(tippe(auto, '9').text.ec).toBe('1.20');
    const weiter = tippe(feldWaehlen(voll(), 'ph'), 'weiter');
    expect(weiter.aktiv).toBe('ec');
    expect(tippe(weiter, '9').text.ec).toBe('1.20');
    // und das zuerst angetippte Feld ist nach dem Verlassen nicht mehr vorgemerkt
    expect(weiter.text.ph).toBe('5.90');
  });

  it('UM-AK1 eine Ziffer über der Feldgrenze wird nach der ersetzenden nicht angenommen (°C «6» nach «5»)', () => {
    const e = tippe(feldWaehlen(voll(), 'temperatur'), '5', '6');
    expect(e.text.temperatur).toBe('5');
  });
});

const BAND: Sollband = {
  ph: { min: 600, max: 650 },
  ec: { min: 100, max: 140 },
  temperatur: { min: 1800, max: 2200 },
  herkunft: 'pflanzungen',
};
const JETZT = new Date('2027-01-12T17:00:00Z');
const ARTEN = ['dwc', 'konstantpegel', 'kratky', 'kratky_belueftet', 'station', 'messstelle'] as const;

function rechne(art: (typeof ARTEN)[number], werte: Partial<Record<(typeof FELDER)[number], number>>) {
  return hinweise(
    {
      betriebsart: art,
      werte,
      bewertungen: bewerten(werte, BAND, { uEc: 10, uPh: 10 }),
      sollband: BAND,
      vorher: { ph: { wert: 650, giltAb: '2027-01-05T17:00:00.000Z' } },
      ansaetze: [],
    },
    JETZT,
    ZEITZONE,
  ).hinweise;
}

describe('UM-AK3 Temperaturhinweis ohne Kultur', () => {
  it('UM-AK3 temp_tief hat die Folge «zu kalt für die Wurzeln»; Grenze 16.0 °C und Massnahme bleiben', () => {
    const kalt = rechne('dwc', { temperatur: 1590 }).find((h) => h.ausloeser === 'temp_tief');
    expect(kalt?.folge).toBe('zu kalt für die Wurzeln');
    expect(kalt?.massnahme).toBe('Raum heizen, Nachfüllwasser temperieren');
    expect(rechne('dwc', { temperatur: 1600 }).some((h) => h.ausloeser === 'temp_tief')).toBe(false);
  });

  it('UM-AK3 kein Hinweistext nennt eine Kultur, die nicht aus den Eingaben stammt', () => {
    const kultur =
      /Tomate|Chili|Paprika|Salat|Basilikum|Petersilie|Schnittlauch|Pak Choi|Spinat|Rucola|Kräuter|Babyleaf/i;
    const faelle: Partial<Record<(typeof FELDER)[number], number>>[] = [
      { ph: 700, ec: 200, temperatur: 2500 },
      { ph: 500, ec: 50, temperatur: 1500 },
      { ph: 690, temperatur: 1500 },
      { ph: 600, ec: 120, temperatur: 1590 },
      { ph: 610, ec: 150, temperatur: 2410 },
      { ph: 540, ec: 100 },
      { ph: 675 },
      { temperatur: 2500 },
    ];
    const gesehen = new Set<string>();
    for (const art of ARTEN)
      for (const werte of faelle)
        for (const h of rechne(art, werte)) {
          gesehen.add(h.ausloeser);
          expect(`${h.text} ${h.folge} ${h.massnahme}`, `${art} ${h.ausloeser}`).not.toMatch(kultur);
        }
    // die Fälle decken alle Auslöser ab
    expect([...gesehen].sort()).toEqual(
      [
        'ec_hoch',
        'ec_tief',
        'eisen',
        'leitungswasser',
        'ph_anstieg',
        'ph_fall',
        'ph_hoch',
        'ph_tief',
        'ph_trend',
        'temp_hoch',
        'temp_tief',
      ].sort(),
    );
  });
});

describe('UM-AK4 Grund der Marke «unsicher»', () => {
  const G = 'geraet-1';
  const kal = (id: string, giltAb: string) => ({
    id,
    messgeraet_id: G,
    datenart: 'echt' as const,
    gilt_ab: giltAb,
    storniert_am: null,
  });
  const messung = (iso: string) => ({ messgeraetId: G, datenart: 'echt' as const, giltAb: new Date(iso) });
  const daten = (d: Partial<Kalibrierdaten>): Kalibrierdaten => ({
    kalibrierungen: [],
    ereignisse: [],
    festeTermine: [],
    ...d,
  });

  it('UM-AK4 unsicherGrund: überfällig ab dem Tag nach der Grenze, vorher kein Grund', () => {
    const d = daten({ kalibrierungen: [kal('k1', '2026-12-01T08:00:00.000Z')] });
    expect(unsicherGrund(messung('2026-12-31T12:00:00.000Z'), d, ZEITZONE)).toBeUndefined();
    expect(unsicherGrund(messung('2027-01-01T12:00:00.000Z'), d, ZEITZONE)).toBe('ueberfaellig');
    expect(unsicherText('ueberfaellig')).toBe('Kalibrierung überfällig');
  });

  it('UM-AK4 unsicherGrund: nie kalibriert, Sonde gereinigt, als unsicher markiert', () => {
    expect(unsicherGrund(messung('2027-01-12T17:00:00.000Z'), daten({}), ZEITZONE)).toBe('nie_kalibriert');
    const k = kal('k1', '2027-01-10T08:00:00.000Z');
    const gereinigt = daten({
      kalibrierungen: [k],
      ereignisse: [
        {
          typ: 'sonde_gereinigt',
          messgeraet_id: G,
          gilt_ab: '2027-01-11T08:00:00.000Z',
          storniert_am: null,
          daten: { datenart: 'echt' },
        },
      ],
    });
    expect(unsicherGrund(messung('2027-01-12T17:00:00.000Z'), gereinigt, ZEITZONE)).toBe('sonde_gereinigt');
    const markiert = daten({
      kalibrierungen: [k],
      ereignisse: [
        {
          typ: 'als_unsicher_markiert',
          messgeraet_id: null,
          gilt_ab: '2027-01-13T08:00:00.000Z',
          storniert_am: null,
          daten: { datenart: 'echt', seit_kalibrierung_id: 'k1' },
        },
      ],
    });
    expect(unsicherGrund(messung('2027-01-12T17:00:00.000Z'), markiert, ZEITZONE)).toBe('markiert');
    expect(unsicherText('nie_kalibriert')).toBe('noch nie kalibriert');
    expect(unsicherText('sonde_gereinigt')).toBe('Sonde gereinigt');
    expect(unsicherText('markiert')).toBe('als unsicher markiert');
    for (const d of [daten({}), gereinigt, markiert])
      expect(istUnsicher(messung('2027-01-12T17:00:00.000Z'), d, ZEITZONE)).toBe(true);
    expect(istUnsicher(messung('2027-01-10T12:00:00.000Z'), daten({ kalibrierungen: [k] }), ZEITZONE)).toBe(
      false,
    );
  });
});
