// Keimung am Würfelraster (Issue #344, Plan 344 Testliste Unit; VK-AK4, ergänzend VK-AK1 und VK-AK2). Ohne Uhr bis
// auf die Fälligkeit der Fixture (KEIM_JETZT, Europe/Zurich). Ohne Personendaten.
// Vertrag (Plan 344 «Signaturen»):
//   src/domain/anzucht/wuerfel.ts
//     wuerfelBelegung(teile, boxPlatzId): { raster; belegt: { nr; pflanzungId; satzId; sorte }[];
//       ohneNummer: { pflanzungId; satzId }[] } — doppelt vergebene Würfel erscheinen mehrfach
//   src/domain/anzucht/keimraster.ts
//     keimRasterZuordnung({ raster, belegt, ohneNummer, faellig }): { wuerfel: KeimWuerfel[]; imRaster: string[];
//       ohneWuerfelplatz: string[]; kuerzel: Map<string, string> }
//     KeimWuerfel = { nr; text; art: 'leer' } | { nr; text; art: 'faellig'; satzId; pflanzungId; sorte; kuerzel; samen }
//       | { nr; text; art: 'fest'; sorte; kuerzel; grund: 'nicht fällig' | 'geprüft' | 'in der Liste' | 'doppelt belegt' }
//     keimZustand(samen, wert), naechsterWert(samen, wert), sortenKuerzel(sorten), keimZaehler(wuerfel, wert),
//     wuerfelName(w, wert?)
// Zuordnung «Satz ganz» (A2): ein fälliger Satz steht im Raster, wenn jeder offene Schwamm einen eigenen Würfel im
// Raster hat (nicht doppelt belegt); sonst steht der ganze Satz in ohneWuerfelplatz.
import { describe, expect, it } from 'vitest';
import { wuerfelBelegung, type Raster } from '../../src/domain/anzucht/wuerfel.ts';
import {
  keimRasterZuordnung,
  keimZaehler,
  keimZustand,
  naechsterWert,
  sortenKuerzel,
  wuerfelName,
  type KeimWuerfel,
} from '../../src/domain/anzucht/keimraster.ts';
import { verteilteAufgaben } from '../../src/domain/aufgaben-verteilung.ts';
import { einstellungenAus } from '../../src/domain/aufgaben.ts';
import { keimBoxSaetze } from '../../src/domain/pflanzung/keimbox.ts';
import { keimAnsicht, type Schwamm } from '../../src/domain/pflanzung/keimung.ts';
import { KEIM_JETZT, keimRasterTeile, pflanzungId, rasterSatzId } from '../fixtures/keimraster.ts';
import { platzId, type Teile } from '../fixtures/regal.ts';

const ZONE = 'Europe/Zurich';
const A1 = platzId('A1');

type Eingabe = Parameters<typeof keimRasterZuordnung>[0];
type Faellig = Eingabe['faellig'][number];

/** fällige Sätze der Box wie in der Maske: keimBoxSaetze() aus der Aufgabenliste, dazu keimAnsicht() je Satz */
function faelligAus(t: Teile): Faellig[] {
  const saetze = keimBoxSaetze(verteilteAufgaben(t, einstellungenAus(t), KEIM_JETZT, ZONE), A1);
  return saetze.flatMap((s) => {
    const a = keimAnsicht(t, s, KEIM_JETZT, ZONE);
    return a ? [{ satzId: a.satzId, sorte: a.sorte, schwaemme: a.schwaemme }] : [];
  });
}

function zuordnungAus(t: Teile) {
  const faellig = faelligAus(t);
  const belegung = wuerfelBelegung(t, A1);
  return { faellig, belegung, ergebnis: keimRasterZuordnung({ ...belegung, faellig }) };
}

const am = (w: readonly KeimWuerfel[], nr: number) => w.find((x) => x.nr === nr);

function schwamm(
  pflanzungId: string,
  nr: number,
  samen: number,
  zustand: Schwamm['zustand'] = 'offen',
): Schwamm {
  return { nr, pflanzungId, samen, zustand };
}

// ---------------------------------------------------------------------------------------------------------------
// Prüfung der Fixture (Plan A12)

