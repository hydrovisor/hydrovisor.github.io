// Säen beginnt in der Anzucht (Issue #323, Plan 323 Testliste Unit, Entscheid 0042; BZ-AK5, ergänzend BZ-AK3 und
// BZ-AK4; R6.1, R6.4, R3.1). Injizierte Uhr 2027-01-07T08:00:00Z, Zeitzone Europe/Zurich; Regal R und Wissen aus
// tests/fixtures/saeen.ts: Boxen A1 und A2 hell (box_licht), A3 und A4 dunkel (box_dunkel), A1 und A3 vorne.
// Die Sortenlisten sind von Hand gebaut, damit jede Keimart vorkommt: Salat (licht), Chili und Petersilie (dunkel),
// Rucola (indifferent) und eine Sorte ohne Keimart. Keine Personendaten.
//
// Vertrag (Plan 323 «Domäne»):
//   boxPasst(keimart: string | undefined, typ: 'box_licht' | 'box_dunkel'): boolean
//   sortenFuerBox(teile, anlageId, sorten: readonly SorteWahl[], boxPlatzId: string | undefined): SorteFuerBox[]
//   type SorteFuerBox = SorteWahl & { passtInBox: boolean; boxHinweis?: string }   («gehört in A3 oder A4»)
//   gemueseGruppen(sorten, gewaehlt, passungen?, vorrang?: ReadonlySet<string>)
//   wuerfelMitNeuen(basis: WuerfelRaster, neu: readonly { sorte: string; nummern: readonly number[] }[]): WuerfelAnzeige[]
//   WuerfelAnzeige.neu?: boolean
//   mitFreiemLochZuerst(liste: readonly ZielUrteil[]): ZielUrteil[]
//   saatVorgang() ohne Ziel (pflanzenOhneZiel) bleibt unverändert: Charakterisierung, von Anfang an grün.
import { describe, expect, it } from 'vitest';
import { wuerfelMitNeuen, wuerfelRaster, type WuerfelAnzeige } from '../../src/domain/anzucht/wuerfel.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  boxPasst,
  gemueseGruppen,
  saatVorgang,
  sortenFuerBox,
  type SaatEingabe,
  type SorteFuerBox,
  type SorteWahl,
} from '../../src/domain/pflanzung/saeen.ts';
import { mitFreiemLochZuerst, type ZielUrteil } from '../../src/domain/pflanzung/zielliste.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, inDerBox, saatTeile, SORTE } from '../fixtures/saeen.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');
const Z = ZEITZONE;
const BEGONNEN = new Date('2027-01-07T07:58:30Z');

// ---------------------------------------------------------------------------------------------------------------
// Hilfen

const OHNE_KEIMART = uid('26', 99);

function wahl(
  sorteId: string,
  name: string,
  artId: string,
  artName: string,
  keimart: string | undefined,
  e: Partial<SorteWahl> = {},
): SorteWahl {
  return {
    sorteId,
    name,
    artId,
    artName,
    kulturtyp: 'blatt',
    kulturformen: ['kopf'],
    vorgabe: 'kopf',
    ...(keimart ? { keimart } : {}),
    keimdauer: {},
    keimtemp: {},
    ...e,
  } as SorteWahl;
}

const W = {
  cayenne: wahl(SORTE.cayenne, 'Cayenne', 'capsicum_annuum', 'Chili', 'dunkel'),
  eichblatt: wahl(SORTE.eichblatt, 'Eichblatt', 'lactuca_sativa', 'Salat', 'licht'),
  lollo: wahl(SORTE.lollo, 'Lollo Rossa', 'lactuca_sativa', 'Salat', 'licht'),
  mooskrause: wahl(SORTE.mooskrause, 'Mooskrause', 'petroselinum_crispum', 'Petersilie', 'dunkel'),
  rucola: wahl(SORTE.rucola, 'Rucola', 'eruca_vesicaria', 'Rucola', 'indifferent'),
  ohne: wahl(OHNE_KEIMART, 'Ohne Keimart', 'beta_vulgaris', 'Mangold', undefined),
};

/** Eingabe in Anzeigereihenfolge wie sortenAuswahl(): nach Name */
const ALLE: SorteWahl[] = [W.cayenne, W.eichblatt, W.lollo, W.mooskrause, W.ohne, W.rucola];

const ids = (l: readonly SorteWahl[]) => l.map((s) => s.sorteId);
const namen = (l: readonly SorteWahl[]) => l.map((s) => s.name);

