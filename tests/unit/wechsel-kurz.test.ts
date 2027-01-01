// Lösungswechsel kürzen (Issue #410, Plan 410, Entscheid 0064, Konzept v1.26 E61): ohne Umrühren, Wartezeit und
// Spülhinweis (LK-AK1), ohne Dünger bis zur Keimung im Gefäss mit Direktsaat je Loch (LK-AK2) und die Rechnung ohne
// Dünger (LK-AK3). Injizierte Uhr Sa 9.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Teile aus
// tests/unit/atlas-fixture.ts (Anlage AT, Gefäss AT-1.1, Basilikum «Genoveser»), tests/fixtures/zielbereich.ts (Regal
// R: Direktsaat 3.1, Station 4.1) und tests/fixtures/ansatz.ts (drei stabile Neuansätze). Keine Personendaten.
//
// Vertrag (Plan 410 «Schnittstellen»):
//   zielbereich.ts  ohneDuengerAm(teile, platzId): boolean
//   zeilen.ts       zeilenAus({ …, ohneDuenger?: boolean }); ENTFALLENE_ZEILEN = [0, 3, 6, 8, 10, 11, 13, 16];
//                   Zeile 4 «Gerechnet für: 9 × Basilikum Keimung, ohne Dünger»
//   rechnung.ts     Rechnungseingaben.ohneDuenger; gerechnetFuer «9 × Basilikum Keimung, ohne Dünger»; rechnen() liefert
//                   dann Dosis und Mengen 0, ecZiel = ecSoll = ecErwartetTeil = ecWasser, hinweise [], skaliert false,
//                   teilDosis der Eingabe; stabilZeilen() lässt Ansätze ohne Dünger aus
//   vorgaenge.ts    KopfAngaben.ohneDuenger, kopfVorgang() übernimmt es in den Stand
import { describe, expect, it } from 'vitest';
import { rechnen, rechnungEingaben, type Rechnungseingaben } from '../../src/domain/abhakliste/rechnung.ts';
import * as standModul from '../../src/domain/abhakliste/stand.ts';
import {
  abhakbar,
  abhaken,
  aktiveZeile,
  aufzugAbhaken,
  messungZuordnen,
  standNeu,
  type AblaufStand,
} from '../../src/domain/abhakliste/stand.ts';
import { kopfVorgang, type KopfAngaben } from '../../src/domain/abhakliste/vorgaenge.ts';
import * as zeilenModul from '../../src/domain/abhakliste/zeilen.ts';
import { zeilenAus, type ZeileDef } from '../../src/domain/abhakliste/zeilen.ts';
import type { Schritt } from '../../src/domain/datenpfad/erfassung.ts';
import { neuansatz, type NeuansatzErgebnis } from '../../src/domain/rechner.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import * as zielbereichModul from '../../src/domain/zielbereich.ts';
import { JETZT as ANSATZ_JETZT, ansatzTeile } from '../fixtures/ansatz.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { satzDazu, zielbereichTeile, ZB_JETZT } from '../fixtures/zielbereich.ts';
import { atlasSaatTeile, atlasSatz, atlasSollwerte, PLATZ_AT, SORTE_GENOVESER } from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00.000Z');
const T0 = new Date('2027-01-09T08:10:00.000Z');
const min = (m: number) => new Date(T0.getTime() + m * 60_000);

type OhneDuengerAm = (teile: Teile, platzId: string) => boolean;
/** ohneDuengerAm() aus zielbereich.ts; fehlt die Funktion, scheitert der Test mit einer klaren Meldung */
function ohneDuengerAm(teile: Teile, platz: string): boolean {
  const f = (zielbereichModul as Record<string, unknown>)['ohneDuengerAm'];
  if (typeof f !== 'function') throw new Error('ohneDuengerAm fehlt in src/domain/zielbereich.ts');
  return (f as OhneDuengerAm)(teile, platz);
}

/** Atlas AT-1.1 mit 9 × Basilikum in der Keimung (gesät 30.12.2026, Löcher 1 bis 9) */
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

/** dazu eine gekeimte Pflanze (Phase Anzucht) in Loch 10 */
function mitGekeimter(t: Teile): Teile {
  atlasSatz(t, {
    nr: 2,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-28',
    loecher: [10],
    phase: 'anzucht',
  });
  return t;
}

const ohne = (r: Rechnungseingaben) => (r as unknown as { ohneDuenger?: boolean }).ohneDuenger;

