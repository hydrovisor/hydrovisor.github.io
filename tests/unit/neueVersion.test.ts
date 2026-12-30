import { describe, expect, it } from 'vitest';
import { hinweisNeueVersionZeigen, suchErgebnis, zeileNeueVersion } from '../../src/ui/neueVersion.ts';
import type { Route } from '../../src/ui/router.ts';

describe('Hinweis «Neue Version» (Service Worker «Hinweis statt Automatik»)', () => {
  it('TO7 Hinweis nur in Heute, wenn eine Version wartet und kein Ablauf läuft', () => {
    expect(
      hinweisNeueVersionZeigen({ route: { name: 'heute' }, neueVersionWartet: true, ablaufOffen: false }),
    ).toBe(true);
    expect(
      hinweisNeueVersionZeigen({ route: { name: 'info' }, neueVersionWartet: true, ablaufOffen: false }),
    ).toBe(false);
  });

  it('TO7 kein Hinweis während eines Ablaufs', () => {
    expect(
      hinweisNeueVersionZeigen({ route: { name: 'heute' }, neueVersionWartet: true, ablaufOffen: true }),
    ).toBe(false);
  });

  it('TO7 kein Hinweis ohne wartende Version', () => {
    expect(
      hinweisNeueVersionZeigen({ route: { name: 'heute' }, neueVersionWartet: false, ablaufOffen: false }),
    ).toBe(false);
  });

  it('TO7 kein Hinweis, solange der Ablauf-Stand unbekannt ist', () => {
    expect(
      hinweisNeueVersionZeigen({ route: { name: 'heute' }, neueVersionWartet: true, ablaufOffen: undefined }),
    ).toBe(false);
  });
});

describe('Zeile «Neue Version bereit» in allen Masken (Entscheid 0049)', () => {
  const lage = { neueVersionWartet: true, ablaufOffen: false, ladenErlaubt: true } as const;

  it('NV-AK1 ohne Ablauf trägt die Zeile den Knopf, wo Laden erlaubt ist, sonst nennt sie Heute', () => {
    expect(zeileNeueVersion({ ...lage, route: { name: 'saeen' } })).toBe('laden');
    expect(zeileNeueVersion({ ...lage, route: { name: 'saeen' }, ladenErlaubt: false })).toBe('in_heute');
  });

  it('NV-AK1 bei offenem Ablauf nie der Knopf, auch nicht in Heute', () => {
    for (const name of ['heute', 'saeen', 'mehr'] as const)
      expect(zeileNeueVersion({ ...lage, route: { name }, ablaufOffen: true })).toBe('nach_ablauf');
  });

  it('NV-AK1 keine Zeile ohne wartende Version und bei unbekanntem Ablauf-Stand', () => {
    const route = { name: 'saeen' } as const;
    expect(zeileNeueVersion({ ...lage, route, neueVersionWartet: false })).toBeUndefined();
    expect(zeileNeueVersion({ ...lage, route, neueVersionWartet: false, ablaufOffen: true })).toBeUndefined();
    expect(zeileNeueVersion({ ...lage, route, ablaufOffen: undefined })).toBeUndefined();
  });

  it('NV-AK1 Heute ohne Ablauf zeigt genau einen Hinweis', () => {
    const heute = { ...lage, route: { name: 'heute' } } as const;
    expect(zeileNeueVersion(heute)).toBeUndefined();
    expect(hinweisNeueVersionZeigen(heute)).toBe(true);
    expect(hinweisNeueVersionZeigen({ ...heute, ablaufOffen: true })).toBe(false);
  });

  it('NV-AK1 keine Zeile in Anmeldung, Etikettendruck und Musterseite, auch nicht bei offenem Ablauf', () => {
    const druck: Route = {
      name: 'druck-etiketten',
      kuerzel: 'R',
      codes: ['R-2.3'],
      start: 1,
      versatzX: 0,
      versatzY: 0,
      test: false,
    };
    const ohneZeile: Route[] = [{ name: 'anmelden' }, { name: 'muster' }, druck];
    for (const route of ohneZeile)
      for (const ablaufOffen of [true, false])
        expect(zeileNeueVersion({ ...lage, route, ablaufOffen }), route.name).toBeUndefined();
  });
});

describe('Nach neuer Version suchen (Entscheid 0050)', () => {
  const eigener = { commit: 'a'.repeat(40), gebaut: 1000 };
  const juenger = { commit: 'b'.repeat(40), gebaut: 2000 };
  const aelter = { commit: 'c'.repeat(40), gebaut: 500 };

  it('VS-AK1 eine wartende Version geht vor, auch ohne Antwort des Servers', () => {
    for (const server of [undefined, eigener, juenger, aelter])
      expect(suchErgebnis({ wartet: true, server, eigener })).toEqual({ art: 'bereit' });
  });

  it('VS-AK1 ohne wartende Version: aktuell, unterwegs oder kein Netz', () => {
    expect(suchErgebnis({ wartet: false, server: eigener, eigener })).toEqual({ art: 'aktuell' });
    expect(suchErgebnis({ wartet: false, server: juenger, eigener })).toEqual({
      art: 'unterwegs',
      commit: juenger.commit,
    });
    expect(suchErgebnis({ wartet: false, server: undefined, eigener })).toEqual({ art: 'kein_netz' });
  });

  it('VS-AK1 eine ältere Fassung aus dem Zwischenspeicher ist nicht «unterwegs»', () => {
    expect(suchErgebnis({ wartet: false, server: aelter, eigener })).toEqual({ art: 'aktuell' });
    expect(suchErgebnis({ wartet: false, server: { ...aelter, gebaut: 0 }, eigener })).toEqual({
      art: 'aktuell',
    });
  });
});
