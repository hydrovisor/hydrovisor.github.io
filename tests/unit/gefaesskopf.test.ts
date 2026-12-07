// Kopf der Maske «Gefäss» als Bild (Issue #343, Plan 343; VG-AK1 bis VG-AK3): Messanzeigen, Frist der Lösung,
// Kürzel und Legende. Regal R aus tests/fixtures/regal.ts, feste Uhr 10.12.2026.
import { describe, expect, it } from 'vitest';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { fristAnzeige, gefaessKopf } from '../../src/domain/anlage/gefaesskopf.ts';
import { fuellText } from '../../src/domain/anlage/uebersicht.ts';
import { sortenKuerzel } from '../../src/domain/pflanzung/kuerzel.ts';
import { platzId, regalTeile, type Teile } from '../fixtures/regal.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');
const Z = 'Europe/Zurich';

function kopfVon(teile: Teile, code: string, jetzt = JETZT) {
  const a = gefaessAnsicht(teile, code, jetzt, Z);
  if (!a) throw new Error(`Ort ${code} fehlt`);
  return gefaessKopf(teile, a, jetzt, Z);
}

describe('Messanzeigen', () => {
  it('VG-AK1 drei Anzeigen mit Wert, Zielbereich und gespeicherter Bewertung im Namen', () => {
    const k = kopfVon(regalTeile(JETZT), 'R-2.3');
    expect(k.anzeigen.map((m) => m.name)).toEqual([
      'pH 6.40, Zielbereich 5.8–6.3, Knapp daneben',
      'EC 1.45, Zielbereich 1.0–1.4, Knapp daneben',
      '°C 20.5, Zielbereich 18–22, Im grünen Bereich',
    ]);
    expect(k.anzeigen.map((m) => [m.bezeichnung, m.wert, m.ton, m.status])).toEqual([
      ['pH', '6.40', 'warn', 'Knapp daneben'],
      ['EC', '1.45', 'warn', 'Knapp daneben'],
      ['°C', '20.5', 'ok', 'Im grünen Bereich'],
    ]);
    expect(k.messung).toEqual({ wann: 'Do 10.12. 09:00', unsicher: false });
  });

  it('VG-AK1 Skala wie in der Messmaske: Band im mittleren Drittel, Marke des Werts und Strich des Vorwerts', () => {
    const [ph] = kopfVon(regalTeile(JETZT), 'R-2.3').anzeigen;
    expect(ph?.spur?.von).toBeCloseTo(33.33, 1);
    expect(ph?.spur?.bis).toBeCloseTo(66.67, 1);
    // 6.40 liegt über dem Band 5.8–6.3, der Vorwert 6.20 darin
    expect(ph?.spur?.neu).toBeGreaterThan(ph?.spur?.bis ?? 100);
    expect(ph?.spur?.vorher).toBeLessThan(ph?.spur?.bis ?? 0);
  });

  it('VG-AK1 ohne gespeicherte Bewertung «nicht bewertet», die Bewertung wird nicht neu gerechnet (R2.5)', () => {
    const t = regalTeile(JETZT);
    t['messung'] = (t['messung'] ?? []).map((m) => ({
      ...m,
      bewertung_ph: null,
      bewertung_ec: null,
      bewertung_temp: null,
    }));
    const k = kopfVon(t, 'R-2.3');
    expect(k.anzeigen.map((m) => m.status)).toEqual(['nicht bewertet', 'nicht bewertet', 'nicht bewertet']);
    expect(k.anzeigen.every((m) => m.ton === undefined)).toBe(true);
    expect(k.anzeigen[0]?.name).toBe('pH 6.40, Zielbereich 5.8–6.3, nicht bewertet');
  });

  it('VG-AK1 ohne Messung «noch nicht gemessen», ohne Zielbereich «noch kein Zielbereich», keine Skala', () => {
    const k = kopfVon(regalTeile(JETZT), 'R-1.2');
    expect(k.anzeigen.map((m) => m.name)).toEqual([
      'pH, noch kein Zielbereich, noch nicht gemessen',
      'EC, noch kein Zielbereich, noch nicht gemessen',
      '°C, noch kein Zielbereich, noch nicht gemessen',
    ]);
    expect(k.anzeigen.every((m) => m.wert === undefined && m.spur === undefined)).toBe(true);
    expect(k.messung).toBeUndefined();
  });

  it('VG-AK1 Anzuchtbox und Messstelle ohne Messanzeigen', () => {
    const t = regalTeile(JETZT);
    expect(kopfVon(t, 'R-A1').anzeigen).toEqual([]);
    expect(kopfVon(t, 'R-W').anzeigen).toEqual([]);
  });
});