/** Regal ohne die Dunkelboxen A3 und A4 (nur box_licht in der Anlage) */
function ohneDunkelboxen(): Teile {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  const weg = new Set([platzId('A3'), platzId('A4')]);
  t['anzuchtort'] = (t['anzuchtort'] ?? []).filter((a) => !weg.has(String(a['platz_id'])));
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK5 boxPasst

describe('BZ-AK5 boxPasst: Keimart zur Box (Konzept 5.8, Plan 323 A2)', () => {
  it('BZ-AK5 boxPasst: licht nur in box_licht, dunkel nur in box_dunkel', () => {
    expect(boxPasst('licht', 'box_licht')).toBe(true);
    expect(boxPasst('licht', 'box_dunkel')).toBe(false);
    expect(boxPasst('dunkel', 'box_dunkel')).toBe(true);
    expect(boxPasst('dunkel', 'box_licht')).toBe(false);
  });

  it('BZ-AK5 boxPasst: indifferent und unbekannt passen in beide', () => {
    for (const typ of ['box_licht', 'box_dunkel'] as const) {
      expect(boxPasst('indifferent', typ), `indifferent ${typ}`).toBe(true);
      expect(boxPasst(undefined, typ), `unbekannt ${typ}`).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK5 sortenFuerBox

describe('BZ-AK5 sortenFuerBox: passende Sorten zuerst, keine fällt weg (R6.1, Entscheid 0042)', () => {
  it('BZ-AK5 sortenFuerBox: A1 ordnet Licht und beliebig vor Dunkel, stabil, keine Sorte entfernt', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    const l: SorteFuerBox[] = sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A1'));
    // passende in der Eingabefolge, dann unpassende in der Eingabefolge
    expect(namen(l)).toEqual(['Eichblatt', 'Lollo Rossa', 'Ohne Keimart', 'Rucola', 'Cayenne', 'Mooskrause']);
    expect(new Set(ids(l))).toEqual(new Set(ids(ALLE)));
    expect(l).toHaveLength(ALLE.length);
    expect(l.map((s) => s.passtInBox)).toEqual([true, true, true, true, false, false]);
    // unpassende tragen den Hinweis schon vor der Wahl, passende nicht
    for (const s of l.slice(4)) expect(s.boxHinweis, s.name).toBe('gehört in A3 oder A4');
    for (const s of l.slice(0, 4)) expect(s.boxHinweis, s.name).toBeUndefined();
    // die übrigen Felder der Sorte bleiben erhalten
    expect(l.find((s) => s.sorteId === SORTE.cayenne)).toMatchObject({
      name: 'Cayenne',
      artId: 'capsicum_annuum',
      keimart: 'dunkel',
    });
    // die Eingabe bleibt unverändert
    expect(namen(ALLE)).toEqual([
      'Cayenne',
      'Eichblatt',
      'Lollo Rossa',
      'Mooskrause',
      'Ohne Keimart',
      'Rucola',
    ]);
  });

  it('BZ-AK5 A3: Lichtkeimer tragen «gehört in A1 oder A2»', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    const l = sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A3'));
    expect(namen(l)).toEqual(['Cayenne', 'Mooskrause', 'Ohne Keimart', 'Rucola', 'Eichblatt', 'Lollo Rossa']);
    expect(l.filter((s) => !s.passtInBox).map((s) => s.name)).toEqual(['Eichblatt', 'Lollo Rossa']);
    for (const s of l.filter((x) => !x.passtInBox)) expect(s.boxHinweis).toBe('gehört in A1 oder A2');
    for (const s of l.filter((x) => x.passtInBox)) expect(s.boxHinweis).toBeUndefined();
  });

  it('BZ-AK5 A4 (hinten) und A2 ordnen wie A3 und A1', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    expect(namen(sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A4')))).toEqual(
      namen(sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A3'))),
    );
    expect(namen(sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A2')))).toEqual(
      namen(sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A1'))),
    );
  });

  it('BZ-AK5 ohne Box unverändert', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    for (const box of [undefined, platzId('2.3'), uid('2b', 99)]) {
      const l = sortenFuerBox(t, ANLAGE_R, ALLE, box);
      expect(ids(l), String(box)).toEqual(ids(ALLE));
      for (const s of l) {
        expect(s.passtInBox, `${s.name} ${String(box)}`).toBe(true);
        expect(s.boxHinweis).toBeUndefined();
      }
    }
  });

  it('BZ-AK5 ohne passende Box in der Anlage kein Hinweis', () => {
    const t = ohneDunkelboxen();
    const l = sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A1'));
    // Dunkelkeimer stehen weiter hinten, bleiben wählbar, aber ohne «gehört in …»
    expect(namen(l)).toEqual(['Eichblatt', 'Lollo Rossa', 'Ohne Keimart', 'Rucola', 'Cayenne', 'Mooskrause']);
    for (const s of l.filter((x) => !x.passtInBox)) expect(s.boxHinweis, s.name).toBeUndefined();
    expect(l).toHaveLength(ALLE.length);
  });

  it('BZ-AK5 Wie letztes Mal bleibt in seiner Gruppe zuerst', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    // «Wie letztes Mal» steht in sortenAuswahl() zuoberst; Lichtkeimer: bleibt ganz oben
    const licht = { ...W.lollo, wieLetztesMal: 'kopf' } as SorteWahl;
    const l1 = sortenFuerBox(
      t,
      ANLAGE_R,
      [licht, W.cayenne, W.eichblatt, W.mooskrause, W.rucola],
      platzId('A1'),
    );
    expect(namen(l1)).toEqual(['Lollo Rossa', 'Eichblatt', 'Rucola', 'Cayenne', 'Mooskrause']);
    expect(l1[0]?.wieLetztesMal).toBe('kopf');
    // Dunkelkeimer: zuoberst unter den unpassenden
    const dunkel = { ...W.mooskrause, wieLetztesMal: 'schnitt' } as SorteWahl;
    const l2 = sortenFuerBox(t, ANLAGE_R, [dunkel, W.cayenne, W.eichblatt, W.lollo], platzId('A1'));
    expect(namen(l2)).toEqual(['Eichblatt', 'Lollo Rossa', 'Mooskrause', 'Cayenne']);
    expect(l2[2]?.wieLetztesMal).toBe('schnitt');
    expect(l2[2]?.boxHinweis).toBe('gehört in A3 oder A4');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK5 gemueseGruppen mit vorrang

describe('BZ-AK5 gemueseGruppen mit vorrang (Plan 323 A4)', () => {
  const gruppenNamen = (vorrang?: ReadonlySet<string>) =>
    gemueseGruppen(ALLE, [], undefined, vorrang).map((g) => g.name);

  it('BZ-AK5 gemueseGruppen mit vorrang: Gemüse mit passender Sorte zuerst, ohne vorrang wie bisher', () => {
    // ohne vorrang: nach Name (SW1-AK1 unverändert)
    expect(gruppenNamen()).toEqual(['Chili', 'Mangold', 'Petersilie', 'Rucola', 'Salat']);
    expect(gemueseGruppen(ALLE, []).map((g) => g.name)).toEqual(gruppenNamen());
    // A1: passend sind Licht, beliebig und unbekannt
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    const passend = new Set(
      sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A1'))
        .filter((s) => s.passtInBox)
        .map((s) => s.sorteId),
    );
    expect(gruppenNamen(passend)).toEqual(['Mangold', 'Rucola', 'Salat', 'Chili', 'Petersilie']);
    // A3: Dunkelkeimer und beliebige zuerst
    const dunkel = new Set(
      sortenFuerBox(t, ANLAGE_R, ALLE, platzId('A3'))
        .filter((s) => s.passtInBox)
        .map((s) => s.sorteId),
    );
    expect(gruppenNamen(dunkel)).toEqual(['Chili', 'Mangold', 'Petersilie', 'Rucola', 'Salat']);
    // die Sorten in den Gruppen bleiben, nichts fällt weg
    const g = gemueseGruppen(ALLE, [], undefined, passend);
    expect(g.flatMap((x) => x.sorten.map((s) => s.sorteId)).sort()).toEqual(ids(ALLE).sort());
    expect(g.find((x) => x.name === 'Salat')?.sorten.map((s) => s.name)).toEqual([
      'Eichblatt',
      'Lollo Rossa',
    ]);
  });

  it('BZ-AK5 gemueseGruppen: ein Gemüse mit gemischter Keimart zählt als passend, wenn eine Sorte passt', () => {
    const dunkelSalat = wahl(uid('26', 98), 'Abendsalat', 'lactuca_sativa', 'Salat', 'dunkel');
    const sorten = [W.cayenne, dunkelSalat, W.lollo];
    const vorrang = new Set([W.lollo.sorteId]);
    expect(gemueseGruppen(sorten, [], undefined, vorrang).map((g) => g.name)).toEqual(['Salat', 'Chili']);
    // leere Menge wie ohne vorrang
    expect(gemueseGruppen(sorten, [], undefined, new Set()).map((g) => g.name)).toEqual(['Chili', 'Salat']);
  });

  it('BZ-AK5 gemueseGruppen mit vorrang: «Wie letztes Mal» bleibt innerhalb der passenden Gemüse vorne', () => {
    const letzte = { ...W.rucola, wieLetztesMal: 'babyleaf' } as SorteWahl;
    const sorten = [letzte, W.cayenne, W.eichblatt, W.lollo, W.mooskrause];
    const vorrang = new Set([letzte.sorteId, W.eichblatt.sorteId, W.lollo.sorteId]);
    expect(gemueseGruppen(sorten, [], undefined, vorrang).map((g) => g.name)).toEqual([
      'Rucola',
      'Salat',
      'Chili',
      'Petersilie',
    ]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK5 saatVorgang ohne Ziel (Charakterisierung: die Domäne kann «Ziel später» schon)

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Neu => s.art === 'neu' && s.tabelle === tabelle).map((s) => s.felder);

function neueIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return uid('5c', n);
  };
}

describe('BZ-AK5 saatVorgang ohne Ziel (R6.4, Plan 23 A7)', () => {
  it('BZ-AK5 saatVorgang ohne Ziel: pflanzenOhneZiel 4 → Pflanzungen mit wuerfel_nr, keine Zeile reservierung, Satz in der Box, ohne Einstufung', () => {
    const t = saatTeile(JETZT, { ohneSatzIn23: true });
    const e: SaatEingabe = {
      anlageId: ANLAGE_R,
      einstieg: 'scan',
      begonnenAm: BEGONNEN,
      saatdatum: '2027-01-07',
      saetze: [
        {
          sorteId: SORTE.lollo,
          kulturform: 'kopf',
          boxPlatzId: platzId('A1'),
          zieltopfIds: [],
          pflanzenOhneZiel: 4,
        },
      ],
    };
    const v = saatVorgang(t, e, neueIds(), JETZT, Z);
    expect(v.length).toBeGreaterThan(0);
    expect(neue(v, 'pflanzvorgang')).toHaveLength(1);
    expect(neue(v, 'reservierung')).toEqual([]);
    const saetze = neue(v, 'satz');
    expect(saetze).toHaveLength(1);
    expect(saetze[0]).toMatchObject({ sorte_id: SORTE.lollo, anzuchtort_platz_id: platzId('A1') });
    expect(saetze[0]?.['direktsaat_platz_id'] ?? null).toBeNull();
    const pflanzungen = neue(v, 'pflanzung');
    // mindestens so viele Schwämme wie gewünschte Pflanzen, je Schwamm ein Würfel ab 1.1
    expect(pflanzungen.length).toBeGreaterThanOrEqual(4);
    expect(pflanzungen.length).toBe(Number(saetze[0]?.['anzahl_schwaemme']));
    expect(pflanzungen.map((p) => p['wuerfel_nr'])).toEqual(pflanzungen.map((_, i) => i + 1));
    for (const p of pflanzungen) {
      expect(p['einstufung'] ?? null).toBeNull();
      expect(p['gruende'] ?? null).toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK3 wuerfelMitNeuen

/** A1 mit Lollo Rossa auf den Würfeln 1.1 bis 1.4 (wie wuerfelplatz.spec.ts boxMitLollo) */
function a1MitLollo(): Teile {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  const pids = inDerBox(t, { satzNr: 5, sorteId: SORTE.lollo, saatdatum: '2027-01-05', schwaemme: 4 });
  pids.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = i + 1;
  });
  return t;
}

const an = (l: readonly WuerfelAnzeige[], nr: number) => l.find((w) => w.nr === nr);

describe('BZ-AK3 wuerfelMitNeuen: neue Würfel im Raster (Wuerfelraster.md Zustand «neu»)', () => {
  it('BZ-AK3 wuerfelMitNeuen markiert freie Würfel, lässt belegte stehen, ignoriert Nummern ausserhalb', () => {
    const basis = wuerfelRaster(a1MitLollo(), platzId('A1'));
    const vorher = structuredClone(basis.wuerfel);
    const l = wuerfelMitNeuen(basis, [{ sorte: 'Eichblatt', nummern: [4, 5, 6, 0, 26, 99] }]);
    expect(l).toHaveLength(25);
    expect(l.map((w) => w.nr)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    // belegter Würfel 1.4 bleibt Lollo Rossa, nicht neu
    expect(an(l, 4)).toMatchObject({ nr: 4, text: '1.4', sorte: 'Salat Lollo Rossa' });
    expect(an(l, 4)?.neu ?? false).toBe(false);
    // freie Würfel 1.5 und 2.1 werden neu für Eichblatt
    expect(an(l, 5)).toMatchObject({ nr: 5, text: '1.5', sorte: 'Eichblatt', neu: true });
    expect(an(l, 6)).toMatchObject({ nr: 6, text: '2.1', sorte: 'Eichblatt', neu: true });
    // die übrigen bleiben wie im Raster
    expect(l.filter((w) => w.neu === true).map((w) => w.nr)).toEqual([5, 6]);
    for (const nr of [1, 2, 3, 7, 25]) expect(an(l, nr)).toEqual(an(basis.wuerfel, nr));
    // Nummern ausserhalb des Rasters erzeugen keinen Würfel
    expect(l.some((w) => w.nr === 0 || w.nr > 25)).toBe(false);
    // die Grundlage bleibt unverändert
    expect(basis.wuerfel).toEqual(vorher);
  });

  it('BZ-AK3 wuerfelMitNeuen: mehrere Sätze tragen je ihre Sorte; ohne neue Würfel unverändert', () => {
    const basis = wuerfelRaster(saatTeile(JETZT, { ohneSatzIn23: true }), platzId('A1'));
    const l = wuerfelMitNeuen(basis, [
      { sorte: 'Lollo Rossa', nummern: [1, 2] },
      { sorte: 'Eichblatt', nummern: [3] },
    ]);
    expect(l.filter((w) => w.neu).map((w) => [w.text, w.sorte])).toEqual([
      ['1.1', 'Lollo Rossa'],
      ['1.2', 'Lollo Rossa'],
      ['1.3', 'Eichblatt'],
    ]);
    expect(an(l, 4)?.sorte).toBeUndefined();
    expect(wuerfelMitNeuen(basis, [])).toEqual(basis.wuerfel);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// BZ-AK4 mitFreiemLochZuerst

function urteil(kennung: string, frei: number, einstufung?: ZielUrteil['einstufung']): ZielUrteil {
  return {
    ziel: { platzId: platzId(kennung), kennung, code: `R-${kennung}`, direktsaat: false, reihen: [2, 2] },
    ...(einstufung ? { einstufung } : {}),
    wort: einstufung ?? 'ohne Urteil',
    freieLoecher: frei,
    freiText: frei === 0 ? 'kein freies Loch' : `${frei} freie Löcher`,
    sorten: [],
  } as ZielUrteil;
}

describe('BZ-AK4 mitFreiemLochZuerst (R3.1, R8.2)', () => {
  it('BZ-AK4 mitFreiemLochZuerst ordnet stabil, nichts fällt weg', () => {
    const liste = [
      urteil('1.1', 0, 'empfohlen'),
      urteil('1.2', 4, 'empfohlen'),
      urteil('2.1', 2, 'moeglich'),
      urteil('2.3', 0, 'nicht_empfohlen'),
      urteil('3.1', 8, 'nicht_empfohlen'),
      urteil('3.3', 1),
    ];
    const vorher = liste.map((u) => u.ziel.kennung);
    const l = mitFreiemLochZuerst(liste);
    expect(l.map((u) => u.ziel.kennung)).toEqual(['1.2', '2.1', '3.1', '3.3', '1.1', '2.3']);
    expect(l).toHaveLength(liste.length);
    // dieselben Objekte, die Eingabe bleibt unverändert
    expect(new Set(l)).toEqual(new Set(liste));
    expect(liste.map((u) => u.ziel.kennung)).toEqual(vorher);
  });

  it('BZ-AK4 mitFreiemLochZuerst: alle mit oder alle ohne freies Loch bleiben in ihrer Ordnung; leer bleibt leer', () => {
    const mit = [urteil('3.1', 8), urteil('1.1', 4), urteil('2.2', 1)];
    expect(mitFreiemLochZuerst(mit).map((u) => u.ziel.kennung)).toEqual(['3.1', '1.1', '2.2']);
    const ohne = [urteil('2.3', 0), urteil('1.1', 0)];
    expect(mitFreiemLochZuerst(ohne).map((u) => u.ziel.kennung)).toEqual(['2.3', '1.1']);
    expect(mitFreiemLochZuerst([])).toEqual([]);
  });
});
