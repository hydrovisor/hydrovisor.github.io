// Wechselblock: bis zu 3 Abhaklisten parallel (Plan 139 Testliste; WB-AK1 bis WB-AK3; Konzept R5.6, R5.3, R4.6, U7).
// Injizierte Uhr, Zeitzone Europe/Zurich, Kalendertag 12.1.2027. Hilfen in tests/fixtures/wechselblock.ts.
//
// Vertrag (Plan 139 «Signaturen»), src/domain/abhakliste/block.ts:
//   MAX_ABHAKLISTEN_JE_BLOCK = 3
//   gliedAusStand(stand, ort: { code; kennung }): BlockGlied | undefined   (undefined, wenn abgeschlossen)
//   wechselblock({ teile, aufgaben, lokal }, jetzt, zeitzone): Wechselblock[]   (je Anlage ein Block ab 2 Gliedern)
//   naechsterSchritt(glieder, jetzt): { art: 'schritt'; platzId; code; kennung; zeile; zeilenText? }
//                                    | { art: 'warten'; bis: string } | { art: 'fertig' }
//   blockText(glied, zeitzone): string
//
// Simulationsmodell WB-AK1/WB-AK2 (Plan 139 Testliste): je Gefäss standNeu() mit ZEILEN_SIM; ab 18:00 je Runde
// naechsterSchritt() über gliedAusStand() aller Stände; bei «schritt» Messzeile zuerst messungZuordnen(), dann
// abhaken() zur Uhrzeit t, danach t + 1 min; bei «warten» t = bis; bei «fertig» Ende.
// Seit Entscheid 0064 (Plan 410, LK-AK1) haben die Abhaklisten keine Wartezeit mehr: die Stände liefern kein timerEnde,
// die Simulation wartet nie. naechsterSchritt() bleibt unverändert (Plan 410 A3); seine Regel (a) für Glieder mit
// timerEnde prüft WB-AK2 mit von Hand gebauten Gliedern.
import { describe, expect, it } from 'vitest';
import {
  blockText,
  gliedAusStand,
  MAX_ABHAKLISTEN_JE_BLOCK,
  naechsterSchritt,
  wechselblock,
  type BlockGlied,
  type NaechsterSchritt,
} from '../../src/domain/abhakliste/block.ts';
import {
  abhaken,
  aktiveZeile,
  messungZuordnen,
  type AblaufStand,
} from '../../src/domain/abhakliste/stand.ts';
import { MESSZEILEN } from '../../src/domain/abhakliste/zeilen.ts';
import { uhrzeit, ZEITZONE } from '../../src/domain/zeit.ts';
import { ansatzTeile, LAUFEND, laufenderWechsel } from '../fixtures/ansatz.ts';
import { ANLAGE_R, platzId, uid, vereinen, weitereAnlage } from '../fixtures/regal.ts';
import { aufgabe, mitAbbruch, neu, ort, standBis, takt, um } from '../fixtures/wechselblock.ts';

const hhmm = (d: Date | string) => uhrzeit(new Date(d), ZEITZONE);
const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);

interface Haken {
  kennung: string;
  zeile: number;
  am: string;
}

/** Simulation nach Plan 139: jeder Vorschlag wird ausgeführt */
function simuliere(kennungen: readonly string[], start: Date) {
  const staende = new Map<string, { kennung: string; s: AblaufStand }>(
    kennungen.map((k) => [platzId(k), { kennung: k, s: neu(k, start) }]),
  );
  const folge: Haken[] = [];
  const vorschlaege: NaechsterSchritt[] = [];
  let t = start;
  for (let runde = 0; runde < 500; runde += 1) {
    const glieder = [...staende.values()]
      .map(({ kennung, s }) => gliedAusStand(s, ort(kennung)))
      .filter((g): g is BlockGlied => g !== undefined);
    const n = naechsterSchritt(glieder, t);
    vorschlaege.push(n);
    if (n.art === 'fertig') break;
    if (n.art === 'warten') {
      const bis = new Date(n.bis);
      if (bis.getTime() <= t.getTime()) throw new Error(`warten ohne Fortschritt um ${hhmm(t)}`);
      t = bis;
      continue;
    }
    const e = staende.get(n.platzId);
    if (!e) throw new Error(`Vorschlag für unbekannten Platz ${n.platzId}`);
    let s = e.s;
    if (MESSZEILEN[n.zeile]) s = messungZuordnen(s, n.zeile, { id: uid('5d', runde + 1) });
    const nach = abhaken(s, n.zeile, t);
    if (aktiveZeile(nach) === aktiveZeile(s))
      throw new Error(`Vorschlag ${e.kennung}/${String(n.zeile)} um ${hhmm(t)} nicht abhakbar`);
    staende.set(n.platzId, { kennung: e.kennung, s: nach });
    folge.push({ kennung: e.kennung, zeile: n.zeile, am: hhmm(t) });
    t = plus(t, 1);
  }
  return { folge, vorschlaege, staende, ende: folge.at(-1)?.am };
}

