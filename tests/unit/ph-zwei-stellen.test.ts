// Issue #371 (Entscheid 0052): pH mit zwei Nachkommastellen wie der Messstift (0.01 pH, 0.01 mS/cm, 0.1 °C).
// Rechnung in Hundertsteln (G3); Bewertung nach R10.2 unverändert (u_pH 0.10).
import { describe, expect, it } from 'vitest';
import { alsText, bewertePh } from '../../src/domain/bewertung/bewertung.ts';
import { hinweise } from '../../src/domain/bewertung/hinweise.ts';
import {
  eingabeAus,
  eingabeStart,
  eingabeTippen,
  FELDREGEL,
  feldWaehlen,
  messwerte,
  messwerteHundertstel,
  vorherUebernehmen,
  type Messeingabe,
  type Taste,
} from '../../src/domain/messung/eingabe.ts';
import { phKorrekturVorschlag, phWirkung } from '../../src/domain/rechner-ph.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';

const FELDER = ['ph', 'ec', 'temperatur'] as const;
const tippe = (e: Messeingabe, ...tasten: Taste[]) => tasten.reduce(eingabeTippen, e);

describe('NK-AK1 Eingabe', () => {
  it('NK-AK1 «6», «1», «2» ergibt 6.12, erst die zweite Nachkommastelle springt auf EC', () => {
    const zwei = tippe(eingabeStart(FELDER), '6', '1');
    expect(zwei.text.ph).toBe('6.1');
    expect(zwei.aktiv).toBe('ph');
    const drei = tippe(zwei, '2');
    expect(drei.text.ph).toBe('6.12');
    expect(drei.aktiv).toBe('ec');
    expect(messwerte(drei).ph).toBe(6.12);
    expect(messwerteHundertstel(drei)).toEqual({ ph: 612 });
  });

  it('NK-AK1 «6», «1», «weiter» speichert 6.10 und wechselt auf EC', () => {
    const e = tippe(eingabeStart(FELDER), '6', '1', 'weiter');
    expect(e.aktiv).toBe('ec');
    expect(messwerte(e).ph).toBe(6.1);
    expect(e.text.ph).toBe('6.10');
    expect(messwerteHundertstel(e)).toEqual({ ph: 610 });
  });

  it('NK-AK1 nach «6», «1», «weiter» ersetzt ein Tipp auf die Kachel den Wert: «6», «2», «0» ergibt 6.20', () => {
    const e = tippe(eingabeStart(FELDER), '6', '1', 'weiter', '1', '2', '0', '2', '0', '5');
    expect(tippe(feldWaehlen(e, 'ph'), '6', '2', '0').text).toEqual({
      ph: '6.20',
      ec: '1.20',
      temperatur: '20.5',
    });
  });

  it('NK-AK1 Wechsel über die Kachel ergänzt ebenso; eine Ziffer ohne Nachkommastelle bleibt offen', () => {
    expect(feldWaehlen(tippe(eingabeStart(FELDER), '6', '1'), 'ec').text.ph).toBe('6.10');
    expect(tippe(eingabeStart(FELDER), '6', 'weiter').text.ph).toBe('6');
    // Tipp auf dasselbe Feld verlässt es nicht: die nächste Ziffer hängt an
    expect(tippe(feldWaehlen(tippe(eingabeStart(FELDER), '6', '1'), 'ph'), '2').text.ph).toBe('6.12');
  });

  it('NK-AK1 EC hat zwei, °C eine Nachkommastelle', () => {
    expect(FELDREGEL.ph.dezimalen).toBe(2);
    expect(FELDREGEL.ec.dezimalen).toBe(2);
    expect(FELDREGEL.temperatur.dezimalen).toBe(1);
    const e = tippe(eingabeStart(FELDER), '6', '1', '2', '1', '2', '5', '2', '0', '5', '7');
    expect(e.text).toEqual({ ph: '6.12', ec: '1.25', temperatur: '20.5' });
  });
});

describe('NK-AK2 Übernahme ohne Rundung', () => {
  it('NK-AK2 «vorher» 6.05 und der gespeicherte Wert 6.12 bleiben auf das Hundertstel gleich', () => {
    const vorher = vorherUebernehmen(eingabeStart(FELDER), 'ph', 605);
    expect(vorher.text.ph).toBe('6.05');
    expect(messwerteHundertstel(vorher)).toEqual({ ph: 605 });
    const gespeichert = eingabeAus(FELDER, { ph: 612 });
    expect(gespeichert.text.ph).toBe('6.12');
    expect(messwerteHundertstel(gespeichert)).toEqual({ ph: 612 });
  });
});

describe('NK-AK3 Bewertung und Texte', () => {
  const BAND = { min: 600, max: 650 };

  it('NK-AK3 Ziel 6.0–6.5, u_pH 0.10: 6.60 «Im grünen Bereich», 6.61 «Knapp daneben»', () => {
    expect(bewertePh(660, BAND, 10)).toBe('gruen');
    expect(bewertePh(661, BAND, 10)).toBe('knapp');
  });

  it('NK-AK3 Hinweis und Trend zeigen den pH auf das Hundertstel, °C auf das Zehntel', () => {
    const r = hinweise(
      {
        betriebsart: 'dwc',
        werte: { ph: 661 },
        bewertungen: { ph: 'knapp' },
        sollband: {
          ph: BAND,
          ec: { min: 100, max: 140 },
          temperatur: { min: 1800, max: 2200 },
          herkunft: 'pflanzungen',
        },
        vorher: {},
        ansaetze: [],
      },
      new Date('2027-01-12T17:00:00Z'),
      ZEITZONE,
    );
    expect(r.hinweise[0]?.text).toBe('Gemessen 6.61, Sollwert deiner Anlage 6.00–6.50.');
    expect(alsText('ph', 605)).toBe('6.05');
    expect(alsText('temperatur', 2050)).toBe('20.5');
  });

  it('NK-AK3 pH-Vorschlag 9 l, pH 6.90, Ziel 6.25, w 0.1: «erwartet 6.58»', () => {
    const r = phKorrekturVorschlag({ volumen: 900, phIst: 690, phZiel: 625, w: phWirkung(null) });
    expect(r).toMatchObject({ erwartet: 658, text: 'zuerst 2.9 ml, erwartet 6.58, nach 15 min nachmessen' });
  });
});
