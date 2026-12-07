// Regalbild (Issue #345, Plan 345): Anordnung der Orte einer Anlage als Regal und Zustand je Feld.
//
// Vertrag (Plan 345, src/domain/anlage/regalbild.ts):
// - regalAnordnung(orte, bereiche, jeReihe = 4) → Fächer von oben nach unten: Ebenen mit absteigender Nummer,
//   «ohne Ebene», «Anzucht», «Messstelle»; je Fach `reihen` (umgebrochen, gleich lang verteilt); leere Fächer fallen weg.
//   Rein: liest nur die übergebenen Orte und Bereiche.
// - regalFelder(teile, anlageId, faellig, jeReihe = 4) → dieselben Fächer mit Feldern
//   { code, kennung, ziel, zustand: 'leer' | 'heute' | 'ueberfaellig' | 'ok', wort, name, aufgabe?, weitere }.
// Fixtures: rundgangTeile() (Regal R am 12.1.2027: 13 Gefässe, A1 bis A4, W) und saatTeile() mit einer belegten Box.
import { describe, expect, it } from 'vitest';
import {
  kurzwort,
  regalAnordnung,
  regalFelder,
  type RegalFach,
  type RegalFeld,
} from '../../src/domain/anlage/regalbild.ts';
import { plaetzeAus } from '../../src/domain/anlage/teile.ts';
import { einstellungenAus, type Aufgabe, type AufgabenArt } from '../../src/domain/aufgaben.ts';
import { AUFGABEN_SYMBOL } from '../../src/domain/symbole.ts';
import { verteilteAufgaben } from '../../src/domain/aufgaben-verteilung.ts';
import { ANLAGE_R, platzId } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { inDerBox, saatTeile, SORTE } from '../fixtures/saeen.ts';
import { sichtenNachrechnen } from '../fixtures/sichten.ts';

const ZONE = 'Europe/Zurich';

interface Ort {
  kennung: string;
  rolle: 'gefaess' | 'anzuchtort' | 'messstelle' | 'lager';
  bereichId: string | null;
}
const ort = (kennung: string, rolle: Ort['rolle'], bereichId: string | null): Ort => ({
  kennung,
  rolle,
  bereichId,
});
const BEREICHE = [1, 2, 3, 4].map((n) => ({ id: `b${String(n)}`, nummer: n, name: `Ebene ${String(n)}` }));

const kennungen = (f: RegalFach<{ kennung: string }>) => f.reihen.map((r) => r.map((o) => o.kennung));
const alle = <T>(f: readonly RegalFach<T>[]) => f.flatMap((x) => x.reihen.flat());