function vollstaendig(staende: ReturnType<typeof simuliere>['staende']): void {
  for (const [pid, { kennung, s }] of staende) {
    expect(s.platzId, kennung).toBe(pid);
    expect(s.code, kennung).toBe(`R-${kennung}`);
    const erledigt = s.zeilen.filter((z) => z.erledigtAm !== undefined);
    expect(erledigt, kennung).toHaveLength(18);
    expect(
      erledigt.map((z) => z.nr),
      kennung,
    ).toEqual(Array.from({ length: 18 }, (_, i) => i));
    const zeiten = erledigt.map((z) => Date.parse(z.erledigtAm as string));
    expect(
      zeiten.every((x, i) => i === 0 || x > (zeiten[i - 1] as number)),
      `${kennung}: Haken aufsteigend`,
    ).toBe(true);
    expect(aktiveZeile(s), kennung).toBeUndefined();
  }
}

const kurz = (h: Haken) => `${h.kennung}/${String(h.zeile)}`;

describe('WB-AK1 Schrittfolge über die Gefässe', () => {
  it('WB-AK1 zwei Ansätze reihum, jede Abhakliste vollständig', () => {
    const r = simuliere(['1.1', '1.2'], um('18:00'));
    expect(r.folge.slice(0, 6).map(kurz)).toEqual(['1.1/0', '1.2/0', '1.1/1', '1.2/1', '1.1/2', '1.2/2']);
    // jede Zeile je Gefäss genau einmal, keine Zeile in einer fremden Liste
    expect(r.folge).toHaveLength(36);
    for (const k of ['1.1', '1.2'])
      expect(r.folge.filter((h) => h.kennung === k).map((h) => h.zeile)).toEqual(
        Array.from({ length: 18 }, (_, i) => i),
      );
    vollstaendig(r.staende);
    expect(r.vorschlaege.at(-1)).toEqual({ art: 'fertig' });
  });

  it('WB-AK1 drei Ansätze reihum, jede Abhakliste vollständig', () => {
    const r = simuliere(['1.1', '1.2', '2.1'], um('18:00'));
    expect(r.folge.slice(0, 7).map(kurz)).toEqual([
      '1.1/0',
      '1.2/0',
      '2.1/0',
      '1.1/1',
      '1.2/1',
      '2.1/1',
      '1.1/2',
    ]);
    expect(r.folge).toHaveLength(54);
    for (const k of ['1.1', '1.2', '2.1'])
      expect(r.folge.filter((h) => h.kennung === k).map((h) => h.zeile)).toEqual(
        Array.from({ length: 18 }, (_, i) => i),
      );
    vollstaendig(r.staende);
    expect(r.vorschlaege.at(-1)).toEqual({ art: 'fertig' });
  });

  it('WB-AK1 MAX_ABHAKLISTEN_JE_BLOCK ist 3', () => {
    expect(MAX_ABHAKLISTEN_JE_BLOCK).toBe(3);
  });
});

