// Würfel in der Anzuchtbox verschieben (Issue #389, Plan 389 Testliste Unit, Entscheid 0058 Punkt 7; WV-AK2, WV-AK3;
// R6.1, R6.3, R6.4, R8.3; 8.1 Regel 2). Fall aus tests/fixtures/wuerfelort.ts: A3 mit Vilma F1 auf 1.1 und 1.2, Vilma
// von 1.1 auf 2.4 (Würfel 9). Injizierte Uhr VERSCHIEB_JETZT (Do 7.1.2027 09:00 Zürich), Zeitzone Europe/Zurich.
//
// Vertrag (Plan 389 «Signaturen und Datenfluss»; vom Testentwickler festgelegt, wo der Plan offen ist):
//   src/domain/anzucht/wuerfelort.ts (neu) wird je Test dynamisch geladen: wuerfelVerschiebenPruefen(teile, e):
//   Verstoss[] und wuerfelVerschiebenVorgang(teile, e, ids, jetzt, zeitzone): { vorgang, text } mit
//   e = { pflanzungId, boxPlatzId, nachNr }. Geprüft werden nur die Gründe (grund), nicht das Feld.
//   src/domain/anzucht/wuerfel.ts: aktuelleWuerfel(teile): ReadonlyMap<pflanzungId, number | undefined>.
//   src/domain/anzucht/wuerfelwahl.ts: verschiebRasterWahl({ basis, von }) und boxLeiste({ …, verschieben }).
// Gründe wörtlich aus Plan 389: «Pflanze ist nicht mehr in A3», «Würfel 26 liegt ausserhalb von A3 (5 × 5)», «Würfel
// 2.4 in A3 ist belegt», «Pflanze steht schon auf 2.4», «Cayenne hat keinen Würfelplatz» (Plan 389 A5, Entscheid des
// Leads: Pflanzen ohne Würfelplatz lassen sich nicht verschieben).
import { describe, expect, it } from 'vitest';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, SORTE } from '../fixtures/saeen.ts';
import { A3, a3MitVilma, belegen, PFLANZUNG_W, SATZ_W, SORTE_W } from '../fixtures/wuerfelwahl.ts';
import {
  a3Verschoben,
  VERSCHIEB_JETZT,
  verschiebungenDazu,
  W,
  wuerfelEreignisId,
} from '../fixtures/wuerfelort.ts';
import * as wuerfel from '../../src/domain/anzucht/wuerfel.ts';
import { keimRasterZuordnung } from '../../src/domain/anzucht/keimraster.ts';
import { boxBelegung, pflanzungenInBox, stationsBelegung } from '../../src/domain/anzucht/kapazitaet.ts';
import {
  rueckgaengigVorgang,
  vorgangPruefen,
  type Schritt,
  type Vorgang,
} from '../../src/domain/datenpfad/erfassung.ts';
import { keimBoxVorgang } from '../../src/domain/pflanzung/keimbox.ts';
import { keimAnsicht, wiederherstellenVorgang } from '../../src/domain/pflanzung/keimung.ts';
import {
  gueltigeWahl,
  saatEingabePruefen,
  saatVorschlag,
  type SaatEingabe,
  type SatzEingabe,
} from '../../src/domain/pflanzung/saeen.ts';
import { pflanzenVerlauf, teileNach } from '../../src/domain/phasen/ende.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';

const Z = ZEITZONE;
const JETZT = VERSCHIEB_JETZT;
const BEGONNEN = new Date('2027-01-07T07:58:30Z');
const R55 = { reihen: 5, plaetzeJeReihe: 5 };
const V11 = PFLANZUNG_W.vilma11;
const V12 = PFLANZUNG_W.vilma12;

/** das neue Modul; fehlt es, scheitert nur der Test, der es braucht */
const ortModul = () => import('../../src/domain/anzucht/wuerfelort.ts');
const wahlModul = () => import('../../src/domain/anzucht/wuerfelwahl.ts');

/** Teile in der Form der Domäne (auch nach teileNach()) */
type DomTeile = Parameters<typeof teileNach>[0];

/** aktueller Würfel einer Pflanzung (neue Funktion in wuerfel.ts) */
const aktuell = (t: DomTeile, pflanzungId: string) => wuerfel.aktuelleWuerfel(t).get(pflanzungId);