describe('VR-AK4 Anordnung des Regalbilds', () => {
  const orte: Ort[] = [
    ort('W', 'messstelle', null),
    ort('1.2', 'gefaess', 'b1'),
    ort('A3', 'anzuchtort', 'b4'),
    ort('4.10', 'gefaess', 'b4'),
    ort('2.1', 'gefaess', 'b2'),
    ort('4.2', 'gefaess', 'b4'),
    ort('1.1', 'gefaess', 'b1'),
    ort('A1', 'anzuchtort', 'b4'),
    ort('4.1', 'gefaess', 'b4'),
  ];

  it('VR-AK4 Ebenen absteigend, Plätze aufsteigend nach Kennung (numerisch), Anzucht und Messstelle in eigenen Fächern darunter', () => {
    const f = regalAnordnung(orte, BEREICHE);
    expect(f.map((x) => x.titel)).toEqual(['Ebene 4', 'Ebene 2', 'Ebene 1', 'Anzucht', 'Messstelle']);
    expect(f.map((x) => x.art)).toEqual(['ebene', 'ebene', 'ebene', 'anzucht', 'messstelle']);
    expect(f.map((x) => x.ebene)).toEqual([4, 2, 1, undefined, undefined]);
    expect(kennungen(f[0] as RegalFach<Ort>)).toEqual([['4.1', '4.2', '4.10']]);
    expect(kennungen(f[2] as RegalFach<Ort>)).toEqual([['1.1', '1.2']]);
    expect(kennungen(f[3] as RegalFach<Ort>)).toEqual([['A1', 'A3']]);
    expect(kennungen(f[4] as RegalFach<Ort>)).toEqual([['W']]);
  });

  it('VR-AK4 verliert keinen Ort: ohne Ebene, mit unbekannter Ebene und Lager stehen im Fach «ohne Ebene» bzw. in ihrer Ebene', () => {
    const mehr = [
      ...orte,
      ort('5.1', 'gefaess', null),
      ort('9.1', 'gefaess', 'gibt-es-nicht'),
      ort('L1', 'lager', 'b2'),
      ort('L2', 'lager', null),
    ];
    const f = regalAnordnung(mehr, BEREICHE);
    expect(alle(f)).toHaveLength(mehr.length);
    expect(new Set(alle(f))).toEqual(new Set(mehr));
    expect(f.map((x) => x.titel)).toEqual([
      'Ebene 4',
      'Ebene 2',
      'Ebene 1',
      'ohne Ebene',
      'Anzucht',
      'Messstelle',
    ]);
    expect(kennungen(f[1] as RegalFach<Ort>)).toEqual([['2.1', 'L1']]);
    expect(kennungen(f[3] as RegalFach<Ort>)).toEqual([['5.1', '9.1', 'L2']]);
  });

  it('VR-AK4 ändert die Eingabe nicht und liefert für dieselben Orte dasselbe Ergebnis', () => {
    const vorher = structuredClone(orte);
    const a = regalAnordnung(orte, BEREICHE);
    const b = regalAnordnung([...orte].reverse(), [...BEREICHE].reverse());
    expect(orte).toEqual(vorher);
    expect(b).toEqual(a);
  });

  it('VR-AK4 ohne Orte kein Fach', () => {
    expect(regalAnordnung([], BEREICHE)).toEqual([]);
  });

  it.each([
    [4, [4]],
    [5, [3, 2]],
    [6, [3, 3]],
    [7, [4, 3]],
    [8, [4, 4]],
    [9, [3, 3, 3]],
    [1, [1]],
  ])('VR-AK2 Umbruch: %i Gefässe einer Ebene stehen in Reihen von %j', (zahl, erwartet) => {
    const e = Array.from({ length: zahl }, (_, i) => ort(`4.${String(i + 1)}`, 'gefaess', 'b4'));
    const [fach] = regalAnordnung(e, BEREICHE);
    expect(fach?.reihen.map((r) => r.length)).toEqual(erwartet);
    expect(fach?.reihen.flat().map((o) => o.kennung)).toEqual(e.map((o) => o.kennung));
  });

  it('VR-AK2 Umbruch folgt dem Parameter jeReihe', () => {
    const e = Array.from({ length: 5 }, (_, i) => ort(`4.${String(i + 1)}`, 'gefaess', 'b4'));
    expect(regalAnordnung(e, BEREICHE, 5)[0]?.reihen.map((r) => r.length)).toEqual([5]);
    expect(regalAnordnung(e, BEREICHE, 2)[0]?.reihen.map((r) => r.length)).toEqual([2, 2, 1]);
  });
});