describe('WB-AK2 Reihenfolge ohne Wartezeit (LK-AK1) und Regel (a) des nächsten Schritts', () => {
  it('WB-AK2 LK-AK1 ohne Timer wartet der Block nie, Haken im Minutentakt', () => {
    const zwei = simuliere(['1.1', '1.2'], um('18:00'));
    expect(zwei.vorschlaege.some((n) => n.art === 'warten')).toBe(false);
    expect(zwei.folge.map((h) => h.am).slice(0, 4)).toEqual(['18:00', '18:01', '18:02', '18:03']);
    expect(zwei.ende).toBe('18:35');
    // kein Glied trägt ein Timerende, auch nicht auf einer alten Timerzeile des Simulationsmodells
    for (const zeiten of [11, 13, 16].map((n) => takt(um('18:00'), n, 1))) {
      const g = gliedAusStand(standBis('1.1', zeiten), ort('1.1'));
      expect(g && 'timerEnde' in g, `Glied auf Zeile ${String(zeiten.length)}`).toBe(false);
    }
  });

  it('WB-AK2 alle Timer laufen → warten bis frühestes Ende', () => {
    const g = (kennung: string, zeile: number, timerEnde?: Date): BlockGlied => ({
      platzId: platzId(kennung),
      code: `R-${kennung}`,
      kennung,
      zeile,
      quelle: 'lokal',
      ...(timerEnde ? { timerEnde: timerEnde.toISOString() } : {}),
    });
    const glieder = [g('1.1', 11, um('18:35')), g('1.2', 11, um('18:36'))];
    const n = naechsterSchritt(glieder, um('18:22'));
    expect(n.art).toBe('warten');
    expect(n.art === 'warten' && Date.parse(n.bis)).toBe(um('18:35').getTime());
    expect(naechsterSchritt(glieder, um('18:35'))).toMatchObject({
      art: 'schritt',
      platzId: platzId('1.1'),
      code: 'R-1.1',
      kennung: '1.1',
      zeile: 11,
    });
    // läuft ein Timer und ist ein anderes Gefäss bereit, kommt dessen Schritt
    expect(naechsterSchritt([glieder[0] as BlockGlied, g('1.2', 10)], um('18:22'))).toMatchObject({
      art: 'schritt',
      kennung: '1.2',
      zeile: 10,
    });
  });

  it('WB-AK2 abgelaufener Timer zuerst', () => {
    const g11: BlockGlied = {
      platzId: platzId('1.1'),
      code: 'R-1.1',
      kennung: '1.1',
      zeile: 13,
      quelle: 'lokal',
      timerEnde: um('18:52').toISOString(),
    };
    const g12: BlockGlied = {
      platzId: platzId('1.2'),
      code: 'R-1.2',
      kennung: '1.2',
      zeile: 2,
      quelle: 'lokal',
    };
    // vor Ablauf: 1.2 ist bereit
    expect(naechsterSchritt([g11, g12], um('18:51'))).toMatchObject({
      art: 'schritt',
      kennung: '1.2',
      zeile: 2,
    });
    // Regel (a) vor (b): abgelaufener Timer vor kleinerer Zeile, auch in vertauschter Reihenfolge
    expect(naechsterSchritt([g11, g12], um('18:53'))).toMatchObject({
      art: 'schritt',
      kennung: '1.1',
      zeile: 13,
    });
    expect(naechsterSchritt([g12, g11], um('18:53'))).toMatchObject({
      art: 'schritt',
      kennung: '1.1',
      zeile: 13,
    });
    // aus den Ständen: auch auf der alten Timerzeile 13 des Simulationsmodells kein Timerende
    const s11 = standBis('1.1', takt(um('18:00'), 13, 1));
    const g11m = gliedAusStand(s11, ort('1.1')) as BlockGlied;
    expect(g11m).toMatchObject({ zeile: 13, quelle: 'lokal' });
    expect(g11m.timerEnde).toBeUndefined();
  });

  it('WB-AK2 Block kürzer als nacheinander', () => {
    const block = simuliere(['1.1', '1.2'], um('18:00'));
    expect(block.ende).toBe('18:35');
    const erst = simuliere(['1.1'], um('18:00'));
    expect(erst.ende).toBe('18:17');
    const dann = simuliere(['1.2'], um('19:00'));
    expect(dann.ende).toBe('19:17');
    expect((block.ende as string) < (dann.ende as string)).toBe(true);
  });
});

