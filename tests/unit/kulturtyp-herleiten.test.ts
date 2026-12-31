// Issue #380, Prüfung Fachlogik Runde 1 (Befunde 1 und 5): Kulturtyp nach einem Teilerfolg, Autorkürzel mit «ex»
import { describe, expect, it } from 'vitest';
import type { ArtZeile, KulturgruppeZeile, SorteZeile } from '../../src/domain/sorten/erfassung.ts';
import { kulturtypHerleiten, nameOhneAutor } from '../../src/domain/sorten/zuordnung.ts';

const art = (
  art_id: string,
  kulturgruppe_id: string,
  kulturformen_erlaubt: string[],
  gueltig_bis: string | null = null,
): ArtZeile => ({
  art_id,
  name_de: art_id,
  name_wiss: '',
  kulturgruppe_id,
  kulturformen_erlaubt,
  gueltig_bis,
});
const ARTEN = [
  art('petersilie', 'kraut', ['dauerkultur_blatt']),
  art('minze', 'kraut', ['dauerkultur_blatt']),
  art('tomate', 'kraut', ['dauerkultur_frucht']),
  art('alt', 'kraut', ['dauerkultur_blatt'], '2026-01-01'),
];
const GRUPPEN = [
  { kulturgruppe_id: 'kraut', name: 'Kräuter', leitkultur_art_id: 'petersilie' },
] as unknown as KulturgruppeZeile[];
const sorte = (art_id: string, kulturtyp: string) =>
  ({ sorte_id: art_id, name: art_id, art_id, kulturtyp, gueltig_bis: null }) as unknown as SorteZeile;

describe('kulturtypHerleiten', () => {
  it('NS1-AK5 bekannte Art ohne Sorten: gleicher Wert wie als neue Art', () => {
    const sorten = [sorte('petersilie', 'blatt')];
    const neu = kulturtypHerleiten(sorten, ARTEN, GRUPPEN, { neueArt: { kulturgruppeId: 'kraut' } });
    expect(neu).toBe('blatt');
    expect(kulturtypHerleiten(sorten, ARTEN, GRUPPEN, { artId: 'minze' })).toBe(neu);
  });
  it('NS1-AK5 eigene Sorten der Art gehen vor', () => {
    expect(kulturtypHerleiten([sorte('minze', 'knolle')], ARTEN, GRUPPEN, { artId: 'minze' })).toBe('knolle');
  });
  it('NS1-AK5 passt der Wert der Gruppe nicht zu den Kulturformen der Art, gilt die Art', () => {
    expect(kulturtypHerleiten([], ARTEN, GRUPPEN, { artId: 'tomate' })).toBe('frucht');
  });
  it('NS1-AK5 keine, unbekannte oder beendete Art: kein Wert', () => {
    for (const artId of [undefined, 'fehlt', 'alt'])
      expect(kulturtypHerleiten([], ARTEN, GRUPPEN, { artId })).toBeUndefined();
  });
});

describe('nameOhneAutor', () => {
  it('NS1-AK5 «L. f. ex Hort.» sind Autoren, keine Form', () => {
    expect(nameOhneAutor('Rheum rhabarbarum L. f. ex Hort.')).toBe('Rheum rhabarbarum');
    expect(nameOhneAutor('Mentha spicata f. crispa')).toBe('Mentha spicata f. crispa');
  });
});
