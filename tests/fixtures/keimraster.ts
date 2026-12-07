// Teile für «Keimung prüfen» am Würfelraster (Issue #344, Plan 344 Testliste): Regal R mit Wissen aus
// tests/fixtures/keimung.ts (keimBoxTeile(1) als Grund, ohne dessen Satz), Box A1 mit Platzzahl 25 → 5 × 5
// (rasterVon()), Sätze über satzAnlegen() mit gesetztem wuerfel_nr an den Pflanzungen. Gemeinsam für Unit und E2E.
// Ohne Personendaten. tests/fixtures/keimung.ts bleibt unverändert (Plan 344 A11).
//
// Werte, auf die die Tests rechnen (Uhr KEIM_JETZT = 2027-01-11T08:00:00Z, Zürich 11.1. 09:00):
// - Satz 90 Lollo Rossa, gesät 7.1., 3 Schwämme à 2 Samen, Würfel 1, 2, 3 (1.1 bis 1.3), fällig.
// - Satz 91 Rucola, gesät 8.1., 2 Schwämme à 1 Samen, Würfel 6, 7 (2.1, 2.2), fällig: Fall m = 1.
// - Satz 92 Eichblatt, gesät 7.1., 1 Schwamm à 5 Samen, Würfel 8 (2.3), fällig: Fall «3 von 5».
// - Satz 93 Lollo Rossa, gesät 10.1. (Tag 1 < minimale Keimdauer 2, nicht fällig; Plan A12 nannte den 11.1., der
//   Zeitpunkt der Saat läge dann nach der Uhr), 1 Schwamm à 2 Samen, Würfel 16 (4.1).
// - fällig zusammen: 3 Sätze, 6 Würfel, 6 + 2 + 5 = 13 Samen.
// Optionen: ohneWuerfel entfernt wuerfel_nr der genannten Sätze (gemischte Box); alleOhneWuerfel entfernt alle (Liste
// wie #336, Gegenprobe VK-AK3); doppelt gibt Satz 91 Schwamm 1 den Würfel 1 statt 6 (Würfel 1 doppelt, Würfel 6 frei).
import { KEIM_BOX_NR, KEIM_PACKUNG, keimBoxTeile, pflanzungId, satzAnlegen } from './keimung.ts';
import { uid, type Teile } from './regal.ts';
import { PACKUNG, SORTE } from './saeen.ts';
import { pflanzSichtenNachrechnen } from './sichten.ts';

export { KEIM_JETZT, pflanzungId } from './keimung.ts';

/** Satz-Nummern der Fixture */
export const RASTER_SATZ = { lollo: 90, rucola: 91, eichblatt: 92, spaet: 93 } as const;
/** Satz-id zur Nummer */
export const rasterSatzId = (nr: number) => uid('27', nr);

interface RasterSatz {
  nr: number;
  sorteId: string;
  saatgutId: string;
  saatdatum: string;
  schwaemme: number;
  samen: number;
  wuerfel: number[];
}

const SAETZE: RasterSatz[] = [
  {
    nr: 90,
    sorteId: SORTE.lollo,
    saatgutId: KEIM_PACKUNG.p1,
    saatdatum: '2027-01-07',
    schwaemme: 3,
    samen: 2,
    wuerfel: [1, 2, 3],
  },
  {
    nr: 91,
    sorteId: SORTE.rucola,
    saatgutId: PACKUNG.rucola,
    saatdatum: '2027-01-08',
    schwaemme: 2,
    samen: 1,
    wuerfel: [6, 7],
  },
  {
    nr: 92,
    sorteId: SORTE.eichblatt,
    saatgutId: PACKUNG.eichblatt,
    saatdatum: '2027-01-07',
    schwaemme: 1,
    samen: 5,
    wuerfel: [8],
  },
  {
    nr: 93,
    sorteId: SORTE.lollo,
    saatgutId: KEIM_PACKUNG.p1,
    saatdatum: '2027-01-10',
    schwaemme: 1,
    samen: 2,
    wuerfel: [16],
  },
];

export function keimRasterTeile(
  e: { ohneWuerfel?: number[]; alleOhneWuerfel?: boolean; doppelt?: boolean } = {},
): Teile {
  // Grund aus keimBoxTeile(1): Regal R, Wissen, Packungen P1 und P2; dessen Satz 90 wird ersetzt
  const t = keimBoxTeile(1);
  const alt = uid('27', KEIM_BOX_NR);
  t['satz'] = (t['satz'] ?? []).filter((s) => s['id'] !== alt);
  t['pflanzung'] = (t['pflanzung'] ?? []).filter((p) => p['satz_id'] !== alt);
  t['reservierung'] = [];
  const ohne = new Set(e.ohneWuerfel ?? []);
  for (const s of SAETZE) {
    satzAnlegen(t, {
      nr: s.nr,
      box: 'A1',
      sorteId: s.sorteId,
      saatgutId: s.saatgutId,
      saatdatum: s.saatdatum,
      schwaemme: s.schwaemme,
      samen: s.samen,
      zieltoepfe: [],
    });
    if (e.alleOhneWuerfel || ohne.has(s.nr)) continue;
    s.wuerfel.forEach((nr, i) => {
      const p = (t['pflanzung'] ?? []).find((z) => z['id'] === pflanzungId(s.nr, i + 1));
      if (p) p['wuerfel_nr'] = nr;
    });
  }
  if (e.doppelt) {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === pflanzungId(91, 1));
    if (p) p['wuerfel_nr'] = 1;
  }
  return pflanzSichtenNachrechnen(t);
}
