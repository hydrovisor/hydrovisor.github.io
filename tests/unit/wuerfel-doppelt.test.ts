// Randfall der Würfelvergabe (Issue #319, Plan 319 A10, Prüfer Runde 1 Befund 1): zwei Säen-Vorgänge vor dem
// Nachladen des Bündels vergeben denselben Würfel; die Maske der Box nennt dann beide Sorten am Würfel und führt den
// zweiten Satz nicht unter «Ohne Würfelplatz». Test des Leads (nicht in tests/testentwickler.txt).
import { describe, expect, it } from 'vitest';
import { wuerfelRaster } from '../../src/domain/anzucht/wuerfel.ts';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { inDerBox, saatTeile, SORTE } from '../fixtures/saeen.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');

function nummern(t: Teile, ids: readonly string[], nr: readonly number[]): void {
  ids.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = nr[i] ?? null;
  });
}

describe('WP-AK6 Randfall doppelt vergebener Würfel (Plan 319 A10)', () => {
  it('WP-AK6 RF doppelt vergebener Würfel nennt beide Sorten und beide Marken, nicht «Ohne Würfelplatz»', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    const lollo = inDerBox(t, { satzNr: 70, sorteId: SORTE.lollo, saatdatum: '2027-01-05', schwaemme: 2 });
    nummern(t, lollo, [1, 2]);
    const rucola = inDerBox(t, { satzNr: 71, sorteId: SORTE.rucola, saatdatum: '2027-01-05', schwaemme: 2 });
    nummern(t, rucola, [2, 3]);
    const r = wuerfelRaster(t, platzId('A1'));
    expect(r.wuerfel[0]).toMatchObject({ nr: 1, sorte: 'Salat Lollo Rossa', marke: 1 });
    expect(r.wuerfel[0]?.marken).toBeUndefined();
    expect(r.wuerfel[1]).toMatchObject({
      nr: 2,
      text: '1.2',
      sorte: 'Salat Lollo Rossa, Rucola',
      marke: 1,
      marken: [1, 2],
    });
    expect(r.wuerfel[2]).toMatchObject({ nr: 3, sorte: 'Rucola', marke: 2 });
    expect(r.sorten).toEqual([
      { marke: 1, sorte: 'Salat Lollo Rossa', text: '1.1 bis 1.2' },
      { marke: 2, sorte: 'Rucola', text: '1.2 bis 1.3' },
    ]);
    expect(r.ohneWuerfel).toEqual([]);
  });
});