describe('WB-AK3 Glieder des Blocks', () => {
  const jetzt = um('18:50');
  const codes = (b: { glieder: readonly BlockGlied[] } | undefined) => b?.glieder.map((g) => g.code);

  it('WB-AK3 laufende und fällige Ansätze bilden den Block', () => {
    const teile = ansatzTeile();
    const lokal = [standBis('1.1', takt(um('18:00'), 5, 2))];
    const wechsel21 = aufgabe({
      kennung: '2.1',
      faelligAm: '2027-01-11',
      anzeigeAb: '2027-01-11',
      tageUeberfaellig: 1,
    });
    const ansatz12 = aufgabe({ kennung: '1.2', typ: 'ansatz' });
    const bloecke = wechselblock({ teile, aufgaben: [wechsel21, ansatz12], lokal }, jetzt, ZEITZONE);
    expect(bloecke).toHaveLength(1);
    const [b] = bloecke;
    expect(b?.anlageId).toBe(ANLAGE_R);
    expect(b?.tag).toBe('2027-01-12');
    expect(codes(b)).toEqual(['R-1.1', 'R-1.2', 'R-2.1']);
    expect(b?.glieder.map((g: BlockGlied) => [g.kennung, g.quelle, g.zeile])).toEqual([
      // nicht begonnene Glieder stehen seit Entscheid 0053 (Plan 376) auf Zeile 1 statt 0
      ['1.1', 'lokal', 5],
      ['1.2', 'aufgabe', 1],
      ['2.1', 'aufgabe', 1],
    ]);
    expect(b?.glieder.map((g: BlockGlied) => g.platzId)).toEqual([
      platzId('1.1'),
      platzId('1.2'),
      platzId('2.1'),
    ]);
    expect(b?.glieder[1]?.aufgabe).toBe(ansatz12.schluessel);
    expect(b?.glieder[2]?.aufgabe).toBe(wechsel21.schluessel);
    expect(b?.wartend).toEqual([]);
    expect(b?.naechster).toMatchObject({ art: 'schritt', kennung: '1.2', zeile: 1 });
  });

  it('WB-AK3 TZ Aufgabe mit anzeigeAb morgen ist kein Glied, ab Mitternacht Zürich schon', () => {
    const teile = ansatzTeile();
    const lokal = [standBis('1.1', takt(um('18:00'), 5, 2))];
    const morgen = aufgabe({ kennung: '2.2', faelligAm: '2027-01-13' });
    // 23:30 Zürich (22:30 UTC) am 12.1.: 2.2 erst morgen → nur 1 Glied, kein Block
    expect(wechselblock({ teile, aufgaben: [morgen], lokal }, um('23:30'), ZEITZONE)).toEqual([]);
    // 00:30 Zürich am 13.1. (23:30 UTC am 12.1.): Kalendertag 13.1. → Block mit 1.1 und 2.2
    const nach = wechselblock(
      { teile, aufgaben: [morgen], lokal },
      new Date('2027-01-12T23:30:00.000Z'),
      ZEITZONE,
    );
    expect(nach).toHaveLength(1);
    expect(nach[0]?.tag).toBe('2027-01-13');
    expect(codes(nach[0])).toEqual(['R-1.1', 'R-2.2']);
  });

  it('WB-AK3 Gerätewechsel: Glied aus dem Bündel', () => {
    const wechsel11 = aufgabe({ kennung: '1.1' });
    // Zeile 10 erledigt (18:47, alter Wechsel): aktive Zeile 12 ohne Timer, obwohl timer_ende im Kopf steht (LK-AK5)
    const zehn = wechselblock(
      { teile: laufenderWechsel(ansatzTeile(), 10), aufgaben: [wechsel11], lokal: [] },
      jetzt,
      ZEITZONE,
    );
    expect(codes(zehn[0])).toEqual(['R-1.1', 'R-2.3']);
    const g23 = zehn[0]?.glieder[1];
    expect(g23).toMatchObject({
      platzId: platzId('2.3'),
      kennung: '2.3',
      zeile: 12,
      zeilenText: 'pH einstellen',
      quelle: 'buendel',
    });
    expect(g23?.timerEnde).toBeUndefined();
    // kleinste Zeile zuerst (Regel b)
    expect(zehn[0]?.naechster).toMatchObject({ art: 'schritt', kennung: '1.1', zeile: 1 });

    // Zeile 11 erledigt: aktive Zeile 12, kein timerEnde
    const elf = wechselblock(
      { teile: laufenderWechsel(ansatzTeile(), 11), aufgaben: [wechsel11], lokal: [] },
      um('19:03'),
      ZEITZONE,
    );
    const g23elf = elf[0]?.glieder.find((g: BlockGlied) => g.kennung === '2.3');
    expect(g23elf).toMatchObject({ zeile: 12, quelle: 'buendel' });
    expect(g23elf?.timerEnde).toBeUndefined();

    // mit lokalem Stand für 2.3 gilt der lokale (Zeile 5), je Platz ein Glied
    const lokal23 = { ...standBis('2.3', takt(um('18:30'), 5, 1)), ansatzId: LAUFEND };
    const mitLokal = wechselblock(
      { teile: laufenderWechsel(ansatzTeile(), 10), aufgaben: [wechsel11], lokal: [lokal23] },
      jetzt,
      ZEITZONE,
    );
    expect(codes(mitLokal[0])).toEqual(['R-1.1', 'R-2.3']);
    expect(mitLokal[0]?.glieder[1]).toMatchObject({ zeile: 5, quelle: 'lokal' });
  });

  it('WB-AK3 je Platz einmal: laufender Stand und Aufgabe am selben Gefäss', () => {
    const lokal = [standBis('1.1', takt(um('18:00'), 5, 2))];
    const bloecke = wechselblock(
      {
        teile: ansatzTeile(),
        aufgaben: [aufgabe({ kennung: '1.1' }), aufgabe({ kennung: '2.1' })],
        lokal,
      },
      jetzt,
      ZEITZONE,
    );
    expect(codes(bloecke[0])).toEqual(['R-1.1', 'R-2.1']);
    expect(bloecke[0]?.glieder[0]).toMatchObject({ quelle: 'lokal', zeile: 5 });
  });

  it('WB-AK3 höchstens drei, vierter wartet', () => {
    const teile = laufenderWechsel(ansatzTeile(), 10);
    const lokal11 = standBis('1.1', takt(um('18:00'), 5, 2));
    const a21 = aufgabe({ kennung: '2.1' });
    const a22 = aufgabe({ kennung: '2.2' });
    const b = wechselblock({ teile, aufgaben: [a21, a22], lokal: [lokal11] }, jetzt, ZEITZONE);
    expect(b).toHaveLength(1);
    // beide laufenden (1.1 lokal, 2.3 Bündel), dann die erste Aufgabe; nach Code sortiert
    expect(codes(b[0])).toEqual(['R-1.1', 'R-2.1', 'R-2.3']);
    expect(b[0]?.glieder).toHaveLength(MAX_ABHAKLISTEN_JE_BLOCK);
    expect(b[0]?.wartend).toEqual([a22.schluessel]);

    // 1.1 abgeschlossen: 2.2 rückt nach
    const fertig11 = standBis('1.1', takt(um('18:00'), 18, 1));
    const danach = wechselblock({ teile, aufgaben: [a21, a22], lokal: [fertig11] }, jetzt, ZEITZONE);
    expect(codes(danach[0])).toEqual(['R-2.1', 'R-2.2', 'R-2.3']);
    expect(danach[0]?.wartend).toEqual([]);
  });

  it('WB-AK3 ein Glied → kein Block', () => {
    const teile = ansatzTeile();
    expect(
      wechselblock({ teile, aufgaben: [aufgabe({ kennung: '1.1' })], lokal: [] }, jetzt, ZEITZONE),
    ).toEqual([]);
    expect(wechselblock({ teile, aufgaben: [], lokal: [] }, jetzt, ZEITZONE)).toEqual([]);
    // station_echte_blaetter führt nicht in die Maske Ansatz (A3)
    const station = aufgabe({ kennung: '2.1', typ: 'station_echte_blaetter' });
    expect(
      wechselblock({ teile, aufgaben: [aufgabe({ kennung: '1.1' }), station], lokal: [] }, jetzt, ZEITZONE),
    ).toEqual([]);
  });

  it('WB-AK3 je Anlage getrennt', () => {
    const x = weitereAnlage('X', 'demo');
    const anlageX = (x['anlage']?.[0]?.['id'] ?? '') as string;
    const platzX = (x['platz']?.[0]?.['id'] ?? '') as string;
    const teile = vereinen(ansatzTeile(), x);
    const inX = aufgabe({ kennung: '2.3', anlageId: anlageX, platzId: platzX, kuerzel: 'X' });
    expect(
      wechselblock({ teile, aufgaben: [aufgabe({ kennung: '1.1' }), inX], lokal: [] }, jetzt, ZEITZONE),
    ).toEqual([]);
    const zwei = wechselblock(
      { teile, aufgaben: [aufgabe({ kennung: '1.1' }), inX, aufgabe({ kennung: '2.1' })], lokal: [] },
      jetzt,
      ZEITZONE,
    );
    expect(zwei).toHaveLength(1);
    expect(zwei[0]?.anlageId).toBe(ANLAGE_R);
    expect(codes(zwei[0])).toEqual(['R-1.1', 'R-2.1']);
  });

  it('WB-AK3 abgeschlossen und alt zählen nicht', () => {
    // abgeschlossene lokale Abhakliste: kein Glied
    const fertig = standBis('1.1', takt(um('18:00'), 18, 1));
    expect(gliedAusStand(fertig, ort('1.1'))).toBeUndefined();
    // abgebrochener Wechsel im Bündel (2.3), lokaler Stand 2.1 mit letzter Aktion vor 25 h
    const teile = mitAbbruch(laufenderWechsel(ansatzTeile(), 10), 11);
    const alt = standBis('2.1', takt(new Date(um('18:50').getTime() - 25 * 3_600_000), 3, 1));
    const b = wechselblock(
      {
        teile,
        aufgaben: [aufgabe({ kennung: '1.2' }), aufgabe({ kennung: '2.2' })],
        lokal: [fertig, alt],
      },
      jetzt,
      ZEITZONE,
    );
    expect(b).toHaveLength(1);
    expect(codes(b[0])).toEqual(['R-1.2', 'R-2.2']);
    // nur die beiden Aufgaben übrig: mit einer einzigen kein Block
    expect(
      wechselblock({ teile, aufgaben: [aufgabe({ kennung: '1.2' })], lokal: [fertig, alt] }, jetzt, ZEITZONE),
    ).toEqual([]);
  });

  it('WB-AK3 deterministisch', () => {
    const teile = laufenderWechsel(ansatzTeile(), 10);
    const a = [aufgabe({ kennung: '2.1' }), aufgabe({ kennung: '1.1', typ: 'ansatz' })];
    const eins = wechselblock({ teile, aufgaben: a, lokal: [] }, jetzt, ZEITZONE);
    const zwei = wechselblock({ teile, aufgaben: [...a].reverse(), lokal: [] }, jetzt, ZEITZONE);
    const drei = wechselblock({ teile: structuredClone(teile), aufgaben: a, lokal: [] }, jetzt, ZEITZONE);
    expect(eins).toHaveLength(1);
    expect(zwei).toEqual(eins);
    expect(drei).toEqual(eins);
    expect(codes(eins[0])).toEqual(['R-1.1', 'R-2.1', 'R-2.3']);
    expect(eins[0]?.naechster).toMatchObject({ art: 'schritt', kennung: '1.1', zeile: 1 });
    // die Eingabe bleibt unverändert
    expect(a.map((x) => x.ort?.kennung)).toEqual(['2.1', '1.1']);
  });
});

