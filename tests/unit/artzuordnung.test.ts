// Zuordnung der Art einer neuen Tüte (Issue #380, Plan 380 Schnittstellen und Regeln; NS1-AK5; Entscheid 0055).
// Rein, ohne Uhr; Arten und Kulturgruppen nach data/wissensbasis/freigegeben (name_wiss mit Autorkürzel wie in der
// Datenbank). Erfundene Sortennamen, keine Personendaten.
//
// Vorausgesetzt (Plan 380, Schnittstellen):
//   src/domain/sorten/zuordnung.ts
//     type ArtErgebnis = { art: 'bekannt'; artId } | { art: 'neu'; neueArt: { nameDe; nameWiss; kulturgruppeId } }
//                      | { art: 'offen' }
//     artZuordnen(arten, gruppen, kiArt, zuordnung): ArtErgebnis
//     kulturtypFuerGruppe(sorten, arten, gruppen, kulturgruppeId): Kulturtyp | undefined
//   Regeln der Reihe nach: 1 artVorschlagen trifft → bekannt; 2 ohne zuordnung → offen; 3 gleiche Gattung und Art
//   (erste zwei Wörter, ohne «×» und «x», Gross- und Kleinschreibung egal) wie genau eine gültige Art → bekannt, bei
//   mehreren entscheidet der volle Name ohne Autorkürzel, sonst offen; 4 gleicher deutscher Name, anderer botanischer
//   Name → offen; 5 botanischer Name nicht «Gattung art», Kulturgruppe unbekannt oder ohne gültige Leitkultur,
//   neueArtId vergeben (auch beendete Art) → offen; 6 sonst neu, nameWiss ohne Autorkürzel.
import { describe, expect, it } from 'vitest';
import type { Artzuordnung } from '../../src/domain/ki/schema.ts';
import type { ArtZeile, KulturgruppeZeile, SorteZeile } from '../../src/domain/sorten/erfassung.ts';
import { artZuordnen, kulturtypFuerGruppe } from '../../src/domain/sorten/zuordnung.ts';

const art = (
  art_id: string,
  name_de: string,
  name_wiss: string,
  kulturgruppe_id: string,
  kulturformen_erlaubt: readonly string[],
  gueltig_bis: string | null = null,
): ArtZeile => ({ art_id, name_de, name_wiss, kulturgruppe_id, kulturformen_erlaubt, gueltig_bis });

const ARTEN: ArtZeile[] = [
  art('lactuca_sativa', 'Salat', 'Lactuca sativa L.', 'blattsalat', ['babyleaf', 'schnitt', 'kopf']),
  art('valerianella_locusta', 'Nüsslisalat', 'Valerianella locusta (L.) Laterr.', 'blattsalat', ['kopf']),
  art('solanum_lycopersicum', 'Tomate', 'Solanum lycopersicum L.', 'fruchtgemuese', ['dauerkultur_frucht']),
  art('capsicum_annuum', 'Chili', 'Capsicum annuum L.', 'fruchtgemuese', ['dauerkultur_frucht']),
  art('brassica_rapa_chinensis', 'Pak Choi', 'Brassica rapa subsp. chinensis (L.) Hanelt', 'kohl', ['kopf']),
  art('ocimum_basilicum', 'Basilikum', 'Ocimum basilicum L.', 'kraut_einjaehrig', [
    'dauerkultur_blatt',
    'schnitt',
  ]),
  art('petroselinum_crispum', 'Petersilie', 'Petroselinum crispum', 'kraut_ausdauernd', [
    'dauerkultur_blatt',
  ]),
  art('allium_schoenoprasum', 'Schnittlauch', 'Allium schoenoprasum', 'kraut_ausdauernd', [
    'dauerkultur_blatt',
    'schnitt',
  ]),
  art('spinacia_oleracea', 'Spinat', 'Spinacia oleracea L.', 'fuchsschwanz', ['babyleaf', 'kopf', 'schnitt']),
  art('beta_vulgaris_cicla', 'Mangold', 'Beta vulgaris var. cicla L.', 'fuchsschwanz', ['schnitt']),
  art('beta_vulgaris_conditiva', 'Randen', 'Beta vulgaris var. conditiva Alef.', 'fuchsschwanz', ['schnitt']),
];