describe('Fixture keimRasterTeile', () => {
  it('VK-AK4 Fixture: Sätze 90 bis 92 fällig, Satz 93 (gesät am Vortag) nicht (A12); Belegung 1–3, 6–8, 16', () => {
    const t = keimRasterTeile();
    expect(faelligAus(t).map((f) => f.satzId)).toEqual([90, 91, 92].map(rasterSatzId));
    const b = wuerfelBelegung(t, A1);
    expect(b.raster).toEqual({ reihen: 5, plaetzeJeReihe: 5 });
    expect(b.belegt.map((x) => x.nr).sort((a, c) => a - c)).toEqual([1, 2, 3, 6, 7, 8, 16]);
    expect(b.ohneNummer).toEqual([]);
    const an16 = b.belegt.find((x) => x.nr === 16);
    expect(an16).toMatchObject({
      pflanzungId: pflanzungId(93, 1),
      satzId: rasterSatzId(93),
      sorte: 'Salat Lollo Rossa',
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// wuerfelBelegung()

describe('wuerfelBelegung', () => {
  it('VK-AK4 doppelt vergebener Würfel erscheint je Pflanzung (nicht nur der erste wie belegteWuerfel())', () => {
    const b = wuerfelBelegung(keimRasterTeile({ doppelt: true }), A1);
    const an1 = b.belegt.filter((x) => x.nr === 1).map((x) => x.pflanzungId);
    expect(an1.sort()).toEqual([pflanzungId(90, 1), pflanzungId(91, 1)].sort());
    expect(b.belegt.some((x) => x.nr === 6)).toBe(false);
  });

  it('VK-AK4 Pflanzungen ohne Würfelplatz stehen in ohneNummer, mit Satz', () => {
    const b = wuerfelBelegung(keimRasterTeile({ ohneWuerfel: [92] }), A1);
    expect(b.ohneNummer).toEqual([{ pflanzungId: pflanzungId(92, 1), satzId: rasterSatzId(92) }]);
    expect(b.belegt.some((x) => x.satzId === rasterSatzId(92))).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// keimRasterZuordnung()

describe('keimRasterZuordnung', () => {
  it('VK-AK4 jeder fällige Satz steht genau einmal: in imRaster oder in ohneWuerfelplatz', () => {
    const faelligIds = [90, 91, 92].map(rasterSatzId);
    const faelle: [string, Teile, string[]][] = [
      ['alle mit Würfel', keimRasterTeile(), faelligIds],
      ['alle ohne Würfel', keimRasterTeile({ alleOhneWuerfel: true }), []],
      ['gemischt', keimRasterTeile({ ohneWuerfel: [92] }), [90, 91].map(rasterSatzId)],
    ];
    for (const [name, t, erwartetImRaster] of faelle) {
      const { ergebnis } = zuordnungAus(t);
      expect(ergebnis.imRaster, name).toEqual(erwartetImRaster);
      expect(ergebnis.ohneWuerfelplatz, name).toEqual(
        faelligIds.filter((s) => !erwartetImRaster.includes(s)),
      );
    }
    // Würfel ausserhalb des Rasters (nr > Reihen × Plätze): der Satz steht in der Liste
    const t = keimRasterTeile();
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === pflanzungId(91, 2));
    if (p) p['wuerfel_nr'] = 26;
    const { ergebnis } = zuordnungAus(t);
    expect(ergebnis.imRaster).toEqual([90, 92].map(rasterSatzId));
    expect(ergebnis.ohneWuerfelplatz).toEqual([rasterSatzId(91)]);
    expect(ergebnis.wuerfel).toHaveLength(25);
  });

  it('VK-AK4 kein Würfel gehört zwei Sätzen: doppelt vergebener Würfel schiebt beide fälligen Sätze in die Liste und zeigt den Würfel «doppelt belegt»', () => {
    const { ergebnis } = zuordnungAus(keimRasterTeile({ doppelt: true }));
    expect(ergebnis.imRaster).toEqual([rasterSatzId(92)]);
    expect(ergebnis.ohneWuerfelplatz).toEqual([90, 91].map(rasterSatzId));
    expect(am(ergebnis.wuerfel, 1)).toMatchObject({ art: 'fest', grund: 'doppelt belegt' });
    for (const nr of [2, 3, 7])
      expect(am(ergebnis.wuerfel, nr), `Würfel ${nr}`).toMatchObject({ art: 'fest', grund: 'in der Liste' });
    expect(am(ergebnis.wuerfel, 6)).toMatchObject({ art: 'leer' });
    expect(am(ergebnis.wuerfel, 8)).toMatchObject({ art: 'faellig', satzId: rasterSatzId(92) });
    // kein fälliger Würfel mit einem Satz aus der Liste
    const faelligeSaetze = ergebnis.wuerfel.flatMap((w) => (w.art === 'faellig' ? [w.satzId] : []));
    expect(faelligeSaetze.every((s) => ergebnis.imRaster.includes(s))).toBe(true);
  });

  it('VK-AK4 ein Satz mit einem Schwamm ohne Würfelplatz steht ganz in der Liste; seine übrigen Würfel sind fest mit «in der Liste»', () => {
    const t = keimRasterTeile();
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === pflanzungId(90, 3));
    if (p) p['wuerfel_nr'] = null;
    const { ergebnis } = zuordnungAus(t);
    expect(ergebnis.ohneWuerfelplatz).toEqual([rasterSatzId(90)]);
    expect(ergebnis.imRaster).toEqual([91, 92].map(rasterSatzId));
    for (const nr of [1, 2])
      expect(am(ergebnis.wuerfel, nr), `Würfel ${nr}`).toMatchObject({
        art: 'fest',
        grund: 'in der Liste',
        sorte: 'Salat Lollo Rossa',
      });
    expect(am(ergebnis.wuerfel, 3)).toMatchObject({ art: 'leer' });
  });

  it('VK-AK4 jeder offene Schwamm eines Satzes im Raster hat genau einen Würfel; Schwämme «erledigt» sind fest mit «geprüft»', () => {
    const raster: Raster = { reihen: 2, plaetzeJeReihe: 3 };
    const s = 'satz-a';
    const ergebnis = keimRasterZuordnung({
      raster,
      belegt: [
        { nr: 1, pflanzungId: 'p1', satzId: s, sorte: 'Rucola' },
        { nr: 2, pflanzungId: 'p2', satzId: s, sorte: 'Rucola' },
        { nr: 4, pflanzungId: 'p3', satzId: s, sorte: 'Rucola' },
      ],
      ohneNummer: [],
      faellig: [
        {
          satzId: s,
          sorte: 'Rucola',
          schwaemme: [schwamm('p1', 1, 2), schwamm('p2', 2, 2, 'erledigt'), schwamm('p3', 3, 2)],
        },
      ],
    });
    expect(ergebnis.imRaster).toEqual([s]);
    expect(ergebnis.ohneWuerfelplatz).toEqual([]);
    const faellig = ergebnis.wuerfel.filter((w) => w.art === 'faellig');
    expect(faellig.map((w) => (w.art === 'faellig' ? w.pflanzungId : '')).sort()).toEqual(['p1', 'p3']);
    expect(am(ergebnis.wuerfel, 1)).toMatchObject({
      art: 'faellig',
      pflanzungId: 'p1',
      samen: 2,
      kuerzel: 'Ru',
    });
    expect(am(ergebnis.wuerfel, 2)).toMatchObject({ art: 'fest', grund: 'geprüft', sorte: 'Rucola' });
    expect(am(ergebnis.wuerfel, 4)).toMatchObject({ art: 'faellig', pflanzungId: 'p3', text: '2.1' });
  });

  it('VK-AK4 Würfel nicht fälliger Sätze sind fest mit «nicht fällig»; leere Würfel haben art «leer»; Länge = Reihen × Plätze, Nummernfolge', () => {
    const { ergebnis } = zuordnungAus(keimRasterTeile());
    expect(ergebnis.wuerfel).toHaveLength(25);
    expect(ergebnis.wuerfel.map((w) => w.nr)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(am(ergebnis.wuerfel, 8)?.text).toBe('2.3');
    expect(am(ergebnis.wuerfel, 15)).toEqual({ nr: 15, text: '3.5', art: 'leer' });
    expect(am(ergebnis.wuerfel, 16)).toMatchObject({
      nr: 16,
      text: '4.1',
      art: 'fest',
      grund: 'nicht fällig',
      sorte: 'Salat Lollo Rossa',
      kuerzel: 'Lo',
    });
    expect(am(ergebnis.wuerfel, 8)).toMatchObject({
      art: 'faellig',
      satzId: rasterSatzId(92),
      pflanzungId: pflanzungId(92, 1),
      sorte: 'Salat Eichblatt',
      kuerzel: 'Ei',
      samen: 5,
    });
    expect(ergebnis.wuerfel.filter((w) => w.art === 'faellig')).toHaveLength(6);
    expect(ergebnis.wuerfel.filter((w) => w.art === 'leer')).toHaveLength(18);
    // Kürzel je Sorte nach dem ersten Würfel: Lollo Rossa (1), Rucola (6), Eichblatt (8)
    expect([...ergebnis.kuerzel]).toEqual([
      ['Salat Lollo Rossa', 'Lo'],
      ['Rucola', 'Ru'],
      ['Salat Eichblatt', 'Ei'],
    ]);
  });

  it('VK-AK4 Zuordnung ist rein: gleiche Eingabe, gleiche Ausgabe; eingefrorene Eingaben bleiben unverändert', () => {
    const { faellig, belegung } = zuordnungAus(keimRasterTeile({ doppelt: true }));
    const eingabe = structuredClone({ ...belegung, faellig }) as Eingabe;
    const kopie = structuredClone(eingabe);
    const tief = <T>(x: T): T => {
      if (x && typeof x === 'object') {
        for (const v of Object.values(x)) tief(v);
        Object.freeze(x);
      }
      return x;
    };
    tief(eingabe);
    const a = keimRasterZuordnung(eingabe);
    const b = keimRasterZuordnung(eingabe);
    expect(a).toEqual(b);
    expect(eingabe).toEqual(kopie);
  });

  it('VK-AK4 Eigenschaft: für zufällige Belegungen (fester Startwert) gilt Vereinigung von imRaster und ohneWuerfelplatz = fällige Sätze, Schnitt leer, kein Würfel mit zwei satzId', () => {
    // mulberry32 mit festem Startwert
    let zustand = 344;
    const zufall = () => {
      zustand = (zustand + 0x6d2b79f5) | 0;
      let x = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const ganz = (n: number) => Math.floor(zufall() * n);
    const SORTEN = ['Lollo Rossa', 'Rucola', 'Eichblatt', 'Genoveser', 'glatt'];

    for (let lauf = 0; lauf < 300; lauf += 1) {
      const raster: Raster = { reihen: 1 + ganz(6), plaetzeJeReihe: 1 + ganz(6) };
      const zahl = raster.reihen * raster.plaetzeJeReihe;
      const belegt: Eingabe['belegt'][number][] = [];
      const ohneNummer: Eingabe['ohneNummer'][number][] = [];
      const faellig: Faellig[] = [];
      const nummerVon = new Map<string, number | undefined>();
      const saetze = 1 + ganz(6);
      for (let s = 0; s < saetze; s += 1) {
        const satzId = `s${lauf}-${s}`;
        const sorte = SORTEN[ganz(SORTEN.length)] ?? 'Rucola';
        const schwaemme: Schwamm[] = [];
        const anzahl = 1 + ganz(4);
        for (let i = 0; i < anzahl; i += 1) {
          const pId = `${satzId}-p${i}`;
          // meist ein Würfel im Raster, manchmal keiner oder einer ausserhalb (nummerIn() lässt ihn weg)
          const art = zufall();
          const nr = art < 0.8 ? 1 + ganz(zahl) : undefined;
          nummerVon.set(pId, nr);
          if (nr === undefined) ohneNummer.push({ pflanzungId: pId, satzId });
          else belegt.push({ nr, pflanzungId: pId, satzId, sorte });
          schwaemme.push(schwamm(pId, i + 1, 1 + ganz(5), i > 0 && zufall() < 0.2 ? 'erledigt' : 'offen'));
        }
        if (zufall() < 0.75) faellig.push({ satzId, sorte, schwaemme });
      }
      const ergebnis = keimRasterZuordnung({ raster, belegt, ohneNummer, faellig });
      const ids = faellig.map((f) => f.satzId);
      const name = `Lauf ${lauf}`;

      // Vereinigung = fällige Sätze, Schnitt leer, Reihenfolge der fälligen Sätze
      expect([...ergebnis.imRaster, ...ergebnis.ohneWuerfelplatz].sort(), name).toEqual([...ids].sort());
      expect(
        ergebnis.imRaster.filter((s) => ergebnis.ohneWuerfelplatz.includes(s)),
        name,
      ).toEqual([]);
      expect(ergebnis.imRaster, name).toEqual(ids.filter((s) => ergebnis.imRaster.includes(s)));
      expect(ergebnis.ohneWuerfelplatz, name).toEqual(
        ids.filter((s) => ergebnis.ohneWuerfelplatz.includes(s)),
      );

      // ein Eintrag je Würfel in Nummernfolge
      expect(
        ergebnis.wuerfel.map((w) => w.nr),
        name,
      ).toEqual(Array.from({ length: zahl }, (_, i) => i + 1));

      // Regel «Satz ganz» (A2): im Raster genau dann, wenn jeder offene Schwamm einen eigenen Würfel hat
      const proWuerfel = new Map<number, number>();
      for (const b of belegt) proWuerfel.set(b.nr, (proWuerfel.get(b.nr) ?? 0) + 1);
      for (const f of faellig) {
        const offen = f.schwaemme.filter((x) => x.zustand === 'offen');
        const ganzImRaster = offen.every((x) => {
          const nr = nummerVon.get(x.pflanzungId);
          return nr !== undefined && proWuerfel.get(nr) === 1;
        });
        expect(ergebnis.imRaster.includes(f.satzId), `${name} ${f.satzId}`).toBe(ganzImRaster);
        if (ganzImRaster)
          for (const x of offen) {
            const auf = ergebnis.wuerfel.filter(
              (w) => w.art === 'faellig' && w.pflanzungId === x.pflanzungId,
            );
            expect(auf, `${name} ${x.pflanzungId}`).toHaveLength(1);
            expect(auf[0]?.nr).toBe(nummerVon.get(x.pflanzungId));
          }
      }

      // kein Würfel mit zwei satzId: fällige Würfel nur aus Sätzen im Raster und nur an einfach belegten Nummern
      for (const w of ergebnis.wuerfel) {
        if (w.art !== 'faellig') continue;
        expect(ergebnis.imRaster.includes(w.satzId), `${name} Würfel ${w.nr}`).toBe(true);
        expect(proWuerfel.get(w.nr), `${name} Würfel ${w.nr}`).toBe(1);
      }
      // doppelt belegte Nummern sind fest mit «doppelt belegt», nie fällig
      for (const [nr, n] of proWuerfel)
        if (n > 1)
          expect(am(ergebnis.wuerfel, nr), `${name} Würfel ${nr}`).toMatchObject({
            art: 'fest',
            grund: 'doppelt belegt',
          });
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Zustandswechsel

describe('naechsterWert und keimZustand', () => {
  it('VK-AK4 naechsterWert: m = 5 ergibt 5 → 4 → 0 → 5; aus «teils» 2 von 5 → 0; m = 1 ergibt 1 → 0 → 1', () => {
    expect(naechsterWert(5, 5)).toBe(4);
    expect(naechsterWert(5, 4)).toBe(0);
    expect(naechsterWert(5, 0)).toBe(5);
    expect(naechsterWert(5, 2)).toBe(0);
    expect(naechsterWert(2, 2)).toBe(1);
    expect(naechsterWert(2, 1)).toBe(0);
    expect(naechsterWert(1, 1)).toBe(0);
    expect(naechsterWert(1, 0)).toBe(1);
    // drei Tipps führen zurück; mit einem Samen (ohne «teils») zwei
    for (const m of [2, 3, 5, 15])
      expect(naechsterWert(m, naechsterWert(m, naechsterWert(m, m))), `m = ${m}`).toBe(m);
    expect(naechsterWert(1, naechsterWert(1, 1))).toBe(1);
  });

  it('VK-AK4 keimZustand: m → gekeimt, 0 → nicht, dazwischen teils; gleiche Eingabe, gleiche Ausgabe', () => {
    expect(keimZustand(5, 5)).toBe('gekeimt');
    expect(keimZustand(5, 0)).toBe('nicht');
    for (const w of [1, 2, 3, 4]) expect(keimZustand(5, w), `${w} von 5`).toBe('teils');
    expect(keimZustand(1, 1)).toBe('gekeimt');
    expect(keimZustand(1, 0)).toBe('nicht');
    expect(keimZustand(5, 3)).toBe(keimZustand(5, 3));
    expect(naechsterWert(5, 3)).toBe(naechsterWert(5, 3));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Kürzel, Namen, Zähler (VK-AK1, VK-AK2)

describe('sortenKuerzel', () => {
  it('VK-AK1 sortenKuerzel: zwei Zeichen, eindeutig in der Box («Lollo Rossa» Lo, «Lollo Bionda» Ll; drei Sorten mit «Lo…» → Lo, Ll, Lr bzw. Ziffer L2 zuletzt); Umlaute und Leerzeichen', () => {
    expect([...sortenKuerzel(['Lollo Rossa Loka', 'glatt', 'Genoveser'])]).toEqual([
      ['Lollo Rossa Loka', 'Lo'],
      ['glatt', 'Gl'],
      ['Genoveser', 'Ge'],
    ]);
    expect([...sortenKuerzel(['Lollo Rossa', 'Lollo Bionda']).values()]).toEqual(['Lo', 'Ll']);
    expect([...sortenKuerzel(['Lollo Rossa', 'Lollo Bionda', 'Lollo Rosso']).values()]).toEqual([
      'Lo',
      'Ll',
      'Lr',
    ]);
    expect([...sortenKuerzel(['Lo', 'Lol', 'Loo']).values()]).toEqual(['Lo', 'Ll', 'L2']);
    // Umlaut bleibt, erstes Zeichen gross, zweites klein; Leerzeichen zählen nicht
    expect(sortenKuerzel(['ölrettich']).get('ölrettich')).toBe('Öl');
    expect(sortenKuerzel(['A B']).get('A B')).toBe('Ab');
    expect(sortenKuerzel(['Pak Choi', 'Pak Choi Weiss']).get('Pak Choi Weiss')).toBe('Pk');
    // eine Sorte mehrmals: ein Kürzel, Reihenfolge nach dem ersten Auftreten
    expect([...sortenKuerzel(['Rucola', 'Eichblatt', 'Rucola'])]).toEqual([
      ['Rucola', 'Ru'],
      ['Eichblatt', 'Ei'],
    ]);
    // eindeutig und zwei Zeichen
    const viele = sortenKuerzel(['Lollo Rossa', 'Lollo Bionda', 'Lollo Rosso', 'Lolli', 'Lo', 'Lol', 'Loo']);
    expect(new Set(viele.values()).size).toBe(viele.size);
    for (const k of viele.values()) expect([...k]).toHaveLength(2);
  });
});

describe('wuerfelName', () => {
  const ge: KeimWuerfel = {
    nr: 8,
    text: '2.3',
    art: 'faellig',
    satzId: 's',
    pflanzungId: 'p',
    sorte: 'Genoveser',
    kuerzel: 'Ge',
    samen: 5,
  };

  it('VK-AK1 wuerfelName: «Würfel 2.3, Genoveser, gekeimt», «Würfel 2.3, Genoveser, teils, 3 von 5 Samen», «…, nicht gekeimt», «Würfel 4.1, Rucola, nicht fällig», «Würfel 3.5, frei»', () => {
    expect(wuerfelName(ge, 5)).toBe('Würfel 2.3, Genoveser, gekeimt');
    expect(wuerfelName(ge)).toBe('Würfel 2.3, Genoveser, gekeimt');
    expect(wuerfelName(ge, 3)).toBe('Würfel 2.3, Genoveser, teils, 3 von 5 Samen');
    expect(wuerfelName(ge, 0)).toBe('Würfel 2.3, Genoveser, nicht gekeimt');
    expect(
      wuerfelName({
        nr: 16,
        text: '4.1',
        art: 'fest',
        sorte: 'Rucola',
        kuerzel: 'Ru',
        grund: 'nicht fällig',
      }),
    ).toBe('Würfel 4.1, Rucola, nicht fällig');
    expect(wuerfelName({ nr: 15, text: '3.5', art: 'leer' })).toBe('Würfel 3.5, frei');
  });
});

describe('keimZaehler', () => {
  it('VK-AK2 keimZaehler zählt Würfel (nicht Sätze) je Zustand; feste und leere Würfel zählen nicht', () => {
    const { ergebnis } = zuordnungAus(keimRasterTeile());
    const werte = new Map<string, number>([
      [pflanzungId(90, 2), 0],
      [pflanzungId(92, 1), 3],
    ]);
    const samen = new Map(
      ergebnis.wuerfel.flatMap((w) => (w.art === 'faellig' ? [[w.pflanzungId, w.samen] as const] : [])),
    );
    const wert = (p: string) => werte.get(p) ?? samen.get(p) ?? 0;
    expect(keimZaehler(ergebnis.wuerfel, wert)).toEqual({ gekeimt: 4, teils: 1, nicht: 1 });
    expect(keimZaehler(ergebnis.wuerfel, (p) => samen.get(p) ?? 0)).toEqual({
      gekeimt: 6,
      teils: 0,
      nicht: 0,
    });
    expect(keimZaehler([{ nr: 1, text: '1.1', art: 'leer' }], () => 0)).toEqual({
      gekeimt: 0,
      teils: 0,
      nicht: 0,
    });
  });
});