/** Zeilen aus den Rechnungseingaben wie die Maske Ansatz */
function zeilenVon(r: Rechnungseingaben): ZeileDef[] {
  return zeilenAus({
    rechnung: rechnen(r),
    ersterAnsatz: false,
    volumen: r.volumen,
    phZiel: 600,
    gerechnetFuer: r.gerechnetFuer,
    ohneDuenger: ohne(r) === true,
  } as Parameters<typeof zeilenAus>[0]);
}

// --- Regal 2.3 mit Dünger (Rechenbeispiel R4.2, UC7-AK1: 9 l, Wachstum, Micro 7.0, Grow 10.5, Bloom 3.5 ml) ---

function rechnung23(): NeuansatzErgebnis {
  const r = neuansatz({
    volumen: 900,
    stadium: 'wachstum',
    zielbereich: { min: 100, max: 140 },
    ecWasser: 50,
    k: { grow: 300, micro_hard_water: 300, bloom: 300 },
    teilDosis: 100,
    istStation: false,
    ueberHerstellerdosisBestaetigt: false,
  });
  if (r.art !== 'ergebnis') throw new Error('Rechnung erwartet');
  return r;
}

const defsMit = (): ZeileDef[] =>
  zeilenAus({ rechnung: rechnung23(), ersterAnsatz: false, volumen: 900, phZiel: 625 });

type Messung = Parameters<typeof messungZuordnen>[2];
const MESSUNG: Readonly<Record<number, Messung>> = {
  14: { id: '24000000-0000-4000-8000-000000000414', ph: 620, ec: 110, temperatur: 2000 },
  17: { id: '24000000-0000-4000-8000-000000000417', ph: 620, ec: 120, temperatur: 2000 },
};

function neu(d: readonly ZeileDef[], platz = platzId('2.3')): AblaufStand {
  return standNeu({ platzId: platz, code: 'R-2.3', ansatzId: uid('5b', 23), defs: d }, T0);
}

/** hakt die Zeilen der Reihe nach ab, je eine Minute nach `ab`; Messzeilen erhalten vorher ihre Messung */
function bis(s: AblaufStand, nrs: readonly number[], ab: number): AblaufStand {
  return nrs.reduce((st, nr, i) => {
    const m = MESSUNG[nr];
    const neuerStand = abhaken(m ? messungZuordnen(st, nr, m) : st, nr, min(ab + i));
    if (neuerStand.zeilen.find((z) => z.nr === nr)?.erledigtAm === undefined)
      throw new Error(`Zeile ${nr} nicht abhakbar`);
    return neuerStand;
  }, s);
}

const MIT_DUENGER = [1, 2, 4, 5, 7, 9, 12, 14, 15, 17];
const OHNE_DUENGER = [1, 2, 4, 12, 17];

