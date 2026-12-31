// Fälle zu Issue #390 (Plan 390 Testliste, Entscheid 0058 Punkt 8): Löcher in Gefässen und im Atlas wählen und säen.
// Baut auf tests/unit/atlas-fixture.ts (Anlage AT mit AT-1.1, Deckel 6, 5, 6, Töpfe 1.1.1 bis 1.1.17) und
// tests/fixtures/saeen.ts (Regal R mit 3.1 Kratky belüftet, 2.3 DWC, 4.4 Station) auf, ohne diese Dateien zu ändern
// (Plan 390 A12). Sortennamen aus den bestehenden Fixtures, keine Personendaten. Gemeinsam für Unit und E2E.
//
// Werte, auf die die Tests rechnen:
// - LOCH_JETZT Sa 9.1.2027 09:00 Zürich (A13). Genoveser in AT-1.1 gesät am 5.1. (Tag 4), Phase Keimung, ohne Prüfung:
//   die Keimprüfung ist offen (keimungOffen(), Grundlage von «Keimung prüfen»); der Test «Fixture …» prüft das.
// - atlasMitLoechern(): Genoveser (Satz atlasSatzId(1)) in Loch 1 und 7 als Direktsaat je Loch mit Ortsereignis
//   verschieben (Plan 327 A3), alle übrigen Löcher frei, keine Reservierung. Option `beendet`: Genoveser
//   (Satz atlasSatzId(2)) in Loch 5, gesät 2.1., am 8.1. «keimt nicht» (Status keimt_nicht): Loch 5 ist frei und die
//   Pflanzung steht in «Kürzlich beendet». Option `zweiImLoch`: ein zweiter Satz Genoveser (atlasSatzId(3)) mit einer
//   Pflanzung ebenfalls in Loch 1 (zwei aktive Pflanzungen in einem Topf, Plan 390 A6).
// - regalMitLoechern(): Regal R am 9.1.2027 mit dem Satz Lollo Rossa aus regalTeile() in 2.3 Loch 1 bis 3 (Wachstum);
//   Kratky 3.1 (Deckel D3 4 + 4, 5 cm) mit Rucola als Direktsaat in Topf 3.1.1 (Reservierung am Saattag 5.1.), Loch 2
//   bis 8 frei; Station 4.4 (S5, feste Dosis) mit einem Sämling Lollo Rossa in Loch 1, reserviert für Topf 2.3.6
//   (Umsetzen offen); 2.3: Loch 1 bis 3 belegt, Loch 4 und 5 frei, Loch 6 reserviert für Lollo Rossa.
import { netztopfId, platzId, uid, type Teile } from './regal.ts';
import { aufStation, PACKUNG, reservierung, saatTeile, SORTE } from './saeen.ts';
import {
  atlasPflanzungId,
  atlasSaatTeile,
  atlasSatz,
  atlasSatzId,
  SORTE_GENOVESER,
} from '../unit/atlas-fixture.ts';

const o = { storniert_am: null };

/** Sa 9.1.2027 09:00 Zürich */
export const LOCH_JETZT = new Date('2027-01-09T08:00:00Z');
export const LOCH_HEUTE = '2027-01-09';
export const GENOVESER_SAAT = '2027-01-05';

/** Satz und Pflanzungen der Genoveser in AT-1.1 Loch 1 und 7 */
export const SATZ_AT = atlasSatzId(1);
export const PFLANZUNG_AT = { loch1: atlasPflanzungId(1, 1), loch7: atlasPflanzungId(1, 2) } as const;
/** Option `beendet`: Genoveser in Loch 5, «keimt nicht» am 8.1. */
export const SATZ_AT_BEENDET = atlasSatzId(2);
export const PFLANZUNG_AT_BEENDET = atlasPflanzungId(2, 1);
/** Option `zweiImLoch`: zweite Pflanzung in Loch 1 */
export const SATZ_AT_ZWEI = atlasSatzId(3);
export const PFLANZUNG_AT_ZWEI = atlasPflanzungId(3, 1);