describe('WB-AK4 Texte des Blocks', () => {
  it('WB-AK4 LK-AK1 blockText je Glied, ohne «weiter ab»', () => {
    const g = (x: Partial<BlockGlied> & { kennung: string }): BlockGlied => ({
      platzId: platzId(x.kennung),
      code: `R-${x.kennung}`,
      zeile: 0,
      quelle: 'lokal',
      ...x,
    });
    expect(blockText(g({ kennung: '1.2', zeile: 1, zeilenText: 'absaugen' }), ZEITZONE)).toBe(
      '1.2 · Zeile 1 absaugen',
    );
    expect(
      blockText(g({ kennung: '2.3', zeile: 12, zeilenText: 'pH einstellen', quelle: 'buendel' }), ZEITZONE),
    ).toBe('2.3 · Zeile 12 pH einstellen');
    // auch ein Glied mit Timerende (alter Stand) nennt keine Wartezeit
    expect(
      blockText(
        g({ kennung: '2.3', zeile: 12, zeilenText: 'pH einstellen', timerEnde: um('19:02').toISOString() }),
        ZEITZONE,
      ),
    ).not.toContain('weiter ab');
    expect(
      blockText(g({ kennung: '2.1', quelle: 'aufgabe', aufgabe: 'loesung_wechseln|x|2027-01-12' }), ZEITZONE),
    ).toBe('noch nicht begonnen');
  });
});
