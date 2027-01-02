// Bestätigung nach dem Säen (Issue #401, Plan 401): saatErgebnis() mit Titel und erwartetem Keimtag je Satz.
import { describe, expect, it } from 'vitest';
import type { Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { saatErgebnis } from '../../src/domain/pflanzung/saeen.ts';
import { hashZu, routeAusHash } from '../../src/ui/router.ts';
import { a3MitVilma, SORTE_W } from '../fixtures/wuerfelwahl.ts';

const satz = (sorteId: string, saatdatum: string): Vorgang[number] => ({
  art: 'neu',
  tabelle: 'satz',
  felder: { client_id: `c-${sorteId}`, sorte_id: sorteId, saatdatum },
});

describe('saatErgebnis', () => {
  it('WT-AK4 eine Sorte: Gemüse und Sorte im Titel, Keimtag = Saatdatum plus typische Keimdauer', () => {
    // Saat am 31.12.2026 plus 10 Tage, über den Jahreswechsel
    expect(saatErgebnis(a3MitVilma(), [satz(SORTE_W.prairie, '2026-12-31')])).toEqual({
      titel: 'Chili Prairie Fire gesät',
      keimt: ['Keimt etwa am 10.1.'],
    });
  });

  it('WT-AK4 zwei Sorten: Zahl im Titel, je Sorte ein Keimtag; ohne Keimdauer keine Zeile', () => {
    const t = a3MitVilma();
    const beide = [satz(SORTE_W.prairie, '2027-01-07'), satz(SORTE_W.vilma, '2027-01-07')];
    expect(saatErgebnis(t, beide)).toEqual({
      titel: '2 Sorten gesät',
      keimt: ['Chili Prairie Fire keimt etwa am 17.1.', 'Tomate Vilma F1 keimt etwa am 14.1.'],
    });
    t['v_sollwert'] = (t['v_sollwert'] ?? []).filter((z) => z['groesse'] !== 'dauer');
    expect(saatErgebnis(t, beide).keimt).toEqual([]);
  });
});

describe('Adresse von «Weiter säen»', () => {
  it('WT-AK4 #/anlagen?anzucht=IHD hin und zurück, auch mit gezeigter Anlage (#416); ungültiges Kürzel fällt weg', () => {
    expect(hashZu({ name: 'anlagen', anzucht: 'IHD' })).toBe('#/anlagen?anzucht=IHD');
    expect(routeAusHash('#/anlagen?anzucht=IHD')).toEqual({ name: 'anlagen', anzucht: 'IHD' });
    const beides = { name: 'anlagen', kuerzel: 'AT', anzucht: 'IHD' } as const;
    expect(routeAusHash(hashZu(beides))).toEqual(beides);
    expect(routeAusHash('#/anlagen?anzucht=x"]')).toEqual({ name: 'anlagen' });
  });
});