/** Regal: Rucola in Kratky 3.1 Topf 3.1.1 und Sämling Lollo Rossa auf der Station 4.4 Loch 1 */
export const SATZ_R = { rucola31: uid('27', 70), station44: uid('27', 71) } as const;
export const PFLANZUNG_R = { rucola31: uid('28', 7001), station44: uid('28', 7101) } as const;
/** Satz Lollo Rossa aus regalTeile() in 2.3 Loch 1 bis 3: Pflanzungen uid('28', 1 bis 3) */
export const PFLANZUNG_23 = { loch1: uid('28', 1), loch2: uid('28', 2), loch3: uid('28', 3) } as const;
export const RUCOLA_SAAT = '2027-01-05';

export interface AtlasLochOptionen {
  beendet?: boolean;
  zweiImLoch?: boolean;
}

/** Regal R und Atlas AT am 9.1.2027 mit Genoveser in AT-1.1 Loch 1 und 7 */
export function atlasMitLoechern({ beendet = false, zweiImLoch = false }: AtlasLochOptionen = {}): Teile {
  const t = atlasSaatTeile(LOCH_JETZT);
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: GENOVESER_SAAT,
    loecher: [1, 7],
    phase: 'keimung',
  });
  if (beendet) {
    atlasSatz(t, {
      nr: 2,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-02',
      loecher: [5],
      phase: 'keimung',
    });
    for (const z of t['v_pflanzung_zustand'] ?? [])
      if (z['pflanzung_id'] === PFLANZUNG_AT_BEENDET) z['status'] = 'keimt_nicht';
    const e = uid('69', 901);
    (t['ereignis_pflanzung'] ??= []).push({
      id: e,
      client_id: e,
      typ: 'abschluss',
      pflanzung_id: PFLANZUNG_AT_BEENDET,
      satz_id: null,
      netztopf_id: null,
      platz_id: null,
      daten: { grund: 'keimt_nicht' },
      gilt_ab: '2027-01-08T08:00:00.000Z',
      ...o,
    });
  }
  if (zweiImLoch)
    atlasSatz(t, {
      nr: 3,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-06',
      loecher: [1],
      phase: 'keimung',
    });
  return t;
}

/** Regal R am 9.1.2027: 2.3 mit Lollo Rossa und Reservierung 2.3.6, Kratky 3.1 mit Rucola, Station 4.4 mit Sämling */
export function regalMitLoechern(): Teile {
  const t = saatTeile(LOCH_JETZT);
  // Kratky-Direktsaat in 3.1 Topf 3.1.1: Satz mit direktsaat_platz_id, Pflanzung ohne Ort, Reservierung am Saattag
  (t['satz'] ??= []).push({
    id: SATZ_R.rucola31,
    client_id: SATZ_R.rucola31,
    sorte_id: SORTE.rucola,
    saatgut_id: PACKUNG.rucola,
    kulturform: 'babyleaf',
    anzuchtort_platz_id: null,
    direktsaat_platz_id: platzId('3.1'),
    anzahl_schwaemme: 1,
    samen_je_schwamm: 3,
    saatdatum: RUCOLA_SAAT,
    gilt_ab: `${RUCOLA_SAAT}T09:00:00.000Z`,
    ...o,
  });
  (t['pflanzung'] ??= []).push({
    id: PFLANZUNG_R.rucola31,
    client_id: PFLANZUNG_R.rucola31,
    satz_id: SATZ_R.rucola31,
    gilt_ab: `${RUCOLA_SAAT}T09:00:00.000Z`,
    ...o,
  });
  (t['v_pflanzung_zustand'] ??= []).push({
    pflanzung_id: PFLANZUNG_R.rucola31,
    satz_id: SATZ_R.rucola31,
    phase: 'keimung',
    phase_seit: null,
    status: 'aktiv',
    netztopf_id: null,
    platz_id: null,
    loch_nr: null,
  });
  reservierung(t, {
    nr: 70,
    pflanzungId: PFLANZUNG_R.rucola31,
    netztopfId: netztopfId('3.1.1'),
    vorgabe: RUCOLA_SAAT,
  });
  // Sämling auf der Station 4.4 Loch 1, reserviert für 2.3.6
  aufStation(t, { satzNr: 71, sorteId: SORTE.lollo, saatdatum: '2026-12-12', loecher: [['4.4', 1]] });
  reservierung(t, {
    nr: 71,
    pflanzungId: PFLANZUNG_R.station44,
    netztopfId: netztopfId('2.3.6'),
    vorgabe: '2027-01-12',
  });
  return t;
}
