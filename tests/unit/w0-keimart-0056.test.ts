// KA1-AK1 [Unit] (Issue #384, Entscheid 0056): Die Keimart jeder Art in der Wissensbasis entspricht dem Entscheid, und die
// Wissenskarten der Keimung widersprechen ihr nicht.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { csvLesen } from '../../src/domain/w0/csv.ts';
import { repository } from './w0-fixture.ts';
import { PFAD, tabelle, type Zeile } from './w0-hilfen.ts';
import { KEIMART_PAK_CHOI, QUELLE_0056 } from './w0-stand-vor-0056.ts';

const KEIMART: Record<string, 'licht' | 'dunkel'> = {
  lactuca_sativa: 'licht',
  ocimum_basilicum: 'licht',
  petroselinum_crispum: 'licht',
  brassica_rapa_chinensis: 'licht',
  solanum_lycopersicum: 'dunkel',
  capsicum_annuum: 'dunkel',
  allium_schoenoprasum: 'dunkel',
  valerianella_locusta: 'dunkel',
  spinacia_oleracea: 'dunkel',
  beta_vulgaris_cicla: 'dunkel',
  beta_vulgaris_conditiva: 'dunkel',
};

const WISSEN = 'data/wissen/wissenseintrag.csv';
const gelesen = csvLesen(
  WISSEN,
  readFileSync(fileURLToPath(new URL(`../../${WISSEN}`, import.meta.url)), 'utf8'),
);
if (Array.isArray(gelesen)) throw new Error(`${WISSEN} nicht lesbar: ${JSON.stringify(gelesen)}`);
const karten = (gelesen as unknown as { zeilen: Zeile[] }).zeilen;

/** Wörter, die eine Karte der jeweils anderen Keimart zuordnen */
const GEGENWORT = { licht: /dunkelkeim|im dunkeln/i, dunkel: /lichtkeim|im licht|unter licht/i };

describe('KA1-AK1 Keimart nach Entscheid 0056', () => {
  const d = repository();
  const profilwert = tabelle(d, PFAD.profilwert).zeilen;

  it('KA1-AK1 jede der elf Arten trägt genau eine Keimart nach Entscheid 0056', () => {
    const ist = profilwert
      .filter((z) => z['ebene'] === 'art' && z['groesse'] === 'keimart')
      .map((z) => [z['bezug'], z['text_wert']]);
    expect(ist).toHaveLength(Object.keys(KEIMART).length);
    expect(Object.fromEntries(ist)).toEqual(KEIMART);
  });

  it('KA1-AK1 Pak Choi stützt sich auf den Keimversuch, höchstens Klasse C, Quelle in quelle.csv', () => {
    const z = profilwert.find((p) => p['zeile_id'] === KEIMART_PAK_CHOI);
    expect(z).toMatchObject({ quelle_id: QUELLE_0056, evidenzklasse: 'C', freigegeben_am: '2026-12-31' });
    const q = tabelle(d, PFAD.quelle).zeilen.filter((x) => x['quelle_id'] === QUELLE_0056);
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ klasse: 'peer_review', anbaumethode: 'keine' });
  });

  it('KA1-AK1 keine Wissenskarte der Keimung nennt die andere Keimart', () => {
    const keimung = karten.filter((z) => z['phase'] === 'keimung' && (z['bezug'] ?? '') in KEIMART);
    expect(new Set(keimung.map((z) => z['bezug']))).toEqual(new Set(Object.keys(KEIMART)));
    for (const z of keimung) {
      const keimart = KEIMART[z['bezug'] ?? ''];
      if (!keimart) throw new Error(`Art ohne Keimart: ${z['bezug']}`);
      expect(z['text'], `${z['zeile_id']} (${keimart})`).not.toMatch(GEGENWORT[keimart]);
    }
    const pakChoi = keimung.filter((z) => z['bezug'] === 'brassica_rapa_chinensis');
    expect(pakChoi.map((z) => z['text']).join(' ')).toContain('Lichtkeimer');
  });
});
