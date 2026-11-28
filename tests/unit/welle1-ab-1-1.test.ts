// W1-AK1 [Unit] (Issue #299, Plan 299 Testliste; Entscheid 0037, Konzept 14.4 mit E36): Das Auswertungsfenster
// «testbetrieb» beginnt am 1.1.2027 00:00 Europe/Zurich und endet unverändert am 1.4.2027 00:00 Europe/Zurich;
// der frühere Beginn 7.1.2027 steht in fruehereBeginne (Grundlage der Nachführung im Seed). Feste
// Kalibriertermine und Stationsgrenze bleiben.
import { describe, expect, it } from 'vitest';
import { seedKonstanten } from '../../src/domain/w0/konstanten.ts';

/** Schnittstelle nach Plan 299: optionales Feld fruehereBeginne (bis zur Umsetzung per Zusicherung gelesen) */
type FensterMitFrueheren = { name: string; von: Date; bis: Date; fruehereBeginne?: Date[] };

describe('W1-AK1 Auswertungsfenster ab 1.1.2027', () => {
  it('W1-AK1 auswertungFenster «testbetrieb» beginnt am 1.1.2027 00:00 Zürich und endet am 1.4.2027 00:00 Zürich', () => {
    const f = seedKonstanten.auswertungFenster;
    expect(f.name).toBe('testbetrieb');
    expect(f.von.toISOString()).toBe('2026-12-31T23:00:00.000Z');
    expect(f.bis.toISOString()).toBe('2027-03-31T22:00:00.000Z');
  });

  it('W1-AK1 fruehereBeginne enthält den alten Beginn 7.1.2027 00:00 Zürich, nicht den neuen', () => {
    const f = seedKonstanten.auswertungFenster as FensterMitFrueheren;
    const frueher = (f.fruehereBeginne ?? []).map((d) => d.toISOString());
    expect(frueher).toContain('2027-01-06T23:00:00.000Z');
    expect(frueher).not.toContain(f.von.toISOString());
  });

  it('W1-AK1 feste Kalibriertermine und Stationsgrenze 4.2.2027 bleiben unverändert', () => {
    expect(seedKonstanten.einstellung.festeKalibriertermine).toEqual([
      '2027-01-01',
      '2027-01-31',
      '2027-02-24',
      '2027-03-24',
    ]);
    expect(seedKonstanten.einstellung.stationsgrenzeAb).toBe('2027-02-04');
  });
});
