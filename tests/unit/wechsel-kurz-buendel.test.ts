// Wechsel, die vor dem Update begonnen wurden (Issue #410 Runde 1, Prüferbefund «Maskenweg alter Stand»; LK-AK5,
// LK-AK3; Konzept v1.26 E61 R4.6, R4.7; Entscheid 0064; Plan 410 A1). Injizierte Uhr Sa 9.1.2027 09:00 Zürich,
// Zeitzone Europe/Zurich. Teile aus tests/unit/atlas-fixture.ts (AT-1.1 mit 9 × Basilikum in der Keimung) und
// tests/fixtures/ansatz.ts (Regal R, 2.3). Keine Personendaten.
//
// Vorausgesetzt (Vorgaben des Leads in Runde 1):
//   block.ts   buendelOhneDuenger(teile, kopf, schritte): ohne Kopf false; sonst wechselOhneDuenger() mit der Lage am
//              Platz des Kopfs, kopfDosis = Number(dosis_verwendet_ml_l) und den Mengen erledigter, nicht stornierter
//              Schritte 5, 7, 9 (ist_ml, sonst soll_ml; Zahl oder Text wie aus PostgREST).
//   stand.ts   mitMerker(stand, lage): ohne Kopf oder mit Merker unverändert; sonst ohneDuenger = wechselOhneDuenger({
//              lage, kopfDosis: Summe von rechnung.dosisVerwendet (falls rechnung), zugabenMl: zugabenMl(stand) }).
import { describe, expect, it } from 'vitest';
import { buendelOhneDuenger } from '../../src/domain/abhakliste/block.ts';
import { mitMerker, standNeu, type AblaufStand } from '../../src/domain/abhakliste/stand.ts';
import type { ZeileDef } from '../../src/domain/abhakliste/zeilen.ts';
import type { NeuansatzErgebnis } from '../../src/domain/rechner.ts';
import { ansatzTeile } from '../fixtures/ansatz.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { atlasSaatTeile, atlasSatz, atlasSollwerte, PLATZ_AT, SORTE_GENOVESER } from './atlas-fixture.ts';

/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00.000Z');
const ERLEDIGT = '2027-01-09T07:40:00.000Z';
const P23 = platzId('2.3');

function atlasKeimlinge(): Teile {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-30',
    loecher: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    phase: 'keimung',
  });
  return t;
}

type Schritt = Parameters<typeof buendelOhneDuenger>[2][number];
const NAME: Readonly<Record<number, string>> = { 5: 'micro', 7: 'grow', 9: 'bloom' };
/** erledigte Zugaben 5, 7, 9 mit gleicher Menge (wie Tims AT-1.1: Ist 0 als Text) */
const zugaben = (
  ist: number | string | null,
  soll: number | string | null = '2.0',
  storniert = false,
): Schritt[] =>
  [5, 7, 9].map((nr) => ({
    nr,
    schritt: NAME[nr] as string,
    erledigt_am: ERLEDIGT,
    storniert_am: storniert ? '2027-01-09T07:50:00.000Z' : null,
    ist_ml: ist,
    soll_ml: soll,
  }));
const vorher: Schritt[] = [
  { nr: 1, schritt: 'absaugen', erledigt_am: ERLEDIGT, storniert_am: null },
  { nr: 2, schritt: 'frischwasser', erledigt_am: ERLEDIGT, storniert_am: null },
  { nr: 4, schritt: 'gerechnet_fuer', erledigt_am: ERLEDIGT, storniert_am: null },
];