describe('VR-AK1 Felder des Regalbilds', () => {
  const teile = () => sichtenNachrechnen(rundgangTeile());
  const felder = (t = teile(), jetzt = JETZT) =>
    regalFelder(t, ANLAGE_R, verteilteAufgaben(t, einstellungenAus(t), jetzt, ZONE));
  const feld = (f: readonly RegalFach<RegalFeld>[], kennung: string): RegalFeld => {
    const x = alle(f).find((o) => o.kennung === kennung);
    if (!x) throw new Error(`Feld ${kennung} fehlt`);
    return x;
  };

  it('VR-AK4 Regal R: Ebene 4 bis Ebene 1, Anzucht, Messstelle; jedes Feld genau einmal', () => {
    const t = teile();
    const f = felder(t);
    expect(f.map((x) => x.titel)).toEqual([
      'Ebene 4',
      'Ebene 3',
      'Ebene 2',
      'Ebene 1',
      'Anzucht',
      'Messstelle',
    ]);
    expect(kennungen(f[0] as RegalFach<RegalFeld>)).toEqual([
      ['4.1', '4.2', '4.3'],
      ['4.4', '4.5'],
    ]);
    expect(kennungen(f[4] as RegalFach<RegalFeld>)).toEqual([['A1', 'A2', 'A3', 'A4']]);
    const plaetze = plaetzeAus(t, ANLAGE_R);
    expect(
      alle(f)
        .map((o) => o.kennung)
        .sort(),
    ).toEqual(plaetze.map((p) => p.kennung).sort());
  });

  it('VR-AK1 Aufgabe heute: Kurzwort der Aufgabenart, Name «1.1, messen, heute, 1 weitere»', () => {
    expect(feld(felder(), '1.1')).toMatchObject({
      code: 'R-1.1',
      ziel: 'gefaess',
      zustand: 'heute',
      aufgabe: 'messen_nachfuellen',
      wort: 'messen +1',
      weitere: 1,
      name: '1.1, messen, heute, 1 weitere',
    });
  });

  it('VR-AK1 überfällig geht vor heute: 3.1 zeigt die überfällige Messung, Wort «überfällig»', () => {
    expect(feld(felder(), '3.1')).toMatchObject({
      zustand: 'ueberfaellig',
      aufgabe: 'messen',
      wort: 'überfällig',
      weitere: 1,
      name: '3.1, messen, überfällig, 1 weitere',
    });
    expect(feld(felder(), '2.2')).toMatchObject({
      zustand: 'ueberfaellig',
      aufgabe: 'reinigen',
      weitere: 0,
      name: '2.2, reinigen, überfällig',
    });
  });

  it('VR-AK1 ohne Aufgabe: belegt «ok», ohne Pflanzen «leer», Prüfstatus als Wort', () => {
    const f = felder();
    expect(feld(f, '3.2')).toMatchObject({ zustand: 'ok', wort: 'ok', name: '3.2, ok', weitere: 0 });
    expect(feld(f, '3.2').aufgabe).toBeUndefined();
    expect(feld(f, '4.1')).toMatchObject({ zustand: 'leer', wort: 'leer', name: '4.1, leer' });
    expect(feld(f, '1.2')).toMatchObject({ zustand: 'leer', wort: 'ruht', name: '1.2, ruht' });
  });

  it('VR-AK1 Anzuchtbox zeigt «belegt / Plätze», leer «leer»; W öffnet die Messmaske', () => {
    const jetzt = new Date('2027-01-07T08:00:00Z');
    const t = saatTeile(jetzt);
    inDerBox(t, { satzNr: 5, sorteId: SORTE.rucola, saatdatum: '2027-01-05', schwaemme: 5, box: 'A3' });
    const f = regalFelder(t, ANLAGE_R, []);
    expect(feld(f, 'A3')).toMatchObject({
      code: 'R-A3',
      ziel: 'gefaess',
      zustand: 'ok',
      wort: '5 / 25',
      name: 'A3, 5 von 25',
    });
    expect(feld(f, 'A1')).toMatchObject({ zustand: 'leer', wort: 'leer', name: 'A1, leer' });
    expect(feld(f, 'W')).toMatchObject({
      code: 'R-W',
      ziel: 'messen',
      zustand: 'leer',
      wort: 'Wasser',
      name: 'W, Leitungswasser',
    });
  });

  it('VR-AK1 Anzuchtbox mit Aufgabe: Zustand der Aufgabe, das Wort bleibt die Belegung; überfällig als Wort', () => {
    const jetzt = new Date('2027-01-07T08:00:00Z');
    const t = saatTeile(jetzt);
    inDerBox(t, { satzNr: 5, sorteId: SORTE.rucola, saatdatum: '2027-01-05', schwaemme: 5, box: 'A3' });
    const aufgabe = (typ: string, tageUeberfaellig: number) =>
      ({ typ, tageUeberfaellig, anlageId: ANLAGE_R, ort: { platzId: platzId('A3') } }) as unknown as Aufgabe;
    const heute = feld(
      regalFelder(t, ANLAGE_R, [aufgabe('keimung_pruefen', 0), aufgabe('wuerfel_feucht', 0)]),
      'A3',
    );
    expect(heute).toMatchObject({
      zustand: 'heute',
      aufgabe: 'keimung_pruefen',
      wort: '5 / 25',
      weitere: 1,
      name: 'A3, Keimung, heute, 1 weitere, 5 von 25',
    });
    const spaet = feld(
      regalFelder(t, ANLAGE_R, [aufgabe('wuerfel_feucht', 0), aufgabe('keimung_pruefen', 2)]),
      'A3',
    );
    expect(spaet).toMatchObject({
      zustand: 'ueberfaellig',
      aufgabe: 'keimung_pruefen',
      wort: 'überfällig',
      name: 'A3, Keimung, überfällig, 1 weitere, 5 von 25',
    });
  });

  it('VR-AK1 Kurzwort je Aufgabenart: nie leer, höchstens 10 Zeichen, damit es in 72 dp passt', () => {
    for (const typ of Object.keys(AUFGABEN_SYMBOL) as AufgabenArt[]) {
      expect(kurzwort(typ).length, typ).toBeGreaterThan(0);
      expect(kurzwort(typ).length, typ).toBeLessThanOrEqual(10);
    }
  });

  it('VR-AK4 unbekannte Anlage: kein Fach', () => {
    expect(regalFelder(teile(), 'gibt-es-nicht', [])).toEqual([]);
  });
});