describe('Frist der Lösung', () => {
  it('VG-AK2 «Tag 12 von 14» mit Marke «Wechsel in 2 Tagen» (Uhr, warn ab 3 Tagen Rest)', () => {
    const t = regalTeile(JETZT);
    expect(kopfVon(t, 'R-2.3').frist).toEqual({
      titel: 'Lösung · Tag 12 von 14',
      tag: 12,
      von: 14,
      warnAb: 11,
      marke: { ton: 'warn', symbol: 'uhr', text: 'Wechsel in 2 Tagen' },
    });
    // dieselbe Quelle wie der Text der Übersicht
    const fuell = (
      t['v_fuellzustand'] as { platz_id: string; fuellzustand: string; letzter_ansatz: string | null }[]
    ).find((f) => f.platz_id === platzId('2.3'));
    expect(fuellText(fuell, 14, JETZT, Z)).toBe('Lösung 12/14 Tage');
  });

  it('VG-AK2 Marke nach Rest: neutral, warn, «Wechsel in 1 Tag», «Wechsel fällig» mit Warnsymbol', () => {
    expect(fristAnzeige(3, 14).marke).toEqual({ ton: 'neutral', symbol: 'uhr', text: 'Wechsel in 11 Tagen' });
    expect(fristAnzeige(10, 14).marke?.ton).toBe('neutral');
    expect(fristAnzeige(11, 14).marke).toEqual({ ton: 'warn', symbol: 'uhr', text: 'Wechsel in 3 Tagen' });
    expect(fristAnzeige(13, 14).marke?.text).toBe('Wechsel in 1 Tag');
    expect(fristAnzeige(14, 14).marke).toEqual({ ton: 'warn', symbol: 'warn', text: 'Wechsel fällig' });
    expect(fristAnzeige(16, 14)).toMatchObject({
      titel: 'Lösung · Tag 16 von 14',
      marke: { text: 'Wechsel fällig' },
    });
  });

  it('VG-AK2 ohne Wechselintervall nur «Lösung · Tag 12»; ein Gefäss ohne Lösung hat keine Frist', () => {
    expect(fristAnzeige(12, null)).toEqual({ titel: 'Lösung · Tag 12', tag: 12 });
    expect(kopfVon(regalTeile(JETZT), 'R-1.2').frist).toBeUndefined();
    expect(kopfVon(regalTeile(JETZT), 'R-A1').frist).toBeUndefined();
  });
});

describe('Kürzel und Legende', () => {
  it('VG-AK3 Kürzel: Anfangsbuchstaben zweier Wörter, sonst die ersten zwei Buchstaben', () => {
    const k = sortenKuerzel(['Lollo Rossa Loka', 'Roxette', 'Grüner Äugling', 'x']);
    expect([...k.entries()]).toEqual([
      ['Lollo Rossa Loka', 'LR'],
      ['Roxette', 'Ro'],
      ['Grüner Äugling', 'GÄ'],
      ['x', 'X'],
    ]);
  });

  it('VG-AK3 Kürzel sind im Gefäss eindeutig: nächster freier Buchstabe, zuletzt eine Ziffer', () => {
    const k = sortenKuerzel(['Roxette', 'Romana', 'Lollo Rossa', 'Lollo Rosso', 'Ro', 'Ro ', 'Roxette']);
    expect(k.get('Roxette')).toBe('Ro');
    expect(k.get('Romana')).toBe('Rm');
    expect(k.get('Lollo Rossa')).toBe('LR');
    expect(k.get('Lollo Rosso')).toBe('Lo');
    expect(k.get('Ro')).toBe('R2');
    expect(k.get('Ro ')).toBe('R3');
    expect(new Set(k.values()).size).toBe(k.size);
  });

  it('VG-AK3 Legende je Satz mit Kürzel, Muster, Phasenschlüssel und «Phase · Tag n»; Titel des Deckels zählt belegte Löcher', () => {
    const k = kopfVon(regalTeile(JETZT), 'R-2.3');
    expect(k.legende).toEqual([
      {
        satzId: expect.any(String) as string,
        sorte: 'Lollo Rossa',
        kuerzel: 'LR',
        muster: 0,
        phase: 'wachstum',
        text: 'Wachstum · Tag 30',
      },
    ]);
    expect(k.deckelTitel).toBe('Deckel · 3 von 6 belegt');
    expect(kopfVon(regalTeile(JETZT), 'R-A1').deckelTitel).toBeUndefined();
  });
});
