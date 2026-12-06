// Begriffe klären (Issue #337, Plan 337): Texte der Blockleiste, Zeile 4 ohne zählende Pflanzung, Zielbereich aus den
// Pflanzen für den Kopf der Maske Gefäss. Reine Textfunktionen, keine Rechnung.
import { describe, expect, it } from 'vitest';
import { blockText, naechsterText, schrittText, type BlockGlied } from '../../src/domain/abhakliste/block.ts';
import { zeilenAus } from '../../src/domain/abhakliste/zeilen.ts';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { OHNE_PFLANZEN } from '../../src/domain/zielbereich.ts';
import { platzId } from '../fixtures/regal.ts';
import { UMSETZ_JETZT, umsetzTeile } from '../fixtures/umsetzen.ts';

const JETZT = new Date('2027-01-12T17:50:00.000Z');

describe('UB-AK1 Texte des Wechselblocks', () => {
  const schritt = (zeile: number, zeilenText?: string) => ({
    art: 'schritt' as const,
    platzId: 'p',
    code: 'R-1.1',
    kennung: '1.1',
    zeile,
    ...(zeilenText === undefined ? {} : { zeilenText }),
  });

  it('UB-AK1 schrittText nennt Gefäss und Schritt ohne Zeilennummer, mit grossem Anfang', () => {
    expect(schrittText(schritt(0, 'Kalibrierung prüfen'))).toBe('1.1: Kalibrierung prüfen');
    expect(schrittText(schritt(1, 'absaugen'))).toBe('1.1: Absaugen');
    expect(schrittText(schritt(11))).toBe('1.1: Schritt 11');
  });

  it('UB-AK1 naechsterText: «Lösung wechseln 1.1: Kalibrierung prüfen», ohne «Zeile» und «Nächster Schritt»', () => {
    expect(naechsterText(schritt(0, 'Kalibrierung prüfen'), ZEITZONE)).toBe(
      'Lösung wechseln 1.1: Kalibrierung prüfen',
    );
    expect(naechsterText({ art: 'warten', bis: '2027-01-12T18:02:00.000Z' }, ZEITZONE)).toBe(
      'Alle Timer laufen · weiter ab 19:02',
    );
    expect(naechsterText({ art: 'fertig' }, ZEITZONE)).toBeUndefined();
  });

  it('UB-AK1 blockText eines nicht begonnenen Glieds ohne Kennung (sie steht im Knopf)', () => {
    const g: BlockGlied = { platzId: 'p', code: 'R-2.1', kennung: '2.1', zeile: 0, quelle: 'aufgabe' };
    expect(blockText(g, ZEITZONE)).toBe('noch nicht begonnen');
  });
});

describe('UB-AK2 Zeile 4 ohne zählende Pflanzung', () => {
  const titel = (gerechnetFuer?: string) =>
    zeilenAus(
      {
        rechnung: undefined,
        ersterAnsatz: false,
        volumen: 900,
        kalibrierung: { art: 'gueltig', letzte: '2027-01-11T07:00:00.000Z', faelligAm: '2027-01-31' },
        festeTermine: [],
        phZiel: 625,
        ...(gerechnetFuer === undefined ? {} : { gerechnetFuer }),
      } as Parameters<typeof zeilenAus>[0],
      JETZT,
      ZEITZONE,
    ).find((z) => z.nr === 4)?.titel;

  it('UB-AK2 ohne zählende: «Ohne Pflanzen: …» ohne «Gerechnet für» und ohne «niemand»', () => {
    expect(OHNE_PFLANZEN).toBe('ohne Pflanzen: Ziel-EC und Stadium von Hand');
    expect(titel(OHNE_PFLANZEN)).toBe('Ohne Pflanzen: Ziel-EC und Stadium von Hand');
  });

  it('UB-AK2 mit zählenden bleibt «Gerechnet für: …»', () => {
    expect(titel('3 × Salat Wachstum')).toBe('Gerechnet für: 3 × Salat Wachstum');
    expect(titel()).toBe('Gerechnet für: prüfen');
  });
});

describe('UB-AK3 Zielbereich aus den Pflanzen für den Kopf', () => {
  const mit = (aendern: (z: Record<string, unknown>) => void) => {
    const t = umsetzTeile({ bestand23: true });
    const z = (t['v_zielbereich'] ?? []).find((r) => r['platz_id'] === platzId('2.3'));
    if (!z) throw new Error('v_zielbereich 2.3 fehlt');
    aendern(z);
    return gefaessAnsicht(t, 'R-2.3', UMSETZ_JETZT, ZEITZONE)?.zielbereichPflanzen;
  };

  it('UB-AK3 mit Temperaturband steht es in derselben Zeile', () => {
    expect(
      mit((z) => {
        z['temp_min'] = 18;
        z['temp_max'] = 22;
      }),
    ).toBe('pH 5.8–6.3 · EC 1.0–1.4 · 18–22 °C · 2 Pflanzen');
  });

  it('UB-AK3 ohne Temperaturband nur pH, EC und Anzahl', () => {
    expect(
      mit((z) => {
        z['temp_min'] = null;
        z['temp_max'] = null;
      }),
    ).toBe('pH 5.8–6.3 · EC 1.0–1.4 · 2 Pflanzen');
  });

  it('UB-AK3 ohne pH-Band (Keimung) keine Zeile, der Kopf zeigt dann den Schnappschuss', () => {
    expect(
      mit((z) => {
        z['ph_min'] = null;
        z['ph_max'] = null;
      }),
    ).toBeUndefined();
  });
});