describe('LK-AK1 Liste mit Dünger ohne Umrühren, Wartezeit und Spülhinweis (R4.6, Entscheid 0064 Punkt 2)', () => {
  it('LK-AK1 Liste mit Dünger 1, 2, 4, 5, 7, 9, 12, 14, 15, 17 ohne Spülhinweis', () => {
    const d = defsMit();
    expect(d.map((z) => z.nr)).toEqual(MIT_DUENGER);
    expect(d.map((z) => z.schritt)).toEqual([
      'absaugen',
      'frischwasser',
      'gerechnet_fuer',
      'micro',
      'grow',
      'bloom',
      'ph_einstellen',
      'kontrollmessung',
      'restdosis',
      'endmessung',
    ]);
    // kein Umrühren, keine Wartezeit, kein Timer
    expect(d.map((z) => z.schritt)).not.toContain('umruehren');
    expect(d.map((z) => z.schritt)).not.toContain('timer');
    for (const z of d) expect(Object.keys(z), `Zeile ${z.nr}`).not.toContain('timerMin');
    // kein «danach Messbecher spülen» in Micro und Grow, auch ohne Rechnung
    expect(JSON.stringify(d)).not.toMatch(/spülen/);
    const ohneRechnung = zeilenAus({ rechnung: undefined, ersterAnsatz: false, volumen: 900, phZiel: 625 });
    expect(ohneRechnung.map((z) => z.nr)).toEqual(MIT_DUENGER);
    expect(JSON.stringify(ohneRechnung)).not.toMatch(/spülen|warten|Umrühren/);
    // die Mengen bleiben (UC7-AK1)
    expect(d.filter((z) => [5, 7, 9].includes(z.nr)).map((z) => z.sollMl)).toEqual([70, 105, 35]);
  });

  it('LK-AK1 ENTFALLENE_ZEILEN mit 10, 11, 13 und 16; keine Timer-Konstanten und keine Timerfunktionen mehr', () => {
    expect(zeilenModul.ENTFALLENE_ZEILEN).toEqual([0, 3, 6, 8, 10, 11, 13, 16]);
    const z = zeilenModul as Record<string, unknown>;
    expect(z['TIMER_MIN']).toBeUndefined();
    expect(z['SPUELHINWEIS']).toBeUndefined();
    const s = standModul as Record<string, unknown>;
    expect(s['timerEnde']).toBeUndefined();
    expect(s['wachBis']).toBeUndefined();
  });

  it('LK-AK1 nach 12 ist 14, nach 15 ist 17 sofort abhakbar', () => {
    let s = bis(neu(defsMit()), [1, 2, 4, 5, 7, 9], 1);
    // nach Bloom direkt pH einstellen (Zeilen 10 und 11 entfallen)
    expect(aktiveZeile(s)).toBe(12);
    expect(abhakbar(s, 12, min(7))).toBe(true);
    s = abhaken(s, 12, min(7));
    // Zeile 14 in derselben Minute: keine Wartezeit, nur die Messung fehlt noch
    expect(aktiveZeile(s)).toBe(14);
    const gemessen = messungZuordnen(s, 14, MESSUNG[14] as Messung);
    expect(abhakbar(gemessen, 14, min(7))).toBe(true);
    s = abhaken(gemessen, 14, min(7));
    expect(aktiveZeile(s)).toBe(15);
    s = aufzugAbhaken(s, 15, min(8));
    // nach der Restdosis direkt die Endmessung (Zeile 16 entfällt)
    expect(aktiveZeile(s)).toBe(17);
    const ende = messungZuordnen(s, 17, MESSUNG[17] as Messung);
    expect(abhakbar(ende, 17, min(8))).toBe(true);
    expect(aktiveZeile(abhaken(ende, 17, min(8)))).toBeUndefined();
  });
});