function neueIds(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `5c389000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  };
}

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang) => v.filter((s): s is Neu => s.art === 'neu');

/** tief eingefroren: die Funktionen dürfen die Teile nicht ändern */
function einfrieren<T>(x: T): T {
  if (x && typeof x === 'object') {
    for (const w of Object.values(x as Record<string, unknown>)) einfrieren(w);
    Object.freeze(x);
  }
  return x;
}

const satz = (e: Record<string, unknown>): SatzEingabe =>
  ({ zieltopfIds: [], kulturform: 'dauerkultur_frucht', ...e }) as unknown as SatzEingabe;
const prairie = (e: Record<string, unknown> = {}) => satz({ sorteId: SORTE_W.prairie, boxPlatzId: A3, ...e });
const eingabe = (saetze: SatzEingabe[]): SaatEingabe => ({
  anlageId: ANLAGE_R,
  einstieg: 'gefaess',
  begonnenAm: BEGONNEN,
  saatdatum: '2027-01-07',
  saetze,
});

const zustandVon = (t: DomTeile, pflanzungId: string) =>
  ((t?.['v_pflanzung_zustand'] ?? []) as Record<string, unknown>[]).find(
    (z) => z['pflanzung_id'] === pflanzungId,
  );

/** Vilma von 1.1 auf 2.4 verschoben */
const verschoben = () => a3Verschoben([{ von: W.w11, nach: W.w24 }]);

// ---------------------------------------------------------------------------------------------------------------
// WV-AK2 aktueller Würfel aus dem Ereignis

describe('WV-AK2 aktueller Würfel (R6.3)', () => {
  it('WV-AK2 aktueller Würfel folgt dem jüngsten nicht stornierten wuerfel_verschieben, pflanzung.wuerfel_nr bleibt 1 (Teile eingefroren)', () => {
    const t = einfrieren(verschoben());
    expect(aktuell(t, V11)).toBe(W.w24);
    expect(aktuell(t, V12)).toBe(W.w12);
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === V11);
    expect(p?.['wuerfel_nr']).toBe(W.w11);
    // ohne Ereignis gilt der Startplatz
    expect(aktuell(a3MitVilma(), V11)).toBe(W.w11);
  });

  it('WV-AK2 zweimal verschoben 1.1 → 2.4 → 3.1: aktuell 3.1; Storno des letzten → 2.4; Storno des mittleren → 3.1 bleibt; beide storniert → 1.1', () => {
    expect(
      aktuell(
        a3Verschoben([
          { von: W.w11, nach: W.w24 },
          { von: W.w24, nach: W.w31 },
        ]),
        V11,
      ),
    ).toBe(W.w31);
    expect(
      aktuell(
        a3Verschoben([
          { von: W.w11, nach: W.w24 },
          { von: W.w24, nach: W.w31, storniert: true },
        ]),
        V11,
      ),
    ).toBe(W.w24);
    expect(
      aktuell(
        a3Verschoben([
          { von: W.w11, nach: W.w24, storniert: true },
          { von: W.w24, nach: W.w31 },
        ]),
        V11,
      ),
    ).toBe(W.w31);
    expect(
      aktuell(
        a3Verschoben([
          { von: W.w11, nach: W.w24, storniert: true },
          { von: W.w24, nach: W.w31, storniert: true },
        ]),
        V11,
      ),
    ).toBe(W.w11);
  });

  it('WV-AK2 RF Ereignis mit box_platz_id einer anderen Box zählt nicht (Startplatz); Nummer ausserhalb des Rasters ergibt keinen Würfel im Raster', () => {
    const fremd = a3Verschoben([{ von: W.w11, nach: W.w24, boxPlatzId: platzId('A1') }]);
    expect(aktuell(fremd, V11)).toBe(W.w11);
    expect([...wuerfel.belegteWuerfel(fremd, A3).keys()].sort((a, b) => a - b)).toEqual([1, 2]);

    const ausserhalb = a3Verschoben([{ von: W.w11, nach: 26 }]);
    const b = wuerfel.wuerfelBelegung(ausserhalb, A3);
    expect(b.belegt.map((x) => x.nr)).toEqual([2]);
    expect(b.ohneNummer.map((x) => x.pflanzungId)).toEqual([V11]);
    expect(wuerfel.belegteWuerfel(ausserhalb, A3).has(1)).toBe(false);
  });

  it('WV-AK2 RF gleiches gilt_ab: höhere id gewinnt (A7)', () => {
    const gilt = '2027-01-06T10:00:00.000Z';
    const t = a3Verschoben([
      { von: W.w11, nach: W.w31, gilt_ab: gilt, id: wuerfelEreignisId(2) },
      { von: W.w11, nach: W.w24, gilt_ab: gilt, id: wuerfelEreignisId(1) },
    ]);
    expect(aktuell(t, V11)).toBe(W.w31);
  });

  it('WV-AK2 wuerfelRaster und wuerfelBelegung: Vilma auf 2.4 und 1.2, 1.1 frei; Sortenliste «S1 Tomate Vilma F1 · 1.2, 2.4»; belegteWuerfel enthält 9, nicht 1', () => {
    const t = verschoben();
    const r = wuerfel.wuerfelRaster(t, A3);
    expect(r.wuerfel.find((w) => w.nr === W.w24)).toMatchObject({
      text: '2.4',
      sorte: 'Tomate Vilma F1',
      marke: 1,
    });
    expect(r.wuerfel.find((w) => w.nr === W.w11)?.sorte).toBeUndefined();
    expect(r.sorten).toEqual([{ marke: 1, sorte: 'Tomate Vilma F1', text: '1.2, 2.4' }]);
    expect(r.ohneWuerfel).toEqual([]);

    const b = wuerfel.wuerfelBelegung(t, A3);
    expect(b.belegt.map((x) => [x.nr, x.pflanzungId]).sort((a, c) => Number(a[0]) - Number(c[0]))).toEqual([
      [W.w12, V12],
      [W.w24, V11],
    ]);
    expect(b.ohneNummer).toEqual([]);

    const belegt = wuerfel.belegteWuerfel(t, A3);
    expect(belegt.has(W.w24)).toBe(true);
    expect(belegt.has(W.w11)).toBe(false);
    expect(belegt.get(W.w24)).toEqual({ pflanzungId: V11, satzId: SATZ_W.vilma });
  });

  it('WV-AK2 Vergabe beim Säen: saatVorschlag für Prairie Fire nach Verschieben von 1.1 auf 2.4 weicht 2.4 aus (3.1 und 3.2); Gegenprobe mit wuerfelVergeben gegen belegteWuerfel', () => {
    const t = verschoben();
    const e = eingabe([prairie()]);
    expect(saatEingabePruefen(t, e, JETZT, Z)).toEqual([]);
    const [s] = saatVorschlag(t, e, JETZT, Z).saetze;
    // Reihe 1 (1.2) und Reihe 2 (2.4) sind nicht mehr ganz frei: R6.4 nimmt Reihe 3
    expect(s?.wuerfel).toEqual([11, 12]);
    expect(s?.wuerfel).not.toContain(W.w24);
    const belegt = new Set(wuerfel.belegteWuerfel(t, A3).keys());
    expect(s?.wuerfel).toEqual(wuerfel.wuerfelVergeben(R55, belegt, 2));
    // mit 6 Schwämmen: nach den ganz freien Reihen 3 bis 5 zuerst 1.1, dann 1.3 (1.1 ist frei)
    const [s6] = saatVorschlag(t, eingabe([prairie({ schwaemme: 6 })]), JETZT, Z).saetze;
    expect(s6?.wuerfel).toEqual(wuerfel.wuerfelVergeben(R55, belegt, 6));
    expect(s6?.wuerfel).toEqual([11, 12, 13, 14, 15, 16]);
    const [s16] = saatVorschlag(t, eingabe([prairie({ schwaemme: 16 })]), JETZT, Z).saetze;
    expect(s16?.wuerfel?.at(-1)).toBe(W.w11);
  });

  it('WV-AK2 saatEingabePruefen: Wahl [9] → «Würfel 2.4 in A3 ist belegt»; Wahl [1] gültig; gueltigeWahl filtert 9', () => {
    const t = verschoben();
    expect(saatEingabePruefen(t, eingabe([prairie({ wuerfel: [W.w24] })]), JETZT, Z)).toContainEqual({
      feld: 'wuerfel',
      grund: 'Würfel 2.4 in A3 ist belegt',
    });
    expect(saatEingabePruefen(t, eingabe([prairie({ wuerfel: [W.w11] })]), JETZT, Z)).toEqual([]);
    const g = gueltigeWahl(t, ANLAGE_R, [
      { sorteId: SORTE_W.prairie, boxPlatzId: A3, wuerfel: [W.w11, W.w24] },
    ]);
    expect(g.wahl.get(SORTE_W.prairie)).toEqual([W.w11]);
    expect(g.hinweise).toEqual(['Würfel 2.4 in A3 ist inzwischen belegt und nicht mehr gewählt']);
  });

  it('WV-AK2 Keimung am Raster: keimRasterZuordnung mit wuerfelBelegung ordnet vilma11 dem Würfel 2.4 zu, 1.1 ist leer', () => {
    const t = verschoben();
    const ansicht = keimAnsicht(t, SATZ_W.vilma, JETZT, Z);
    expect(ansicht).toBeDefined();
    const b = wuerfel.wuerfelBelegung(t, A3);
    const z = keimRasterZuordnung({
      raster: b.raster,
      belegt: b.belegt,
      ohneNummer: b.ohneNummer,
      faellig: [{ satzId: SATZ_W.vilma, sorte: 'Tomate Vilma F1', schwaemme: ansicht?.schwaemme ?? [] }],
    });
    expect(z.imRaster).toEqual([SATZ_W.vilma]);
    expect(z.wuerfel.find((w) => w.nr === W.w24)).toMatchObject({ art: 'faellig', pflanzungId: V11 });
    expect(z.wuerfel.find((w) => w.nr === W.w11)).toMatchObject({ art: 'leer' });
    expect(z.wuerfel.find((w) => w.nr === W.w12)).toMatchObject({ art: 'faellig', pflanzungId: V12 });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WV-AK2 Prüfung und Vorgang

describe('WV-AK2 wuerfelVerschiebenPruefen und wuerfelVerschiebenVorgang', () => {
  const e = (nachNr: number, pflanzungId: string = V11, boxPlatzId: string = A3) => ({
    pflanzungId,
    boxPlatzId,
    nachNr,
  });

  it('WV-AK2 gültig: Vilma von 1.1 auf 2.4 ohne Verstoss', async () => {
    const { wuerfelVerschiebenPruefen } = await ortModul();
    expect(wuerfelVerschiebenPruefen(einfrieren(a3MitVilma()), e(W.w24))).toEqual([]);
  });

  describe('WV-AK2 wuerfelVerschiebenPruefen weist ab, Vorgang dann leer', () => {
    const faelle: [string, () => { t: Teile; e: ReturnType<typeof e> }, string][] = [
      [
        'nicht mehr in der Box: Station',
        () => {
          const t = a3MitVilma();
          Object.assign(zustandVon(t, V11) ?? {}, { platz_id: platzId('4.2'), loch_nr: 1 });
          return { t, e: e(W.w24) };
        },
        'Pflanze ist nicht mehr in A3',
      ],
      [
        'nicht mehr in der Box: abgeschlossen',
        () => {
          const t = a3MitVilma();
          Object.assign(zustandVon(t, V11) ?? {}, { status: 'keimt_nicht' });
          return { t, e: e(W.w24) };
        },
        'Pflanze ist nicht mehr in A3',
      ],
      [
        'nicht mehr in der Box: Satz storniert',
        () => {
          const t = a3MitVilma();
          const s = (t['satz'] ?? []).find((x) => x['id'] === SATZ_W.vilma);
          if (s) s['storniert_am'] = '2027-01-06T10:00:00.000Z';
          return { t, e: e(W.w24) };
        },
        'Pflanze ist nicht mehr in A3',
      ],
      [
        'andere Box',
        () => ({ t: a3MitVilma(), e: e(W.w24, V11, platzId('A1')) }),
        'Pflanze ist nicht mehr in A1',
      ],
      ['ausserhalb 0', () => ({ t: a3MitVilma(), e: e(0) }), 'Würfel 0 liegt ausserhalb von A3 (5 × 5)'],
      ['ausserhalb 26', () => ({ t: a3MitVilma(), e: e(26) }), 'Würfel 26 liegt ausserhalb von A3 (5 × 5)'],
      [
        'ausserhalb 2.5',
        () => ({ t: a3MitVilma(), e: e(2.5) }),
        'Würfel 2.5 liegt ausserhalb von A3 (5 × 5)',
      ],
      ['belegt', () => ({ t: a3MitVilma(), e: e(W.w12) }), 'Würfel 1.2 in A3 ist belegt'],
      [
        'belegt nach dem Verschieben (Ziel ist der aktuelle Würfel einer anderen Pflanze)',
        () => ({ t: verschoben(), e: e(W.w24, V12) }),
        'Würfel 2.4 in A3 ist belegt',
      ],
      [
        'doppelt belegt',
        () => {
          const t = a3MitVilma();
          belegen(t, { satzNr: 70, sorteId: SORTE.cayenne, nummern: [W.w24] });
          belegen(t, { satzNr: 71, sorteId: SORTE.rucola, nummern: [W.w24] });
          return { t, e: e(W.w24) };
        },
        'Würfel 2.4 in A3 ist belegt',
      ],
      ['schon dort', () => ({ t: verschoben(), e: e(W.w24) }), 'Pflanze steht schon auf 2.4'],
      [
        'RF ohne Würfelplatz (A5)',
        () => ({ t: a3MitVilma({ ohneWuerfelplatz: true }), e: e(W.w24, PFLANZUNG_W.cayenne1) }),
        'Chili Cayenne hat keinen Würfelplatz',
      ],
    ];
    for (const [fall, bauen, grund] of faelle)
      it(`WV-AK2 ${fall}: «${grund}»`, async () => {
        const { wuerfelVerschiebenPruefen, wuerfelVerschiebenVorgang } = await ortModul();
        const { t, e: ein } = bauen();
        expect(wuerfelVerschiebenPruefen(t, ein).map((v) => v.grund)).toContain(grund);
        expect(wuerfelVerschiebenVorgang(t, ein, neueIds(), JETZT, Z)).toEqual({ vorgang: [], text: '' });
      });
  });

  it('WV-AK2 wuerfelVerschiebenVorgang: genau ein Schritt neu, typ wuerfel_verschieben, pflanzung_id, gilt_ab = jetzt, daten {box_platz_id, von_wuerfel_nr 1, nach_wuerfel_nr 9}, kein satz_id/platz_id/netztopf_id; vorgangPruefen ohne Verstoss; Text «Tomate Vilma F1 auf 2.4 verschoben»', async () => {
    const { wuerfelVerschiebenVorgang } = await ortModul();
    const t = einfrieren(a3MitVilma());
    const { vorgang, text } = wuerfelVerschiebenVorgang(t, e(W.w24), neueIds(), JETZT, Z);
    expect(text).toBe('Tomate Vilma F1 auf 2.4 verschoben');
    expect(vorgang).toHaveLength(1);
    const [s] = neue(vorgang);
    expect(s?.tabelle).toBe('ereignis');
    const f: Record<string, unknown> = s?.felder ?? {};
    expect(f).toMatchObject({
      client_id: '5c389000-0000-4000-8000-000000000001',
      typ: 'wuerfel_verschieben',
      pflanzung_id: V11,
      gilt_ab: JETZT.toISOString(),
      daten: { box_platz_id: A3, von_wuerfel_nr: W.w11, nach_wuerfel_nr: W.w24 },
    });
    expect(f['id'] ?? f['client_id']).toBe(f['client_id']);
    expect(f['daten']).toEqual({ box_platz_id: A3, von_wuerfel_nr: W.w11, nach_wuerfel_nr: W.w24 });
    for (const k of ['satz_id', 'platz_id', 'netztopf_id']) expect(f[k] ?? null, k).toBeNull();
    expect(vorgangPruefen(vorgang)).toEqual([]);
  });

  it('WV-AK2 Vorgang vom aktuellen Würfel aus: zweites Verschieben 2.4 → 3.1 schreibt von_wuerfel_nr 9', async () => {
    const { wuerfelVerschiebenVorgang } = await ortModul();
    const { vorgang, text } = wuerfelVerschiebenVorgang(verschoben(), e(W.w31), neueIds(), JETZT, Z);
    expect(text).toBe('Tomate Vilma F1 auf 3.1 verschoben');
    expect(neue(vorgang)[0]?.felder['daten']).toEqual({
      box_platz_id: A3,
      von_wuerfel_nr: W.w24,
      nach_wuerfel_nr: W.w31,
    });
  });

  it('WV-AK2 Rückgängig: rueckgaengigVorgang ergibt einen Storno mit derselben client_id und Grund rueckgaengig; zweimal gebaut gleich (TO2)', async () => {
    const { wuerfelVerschiebenVorgang } = await ortModul();
    const t = a3MitVilma();
    const a = wuerfelVerschiebenVorgang(t, e(W.w24), neueIds(), JETZT, Z);
    const b = wuerfelVerschiebenVorgang(structuredClone(t), e(W.w24), neueIds(), JETZT, Z);
    expect(a.vorgang.length).toBe(1);
    expect(b).toEqual(a);
    const id = neue(a.vorgang)[0]?.felder.client_id;
    expect(rueckgaengigVorgang(a.vorgang)).toEqual([
      { art: 'storno', tabelle: 'ereignis', clientId: id, grund: 'rueckgaengig' },
    ]);
    expect(rueckgaengigVorgang(b.vorgang)).toEqual(rueckgaengigVorgang(a.vorgang));
  });

  it('WV-AK2 doppelt belegter Würfel: eine der zwei Pflanzungen auf einen freien Würfel verschieben löst die Doppelung', async () => {
    const { wuerfelVerschiebenPruefen, wuerfelVerschiebenVorgang } = await ortModul();
    const t = a3MitVilma();
    const [cay] = belegen(t, { satzNr: 72, sorteId: SORTE.cayenne, nummern: [W.w12] });
    expect(wuerfel.wuerfelBelegung(t, A3).belegt.filter((b) => b.nr === W.w12)).toHaveLength(2);
    const ein = e(W.w24, cay ?? '');
    expect(wuerfelVerschiebenPruefen(t, ein)).toEqual([]);
    const { vorgang } = wuerfelVerschiebenVorgang(t, ein, neueIds(), JETZT, Z);
    expect(neue(vorgang)[0]?.felder['daten']).toEqual({
      box_platz_id: A3,
      von_wuerfel_nr: W.w12,
      nach_wuerfel_nr: W.w24,
    });
    const nach = teileNach(t, vorgang, JETZT, Z);
    const b = wuerfel.wuerfelBelegung(nach, A3);
    expect(b.belegt.filter((x) => x.nr === W.w12).map((x) => x.pflanzungId)).toEqual([V12]);
    expect(b.belegt.filter((x) => x.nr === W.w24).map((x) => x.pflanzungId)).toEqual([cay]);
  });

  it('WV-AK2 teileNach: nach dem Vorgang steht Vilma im Raster auf 2.4, nach dem Storno wieder auf 1.1; v_pflanzung_zustand der Pflanzung unverändert', async () => {
    const { wuerfelVerschiebenVorgang } = await ortModul();
    const t = a3MitVilma();
    const vorher = structuredClone(zustandVon(t, V11));
    const { vorgang } = wuerfelVerschiebenVorgang(t, e(W.w24), neueIds(), JETZT, Z);
    const nach = teileNach(t, vorgang, JETZT, Z);
    expect(aktuell(nach, V11)).toBe(W.w24);
    expect(wuerfel.wuerfelRaster(nach, A3).wuerfel.find((w) => w.nr === W.w24)?.sorte).toBe(
      'Tomate Vilma F1',
    );
    expect(wuerfel.wuerfelRaster(nach, A3).wuerfel.find((w) => w.nr === W.w11)?.sorte).toBeUndefined();
    expect(zustandVon(nach, V11)).toEqual(vorher);
    expect(pflanzungenInBox(nach, A3).map((p) => p.pflanzungId)).toContain(V11);

    const zurueck = teileNach(nach, rueckgaengigVorgang(vorgang), JETZT, Z);
    expect(aktuell(zurueck, V11)).toBe(W.w11);
    expect(wuerfel.wuerfelRaster(zurueck, A3).wuerfel.find((w) => w.nr === W.w11)?.sorte).toBe(
      'Tomate Vilma F1',
    );
    expect(wuerfel.wuerfelRaster(zurueck, A3).wuerfel.find((w) => w.nr === W.w24)?.sorte).toBeUndefined();
    expect(zustandVon(zurueck, V11)).toEqual(vorher);
  });

  it('WV-AK2 Verlauf der Pflanze nennt «Würfel 1.1 auf 2.4» (A9)', () => {
    const t = a3Verschoben([{ von: W.w11, nach: W.w24, gilt_ab: '2027-01-06T10:00:00.000Z' }]);
    const texte = pflanzenVerlauf(t, V11, JETZT, Z).map((z) => z.text);
    expect(texte).toContain('6.1. Würfel 1.1 auf 2.4');
    expect(texte.some((x) => x.includes('Verschoben'))).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WV-AK2 Raster und Leiste der Box im Verschiebe-Zustand

describe('WV-AK2 verschiebRasterWahl und boxLeiste', () => {
  it('WV-AK2 verschiebRasterWahl: freie antippbar «Würfel 2.4, frei», belegte nicht antippbar, Quelle «Würfel 1.1, Tomate Vilma F1, wird verschoben» gedrückt und nicht antippbar; Länge Reihen × Plätze', async () => {
    const { verschiebRasterWahl } = await wahlModul();
    const liste = verschiebRasterWahl({ basis: wuerfel.wuerfelRaster(a3MitVilma(), A3), von: W.w11 });
    expect(liste).toHaveLength(25);
    const w = (nr: number) => liste.find((x) => x.nr === nr);
    expect(w(W.w24)).toMatchObject({ art: 'frei', antippbar: true, name: 'Würfel 2.4, frei' });
    expect(w(W.w12)).toMatchObject({ art: 'belegt', antippbar: false, name: 'Würfel 1.2, Tomate Vilma F1' });
    expect(w(W.w11)).toMatchObject({
      art: 'wahl',
      antippbar: false,
      gedrueckt: true,
      name: 'Würfel 1.1, Tomate Vilma F1, wird verschoben',
    });
    for (const x of liste) expect(x.antippbar, x.name).toBe(x.art === 'frei');
    expect(liste.filter((x) => x.antippbar)).toHaveLength(23);
  });

  it('WV-AK2 verschiebRasterWahl: doppelt belegte Quelle nennt beide Sorten', async () => {
    const { verschiebRasterWahl } = await wahlModul();
    const t = a3MitVilma();
    belegen(t, { satzNr: 73, sorteId: SORTE.cayenne, nummern: [W.w12] });
    const q = verschiebRasterWahl({ basis: wuerfel.wuerfelRaster(t, A3), von: W.w12 }).find(
      (x) => x.nr === W.w12,
    );
    expect(q).toMatchObject({ antippbar: false, gedrueckt: true });
    expect(q?.name).toMatch(/^Würfel 1\.2, .*, wird verschoben$/);
    expect(q?.name).toContain('Tomate Vilma F1');
    expect(q?.name).toContain('Chili Cayenne');
  });

  it('WV-AK2 boxLeiste verschieben: Titel «Tomate Vilma F1 von 1.1 verschieben», Text «Freien Würfel antippen»; volle Box «Kein freier Würfel» und verschiebbar false; Pflanzung nach dem Nachladen nicht mehr in der Box → «saeen»', async () => {
    const { boxLeiste } = await wahlModul();
    const t = a3MitVilma();
    const belegung = wuerfel.wuerfelBelegung(t, A3);
    expect(
      boxLeiste({ belegung, gewaehlt: [], markiert: undefined, verschieben: { pflanzungId: V11 } }),
    ).toMatchObject({
      art: 'verschieben',
      pflanzungId: V11,
      sorte: 'Tomate Vilma F1',
      von: W.w11,
      titel: 'Tomate Vilma F1 von 1.1 verschieben',
      text: 'Freien Würfel antippen',
    });
    // nach dem Verschieben auf 2.4 nennt die Leiste den aktuellen Würfel
    expect(
      boxLeiste({
        belegung: wuerfel.wuerfelBelegung(verschoben(), A3),
        gewaehlt: [],
        markiert: undefined,
        verschieben: { pflanzungId: V11 },
      }),
    ).toMatchObject({ art: 'verschieben', von: W.w24, titel: 'Tomate Vilma F1 von 2.4 verschieben' });

    // markierter belegter Würfel: je Pflanzung verschiebbar
    const markiert = boxLeiste({ belegung, gewaehlt: [], markiert: W.w11 });
    expect(markiert).toMatchObject({
      art: 'belegt',
      nr: W.w11,
      pflanzungen: [{ pflanzungId: V11, satzId: SATZ_W.vilma, sorte: 'Tomate Vilma F1', verschiebbar: true }],
    });

    // volle Box: 23 weitere Würfel belegt
    const voll = a3MitVilma();
    belegen(voll, {
      satzNr: 74,
      sorteId: SORTE.rucola,
      nummern: Array.from({ length: 23 }, (_, i) => i + 3),
    });
    const vb = wuerfel.wuerfelBelegung(voll, A3);
    expect(boxLeiste({ belegung: vb, gewaehlt: [], markiert: W.w11 })).toMatchObject({
      art: 'belegt',
      pflanzungen: [{ pflanzungId: V11, verschiebbar: false }],
    });
    expect(
      boxLeiste({ belegung: vb, gewaehlt: [], markiert: undefined, verschieben: { pflanzungId: V11 } }),
    ).toMatchObject({ art: 'verschieben', text: 'Kein freier Würfel' });

    // nach dem Nachladen auf der Station: der Zustand fällt weg (A8)
    const weg = a3MitVilma();
    Object.assign(zustandVon(weg, V11) ?? {}, { platz_id: platzId('4.2'), loch_nr: 1 });
    expect(
      boxLeiste({
        belegung: wuerfel.wuerfelBelegung(weg, A3),
        gewaehlt: [],
        markiert: undefined,
        verschieben: { pflanzungId: V11 },
      }),
    ).toEqual({ art: 'saeen' });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// WV-AK3 die Pflanzung bleibt in der Box

describe('WV-AK3 nach dem Verschieben zählt die Pflanzung weiter zur Box (R6.1, R6.4)', () => {
  /** Keimung prüfen je Box mit «Alle gekeimt» */
  const alleGekeimt = (t: Teile) =>
    keimBoxVorgang(t, [SATZ_W.vilma], { keimtempEingehalten: true, abweichung: {} }, neueIds(), JETZT, Z);

  it('WV-AK3 nach dem Verschieben: pflanzungenInBox enthält vilma11, boxBelegung zählt gleich viele, stationsBelegung (b) am Keimtag unverändert, Zeile in v_pflanzung_zustand unverändert (platz_id null)', () => {
    const ohne = a3MitVilma();
    const t = verschoben();
    expect(wuerfel.belegteWuerfel(t, A3).get(W.w24)?.pflanzungId).toBe(V11);
    expect(pflanzungenInBox(t, A3)).toEqual(pflanzungenInBox(ohne, A3));
    expect(pflanzungenInBox(t, A3).map((p) => p.pflanzungId)).toContain(V11);
    expect(boxBelegung(t, A3, 0)).toEqual(boxBelegung(ohne, A3, 0));
    expect(boxBelegung(t, A3, 0).belegt).toBe(2);
    for (const tag of ['2027-01-09', '2027-01-11', '2027-01-14'])
      expect(stationsBelegung(t, ANLAGE_R, tag, []), tag).toEqual(stationsBelegung(ohne, ANLAGE_R, tag, []));
    expect(zustandVon(t, V11)).toEqual(zustandVon(ohne, V11));
    expect(zustandVon(t, V11)).toMatchObject({
      platz_id: null,
      netztopf_id: null,
      loch_nr: null,
      status: 'aktiv',
    });
  });

  it('WV-AK3 Keimung prüfen je Box: keimBoxVorgang enthält vilma11 wie ohne Verschieben; keimAnsicht (Einzelprüfung je Satz) zählt dieselben Schwämme', () => {
    const ohne = a3MitVilma();
    const t = verschoben();
    expect(wuerfel.wuerfelBelegung(t, A3).belegt.find((b) => b.pflanzungId === V11)?.nr).toBe(W.w24);
    const a = alleGekeimt(ohne);
    const b = alleGekeimt(t);
    expect(b.verstoesse).toEqual([]);
    expect(b.vorgang).toEqual(a.vorgang);
    const keimungen = neue(b.vorgang).filter((s) => s.felder['typ'] === 'keimung');
    expect(keimungen.map((s) => s.felder['pflanzung_id'])).toEqual(expect.arrayContaining([V11, V12]));
    const schwaemme = (x: Teile) =>
      (keimAnsicht(x, SATZ_W.vilma, JETZT, Z)?.schwaemme ?? []).map((s) => [s.pflanzungId, s.zustand]);
    expect(schwaemme(t)).toEqual(schwaemme(ohne));
    expect(schwaemme(t)).toHaveLength(2);
  });

  it('WV-AK3 Stationseintritt: Keimung prüfen schreibt verschieben auf die Station für vilma11; danach nicht mehr in der Box, Würfel 2.4 frei', () => {
    const t = verschoben();
    expect(wuerfel.belegteWuerfel(t, A3).has(W.w24)).toBe(true);
    const k = alleGekeimt(t);
    const station = neue(k.vorgang).find(
      (s) => s.felder['typ'] === 'verschieben' && s.felder['pflanzung_id'] === V11,
    );
    expect(station, 'Stationseintritt für vilma11').toBeDefined();
    const daten = station?.felder['daten'] as Record<string, unknown>;
    expect(daten['von_platz_id']).toBe(A3);
    expect(daten['nach_platz_id']).toBeTruthy();
    const nach = teileNach(t, k.vorgang, JETZT, Z);
    expect(pflanzungenInBox(nach, A3).map((p) => p.pflanzungId)).not.toContain(V11);
    expect(wuerfel.belegteWuerfel(nach, A3).has(W.w24)).toBe(false);
    expect(zustandVon(nach, V11)?.['platz_id']).toBe(daten['nach_platz_id']);
  });

  it('WV-AK3 Storno des Stationseintritts: vilma11 wieder in der Box auf 2.4 (der aktuelle Würfel bleibt)', () => {
    const t = verschoben();
    const k = alleGekeimt(t);
    const station = neue(k.vorgang).filter((s) => s.felder['typ'] === 'verschieben');
    expect(station.length).toBeGreaterThan(0);
    const nach = teileNach(t, k.vorgang, JETZT, Z);
    const storno: Vorgang = station.map((s) => ({
      art: 'storno',
      tabelle: 'ereignis',
      clientId: s.felder.client_id,
      grund: 'korrektur',
    }));
    const zurueck = teileNach(nach, storno, JETZT, Z);
    expect(pflanzungenInBox(zurueck, A3).map((p) => p.pflanzungId)).toContain(V11);
    expect(aktuell(zurueck, V11)).toBe(W.w24);
    expect(wuerfel.belegteWuerfel(zurueck, A3).get(W.w24)?.pflanzungId).toBe(V11);
    expect(wuerfel.belegteWuerfel(zurueck, A3).has(W.w11)).toBe(false);
  });

  it('WV-AK3 RF Wiederherstellen nach «keimt nicht»: zurück in der Box auf dem aktuellen Würfel; ist er inzwischen belegt, gilt er als doppelt belegt (Plan 319 A10) und lässt sich verschieben', async () => {
    const { wuerfelVerschiebenPruefen } = await ortModul();
    const t = verschoben();
    // Vilma 1.1 (jetzt auf 2.4) keimt nicht, Vilma 1.2 keimt
    const k = keimBoxVorgang(
      t,
      [SATZ_W.vilma],
      { keimtempEingehalten: true, abweichung: { [SATZ_W.vilma]: { [V11]: 0, [V12]: 'offen' } } },
      neueIds(),
      JETZT,
      Z,
    );
    expect(k.verstoesse).toEqual([]);
    expect(
      neue(k.vorgang).some((s) => s.felder['typ'] === 'abschluss' && s.felder['pflanzung_id'] === V11),
    ).toBe(true);
    const beendet = teileNach(t, k.vorgang, JETZT, Z);
    expect(pflanzungenInBox(beendet, A3).map((p) => p.pflanzungId)).not.toContain(V11);
    expect(wuerfel.belegteWuerfel(beendet, A3).has(W.w24)).toBe(false);

    // Vilma 1.2 rückt inzwischen auf den frei gewordenen Würfel 2.4
    const besetzt = verschiebungenDazu(structuredClone(beendet) as Teile, [
      {
        von: W.w12,
        nach: W.w24,
        pflanzungId: V12,
        gilt_ab: '2027-01-07T08:00:30.000Z',
        id: wuerfelEreignisId(9),
      },
    ]);
    const w = wiederherstellenVorgang(besetzt, V11, neueIds(), new Date('2027-01-07T08:01:00Z'), Z);
    expect(w.vorgang.length).toBeGreaterThan(0);
    const wieder = teileNach(besetzt, w.vorgang, new Date('2027-01-07T08:01:00Z'), Z);
    expect(pflanzungenInBox(wieder, A3).map((p) => p.pflanzungId)).toContain(V11);
    expect(aktuell(wieder, V11)).toBe(W.w24);
    const am24 = wuerfel.wuerfelBelegung(wieder, A3).belegt.filter((b) => b.nr === W.w24);
    expect(am24.map((b) => b.pflanzungId).sort()).toEqual([V11, V12].sort());
    expect(wuerfelVerschiebenPruefen(wieder, { pflanzungId: V11, boxPlatzId: A3, nachNr: W.w11 })).toEqual(
      [],
    );
  });
});
