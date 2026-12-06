// Deckel «Atlas 17» und Topfgrösse 40 mm (Issue #327, Plan 327 AK-Tabelle AT-AK2 und Vorabklärung 3; Konzept 5.4,
// R9.3, E46). Lochbild 6, 5, 6 (vorne, Mitte, hinten), spaltenweise nummeriert nach der bestehenden Regel für ungleich
// breite Reihen (Spalte = Stelle des Lochs in seiner Reihe von links). Uhr 2026-12-20T08:00:00Z, Europe/Zurich;
// Teile aus tests/unit/atlas-fixture.ts. Keine Personendaten.
//
// Vertrag (Plan 327 «Vertrag für neue Namen»): lochGroesse() liefert den echten Wert 40, 50 oder 80 (Typ
// Topfgroesse); erfassenPruefen() erlaubt 40 mm nur in einer Anlage mit direktsaat_je_loch, 50 und 80 überall
// (Plan 327 A6, Verstoss im Feld 'topfgroesse').
import { describe, expect, it } from 'vitest';
import {
  erfassenPruefen,
  erfassenVorgang,
  toepfe,
  type ErfassenEingabe,
} from '../../src/domain/anlage/erfassen.ts';
import { vorgangPruefen, type Schritt, type Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { deckelBelegung, deckelReihen, lochGroesse, topfPasst } from '../../src/domain/pflanzung/topf.ts';
import { lochbild } from '../../src/domain/vorlagen/lochbild.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { ANLAGE_R, deckelId, leeresRegal, modellId, platzId, uid, vereinen } from '../fixtures/regal.ts';
import {
  ANLAGE_AT,
  atlasSaatTeile,
  atlasTeile,
  BEREICH_AT,
  DECKEL_ATLAS,
  LOECHER_ATLAS,
  MODELL_ATLAS,
  PLATZ_AT,
  topfAt,
} from './atlas-fixture.ts';

const JETZT = new Date('2026-12-20T08:00:00Z');
void ZEITZONE;

const folge = () => {
  let n = 0;
  return () => uid('6c', 100 + ++n);
};
const neue = (v: Vorgang, tabelle: string) =>
  v
    .filter((s): s is Extract<Schritt, { art: 'neu' }> => s.art === 'neu' && s.tabelle === tabelle)
    .map((s) => s.felder as Record<string, unknown>);

/** Gefäss 1.1 in der Anlage (Ebene 1, Position 1), DWC 8 l ohne feste Dosis und ohne Luftpumpe */
const gefaess11 = (
  anlageId: string,
  bereichId: string,
  deckeltypId: string,
  gefaessmodellId = MODELL_ATLAS,
): Extract<ErfassenEingabe, { rolle: 'gefaess' }> => ({
  rolle: 'gefaess',
  anlageId,
  bereichId,
  position: 1,
  betriebsart: 'dwc',
  festeDosis: false,
  luftpumpe: null,
  gefaessmodellId,
  betriebsvolumenL: 8,
  deckeltypId,
  intervalle: { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
});

/** leeres Regal R mit Vorlagen und die Anlage AT ohne Gefäss (Start von «Gefäss erfassen») */
const start = (direktsaatJeLoch: boolean | null = true) =>
  vereinen(leeresRegal(), atlasTeile({ ohneGefaess: true, direktsaatJeLoch }));

const topfgroesseVerstoss = (teile: ReturnType<typeof start>, e: ErfassenEingabe) =>
  erfassenPruefen(teile, e).filter((v) => v.feld === 'topfgroesse');

describe('AT-AK2 Deckelgrafik «Atlas 17» (Konzept 5.4)', () => {
  it('AT-AK2 Atlas 17 hat 17 Löcher, Loch 1 vorne links', () => {
    const l = lochbild(LOECHER_ATLAS);
    expect(l).toHaveLength(17);
    expect(l[0]).toMatchObject({ nr: 1, reihe: 1, spalte: 1, gangkante: true, randloch: true });
    // die Mitte hat 5, vorne und hinten je 6
    expect(l.filter((x) => x.reihe === 1)).toHaveLength(6);
    expect(l.filter((x) => x.reihe === 2)).toHaveLength(5);
    expect(l.filter((x) => x.reihe === 3)).toHaveLength(6);
  });

  it('AT-AK2 Nummern spaltenweise: 1 bis 15 in fünf Dreierspalten, 16 und 17 vorne und hinten in Spalte 6', () => {
    const l = lochbild(LOECHER_ATLAS);
    for (let spalte = 1; spalte <= 5; spalte += 1) {
      const nummern = l.filter((x) => x.spalte === spalte).map((x) => [x.reihe, x.nr]);
      expect(nummern, `Spalte ${spalte}`).toEqual([
        [1, 3 * spalte - 2],
        [2, 3 * spalte - 1],
        [3, 3 * spalte],
      ]);
    }
    expect(l.filter((x) => x.spalte === 6).map((x) => [x.reihe, x.nr])).toEqual([
      [1, 16],
      [3, 17],
    ]);
    // Randlöcher: vorne und hinten alle, in der Mitte nur das erste und das letzte
    expect(l.filter((x) => !x.randloch).map((x) => x.nr)).toEqual([5, 8, 11]);
  });

  it('AT-AK2 Töpfe 1.1.1 bis 1.1.17 mit 40 mm', () => {
    const liste = toepfe('1.1', { topfdurchmesser_mm: 40, loecher_je_reihe: LOECHER_ATLAS }, false);
    expect(liste.map((t) => t.kennung)).toEqual(Array.from({ length: 17 }, (_, i) => `1.1.${i + 1}`));
    expect(liste.map((t) => t.lochNr)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    expect(new Set(liste.map((t) => t.groesseMm))).toEqual(new Set([40]));
  });

  it('AT-AK2 «Gefäss erfassen» im Atlas schreibt Platz 1.1, Etikett AT-1.1 und 17 Töpfe 40 mm der Anlage AT', () => {
    const teile = start();
    const e = gefaess11(ANLAGE_AT, BEREICH_AT, DECKEL_ATLAS);
    expect(erfassenPruefen(teile, e)).toEqual([]);
    const v = erfassenVorgang(teile, e, folge(), JETZT);
    expect(vorgangPruefen(v)).toEqual([]);
    expect(neue(v, 'platz')).toMatchObject([{ anlage_id: ANLAGE_AT, kennung: '1.1', rolle: 'gefaess' }]);
    expect(neue(v, 'etikett').map((z) => z['code'])).toEqual(['AT-1.1']);
    const t = neue(v, 'netztopf');
    expect(t.map((z) => z['kennung'])).toEqual(Array.from({ length: 17 }, (_, i) => `1.1.${i + 1}`));
    for (const z of t) expect(z).toMatchObject({ groesse_mm: 40, anlage_id: ANLAGE_AT });
    expect(neue(v, 'gefaess')).toMatchObject([
      { betriebsart: 'dwc', feste_dosis: false, luftpumpe: null, deckeltyp_id: DECKEL_ATLAS },
    ]);
  });
});

describe('AT-AK2 Topfgrösse 40 mm nur mit Direktsaat je Loch (R9.3, Plan 327 A6)', () => {
  it('AT-AK2 40 mm nur in einer Anlage mit Direktsaat je Loch', () => {
    // im Atlas gültig
    expect(topfgroesseVerstoss(start(), gefaess11(ANLAGE_AT, BEREICH_AT, DECKEL_ATLAS))).toEqual([]);
    // im Regal R (ohne Direktsaat je Loch) abgelehnt, auch mit der Box des Regals
    const imRegal = gefaess11(ANLAGE_R, uid('2e', 1), DECKEL_ATLAS, modellId('rako'));
    expect(topfgroesseVerstoss(start(), imRegal)).toHaveLength(1);
    // in einer Anlage mit direktsaat_je_loch false oder leer ebenfalls abgelehnt
    expect(topfgroesseVerstoss(start(false), gefaess11(ANLAGE_AT, BEREICH_AT, DECKEL_ATLAS))).toHaveLength(1);
    expect(topfgroesseVerstoss(start(null), gefaess11(ANLAGE_AT, BEREICH_AT, DECKEL_ATLAS))).toHaveLength(1);
  });

  it('AT-AK2 50 und 80 bleiben überall gültig, auch im Atlas', () => {
    const teile = start();
    for (const deckel of ['D3', 'D1']) {
      expect(topfgroesseVerstoss(teile, gefaess11(ANLAGE_AT, BEREICH_AT, deckelId(deckel))), deckel).toEqual(
        [],
      );
      expect(
        topfgroesseVerstoss(teile, gefaess11(ANLAGE_R, uid('2e', 1), deckelId(deckel), modellId('rako'))),
        deckel,
      ).toEqual([]);
    }
  });

  it('AT-AK2 lochGroesse() liefert 40 im Atlas; topfPasst() für 40-mm-Töpfe nur dort; Deckel mit 17 Löchern', () => {
    const t = atlasSaatTeile(new Date('2027-01-02T08:00:00Z'));
    expect(lochGroesse(t, PLATZ_AT)).toBe(40);
    expect(topfPasst(t, topfAt(5), PLATZ_AT)).toBe(true);
    // Regression: 8 cm und 5 cm im Regal unverändert
    expect(lochGroesse(t, platzId('2.1'))).toBe(80); // D2
    expect(lochGroesse(t, platzId('3.1'))).toBe(50); // D3
    expect(topfPasst(t, topfAt(5), platzId('2.1'))).toBe(false);
    expect(deckelReihen(t, PLATZ_AT)).toEqual([6, 5, 6]);
    const deckel = deckelBelegung(t, PLATZ_AT);
    expect(deckel).toHaveLength(17);
    expect(deckel.every((l) => l.zustand === 'frei')).toBe(true);
  });
});