describe('LK-AK5 buendelOhneDuenger: Wechsel aus dem Bündel (anderes Gerät)', () => {
  const atlas = atlasKeimlinge();
  const kopfAt = (dosis: number | string | null) => ({ platz_id: PLATZ_AT, dosis_verwendet_ml_l: dosis });

  it('LK-AK5 LK-AK3 Kopf-Dosis 0 als Zahl und als Text ergibt ohne Dünger', () => {
    expect(buendelOhneDuenger(atlas, kopfAt(0), vorher)).toBe(true);
    expect(buendelOhneDuenger(atlas, kopfAt('0'), vorher)).toBe(true);
    // auch im Regal: Dosis 0 heisst ohne Dünger angesetzt
    expect(buendelOhneDuenger(ansatzTeile(), { platz_id: P23, dosis_verwendet_ml_l: 0 }, vorher)).toBe(true);
  });

  it('LK-AK5 Atlas nur Keimlinge, Kopf-Dosis > 0: Ist 0 als Text ohne Dünger, Ist 2.0 mit Dünger', () => {
    expect(buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben('0')])).toBe(true);
    expect(buendelOhneDuenger(atlas, kopfAt('6.00'), [...vorher, ...zugaben('0')])).toBe(true);
    expect(buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben('2.0')])).toBe(false);
    // noch vor Zeile 5 (keine Zugabe): die Lage entscheidet
    expect(buendelOhneDuenger(atlas, kopfAt(6), vorher)).toBe(true);
  });

  it('LK-AK5 ist_ml null zählt als soll_ml', () => {
    expect(buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben(null, '2.0')])).toBe(false);
    expect(buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben(null, 0)])).toBe(true);
  });

  it('LK-AK5 stornierte Zugaben zählen nicht', () => {
    expect(buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben('2.0', '2.0', true)])).toBe(true);
    // Korrektur = Storno plus neue Zeile: die neue Zeile mit Ist 0 gilt
    expect(
      buendelOhneDuenger(atlas, kopfAt(6), [...vorher, ...zugaben('2.0', '2.0', true), ...zugaben('0')]),
    ).toBe(true);
  });

  it('LK-AK5 ohne Kopf false', () => {
    expect(buendelOhneDuenger(atlas, undefined, vorher)).toBe(false);
    expect(buendelOhneDuenger(atlas, undefined, [...vorher, ...zugaben('0')])).toBe(false);
  });

  it('LK-AK5 Regal mit Kopf-Dosis > 0 bleibt mit Dünger, auch mit Ist 0', () => {
    const regal = ansatzTeile();
    const kopf = { platz_id: P23, dosis_verwendet_ml_l: 2.33 };
    expect(buendelOhneDuenger(regal, kopf, vorher)).toBe(false);
    expect(buendelOhneDuenger(regal, kopf, [...vorher, ...zugaben('0')])).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// mitMerker: alter lokaler Stand ohne Merker
// ---------------------------------------------------------------------------------------------------------------

const DEFS: readonly ZeileDef[] = [
  { nr: 1, schritt: 'absaugen', titel: 'Alte Lösung absaugen', aufzuege: 1 },
  { nr: 2, schritt: 'frischwasser', titel: 'Frischwasser', aufzuege: 1 },
  { nr: 4, schritt: 'gerechnet_fuer', titel: 'Gerechnet für', aufzuege: 1 },
  {
    nr: 5,
    schritt: 'micro',
    titel: 'Micro',
    aufzuege: 1,
    sollMl: 20,
    zugabe: 'Micro',
    komponente: 'micro_hard_water',
  },
  { nr: 7, schritt: 'grow', titel: 'Grow', aufzuege: 1, sollMl: 20, zugabe: 'Grow', komponente: 'grow' },
  { nr: 9, schritt: 'bloom', titel: 'Bloom', aufzuege: 1, sollMl: 20, zugabe: 'Bloom', komponente: 'bloom' },
  { nr: 12, schritt: 'ph_einstellen', titel: 'pH einstellen', aufzuege: 1 },
  { nr: 17, schritt: 'endmessung', titel: 'Endmessung', aufzuege: 1, messfelder: ['ph', 'ec', 'temperatur'] },
];

/** Rechnung eines alten Kopfs; nur dosisVerwendet zählt für den Merker */
const rechnung = (dosis: number): NeuansatzErgebnis =>
  ({
    art: 'ergebnis',
    stadium: 'echte_blaetter',
    dosisHersteller: { grow: 100, micro_hard_water: 100, bloom: 100 },
    dosisVerwendet: { grow: dosis, micro_hard_water: dosis, bloom: dosis },
    ecSoll: 90,
    ecZiel: 90,
    skaliert: false,
    gekappt: false,
    kontrolleFolgetag: false,
    teilDosis: 100,
    mengen: { grow: 20, micro_hard_water: 20, bloom: 20 },
    mengenTeil: { grow: 20, micro_hard_water: 20, bloom: 20 },
    messmittel: {},
    ecErwartetTeil: 90,
    rundungsabweichungEc: 0,
    hinweise: [],
  }) as unknown as NeuansatzErgebnis;

/** alter Stand AT-1.1: Zeilen bis `bis` erledigt, Zugaben mit `ist` ml */
function alterStand(e: {
  kopf: boolean;
  bis: number;
  ist?: number;
  dosis?: number;
  merker?: boolean;
}): AblaufStand {
  const s = standNeu({ platzId: PLATZ_AT, code: 'AT-1.1', ansatzId: uid('41', 1), defs: DEFS }, JETZT);
  return {
    ...s,
    kopfGeschrieben: e.kopf,
    ...(e.dosis === undefined ? {} : { rechnung: rechnung(e.dosis) }),
    ...(e.merker === undefined ? {} : { ohneDuenger: e.merker }),
    zeilen: s.zeilen.map((z) =>
      z.nr > e.bis
        ? z
        : {
            ...z,
            erledigtAm: ERLEDIGT,
            aufzuegeErledigt: 1,
            ...(z.zugabe === undefined ? {} : { istMl: e.ist ?? z.sollMl, begonnen: true }),
          },
    ),
  };
}

describe('LK-AK5 mitMerker: alter lokaler Stand ohne Merker', () => {
  it('LK-AK5 ohne Kopf unverändert', () => {
    const s = alterStand({ kopf: false, bis: 2 });
    expect(mitMerker(s, true)).toBe(s);
    expect(mitMerker(s, false)).toBe(s);
  });

  it('LK-AK5 mit vorhandenem Merker unverändert', () => {
    for (const merker of [true, false]) {
      const s = alterStand({ kopf: true, bis: 9, ist: 20, dosis: 200, merker });
      expect(mitMerker(s, !merker)).toBe(s);
      expect(mitMerker(s, !merker).ohneDuenger).toBe(merker);
    }
  });

  it('LK-AK5 Tims Stand AT-1.1 (Dosis > 0, Ist 0 in 5, 7, 9, Lage ohne Dünger): Merker true', () => {
    const s = alterStand({ kopf: true, bis: 9, ist: 0, dosis: 200 });
    const m = mitMerker(s, true);
    expect(m.ohneDuenger).toBe(true);
    // nur der Merker kommt dazu
    expect({ ...m, ohneDuenger: undefined }).toEqual({ ...s, ohneDuenger: undefined });
  });

  it('LK-AK5 Zugabe > 0 im Atlas: Merker false; Regal (Lage mit Dünger): Merker false', () => {
    expect(mitMerker(alterStand({ kopf: true, bis: 9, ist: 20, dosis: 200 }), true).ohneDuenger).toBe(false);
    expect(mitMerker(alterStand({ kopf: true, bis: 9, ist: 0, dosis: 200 }), false).ohneDuenger).toBe(false);
  });

  it('LK-AK5 LK-AK3 Kopf mit Rechnung Dosis 0: Merker true, auch ausserhalb der Lage', () => {
    expect(mitMerker(alterStand({ kopf: true, bis: 4, dosis: 0 }), false).ohneDuenger).toBe(true);
  });

  it('LK-AK5 Kopf ohne Rechnung, noch vor Zeile 5: die Lage entscheidet', () => {
    expect(mitMerker(alterStand({ kopf: true, bis: 4 }), true).ohneDuenger).toBe(true);
    expect(mitMerker(alterStand({ kopf: true, bis: 4 }), false).ohneDuenger).toBe(false);
  });
});
