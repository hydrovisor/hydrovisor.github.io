// Würfel im Raster wählen und säen (Issue #388, Plan 388 Testliste Unit, Entscheid 0058; WS-AK3 bis WS-AK6; R6.1, R6.3,
// R6.4, R12). Fall des Auftrags aus tests/fixtures/wuerfelwahl.ts: A3 mit Vilma F1 auf 1.1 und 1.2, Prairie Fire mit
// Vorschlag 2 Schwämme. Injizierte Uhr WAHL_JETZT (Do 7.1.2027 09:00 Zürich), Zeitzone Europe/Zurich; die Funktionen in
// wuerfelwahl.ts sind ohne Uhr.
//
// Vertrag (Plan 388 «Signaturen und Datenfluss»; vom Testentwickler festgelegt, wo der Plan offen ist):
//   src/domain/anzucht/wuerfelwahl.ts (neu) wird je Test dynamisch geladen, damit die Tests ohne das Modul (WS-AK6
//   ohne Wahl, Fixture) schon laufen: naechsteWahl, wuerfelPruefen, saatRasterWahl, boxRasterWahl, boxLeiste.
//   - wuerfelPruefen(): Ergebnis in der Eingabefolge; eine wiederholte Nummer ergibt genau einen Eintrag «doppelt»;
//     je Nummer höchstens ein Grund.
//   - WahlWuerfel.marke: Vorschlag «neu», feste Wahl «S<marke des Satzes>», belegt in der Box «S<marke aus dem Raster>».
//   - boxLeiste(): bei markiertem Würfel pflanzungen in der Folge von wuerfelBelegung().belegt.
//   SatzEingabe.wuerfel?: number[] (feste Wahl); die Verstösse in saatEingabePruefen() tragen feld 'wuerfel' und die
//   Gründe wörtlich aus Plan 388 («Würfel 1.1 in A3 ist belegt», «Würfel 1.3 in A3 ist zweimal gewählt», «Würfel 26
//   liegt ausserhalb von A3 (5 × 5)», «Prairie Fire: Würfel wählen», «Prairie Fire: Würfel nur mit Anzuchtbox»,
//   «Rucola: Direktsaat ohne Würfel», «Prairie Fire: 3 Schwämme, aber 2 Würfel gewählt», «Prairie Fire: 2 Würfel für
//   3 Zieltöpfe»). Die Raster-Angabe im Grund «ausserhalb» ist «Reihen × Plätze je Reihe» («6 × 4», «1 × 30»).
//
// Abweichung vom Plan (A12): «Keimung prüfen» hängt an keimungOffen() (offene Schwämme), nicht am Saatdatum. Die
// Fixture-Option `nichtFaellig` setzt Vilma deshalb in die Phase Anzucht; der Test «WS-AK3 Fixture …» prüft das.
import { describe, expect, it } from 'vitest';
import { netztopfId, platzId } from '../fixtures/regal.ts';
import { ANLAGE_R, SORTE } from '../fixtures/saeen.ts';
import {
  A3,
  a3MitVilma,
  belegen,
  PFLANZUNG_W,
  rasterSetzen,
  SATZ_W,
  SORTE_W,
  WAHL_JETZT,
} from '../fixtures/wuerfelwahl.ts';
import { wuerfelBelegung, wuerfelRaster, wuerfelVergeben } from '../../src/domain/anzucht/wuerfel.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { keimungOffen } from '../../src/domain/pflanzung/keimung.ts';
import {
  saatEingabePruefen,
  saatVorgang,
  saatVorschlag,
  type SaatEingabe,
  type SatzEingabe,
} from '../../src/domain/pflanzung/saeen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import type { Teile } from '../fixtures/regal.ts';

const Z = ZEITZONE;
const BEGONNEN = new Date('2027-01-07T07:58:30Z');
const R55 = { reihen: 5, plaetzeJeReihe: 5 };

/** das neue Modul; fehlt es, scheitert nur der Test, der es braucht */
const wahlModul = () => import('../../src/domain/anzucht/wuerfelwahl.ts');

function neueIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `5c000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  };
}

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang, tabelle: string) =>
  v.filter((s): s is Neu => s.art === 'neu' && s.tabelle === tabelle).map((s) => s.felder);

/** Satz mit fester Wahl; `wuerfel` ist neu in SatzEingabe (Plan 388) */
const satz = (e: Record<string, unknown>): SatzEingabe =>
  ({ zieltopfIds: [], kulturform: 'dauerkultur_frucht', ...e }) as unknown as SatzEingabe;

const prairie = (e: Record<string, unknown> = {}) => satz({ sorteId: SORTE_W.prairie, boxPlatzId: A3, ...e });
const cayenne = (e: Record<string, unknown> = {}) => satz({ sorteId: SORTE.cayenne, boxPlatzId: A3, ...e });

function eingabe(saetze: SatzEingabe[], e: Partial<SaatEingabe> = {}): SaatEingabe {
  return {
    anlageId: ANLAGE_R,
    einstieg: 'gefaess',
    begonnenAm: BEGONNEN,
    saatdatum: '2027-01-07',
    saetze,
    ...e,
  };
}

const vorschlag = (t: Teile, e: SaatEingabe) => saatVorschlag(t, e, WAHL_JETZT, Z);
const pruefen = (t: Teile, e: SaatEingabe) => saatEingabePruefen(t, e, WAHL_JETZT, Z);
const vorgang = (t: Teile, e: SaatEingabe) => saatVorgang(t, e, neueIds(), WAHL_JETZT, Z);

/** Würfelnummern der Pflanzungen je Sorte des Vorgangs */
function wuerfelJeSorte(v: Vorgang): Record<string, (number | null)[]> {
  const aus: Record<string, (number | null)[]> = {};
  for (const s of neue(v, 'satz'))
    aus[String(s['sorte_id'])] = neue(v, 'pflanzung')
      .filter((p) => p['satz_id'] === s['id'])
      .map((p) => (p['wuerfel_nr'] ?? null) as number | null);
  return aus;
}

/** fester Startwert für die Gegenprobe (mulberry32) */
function zufall(start: number): () => number {
  let a = start >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Fixture

describe('Fixture des Auftrags (Plan 388 A12)', () => {
  it('WS-AK3 Fixture: Keimprüfung von Vilma offen; mit nichtFaellig nicht offen, Vilma bleibt in der Box auf 1.1 und 1.2', () => {
    expect(keimungOffen(a3MitVilma(), SATZ_W.vilma, WAHL_JETZT, Z)).toBe(true);
    const t = a3MitVilma({ nichtFaellig: true, ohneWuerfelplatz: true });
    expect(keimungOffen(t, SATZ_W.vilma, WAHL_JETZT, Z)).toBe(false);
    expect(keimungOffen(t, SATZ_W.cayenne, WAHL_JETZT, Z)).toBe(true);
    const b = wuerfelBelegung(t, A3);
    expect(b.belegt.map((x) => [x.nr, x.sorte])).toEqual([
      [1, 'Tomate Vilma F1'],
      [2, 'Tomate Vilma F1'],
    ]);
    expect(b.ohneNummer.map((x) => x.satzId)).toEqual([SATZ_W.cayenne, SATZ_W.cayenne]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WS-AK5 feste Wahl

describe('WS-AK5 Säen mit gewählten Würfeln (R6.4 ergänzt)', () => {
  it('WS-AK5 Wahl [3, 4] in A3 bestimmt Box A3, Würfel 1.3 bis 1.4 und 2 Schwämme; saatVorgang schreibt anzahl_schwaemme 2, wuerfel_nr 3 und 4, schwaemme_vorschlag = Vorschlag', () => {
    const t = a3MitVilma();
    const e = eingabe([prairie({ wuerfel: [3, 4] })]);
    expect(pruefen(t, e)).toEqual([]);
    const [s] = vorschlag(t, e).saetze;
    expect(s?.box?.platzId).toBe(A3);
    expect(s?.wuerfel).toEqual([3, 4]);
    expect(s?.wuerfelText).toBe('1.3 bis 1.4');
    expect(s?.schwaemme).toBe(2);
    expect(s?.vorschlag.schwaemme).toBe(2);

    const v = vorgang(t, e);
    const [satzZeile] = neue(v, 'satz');
    expect(satzZeile).toMatchObject({
      sorte_id: SORTE_W.prairie,
      anzuchtort_platz_id: A3,
      anzahl_schwaemme: 2,
      schwaemme_vorschlag: 2,
    });
    expect(neue(v, 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([3, 4]);
    expect(neue(v, 'reservierung')).toEqual([]);
  });

  it('WS-AK5 Wahl [5, 3, 4] (drei Würfel, unsortiert): 3 Schwämme, Vorschlag bleibt 2, wuerfel_nr aufsteigend 3, 4, 5', () => {
    const t = a3MitVilma();
    const e = eingabe([prairie({ wuerfel: [5, 3, 4] })]);
    expect(pruefen(t, e)).toEqual([]);
    const [s] = vorschlag(t, e).saetze;
    expect(s?.schwaemme).toBe(3);
    expect(s?.vorschlag.schwaemme).toBe(2);
    expect(s?.wuerfelText).toBe('1.3 bis 1.5');
    const v = vorgang(t, e);
    expect(neue(v, 'satz')[0]).toMatchObject({ anzahl_schwaemme: 3, schwaemme_vorschlag: 2 });
    expect(neue(v, 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([3, 4, 5]);
    expect(neue(v, 'pflanzvorgang')[0]?.['anzahl_pflanzungen']).toBe(3);
  });

  it('WS-AK5 Wahl mit schwaemme gleich der Würfelzahl ist gültig', () => {
    const t = a3MitVilma();
    const e = eingabe([prairie({ wuerfel: [3, 4], schwaemme: 2 })]);
    expect(pruefen(t, e)).toEqual([]);
    expect(neue(vorgang(t, e), 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([3, 4]);
  });

  it('WS-AK5 Wahl in A3 für eine Lichtkeimer-Sorte hält A3 mit Hinweis «Lichtkeimer: Box A1 empfohlen», ohne Verstoss', () => {
    const t = a3MitVilma();
    const e = eingabe([satz({ sorteId: SORTE.lollo, kulturform: 'kopf', boxPlatzId: A3, wuerfel: [3, 4] })]);
    expect(pruefen(t, e)).toEqual([]);
    const v = vorschlag(t, e);
    expect(v.saetze[0]?.box?.platzId).toBe(A3);
    expect(v.saetze[0]?.wuerfel).toEqual([3, 4]);
    expect(v.hinweise).toContain('Lichtkeimer: Box A1 empfohlen');
    const g = vorgang(t, e);
    expect(neue(g, 'satz')[0]?.['anzuchtort_platz_id']).toBe(A3);
    expect(neue(g, 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([3, 4]);
  });

  describe('WS-AK5 Prüfung weist ab, saatVorgang liefert dann []', () => {
    const faelle: [string, () => { t: Teile; e: SaatEingabe }, string][] = [
      [
        'belegt (1.1 neben Vilma)',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [1, 3] })]) }),
        'Würfel 1.1 in A3 ist belegt',
      ],
      [
        'doppelt im Satz',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [3, 3] })]) }),
        'Würfel 1.3 in A3 ist zweimal gewählt',
      ],
      [
        'doppelt zwischen zwei Sätzen in A3',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [3, 4] }), cayenne({ wuerfel: [4, 5] })]) }),
        'Würfel 1.4 in A3 ist zweimal gewählt',
      ],
      [
        'ausserhalb 0',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [0] })]) }),
        'Würfel 0 liegt ausserhalb von A3 (5 × 5)',
      ],
      [
        'ausserhalb 26',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [26] })]) }),
        'Würfel 26 liegt ausserhalb von A3 (5 × 5)',
      ],
      [
        'ausserhalb 2.5',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [2.5] })]) }),
        'Würfel 2.5 liegt ausserhalb von A3 (5 × 5)',
      ],
      [
        'ausserhalb in 6 × 4 die 25',
        () => {
          const t = a3MitVilma();
          rasterSetzen(t, 'A3', { reihen: 6, plaetze_je_reihe: 4, platzzahl: 24 });
          return { t, e: eingabe([prairie({ wuerfel: [25] })]) };
        },
        'Würfel 25 liegt ausserhalb von A3 (6 × 4)',
      ],
      [
        'leer',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [] })]) }),
        'Chili Prairie Fire: Würfel wählen',
      ],
      [
        'ohne Box',
        () => ({ t: a3MitVilma(), e: eingabe([satz({ sorteId: SORTE_W.prairie, wuerfel: [3, 4] })]) }),
        'Chili Prairie Fire: Würfel nur mit Anzuchtbox',
      ],
      [
        'Direktsaat mit Wahl',
        () => ({
          t: a3MitVilma(),
          e: eingabe(
            [
              satz({
                sorteId: SORTE.rucola,
                kulturform: 'babyleaf',
                boxPlatzId: A3,
                zieltopfIds: ['3.1.1', '3.1.2', '3.1.3'].map((k) => netztopfId(k)),
                wuerfel: [3, 4, 5],
              }),
            ],
            { zielPlatzId: platzId('3.1') },
          ),
        }),
        'Rucola: Direktsaat ohne Würfel',
      ],
      [
        'Schwämme ungleich Würfelzahl',
        () => ({ t: a3MitVilma(), e: eingabe([prairie({ wuerfel: [3, 4], schwaemme: 3 })]) }),
        'Chili Prairie Fire: 3 Schwämme, aber 2 Würfel gewählt',
      ],
      [
        'weniger Würfel als Zieltöpfe',
        () => ({
          t: a3MitVilma(),
          e: eingabe(
            [
              prairie({
                wuerfel: [3, 4],
                zieltopfIds: ['2.1.1', '2.1.2', '2.1.3'].map((k) => netztopfId(k)),
              }),
            ],
            { zielPlatzId: platzId('2.1') },
          ),
        }),
        'Chili Prairie Fire: 2 Würfel für 3 Zieltöpfe',
      ],
    ];
    for (const [fall, bauen, grund] of faelle)
      it(`WS-AK5 ${fall}: «${grund}»`, () => {
        const { t, e } = bauen();
        expect(pruefen(t, e)).toContainEqual({ feld: 'wuerfel', grund });
        expect(vorgang(t, e)).toEqual([]);
      });
  });

  it('WS-AK5 dieselbe Nummer in zwei verschiedenen Boxen ist gültig', () => {
    const t = a3MitVilma();
    const e = eingabe([
      prairie({ wuerfel: [3, 4] }),
      satz({ sorteId: SORTE.lollo, kulturform: 'kopf', boxPlatzId: platzId('A1'), wuerfel: [3, 4] }),
    ]);
    expect(pruefen(t, e)).toEqual([]);
    expect(wuerfelJeSorte(vorgang(t, e))).toEqual({ [SORTE_W.prairie]: [3, 4], [SORTE.lollo]: [3, 4] });
  });

  it('WS-AK5 RF Pflanzungen ohne Würfelplatz belegen keinen Würfel; ein doppelt belegter Würfel ist belegt; ein nach dem Wählen belegter Würfel wird abgewiesen', () => {
    // ohne Würfelplatz: Cayenne in A3 ohne wuerfel_nr hält 1.3 und 1.4 nicht besetzt
    const ohne = a3MitVilma({ ohneWuerfelplatz: true });
    const e = eingabe([prairie({ wuerfel: [3, 4] })]);
    expect(pruefen(ohne, e)).toEqual([]);
    expect(neue(vorgang(ohne, e), 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([3, 4]);

    // doppelt belegter Würfel 1.5 (zwei Säen-Vorgänge vor dem Nachladen, Plan 319 A10)
    const doppelt = a3MitVilma();
    belegen(doppelt, { satzNr: 50, sorteId: SORTE.cayenne, nummern: [5] });
    belegen(doppelt, { satzNr: 51, sorteId: SORTE.rucola, nummern: [5] });
    const e5 = eingabe([prairie({ wuerfel: [5] })]);
    expect(pruefen(doppelt, e5)).toContainEqual({ feld: 'wuerfel', grund: 'Würfel 1.5 in A3 ist belegt' });
    expect(vorgang(doppelt, e5)).toEqual([]);

    // nach dem Wählen nachgeladen: 1.3 ist inzwischen belegt
    const nachher = a3MitVilma();
    const gewaehlt = eingabe([prairie({ wuerfel: [3, 4] })]);
    expect(pruefen(nachher, gewaehlt)).toEqual([]);
    belegen(nachher, { satzNr: 52, sorteId: SORTE.cayenne, nummern: [3] });
    expect(pruefen(nachher, gewaehlt)).toContainEqual({
      feld: 'wuerfel',
      grund: 'Würfel 1.3 in A3 ist belegt',
    });
    expect(vorgang(nachher, gewaehlt)).toEqual([]);
  });

  it('WS-AK5 RF Raster 6 × 4: Würfel 24 gültig, 25 ausserhalb; Raster 1 × 30 (Platzzahl 30) nach rasterVon()', () => {
    const t = a3MitVilma();
    rasterSetzen(t, 'A3', { reihen: 6, plaetze_je_reihe: 4, platzzahl: 24 });
    const e24 = eingabe([prairie({ wuerfel: [24] })]);
    expect(pruefen(t, e24)).toEqual([]);
    expect(vorschlag(t, e24).saetze[0]?.wuerfelText).toBe('6.4');
    expect(pruefen(t, eingabe([prairie({ wuerfel: [25] })]))).toContainEqual({
      feld: 'wuerfel',
      grund: 'Würfel 25 liegt ausserhalb von A3 (6 × 4)',
    });

    const lang = a3MitVilma();
    rasterSetzen(lang, 'A3', { reihen: null, plaetze_je_reihe: null, platzzahl: 30 });
    const e30 = eingabe([prairie({ wuerfel: [30] })]);
    expect(pruefen(lang, e30)).toEqual([]);
    expect(vorschlag(lang, e30).saetze[0]?.wuerfelText).toBe('1.30');
    expect(pruefen(lang, eingabe([prairie({ wuerfel: [31] })]))).toContainEqual({
      feld: 'wuerfel',
      grund: 'Würfel 31 liegt ausserhalb von A3 (1 × 30)',
    });
  });

  it('WS-AK5 TO2 dieselbe Eingabe mit Wahl ergibt zweimal denselben Vorgang', () => {
    const t = a3MitVilma();
    const e = eingabe([prairie({ wuerfel: [3, 4] })]);
    const a = vorgang(t, e);
    expect(a.length).toBeGreaterThan(0);
    expect(vorgang(t, structuredClone(e))).toEqual(a);
  });

  it('WS-AK5 wuerfelPruefen: belegt, doppelt (im Satz und schon gewählt), ausserhalb, je Nummer ein Grund', async () => {
    const { wuerfelPruefen } = await wahlModul();
    const belegt = new Set([1, 2]);
    const keine = new Set<number>();
    expect(wuerfelPruefen([3, 4], R55, belegt, keine)).toEqual([]);
    expect(wuerfelPruefen([1, 3], R55, belegt, keine)).toEqual([{ nr: 1, grund: 'belegt' }]);
    expect(wuerfelPruefen([3, 3], R55, belegt, keine)).toEqual([{ nr: 3, grund: 'doppelt' }]);
    expect(wuerfelPruefen([4], R55, belegt, new Set([4]))).toEqual([{ nr: 4, grund: 'doppelt' }]);
    expect(wuerfelPruefen([0, 26, 2.5], R55, belegt, keine)).toEqual([
      { nr: 0, grund: 'ausserhalb' },
      { nr: 26, grund: 'ausserhalb' },
      { nr: 2.5, grund: 'ausserhalb' },
    ]);
    expect(wuerfelPruefen([25], { reihen: 6, plaetzeJeReihe: 4 }, keine, keine)).toEqual([
      { nr: 25, grund: 'ausserhalb' },
    ]);
    expect(wuerfelPruefen([24], { reihen: 6, plaetzeJeReihe: 4 }, keine, keine)).toEqual([]);
    expect(wuerfelPruefen([1], R55, belegt, new Set([1]))).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WS-AK6 Vorschlag ohne Wahl unverändert, Wahl und Vorschlag zusammen

describe('WS-AK6 Vorschlag nach R6.4 bleibt, feste Wahl geht vor', () => {
  it('WS-AK6 ohne Wahl unverändert: Prairie Fire neben Vilma erhält 2.1 und 2.2 (R6.4, ganz freie Reihe zuerst)', () => {
    const t = a3MitVilma();
    const e = eingabe([prairie()]);
    expect(pruefen(t, e)).toEqual([]);
    const [s] = vorschlag(t, e).saetze;
    expect(s?.box?.platzId).toBe(A3);
    expect(s?.schwaemme).toBe(2);
    expect(s?.wuerfel).toEqual([6, 7]);
    expect(s?.wuerfelText).toBe('2.1 bis 2.2');
    expect(neue(vorgang(t, e), 'pflanzung').map((p) => p['wuerfel_nr'])).toEqual([6, 7]);
  });

  it('WS-AK6 ohne Wahl: Gegenprobe gegen wuerfelVergeben() für zufällige Belegungen (fester Startwert)', () => {
    const z = zufall(388);
    for (let lauf = 0; lauf < 40; lauf += 1) {
      const t = a3MitVilma();
      const belegt = new Set([1, 2]);
      const extra = Array.from({ length: 25 }, (_, i) => i + 1).filter((n) => !belegt.has(n) && z() < 0.4);
      if (extra.length > 0) belegen(t, { satzNr: 60, sorteId: SORTE.rucola, nummern: extra });
      for (const n of extra) belegt.add(n);
      const schwaemme = 1 + Math.floor(z() * 6);
      const [s] = vorschlag(t, eingabe([prairie({ schwaemme })])).saetze;
      const erwartet = wuerfelVergeben(R55, belegt, schwaemme);
      expect(s?.wuerfel ?? [], `Lauf ${String(lauf)}: belegt ${[...belegt].join(',')}`).toEqual(erwartet);
    }
  });

  it('WS-AK6 Satz 1 ohne Wahl, Satz 2 mit Wahl [6, 7]: Satz 1 weicht aus; vertauschte Eingabefolge ergibt dieselben Würfel je Sorte', () => {
    const t = a3MitVilma();
    const erwartet = { [SORTE.cayenne]: [11, 12], [SORTE_W.prairie]: [6, 7] };
    for (const saetze of [
      [cayenne(), prairie({ wuerfel: [6, 7] })],
      [prairie({ wuerfel: [6, 7] }), cayenne()],
    ]) {
      const e = eingabe(saetze);
      expect(pruefen(t, e)).toEqual([]);
      const jeSorte = Object.fromEntries(vorschlag(t, e).saetze.map((s) => [s.sorteId, s.wuerfel]));
      expect(jeSorte).toEqual(erwartet);
      expect(wuerfelJeSorte(vorgang(t, e))).toEqual(erwartet);
    }
  });

  it('WS-AK6 zwei Sorten in einer Reihe sind gültig: Prairie Fire [3, 4] neben Vilma; zwei neue Sätze [1, 2] und [3, 4] in leerer Box', () => {
    const t = a3MitVilma();
    const neben = eingabe([prairie({ wuerfel: [3, 4] })]);
    expect(pruefen(t, neben)).toEqual([]);
    expect(wuerfelJeSorte(vorgang(t, neben))).toEqual({ [SORTE_W.prairie]: [3, 4] });

    const a4 = platzId('A4');
    const leer = eingabe([
      prairie({ boxPlatzId: a4, wuerfel: [1, 2] }),
      cayenne({ boxPlatzId: a4, wuerfel: [3, 4] }),
    ]);
    expect(pruefen(t, leer)).toEqual([]);
    const v = vorgang(t, leer);
    expect(wuerfelJeSorte(v)).toEqual({ [SORTE_W.prairie]: [1, 2], [SORTE.cayenne]: [3, 4] });
    for (const s of neue(v, 'satz')) expect(s['anzuchtort_platz_id']).toBe(a4);
  });

  it('WS-AK6 naechsteWahl: ohne Wahl + 3 → [3]; [3] + 4 → [3, 4]; [3, 4] + 3 → [4]; [4] + 4 → []; Eingabe unverändert (eingefroren)', async () => {
    const { naechsteWahl } = await wahlModul();
    expect(naechsteWahl(undefined, 3)).toEqual([3]);
    expect(naechsteWahl([3], 4)).toEqual([3, 4]);
    expect(naechsteWahl([3, 4], 3)).toEqual([4]);
    expect(naechsteWahl([4], 4)).toEqual([]);
    expect(naechsteWahl([], 7)).toEqual([7]);
    // aufsteigend, ohne Doppel
    expect(naechsteWahl([5, 9], 2)).toEqual([2, 5, 9]);
    const fest = Object.freeze([3, 4]);
    expect(naechsteWahl(fest, 5)).toEqual([3, 4, 5]);
    expect(fest).toEqual([3, 4]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WS-AK4 Zustände der Würfel beim Säen

describe('WS-AK4 saatRasterWahl', () => {
  /** A3 mit Vilma auf 1.1 und 1.2 und zusätzlich Cayenne auf 1.2 (doppelt belegt) */
  function basis() {
    const t = a3MitVilma();
    belegen(t, { satzNr: 53, sorteId: SORTE.cayenne, nummern: [2] });
    return wuerfelRaster(t, A3);
  }
  const saetze = [
    { marke: 1, sorte: 'Prairie Fire', nummern: [3, 4], fest: true },
    { marke: 2, sorte: 'Cayenne', nummern: [6, 7], fest: false },
  ];

  it('WS-AK4 saatRasterWahl: belegt nicht antippbar mit Sorte im Namen; fremde Wahl und fremder Vorschlag nicht antippbar; eigener Vorschlag und eigene Wahl antippbar; doppelt belegt nennt beide Sorten; Länge = Reihen × Plätze', async () => {
    const { saatRasterWahl } = await wahlModul();
    const b = basis();
    const cayenneAktiv = saatRasterWahl({ basis: b, saetze, aktiv: 2 });
    expect(cayenneAktiv).toHaveLength(25);
    expect(cayenneAktiv.map((w) => w.nr)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    const w = (liste: typeof cayenneAktiv, nr: number) => liste.find((x) => x.nr === nr);

    expect(w(cayenneAktiv, 1)).toMatchObject({
      art: 'belegt',
      antippbar: false,
      name: 'Würfel 1.1, Tomate Vilma F1',
      text: '1.1',
    });
    const doppelt = w(cayenneAktiv, 2);
    expect(doppelt).toMatchObject({ art: 'belegt', antippbar: false });
    expect(doppelt?.name).toMatch(/^Würfel 1\.2, /);
    expect(doppelt?.name).toContain('Tomate Vilma F1');
    expect(doppelt?.name).toContain('Chili Cayenne');
    expect(w(cayenneAktiv, 3)).toMatchObject({
      art: 'fremd',
      antippbar: false,
      name: 'Würfel 1.3, gewählt für Prairie Fire',
    });
    expect(w(cayenneAktiv, 6)).toMatchObject({
      art: 'vorschlag',
      antippbar: true,
      name: 'Würfel 2.1, neu für Cayenne',
      marke: 'neu',
    });
    expect(w(cayenneAktiv, 5)).toMatchObject({ art: 'frei', antippbar: true, name: 'Würfel 1.5, frei' });

    const prairieAktiv = saatRasterWahl({ basis: b, saetze, aktiv: 1 });
    expect(w(prairieAktiv, 3)).toMatchObject({
      art: 'wahl',
      antippbar: true,
      name: 'Würfel 1.3, gewählt für Prairie Fire',
      marke: 'S1',
    });
    expect(w(prairieAktiv, 4)).toMatchObject({ art: 'wahl', antippbar: true });
    expect(w(prairieAktiv, 6)).toMatchObject({
      art: 'fremd',
      antippbar: false,
      name: 'Würfel 2.1, neu für Cayenne',
    });
    expect(w(prairieAktiv, 1)).toMatchObject({ art: 'belegt', antippbar: false });

    // nur freie Würfel und Würfel des aktiven Satzes sind antippbar
    for (const x of cayenneAktiv)
      expect(x.antippbar, x.name).toBe(x.art === 'frei' || x.art === 'vorschlag' || x.art === 'wahl');
  });

  it('WS-AK4 saatRasterWahl: belegte Würfel bleiben belegt, auch wenn ein Satz sie in nummern führt', async () => {
    const { saatRasterWahl } = await wahlModul();
    const liste = saatRasterWahl({
      basis: basis(),
      saetze: [{ marke: 1, sorte: 'Prairie Fire', nummern: [1, 3], fest: true }],
      aktiv: 1,
    });
    expect(liste.find((x) => x.nr === 1)).toMatchObject({ art: 'belegt', antippbar: false });
    expect(liste.find((x) => x.nr === 3)).toMatchObject({ art: 'wahl', antippbar: true });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WS-AK3 Box-Maske: Raster und Leiste unten

describe('WS-AK3 Box-Maske', () => {
  it('WS-AK3 boxRasterWahl: freie Würfel antippbar, gewählt mit «frei, gewählt» und gedrückt; belegte antippbar mit Marke «S1», gedrückt nur markiert', async () => {
    const { boxRasterWahl } = await wahlModul();
    const b = wuerfelRaster(a3MitVilma(), A3);
    const liste = boxRasterWahl({ basis: b, gewaehlt: [3, 4], markiert: undefined });
    expect(liste).toHaveLength(25);
    const w = (l: typeof liste, nr: number) => l.find((x) => x.nr === nr);
    expect(w(liste, 3)).toMatchObject({
      antippbar: true,
      gedrueckt: true,
      name: 'Würfel 1.3, frei, gewählt',
    });
    expect(w(liste, 5)).toMatchObject({ antippbar: true, name: 'Würfel 1.5, frei' });
    expect(w(liste, 5)?.gedrueckt ?? false).toBe(false);
    expect(w(liste, 1)).toMatchObject({
      art: 'belegt',
      antippbar: true,
      name: 'Würfel 1.1, Tomate Vilma F1',
      marke: 'S1',
    });
    expect(w(liste, 1)?.gedrueckt ?? false).toBe(false);

    const markiert = boxRasterWahl({ basis: b, gewaehlt: [], markiert: 1 });
    expect(w(markiert, 1)).toMatchObject({ gedrueckt: true, name: 'Würfel 1.1, Tomate Vilma F1' });
    expect(w(markiert, 2)?.gedrueckt ?? false).toBe(false);
    for (const x of markiert) expect(x.antippbar, x.name).toBe(true);
  });

  it('WS-AK3 boxLeiste: ohne Wahl «saeen»; zwei freie «2 Würfel säen», einer «1 Würfel säen»; markierter belegter Würfel mit Pflanzung und Satz; doppelt belegt mit zwei Pflanzungen; gewählter, inzwischen belegter Würfel fällt weg', async () => {
    const { boxLeiste } = await wahlModul();
    const t = a3MitVilma();
    const belegung = wuerfelBelegung(t, A3);
    expect(boxLeiste({ belegung, gewaehlt: [], markiert: undefined })).toEqual({ art: 'saeen' });
    expect(boxLeiste({ belegung, gewaehlt: [3, 4], markiert: undefined })).toEqual({
      art: 'waehlen',
      nummern: [3, 4],
      text: '2 Würfel säen',
    });
    expect(boxLeiste({ belegung, gewaehlt: [4], markiert: undefined })).toEqual({
      art: 'waehlen',
      nummern: [4],
      text: '1 Würfel säen',
    });
    expect(boxLeiste({ belegung, gewaehlt: [], markiert: 1 })).toEqual({
      art: 'belegt',
      nr: 1,
      titel: 'Würfel 1.1',
      // Plan 389: je Pflanzung zusätzlich verschiebbar
      pflanzungen: [
        expect.objectContaining({
          pflanzungId: PFLANZUNG_W.vilma11,
          satzId: SATZ_W.vilma,
          sorte: 'Tomate Vilma F1',
        }),
      ],
    });

    // doppelt belegter Würfel 1.2: beide Pflanzungen
    const doppelt = a3MitVilma();
    const [cay] = belegen(doppelt, { satzNr: 54, sorteId: SORTE.cayenne, nummern: [2] });
    const l2 = boxLeiste({ belegung: wuerfelBelegung(doppelt, A3), gewaehlt: [], markiert: 2 });
    expect(l2).toMatchObject({ art: 'belegt', nr: 2, titel: 'Würfel 1.2' });
    expect(l2.art === 'belegt' ? l2.pflanzungen : []).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          pflanzungId: PFLANZUNG_W.vilma12,
          satzId: SATZ_W.vilma,
          sorte: 'Tomate Vilma F1',
        }),
        expect.objectContaining({
          pflanzungId: cay,
          satzId: expect.any(String) as unknown,
          sorte: 'Chili Cayenne',
        }),
      ]),
    );
    expect(l2.art === 'belegt' ? l2.pflanzungen : []).toHaveLength(2);

    // gewählt, inzwischen belegt oder ausserhalb (A8): fällt weg, die Leiste zählt neu
    expect(boxLeiste({ belegung, gewaehlt: [1, 3], markiert: undefined })).toEqual({
      art: 'waehlen',
      nummern: [3],
      text: '1 Würfel säen',
    });
    expect(boxLeiste({ belegung, gewaehlt: [3, 26], markiert: undefined })).toEqual({
      art: 'waehlen',
      nummern: [3],
      text: '1 Würfel säen',
    });
    expect(boxLeiste({ belegung, gewaehlt: [2], markiert: undefined })).toEqual({ art: 'saeen' });
  });
});