describe('LK-AK2 ohne Dünger bis zur Keimung im Gefäss mit Direktsaat je Loch (R2.2, R4.6, Entscheid 0064 Punkt 1)', () => {
  it('LK-AK2 Atlas nur Keimlinge: 1, 2, 4, 12, 17 und «Keimung, ohne Dünger»', () => {
    const t = atlasKeimlinge();
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(true);
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect(ohne(r)).toBe(true);
    expect(r.gerechnetFuer).toBe('9 × Basilikum Keimung, ohne Dünger');
    const d = zeilenVon(r);
    expect(d.map((z) => z.nr)).toEqual(OHNE_DUENGER);
    expect(d.map((z) => z.schritt)).toEqual([
      'absaugen',
      'frischwasser',
      'gerechnet_fuer',
      'ph_einstellen',
      'endmessung',
    ]);
    expect(d.find((z) => z.nr === 4)?.titel).toBe('Gerechnet für: 9 × Basilikum Keimung, ohne Dünger');
    expect(JSON.stringify(d)).not.toMatch(/Micro|Grow|Bloom|Restdosis|Kontrollmessung/);

    // die Liste läuft ohne Sperre durch: 1, 2, 4, 12, dann sofort 17
    let s = neu(d, PLATZ_AT);
    s = bis(s, [1, 2, 4, 12], 1);
    expect(aktiveZeile(s)).toBe(17);
    s = bis(s, [17], 5);
    expect(aktiveZeile(s)).toBeUndefined();
  });

  it('LK-AK2 zeilenAus mit ohneDuenger ohne Rechnung: dieselben fünf Zeilen', () => {
    const d = zeilenAus({
      rechnung: undefined,
      ersterAnsatz: true,
      volumen: 800,
      phZiel: 600,
      gerechnetFuer: '9 × Basilikum Keimung, ohne Dünger',
      ohneDuenger: true,
    } as Parameters<typeof zeilenAus>[0]);
    expect(d.map((z) => z.nr)).toEqual(OHNE_DUENGER);
    // der erste Ansatz zählt weiter die Kannen
    expect(JSON.stringify(d.find((z) => z.nr === 2))).toContain('Kannen zählen');
    expect(d.find((z) => z.nr === 12)?.titel).toBe('pH einstellen auf 6.00');
  });

  it('LK-AK2 erste gekeimte Pflanze: Liste mit Dünger', () => {
    const t = mitGekeimter(atlasKeimlinge());
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect(ohne(r)).toBe(false);
    expect(r.gerechnetFuer).not.toContain('ohne Dünger');
    const d = zeilenVon(r);
    expect(d.map((z) => z.nr)).toEqual(MIT_DUENGER);
    const x = rechnen(r);
    expect(x).toBeDefined();
    expect(
      (x?.mengen.grow ?? 0) + (x?.mengen.micro_hard_water ?? 0) + (x?.mengen.bloom ?? 0),
    ).toBeGreaterThan(0);
  });

  it('LK-AK2 Regal-Direktsaat 3.1 und Station unverändert', () => {
    // 3.1 im Regal R: Direktsaat in der Keimung rechnet beim Ansatz in Wachstum (R2.2)
    const regal = zielbereichTeile({ leer: true });
    satzDazu(regal, {
      nr: 31,
      sorte: 'rucola',
      kulturform: 'babyleaf',
      saatdatum: '2027-01-17',
      phase: 'keimung',
      anzahl: 3,
      direktsaat: '3.1',
    });
    expect(ohneDuengerAm(regal, platzId('3.1'))).toBe(false);
    const r31 = rechnungEingaben(regal, platzId('3.1'), ZB_JETZT, Z);
    expect(ohne(r31)).toBe(false);
    expect(zeilenVon(r31).map((z) => z.nr)).toEqual(MIT_DUENGER);

    // Station 4.1 (feste Dosis) mit Keimlingen
    const station = zielbereichTeile({ leer: true });
    satzDazu(station, {
      nr: 41,
      sorte: 'lollo',
      saatdatum: '2027-01-10',
      phase: 'keimung',
      anzahl: 2,
      station: { kennung: '4.1', eintrittAm: '2027-01-12T09:00:00.000Z' },
    });
    expect(ohneDuengerAm(station, platzId('4.1'))).toBe(false);
    expect(ohne(rechnungEingaben(station, platzId('4.1'), ZB_JETZT, Z))).toBe(false);

    // Atlas-Gefäss mit fester Dosis gilt als Station, nicht als Gefäss je Loch
    const atlasStation = atlasKeimlinge();
    for (const g of atlasStation['gefaess'] ?? []) if (g['platz_id'] === PLATZ_AT) g['feste_dosis'] = true;
    expect(ohneDuengerAm(atlasStation, PLATZ_AT)).toBe(false);
    expect(ohne(rechnungEingaben(atlasStation, PLATZ_AT, JETZT, Z))).toBe(false);
  });

  it('LK-AK2 leeres Atlas-Gefäss nicht ohne Dünger', () => {
    const t = atlasSollwerte(atlasSaatTeile(JETZT));
    expect(ohneDuengerAm(t, PLATZ_AT)).toBe(false);
    const r = rechnungEingaben(t, PLATZ_AT, JETZT, Z);
    expect(ohne(r)).toBe(false);
    expect(zeilenVon(r).map((z) => z.nr)).toEqual(MIT_DUENGER);
  });
});