const GRUPPEN: KulturgruppeZeile[] = [
  { kulturgruppe_id: 'fruchtgemuese', leitkultur_art_id: 'solanum_lycopersicum' },
  { kulturgruppe_id: 'blattsalat', leitkultur_art_id: 'lactuca_sativa' },
  { kulturgruppe_id: 'kohl', leitkultur_art_id: 'brassica_rapa_chinensis' },
  { kulturgruppe_id: 'kraut_einjaehrig', leitkultur_art_id: 'ocimum_basilicum' },
  { kulturgruppe_id: 'kraut_ausdauernd', leitkultur_art_id: 'petroselinum_crispum' },
  { kulturgruppe_id: 'fuchsschwanz', leitkultur_art_id: 'spinacia_oleracea' },
];

const MINZE: Artzuordnung = {
  name_de: 'Minze',
  name_wiss: 'Mentha spicata',
  kulturgruppe: 'kraut_ausdauernd',
};

describe('NS1-AK5 artZuordnen', () => {
  it('NS1-AK5 Regel 1: das gedruckte Feld «art» trifft eine bekannte Art (deutsch oder botanisch) → bekannt, auch mit abweichender Zuordnung', () => {
    expect(artZuordnen(ARTEN, GRUPPEN, 'Salat', null)).toEqual({ art: 'bekannt', artId: 'lactuca_sativa' });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Petroselinum crispum', undefined)).toEqual({
      art: 'bekannt',
      artId: 'petroselinum_crispum',
    });
    // das Gedruckte geht vor: die Zuordnung der KI ändert eine erkannte Art nicht
    expect(artZuordnen(ARTEN, GRUPPEN, 'Basilikum', MINZE)).toEqual({
      art: 'bekannt',
      artId: 'ocimum_basilicum',
    });
  });

  it('NS1-AK5 Regel 2: ohne Zuordnung (null oder undefined) bleibt eine unbekannte Art offen', () => {
    expect(artZuordnen(ARTEN, GRUPPEN, 'Minze', null)).toEqual({ art: 'offen' });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Minze', undefined)).toEqual({ art: 'offen' });
    expect(artZuordnen(ARTEN, GRUPPEN, null, null)).toEqual({ art: 'offen' });
    expect(artZuordnen(ARTEN, GRUPPEN, undefined, undefined)).toEqual({ art: 'offen' });
  });

  it('NS1-AK5 Regel 6: Minze ist neu mit deutschem Namen, botanischem Namen und Kulturgruppe der Zuordnung', () => {
    expect(artZuordnen(ARTEN, GRUPPEN, 'Minze', MINZE)).toEqual({
      art: 'neu',
      neueArt: { nameDe: 'Minze', nameWiss: 'Mentha spicata', kulturgruppeId: 'kraut_ausdauernd' },
    });
    // ohne gedrucktes Feld «art» zählt die Zuordnung allein
    expect(artZuordnen(ARTEN, GRUPPEN, null, MINZE)).toEqual({
      art: 'neu',
      neueArt: { nameDe: 'Minze', nameWiss: 'Mentha spicata', kulturgruppeId: 'kraut_ausdauernd' },
    });
  });

  it('NS1-AK5 Regel 6: «Mentha spicata L.» wird ohne Autorkürzel übernommen', () => {
    expect(
      artZuordnen(ARTEN, GRUPPEN, 'Grüne Minze', {
        name_de: 'Grüne Minze',
        name_wiss: 'Mentha spicata L.',
        kulturgruppe: 'kraut_ausdauernd',
      }),
    ).toEqual({
      art: 'neu',
      neueArt: { nameDe: 'Grüne Minze', nameWiss: 'Mentha spicata', kulturgruppeId: 'kraut_ausdauernd' },
    });
  });

  it('NS1-AK5 Regel 5 und 6: Hybride «Mentha × piperita» gilt als «Gattung art» und wird neu angelegt; «x» wird «×»', () => {
    for (const nameWiss of ['Mentha × piperita', 'Mentha x piperita', 'Mentha × piperita L.']) {
      expect(
        artZuordnen(ARTEN, GRUPPEN, 'Pfefferminze', {
          name_de: 'Pfefferminze',
          name_wiss: nameWiss,
          kulturgruppe: 'kraut_ausdauernd',
        }),
        nameWiss,
      ).toEqual({
        art: 'neu',
        neueArt: {
          nameDe: 'Pfefferminze',
          nameWiss: 'Mentha × piperita',
          kulturgruppeId: 'kraut_ausdauernd',
        },
      });
    }
  });

  it('NS1-AK5 Regel 3: gleiche Gattung und Art wie eine bestehende Art mit Autorkürzel in name_wiss → bekannt', () => {
    // Autorkürzel und Unterart nur in der Art, nicht in der Zuordnung; das gedruckte Feld trifft nichts
    expect(
      artZuordnen(ARTEN, GRUPPEN, 'Genoveser Basilico', {
        name_de: 'Basilikum Genoveser',
        name_wiss: 'Ocimum basilicum',
        kulturgruppe: 'kraut_einjaehrig',
      }),
    ).toEqual({ art: 'bekannt', artId: 'ocimum_basilicum' });
    // Art ohne Unterart oder Varietät: eine Varietät in der Zuordnung ändert nichts
    expect(
      artZuordnen(ARTEN, GRUPPEN, 'Kopfsalat Probe', {
        name_de: 'Kopfsalat',
        name_wiss: 'Lactuca sativa var. capitata',
        kulturgruppe: 'blattsalat',
      }),
    ).toEqual({ art: 'bekannt', artId: 'lactuca_sativa' });
    // Gross- und Kleinschreibung egal
    expect(
      artZuordnen(ARTEN, GRUPPEN, 'Feldsalat', {
        name_de: 'Feldsalat',
        name_wiss: 'VALERIANELLA LOCUSTA',
        kulturgruppe: 'blattsalat',
      }),
    ).toEqual({ art: 'bekannt', artId: 'valerianella_locusta' });
  });

  it('NS1-AK5 Regel 3: bestehende Art mit Unterart (Pak Choi) gilt nur bei gleichem Epithet als bekannt, Mizuna bleibt offen', () => {
    const zu = (name_wiss: string): Artzuordnung => ({
      name_de: 'Kohl Probe',
      name_wiss,
      kulturgruppe: 'kohl',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Asia-Mix', zu('Brassica rapa subsp. chinensis'))).toEqual({
      art: 'bekannt',
      artId: 'brassica_rapa_chinensis',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Asia-Mix', zu('Brassica rapa subsp. chinensis (L.) Hanelt'))).toEqual(
      {
        art: 'bekannt',
        artId: 'brassica_rapa_chinensis',
      },
    );
    expect(artZuordnen(ARTEN, GRUPPEN, 'Mizuna', zu('Brassica rapa subsp. nipposinica'))).toEqual({
      art: 'offen',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Rübstiel', zu('Brassica rapa'))).toEqual({ art: 'offen' });
  });

  it('NS1-AK5 Regel 3: «×» und «x» zählen beim Vergleich von Gattung und Art nicht', () => {
    const mitMinze = [
      ...ARTEN,
      art('mentha_piperita', 'Pfefferminze', 'Mentha × piperita L.', 'kraut_ausdauernd', [
        'dauerkultur_blatt',
      ]),
    ];
    for (const nameWiss of ['Mentha piperita', 'Mentha x piperita', 'Mentha × piperita']) {
      expect(
        artZuordnen(mitMinze, GRUPPEN, 'Minze Schokolade', {
          name_de: 'Schokominze',
          name_wiss: nameWiss,
          kulturgruppe: 'kraut_ausdauernd',
        }),
        nameWiss,
      ).toEqual({ art: 'bekannt', artId: 'mentha_piperita' });
    }
  });

  it('NS1-AK5 Regel 3: Beta vulgaris ist mehrdeutig (Mangold, Randen): der volle Name ohne Autorkürzel entscheidet, sonst offen', () => {
    const zu = (name_wiss: string): Artzuordnung => ({
      name_de: 'Krautstiel',
      name_wiss,
      kulturgruppe: 'fuchsschwanz',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Krautstiel', zu('Beta vulgaris'))).toEqual({ art: 'offen' });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Krautstiel', zu('Beta vulgaris subsp. vulgaris'))).toEqual({
      art: 'offen',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Krautstiel', zu('Beta vulgaris var. cicla'))).toEqual({
      art: 'bekannt',
      artId: 'beta_vulgaris_cicla',
    });
    expect(artZuordnen(ARTEN, GRUPPEN, 'Rote Bete', zu('Beta vulgaris var. conditiva Alef.'))).toEqual({
      art: 'bekannt',
      artId: 'beta_vulgaris_conditiva',
    });
  });

  it('NS1-AK5 Regel 4: gleicher deutscher Name wie eine gültige Art, aber anderer botanischer Name → offen (Peperoni und Chili)', () => {
    expect(
      artZuordnen(ARTEN, GRUPPEN, 'Tabasco', {
        name_de: 'Chili',
        name_wiss: 'Capsicum frutescens',
        kulturgruppe: 'fruchtgemuese',
      }),
    ).toEqual({ art: 'offen' });
    expect(
      artZuordnen(ARTEN, GRUPPEN, null, {
        name_de: 'Salat',
        name_wiss: 'Lactuca serriola',
        kulturgruppe: 'blattsalat',
      }),
    ).toEqual({ art: 'offen' });
  });

  it('NS1-AK5 Regel 5: botanischer Name nicht «Gattung art» → offen', () => {
    for (const name_wiss of [
      'mentha spicata',
      'Mentha Spicata',
      'Mentha',
      'Minze',
      '',
      '   ',
      'MENTHA SPICATA',
    ]) {
      // «MENTHA SPICATA» vergleicht Regel 3 ohne Gross- und Kleinschreibung; als neue Art ist die Schreibweise ungültig
      expect(artZuordnen(ARTEN, GRUPPEN, 'Minze', { ...MINZE, name_wiss }), `«${name_wiss}»`).toEqual({
        art: 'offen',
      });
    }
  });

  it('NS1-AK5 Regel 5: Kulturgruppe unbekannt → offen', () => {
    for (const kulturgruppe of ['kraeuter', '', 'kraut']) {
      expect(artZuordnen(ARTEN, GRUPPEN, 'Minze', { ...MINZE, kulturgruppe }), kulturgruppe).toEqual({
        art: 'offen',
      });
    }
  });

  it('NS1-AK5 Regel 5: Kulturgruppe ohne gültige Leitkultur (fehlt oder beendet) → offen', () => {
    const ohneLeitkultur = GRUPPEN.map((g) =>
      g.kulturgruppe_id === 'kraut_ausdauernd' ? { ...g, leitkultur_art_id: null } : g,
    );
    expect(artZuordnen(ARTEN, ohneLeitkultur, 'Minze', MINZE)).toEqual({ art: 'offen' });

    const leitkulturBeendet = ARTEN.map((a) =>
      a.art_id === 'petroselinum_crispum' ? { ...a, gueltig_bis: '2026-12-01T00:00:00Z' } : a,
    );
    expect(artZuordnen(leitkulturBeendet, GRUPPEN, 'Minze', MINZE)).toEqual({ art: 'offen' });

    const leitkulturUnbekannt = GRUPPEN.map((g) =>
      g.kulturgruppe_id === 'kraut_ausdauernd' ? { ...g, leitkultur_art_id: 'gibt_es_nicht' } : g,
    );
    expect(artZuordnen(ARTEN, leitkulturUnbekannt, 'Minze', MINZE)).toEqual({ art: 'offen' });
  });

  it('NS1-AK5 Regel 5: neueArtId schon vergeben, auch durch eine beendete Art → offen', () => {
    const beendet = [
      ...ARTEN,
      art(
        'mentha_spicata',
        'Minze',
        'Mentha spicata L.',
        'kraut_ausdauernd',
        ['dauerkultur_blatt'],
        '2026-12-01T00:00:00Z',
      ),
    ];
    expect(artZuordnen(beendet, GRUPPEN, 'Minze', MINZE)).toEqual({ art: 'offen' });
    // auch wenn der deutsche Name abweicht
    expect(artZuordnen(beendet, GRUPPEN, 'Ährenminze', { ...MINZE, name_de: 'Ährenminze' })).toEqual({
      art: 'offen',
    });
  });

  it('NS1-AK5 bestehende Arten ohne botanischen Namen (name_wiss leer) stören die Zuordnung nicht', () => {
    const ohneWiss = ARTEN.map((a) => ({ ...a, name_wiss: '' }));
    expect(artZuordnen(ohneWiss, GRUPPEN, 'Minze', MINZE)).toEqual({
      art: 'neu',
      neueArt: { nameDe: 'Minze', nameWiss: 'Mentha spicata', kulturgruppeId: 'kraut_ausdauernd' },
    });
    // Regel 1 über den deutschen Namen bleibt
    expect(artZuordnen(ohneWiss, GRUPPEN, 'Salat', MINZE)).toEqual({
      art: 'bekannt',
      artId: 'lactuca_sativa',
    });
    // Regel 4 über den deutschen Namen bleibt
    expect(
      artZuordnen(ohneWiss, GRUPPEN, null, {
        name_de: 'Petersilie',
        name_wiss: 'Petroselinum crispum',
        kulturgruppe: 'kraut_ausdauernd',
      }),
    ).toEqual({ art: 'offen' });
  });

  it('NS1-AK5 beendete Arten zählen für Regel 3 nicht als Treffer', () => {
    const basilikumBeendet = ARTEN.map((a) =>
      a.art_id === 'ocimum_basilicum' ? { ...a, gueltig_bis: '2026-12-01T00:00:00Z' } : a,
    );
    const r = artZuordnen(basilikumBeendet, GRUPPEN, 'Genoveser', {
      name_de: 'Basilikum',
      name_wiss: 'Ocimum basilicum',
      kulturgruppe: 'kraut_einjaehrig',
    });
    expect(r).not.toEqual({ art: 'bekannt', artId: 'ocimum_basilicum' });
    // die Leitkultur der Gruppe ist beendet und die art_id vergeben: offen
    expect(r).toEqual({ art: 'offen' });
  });
});

// ---------------------------------------------------------------------
// kulturtypFuerGruppe
// ---------------------------------------------------------------------

let n = 0;
const sorte = (art_id: string, kulturtyp: string | null, gueltig_bis: string | null = null): SorteZeile => {
  n += 1;
  return {
    sorte_id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    name: `Probe ${n}`,
    art_id,
    gueltig_bis,
    kulturtyp,
  };
};

describe('NS1-AK5 kulturtypFuerGruppe', () => {
  it('NS1-AK5 häufigster Kulturtyp gültiger Sorten in Arten der Gruppe', () => {
    const sorten = [
      sorte('petroselinum_crispum', 'blatt'),
      sorte('allium_schoenoprasum', 'blatt'),
      sorte('ocimum_basilicum', 'frucht'),
    ];
    expect(kulturtypFuerGruppe(sorten, ARTEN, GRUPPEN, 'kraut_ausdauernd')).toBe('blatt');
    expect(
      kulturtypFuerGruppe([sorte('solanum_lycopersicum', 'frucht')], ARTEN, GRUPPEN, 'fruchtgemuese'),
    ).toBe('frucht');
    const fuchsschwanz = [
      sorte('beta_vulgaris_conditiva', 'knolle'),
      sorte('beta_vulgaris_conditiva', 'knolle'),
      sorte('spinacia_oleracea', 'blatt'),
    ];
    expect(kulturtypFuerGruppe(fuchsschwanz, ARTEN, GRUPPEN, 'fuchsschwanz')).toBe('knolle');
  });

  it('NS1-AK5 beendete Sorten und Sorten anderer Gruppen zählen nicht', () => {
    const sorten = [
      sorte('beta_vulgaris_conditiva', 'knolle', '2026-12-01T00:00:00Z'),
      sorte('beta_vulgaris_conditiva', 'knolle', '2026-12-01T00:00:00Z'),
      sorte('lactuca_sativa', 'knolle'),
      sorte('lactuca_sativa', 'knolle'),
      sorte('spinacia_oleracea', 'blatt'),
    ];
    expect(kulturtypFuerGruppe(sorten, ARTEN, GRUPPEN, 'fuchsschwanz')).toBe('blatt');
  });

  it('NS1-AK5 der häufigste Kulturtyp muss zu den Kulturformen der Leitkultur passen', () => {
    // Salat (babyleaf, schnitt, kopf) passt nicht zu «frucht»
    const sorten = [
      sorte('lactuca_sativa', 'frucht'),
      sorte('lactuca_sativa', 'frucht'),
      sorte('valerianella_locusta', 'frucht'),
      sorte('valerianella_locusta', 'blatt'),
    ];
    expect(kulturtypFuerGruppe(sorten, ARTEN, GRUPPEN, 'blattsalat')).toBe('blatt');
  });

  it('NS1-AK5 ohne passende Sorten der erste passende Kulturtyp in der Folge Blatt, Knolle, Frucht', () => {
    expect(kulturtypFuerGruppe([], ARTEN, GRUPPEN, 'kraut_ausdauernd')).toBe('blatt');
    expect(kulturtypFuerGruppe([], ARTEN, GRUPPEN, 'blattsalat')).toBe('blatt');
    expect(kulturtypFuerGruppe([], ARTEN, GRUPPEN, 'fruchtgemuese')).toBe('frucht');
    // Pak Choi (nur kopf): Blatt passt zuerst
    expect(kulturtypFuerGruppe([], ARTEN, GRUPPEN, 'kohl')).toBe('blatt');
  });

  it('NS1-AK5 ohne Leitkultur oder unbekannte Gruppe undefined', () => {
    const ohne = GRUPPEN.map((g) =>
      g.kulturgruppe_id === 'kraut_ausdauernd' ? { ...g, leitkultur_art_id: null } : g,
    );
    expect(
      kulturtypFuerGruppe([sorte('petroselinum_crispum', 'blatt')], ARTEN, ohne, 'kraut_ausdauernd'),
    ).toBe(undefined);
    expect(kulturtypFuerGruppe([], ARTEN, GRUPPEN, 'kraeuter')).toBe(undefined);
  });
});