describe('LK-AK3 Rechnung und Kopf ohne Dünger (R4.7)', () => {
  it('LK-AK3 rechnen ohne Dünger: Dosis 0, ecErwartetTeil = ecWasser, Teil-Dosis aus der Eingabe', () => {
    const r = rechnungEingaben(atlasKeimlinge(), PLATZ_AT, JETZT, Z);
    expect(ohne(r)).toBe(true);
    const x = rechnen(r);
    expect(x).toBeDefined();
    const null3 = { grow: 0, micro_hard_water: 0, bloom: 0 };
    expect(x?.dosisHersteller).toEqual(null3);
    expect(x?.dosisVerwendet).toEqual(null3);
    expect(x?.mengen).toEqual(null3);
    expect(x?.mengenTeil).toEqual(null3);
    expect(r.eingabe.ecWasser).toBe(50);
    expect(x?.ecZiel).toBe(50);
    expect(x?.ecSoll).toBe(50);
    expect(x?.ecErwartetTeil).toBe(50);
    expect(x?.hinweise).toEqual([]);
    expect(x?.skaliert).toBe(false);
    expect(x?.teilDosis).toBe(r.eingabe.teilDosis);
    // eine andere Teil-Dosis der Eingabe kommt unverändert zurück (DB-Check teil_dosis in 0.75, 0.85, 1.00)
    const x85 = rechnen({ ...r, eingabe: { ...r.eingabe, teilDosis: 85 } });
    expect(x85?.teilDosis).toBe(85);
    expect(x85?.mengen).toEqual(null3);
  });

  it('LK-AK3 Kopf dosis_verwendet_ml_l 0, keine ansatz_position', () => {
    const r = rechnungEingaben(atlasKeimlinge(), PLATZ_AT, JETZT, Z);
    const x = rechnen(r);
    if (!x) throw new Error('Rechnung ohne Dünger fehlt');
    let s = neu(zeilenVon(r), PLATZ_AT);
    s = bis(s, [1, 2, 4], 1);
    let n = 0;
    const ids = () => {
      n += 1;
      return `4f000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    };
    const k = {
      volumen: r.volumen,
      pflanzungIds: r.pflanzungIds,
      schnappschuss: { betriebsart: 'dwc', k: r.kSchnappschuss },
      ecWasser: r.eingabe.ecWasser,
      rechnung: x,
      ohneDuenger: true,
    } as KopfAngaben;
    const { vorgang, stand } = kopfVorgang(s, k, ids);
    const neue = vorgang.filter((v): v is Extract<Schritt, { art: 'neu' }> => v.art === 'neu');
    const kopf = neue.find((v) => v.tabelle === 'naehrloesungsansatz');
    expect(kopf?.felder).toMatchObject({
      dosis_hersteller_ml_l: 0,
      dosis_verwendet_ml_l: 0,
      ec_erwartet_teildosis: 0.5,
      ziel_ec_gewaehlt: 0.5,
      skaliert: false,
      teil_dosis: r.eingabe.teilDosis / 100,
    });
    expect(neue.map((v) => v.tabelle)).not.toContain('ansatz_position');
    // der Merker ist ab Zeile 4 eingefroren
    expect((stand as AblaufStand & { ohneDuenger?: boolean }).ohneDuenger).toBe(true);
  });

  it('LK-AK3 stabilZeilen lässt Ansatz ohne Dünger aus', () => {
    const P23 = platzId('2.3');
    const teilDosis = (t: Teile) => rechnungEingaben(t, P23, ANSATZ_JETZT, Z).eingabe.teilDosis;
    // drei stabile Neuansätze der Fixture: Teil-Dosis 100
    expect(teilDosis(ansatzTeile())).toBe(100);
    // jüngerer abgeschlossener Neuansatz ohne Dünger in 2.2 (Dosis 0, keine Position, keine Kontrollmessung):
    // er sagt nichts über k und bricht die Folge nicht
    const t = ansatzTeile();
    const vorlage = (t['naehrloesungsansatz'] ?? []).find(
      (a) => a['typ'] === 'neuansatz' && a['status'] === 'abgeschlossen',
    );
    if (!vorlage) throw new Error('Neuansatz der Fixture fehlt');
    const id = uid('29', 40);
    (t['naehrloesungsansatz'] ??= []).push({
      ...vorlage,
      id,
      client_id: id,
      platz_id: platzId('2.2'),
      begonnen_am: '2027-01-10T17:00:00.000Z',
      gilt_ab: '2027-01-10T17:00:00.000Z',
      abgeschlossen_am: '2027-01-10T17:20:00.000Z',
      status: 'abgeschlossen',
      dosis_hersteller_ml_l: 0,
      dosis_verwendet_ml_l: 0,
      ziel_ec_vorschlag: 0.5,
      ziel_ec_gewaehlt: 0.5,
      skaliert: false,
      ec_erwartet_teildosis: 0.5,
      ec_erwartet_final: 0.5,
      kontrollmessung_id: null,
      endmessung_id: null,
    });
    expect(teilDosis(t)).toBe(100);
    // Gegenprobe: ein Neuansatz mit Dünger ohne Kontrollmessung bricht die Folge weiter (A13)
    const mitDuenger = ansatzTeile();
    (mitDuenger['naehrloesungsansatz'] ??= []).push({
      ...vorlage,
      id,
      client_id: id,
      platz_id: platzId('2.2'),
      begonnen_am: '2027-01-10T17:00:00.000Z',
      gilt_ab: '2027-01-10T17:00:00.000Z',
      status: 'abgeschlossen',
      kontrollmessung_id: null,
    });
    expect(teilDosis(mitDuenger)).toBe(85);
  });
});
