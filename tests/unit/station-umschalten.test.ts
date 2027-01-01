// «Feste Dosis (Station)» in «Gefäss ändern» ein- und ausschalten (Issue #405, Plan 405 «Entscheide», «Texte»,
// «Was beim Umschalten geschieht»; ST-AK5, ST-AK6; R8.2, R8.3, R9.3, Konzept 8.2 mit A1 und A2). Injizierte Uhr
// 2027-01-07T08:00:00Z, Zeitzone Europe/Zurich. Regal R aus tests/fixtures/saeen.ts (Wissen und Sortennamen mit Gemüse);
// Sichten nachgerechnet mit tests/fixtures/sichten.ts. Keine Personendaten.
//
// Vertrag (Plan 405 «Signaturen und Datenfluss», src/domain/anlage/aendern.ts):
//   festeDosisPruefen(teile, platzId, festeDosis): Verstoss[] (feld 'feste_dosis'); leer bei gleichem Wert; Atlas (A3),
//     Pflanzen und Reservierungen wie entfernenPruefen() (je Satz und Art einmal), fremde Töpfe aus deckelBelegung() (A2).
//   aenderungPruefen(): ruft festeDosisPruefen(), auch wenn der Wechsel über die Betriebsart kommt.
//   neueBelegung(): auch bei geänderter fester Dosis; aenderungVorgang(): Töpfe mit Deckel und fester Dosis des
//     Endstands angleichen (80 mm ein: storniert, 80 mm aus: neu je Loch, 50 mm: gleich); box_deckel_tausch nur bei Box
//     oder Deckel.
//   festeDosisHinweis(teile, platzId, festeDosis): Hinweis nur bei abweichendem Wert und Füllzustand «loesung» (A4).
import { describe, expect, it } from 'vitest';
import {
  aenderungPruefen,
  aenderungVorgang,
  festeDosisHinweis,
  festeDosisPruefen,
  type Aenderung,
} from '../../src/domain/anlage/aendern.ts';
import { INTERVALLE } from '../../src/domain/anlage/erfassen.ts';
import { toepfeAm } from '../../src/domain/anlage/teile.ts';
import { stationsPlaetze } from '../../src/domain/anzucht/kapazitaet.ts';
import { vorgangPruefen, type Schritt, type Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { zielgefaesse } from '../../src/domain/pflanzung/saeen.ts';
import { deckelId, gefaessId, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import {
  ANLAGE_R,
  aufStation,
  inDerBox,
  netztopfPlatz,
  reservierung,
  saatTeile,
  SORTE,
} from '../fixtures/saeen.ts';
import { vorgangAnwenden } from '../fixtures/sichten.ts';
import { ANLAGE_AT, atlasSaatTeile, PLATZ_AT } from './atlas-fixture.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');
const SPAETER = new Date('2027-01-07T09:00:00Z');

const EIN =
  'Die Lösung bleibt. Ab jetzt gilt das Kontrollband der Station, die feste Dosis ab dem nächsten Ansatz.';
const AUS =
  'Die Lösung bleibt. Ab dem nächsten Ansatz rechnet der Düngerrechner nach den Pflanzen im Gefäss.';
const GESPERRT = 'Station umschalten gesperrt: zuerst umsetzen oder beenden';
const ATLAS = 'In einer Anlage mit Direktsaat je Loch gibt es keine Station.';

const folge = (praefix = '4c') => {
  let n = 0;
  return () => uid(praefix, ++n);
};
const neu = (v: Vorgang, tabelle: string) =>
  v
    .filter((s): s is Extract<Schritt, { art: 'neu' }> => s.art === 'neu' && s.tabelle === tabelle)
    .map((s) => s.felder as Record<string, unknown>);
const stornos = (v: Vorgang, tabelle: string) =>
  v
    .filter((s): s is Extract<Schritt, { art: 'storno' }> => s.art === 'storno' && s.tabelle === tabelle)
    .map((s) => s.clientId);
const offeneBelegung = (t: Teile, kennung: string) =>
  (t['gefaess'] ?? []).filter(
    (g) => g['platz_id'] === platzId(kennung) && g['storniert_am'] === null && g['gueltig_bis'] === null,
  );
const status = (t: Teile, kennung: string) =>
  t['v_gefaess_status']?.find((s) => s['gefaess_id'] === offeneBelegung(t, kennung)[0]?.['id'])?.['status'];
const fuellzustand = (t: Teile, kennung: string) =>
  t['v_fuellzustand']?.find((f) => f['platz_id'] === platzId(kennung))?.['fuellzustand'];
const istZiel = (t: Teile, kennung: string) =>
  zielgefaesse(t, ANLAGE_R).some((z) => z.platzId === platzId(kennung));
const kennungen = (t: Teile, kennung: string) =>
  toepfeAm(t, platzId(kennung))
    .map((n) => n.kennung)
    .sort();
const gesperrt = (v: readonly { feld: string; grund: string }[]) =>
  v.filter((x) => x.feld === 'feste_dosis').map((x) => x.grund);

const leer = () => saatTeile(JETZT, { ohneSatzIn23: true });

/** eigene Töpfe 4.2.1 bis 4.2.4 (80 mm), wie sie ein Zielgefäss 4.2 ohne feste Dosis trägt */
const TOEPFE_42 = [1, 2, 3, 4].map((n) => uid('31', 200 + n));

/** 4.2 (S8, Konstantpegel) als Zielgefäss ohne feste Dosis mit eigenen Töpfen je Loch */
function zielgefaess42(t: Teile = leer()): Teile {
  for (const g of t['gefaess'] ?? []) if (g['platz_id'] === platzId('4.2')) g['feste_dosis'] = false;
  TOEPFE_42.forEach((id, i) =>
    (t['netztopf'] ??= []).push({
      id,
      client_id: id,
      anlage_id: ANLAGE_R,
      kennung: `4.2.${i + 1}`,
      groesse_mm: 80,
      heim_platz_id: platzId('4.2'),
      heim_loch_nr: i + 1,
      aktiv: true,
      storniert_am: null,
    }),
  );
  t['v_netztopf_platz'] = netztopfPlatz(t);
  return t;
}

/** laufende Lösung in 4.2 seit 3 Tagen (Neuansatz nach dem Erfassen) */
function mitLoesung42(t: Teile): Teile {
  (t['naehrloesungsansatz'] ??= []).push({
    id: uid('21', 42),
    platz_id: platzId('4.2'),
    typ: 'neuansatz',
    status: 'abgeschlossen',
    begonnen_am: '2027-01-04T08:00:00.000Z',
    volumen_l: 2.3,
    schnappschuss: {},
    gilt_ab: '2027-01-04T08:00:00.000Z',
    storniert_am: null,
  });
  (t['v_fuellzustand'] ?? []).forEach((f) => {
    if (f['platz_id'] === platzId('4.2')) {
      f['fuellzustand'] = 'loesung';
      f['letzter_ansatz'] = '2027-01-04T08:00:00.000Z';
    }
  });
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// ST-AK5 Ein- und ausschalten
// ---------------------------------------------------------------------------------------------------------------

describe('ST-AK5 «Feste Dosis (Station)» ein- und ausschalten (R8.3, R9.3, 8.2 A1)', () => {
  it('ST-AK5 8 cm einschalten: neue Belegung, Töpfe storniert, Stationsplätze +4, aus den Zielgefässen', () => {
    const t = zielgefaess42();
    expect(stationsPlaetze(t, ANLAGE_R)).toEqual({ 50: 32, 80: 4 });
    expect(istZiel(t, '4.2')).toBe(true);
    const a: Aenderung = { festeDosis: true };
    expect(festeDosisPruefen(t, platzId('4.2'), true)).toEqual([]);
    expect(aenderungPruefen(t, platzId('4.2'), a)).toEqual([]);

    const v = aenderungVorgang(t, platzId('4.2'), a, folge(), JETZT);
    // neue Belegung: Storno, geschlossene Kopie bis jetzt, neue Zeile ab jetzt
    expect(stornos(v, 'gefaess')).toEqual([gefaessId('4.2')]);
    const zeilen = neu(v, 'gefaess');
    expect(zeilen).toHaveLength(2);
    expect(zeilen.find((g) => g['gueltig_bis'] !== null)).toMatchObject({
      feste_dosis: false,
      gueltig_bis: JETZT.toISOString(),
    });
    expect(zeilen.find((g) => g['gueltig_bis'] === null)).toMatchObject({
      platz_id: platzId('4.2'),
      betriebsart: 'konstantpegel',
      feste_dosis: true,
      deckeltyp_id: deckelId('S8'),
      gueltig_von: JETZT.toISOString(),
    });
    // 80 mm mit fester Dosis: keine eigenen Töpfe (Plan 21 A5)
    expect([...stornos(v, 'netztopf')].sort()).toEqual([...TOEPFE_42].sort());
    expect(neu(v, 'netztopf')).toEqual([]);
    expect(vorgangPruefen(v)).toEqual([]);

    const nachher = vorgangAnwenden(t, v, JETZT);
    expect(offeneBelegung(nachher, '4.2')).toHaveLength(1);
    expect(stationsPlaetze(nachher, ANLAGE_R)).toEqual({ 50: 32, 80: 8 });
    expect(istZiel(nachher, '4.2')).toBe(false);
    expect(toepfeAm(nachher, platzId('4.2'))).toEqual([]);
  });

  it('ST-AK5 8 cm ausschalten: vier neue Töpfe, Zielgefäss', () => {
    const t = leer();
    expect(istZiel(t, '4.2')).toBe(false);
    const a: Aenderung = { festeDosis: false };
    expect(aenderungPruefen(t, platzId('4.2'), a)).toEqual([]);
    const v = aenderungVorgang(t, platzId('4.2'), a, folge(), JETZT);
    expect(stornos(v, 'gefaess')).toEqual([gefaessId('4.2')]);
    expect(neu(v, 'gefaess').find((g) => g['gueltig_bis'] === null)).toMatchObject({
      feste_dosis: false,
      gueltig_von: JETZT.toISOString(),
    });
    expect(stornos(v, 'netztopf')).toEqual([]);
    const toepfe = neu(v, 'netztopf');
    expect(toepfe.map((n) => [n['kennung'], n['heim_loch_nr'], n['groesse_mm'], n['heim_platz_id']])).toEqual(
      [1, 2, 3, 4].map((l) => [`4.2.${l}`, l, 80, platzId('4.2')]),
    );
    expect(toepfe.every((n) => n['client_id'] === n['id'] && n['anlage_id'] === ANLAGE_R)).toBe(true);
    // Belegung vor den Töpfen (Fremdschlüssel)
    const tabellen = v.map((s) => s.tabelle);
    expect(tabellen.lastIndexOf('gefaess')).toBeLessThan(tabellen.indexOf('netztopf'));
    expect(vorgangPruefen(v)).toEqual([]);

    const nachher = vorgangAnwenden(t, v, JETZT);
    expect(stationsPlaetze(nachher, ANLAGE_R)).toEqual({ 50: 32, 80: 4 });
    expect(istZiel(nachher, '4.2')).toBe(true);
    expect(kennungen(nachher, '4.2')).toEqual(['4.2.1', '4.2.2', '4.2.3', '4.2.4']);
  });

  it('ST-AK5 5 cm ein und aus: Töpfe gleich, Plätze ±13', () => {
    const t = leer();
    const vorher = kennungen(t, '4.4');
    expect(vorher).toHaveLength(13);

    const aus = aenderungVorgang(t, platzId('4.4'), { festeDosis: false }, folge('4d'), JETZT);
    expect(neu(aus, 'gefaess')).toHaveLength(2);
    expect(stornos(aus, 'netztopf')).toEqual([]);
    expect(neu(aus, 'netztopf')).toEqual([]);
    const t1 = vorgangAnwenden(t, aus, JETZT);
    expect(stationsPlaetze(t1, ANLAGE_R)).toEqual({ 50: 19, 80: 8 });
    expect(istZiel(t1, '4.4')).toBe(true);
    expect(kennungen(t1, '4.4')).toEqual(vorher);

    expect(aenderungPruefen(t1, platzId('4.4'), { festeDosis: true })).toEqual([]);
    const ein = aenderungVorgang(t1, platzId('4.4'), { festeDosis: true }, folge('4e'), SPAETER);
    expect(neu(ein, 'gefaess').find((g) => g['gueltig_bis'] === null)).toMatchObject({
      feste_dosis: true,
      gueltig_von: SPAETER.toISOString(),
    });
    expect(stornos(ein, 'netztopf')).toEqual([]);
    expect(neu(ein, 'netztopf')).toEqual([]);
    const t2 = vorgangAnwenden(t1, ein, SPAETER);
    expect(stationsPlaetze(t2, ANLAGE_R)).toEqual({ 50: 32, 80: 8 });
    expect(istZiel(t2, '4.4')).toBe(false);
    expect(kennungen(t2, '4.4')).toEqual(vorher);
    expect(offeneBelegung(t2, '4.4')).toHaveLength(1);
  });

  it('ST-AK5 Betriebsart weg von Konstantpegel gleicht Töpfe an', () => {
    const t = leer();
    // die Maske setzt beim Wechsel weg von Konstantpegel festeDosis = false
    const a: Aenderung = { betriebsart: 'dwc', festeDosis: false, intervalle: INTERVALLE.dwc };
    expect(aenderungPruefen(t, platzId('4.2'), a)).toEqual([]);
    const v = aenderungVorgang(t, platzId('4.2'), a, folge(), JETZT);
    expect(neu(v, 'gefaess').find((g) => g['gueltig_bis'] === null)).toMatchObject({
      betriebsart: 'dwc',
      feste_dosis: false,
    });
    expect(neu(v, 'netztopf').map((n) => n['kennung'])).toEqual(['4.2.1', '4.2.2', '4.2.3', '4.2.4']);
    expect(neu(v, 'ereignis')).toEqual([]);
    const nachher = vorgangAnwenden(t, v, JETZT);
    expect(stationsPlaetze(nachher, ANLAGE_R)).toEqual({ 50: 32, 80: 4 });
    expect(istZiel(nachher, '4.2')).toBe(true);
  });

  it('ST-AK5 Betriebsart und Deckel zusammen mit der festen Dosis: Töpfe nach dem Endstand', () => {
    // 2.1 (DWC, D2 6 × 8 cm) wird Station mit S8: alle sechs Töpfe storniert, keine neuen, box_deckel_tausch
    const t = leer();
    const zurStation: Aenderung = {
      betriebsart: 'konstantpegel',
      festeDosis: true,
      deckeltypId: deckelId('S8'),
      intervalle: INTERVALLE.konstantpegel,
    };
    expect(aenderungPruefen(t, platzId('2.1'), zurStation)).toEqual([]);
    const v = aenderungVorgang(t, platzId('2.1'), zurStation, folge(), JETZT);
    expect([...stornos(v, 'netztopf')].sort()).toEqual(
      [1, 2, 3, 4, 5, 6].map((l) => netztopfId(`2.1.${l}`)).sort(),
    );
    expect(neu(v, 'netztopf')).toEqual([]);
    expect(neu(v, 'ereignis').map((e) => e['typ'])).toEqual(['box_deckel_tausch']);
    const t1 = vorgangAnwenden(t, v, JETZT);
    expect(stationsPlaetze(t1, ANLAGE_R)).toEqual({ 50: 32, 80: 12 });
    expect(istZiel(t1, '2.1')).toBe(false);

    // 4.2 wird DWC mit D2: sechs neue Töpfe, box_deckel_tausch
    const zumZiel: Aenderung = {
      betriebsart: 'dwc',
      festeDosis: false,
      deckeltypId: deckelId('D2'),
      intervalle: INTERVALLE.dwc,
    };
    expect(aenderungPruefen(t, platzId('4.2'), zumZiel)).toEqual([]);
    const w = aenderungVorgang(t, platzId('4.2'), zumZiel, folge('4f'), JETZT);
    expect(stornos(w, 'netztopf')).toEqual([]);
    expect(neu(w, 'netztopf').map((n) => [n['kennung'], n['groesse_mm']])).toEqual(
      [1, 2, 3, 4, 5, 6].map((l) => [`4.2.${l}`, 80]),
    );
    expect(neu(w, 'ereignis').map((e) => e['typ'])).toEqual(['box_deckel_tausch']);
  });

  it('ST-AK5 kein box_deckel_tausch, Prüfstatus bleibt', () => {
    const t = mitLoesung42(zielgefaess42());
    expect(status(t, '4.2')).toBe('in_betrieb');
    const v = aenderungVorgang(t, platzId('4.2'), { festeDosis: true }, folge(), JETZT);
    expect(neu(v, 'ereignis')).toEqual([]);
    expect(v.some((s) => s.tabelle === 'ereignis')).toBe(false);
    const nachher = vorgangAnwenden(t, v, JETZT);
    expect(status(nachher, '4.2')).toBe('in_betrieb');
    // Lösung und Füllzustand bleiben
    expect(fuellzustand(nachher, '4.2')).toBe('loesung');
  });

  it('ST-AK5 Hinweis nur bei Lösung', () => {
    // einschalten mit Lösung
    const ziel = mitLoesung42(zielgefaess42());
    expect(festeDosisHinweis(ziel, platzId('4.2'), true)).toBe(EIN);
    expect(festeDosisHinweis(ziel, platzId('4.2'), false)).toBeUndefined();
    // ausschalten mit Lösung
    const station = mitLoesung42(leer());
    expect(festeDosisHinweis(station, platzId('4.2'), false)).toBe(AUS);
    expect(festeDosisHinweis(station, platzId('4.2'), true)).toBeUndefined();
    // ohne Lösung kein Hinweis
    expect(fuellzustand(leer(), '4.2')).toBe('leer');
    expect(festeDosisHinweis(leer(), platzId('4.2'), false)).toBeUndefined();
    expect(festeDosisHinweis(zielgefaess42(), platzId('4.2'), true)).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// ST-AK6 Sperre bei Pflanzen, Reservierungen und fremden Töpfen
// ---------------------------------------------------------------------------------------------------------------

/** zwei Pflanzungen Salat Lollo Rossa auf der Station 4.4, Loch 1 und 2 */
function pflanzeAuf44(): Teile {
  const t = leer();
  aufStation(t, {
    satzNr: 50,
    sorteId: SORTE.lollo,
    saatdatum: '2027-01-02',
    loecher: [
      ['4.4', 1],
      ['4.4', 2],
    ],
  });
  return t;
}

/** Chili Cayenne in A3 mit einer Reservierung auf den Topf `topf` */
function reserviert(t: Teile, topf: string): Teile {
  const [p] = inDerBox(t, {
    satzNr: 60,
    sorteId: SORTE.cayenne,
    saatdatum: '2027-01-05',
    schwaemme: 2,
    box: 'A3',
  });
  reservierung(t, { nr: 60, pflanzungId: p as string, netztopfId: netztopfId(topf), vorgabe: '2027-02-09' });
  return t;
}

describe('ST-AK6 Umschalten gesperrt (R8.2, R8.3, A2, A3)', () => {
  it('ST-AK6 Pflanze auf der Station: gesperrt mit Sorte und «zuerst umsetzen oder beenden», kein Topf storniert', () => {
    const t = pflanzeAuf44();
    const toepfeVorher = structuredClone(t['netztopf']);
    expect(festeDosisPruefen(t, platzId('4.4'), false)).toEqual([
      { feld: 'feste_dosis', grund: `${GESPERRT} (Salat Lollo Rossa im Gefäss)` },
    ]);
    expect(gesperrt(aenderungPruefen(t, platzId('4.4'), { festeDosis: false }))).toEqual([
      `${GESPERRT} (Salat Lollo Rossa im Gefäss)`,
    ]);
    // gleicher Wert wie der Stand: keine Sperre
    expect(festeDosisPruefen(t, platzId('4.4'), true)).toEqual([]);
    // Zielgefäss 2.3 mit Pflanzen (80 mm): Einschalten storniert sonst alle sechs Töpfe
    const z = saatTeile(JETZT);
    expect(gesperrt(festeDosisPruefen(z, platzId('2.3'), true))).toEqual([
      `${GESPERRT} (Salat Lollo Rossa im Gefäss)`,
    ]);
    expect(
      gesperrt(
        aenderungPruefen(z, platzId('2.3'), {
          betriebsart: 'konstantpegel',
          festeDosis: true,
          intervalle: INTERVALLE.konstantpegel,
        }),
      ),
    ).toEqual([`${GESPERRT} (Salat Lollo Rossa im Gefäss)`]);
    expect(kennungen(z, '2.3')).toHaveLength(6);
    expect(t['netztopf']).toEqual(toepfeVorher);
  });

  it('ST-AK6 Reservierung im Zielgefäss: gesperrt', () => {
    const t = reserviert(leer(), '2.2.1');
    expect(festeDosisPruefen(t, platzId('2.2'), true)).toEqual([
      { feld: 'feste_dosis', grund: `${GESPERRT} (Chili Cayenne reserviert)` },
    ]);
    // Pflanzen und Reservierung zusammen, je Satz und Art einmal
    const beide = reserviert(saatTeile(JETZT), '2.3.4');
    expect(gesperrt(festeDosisPruefen(beide, platzId('2.3'), true))).toEqual([
      `${GESPERRT} (Salat Lollo Rossa im Gefäss, Chili Cayenne reserviert)`,
    ]);
  });

  it('ST-AK6 auch beim Wechsel der Betriebsart', () => {
    const t = pflanzeAuf44();
    const v = aenderungPruefen(t, platzId('4.4'), {
      betriebsart: 'dwc',
      festeDosis: false,
      intervalle: INTERVALLE.dwc,
    });
    expect(gesperrt(v)).toEqual([`${GESPERRT} (Salat Lollo Rossa im Gefäss)`]);
    // Zielgefäss mit Reservierung wird über die Betriebsart zur Station
    const r = reserviert(leer(), '2.2.1');
    expect(
      gesperrt(
        aenderungPruefen(r, platzId('2.2'), {
          betriebsart: 'konstantpegel',
          festeDosis: true,
          intervalle: INTERVALLE.konstantpegel,
        }),
      ),
    ).toEqual([`${GESPERRT} (Chili Cayenne reserviert)`]);
    // Betriebsart wechseln ohne Pflanzen bleibt frei
    expect(
      gesperrt(
        aenderungPruefen(leer(), platzId('4.4'), {
          betriebsart: 'dwc',
          festeDosis: false,
          intervalle: INTERVALLE.dwc,
        }),
      ),
    ).toEqual([]);
  });

  it('ST-AK6 fremder Topf: gesperrt mit Kennung', () => {
    // Zieltopf 2.1.3 steht ohne aktive Pflanzung auf der Station 4.2, Loch 1
    const t = leer();
    for (const n of t['v_netztopf_platz'] ?? [])
      if (n['netztopf_id'] === netztopfId('2.1.3')) {
        n['platz_id'] = platzId('4.2');
        n['loch_nr'] = 1;
        n['ausser_heim'] = true;
      }
    expect(festeDosisPruefen(t, platzId('4.2'), false)).toEqual([
      { feld: 'feste_dosis', grund: 'Station umschalten gesperrt: Topf 2.1.3 steht noch in Loch 1' },
    ]);
    // zweiter fremder Topf: beide genannt
    for (const n of t['v_netztopf_platz'] ?? [])
      if (n['netztopf_id'] === netztopfId('2.1.4')) {
        n['platz_id'] = platzId('4.2');
        n['loch_nr'] = 3;
        n['ausser_heim'] = true;
      }
    const [grund] = gesperrt(festeDosisPruefen(t, platzId('4.2'), false));
    expect(grund).toContain('Station umschalten gesperrt: ');
    expect(grund).toContain('Topf 2.1.3 steht noch in Loch 1');
    expect(grund).toContain('2.1.4');
    expect(grund).toContain('Loch 3');
  });

  // Prüfer Runde 1, Befund 1: der Topf verschwände beim Einschalten still von 2.1
  it('ST-AK6 eigener Topf ohne Pflanze anderswo: gesperrt mit Kennung und Ort', () => {
    const t = zielgefaess42();
    for (const n of t['v_netztopf_platz'] ?? [])
      if (n['netztopf_id'] === TOEPFE_42[2]) {
        n['platz_id'] = platzId('2.1');
        n['loch_nr'] = 1;
        n['ausser_heim'] = true;
      }
    expect(festeDosisPruefen(t, platzId('4.2'), true)).toEqual([
      { feld: 'feste_dosis', grund: 'Station umschalten gesperrt: Topf 4.2.3 steht noch auf 2.1.1' },
    ]);
  });

  it('ST-AK6 eigene Töpfe im selben Gefäss vertauscht: nicht gesperrt', () => {
    const t = zielgefaess42();
    for (const n of t['v_netztopf_platz'] ?? [])
      if (n['netztopf_id'] === TOEPFE_42[0] || n['netztopf_id'] === TOEPFE_42[1]) {
        n['loch_nr'] = n['netztopf_id'] === TOEPFE_42[0] ? 2 : 1;
        n['ausser_heim'] = true;
      }
    expect(festeDosisPruefen(t, platzId('4.2'), true)).toEqual([]);
  });

  it('ST-AK6 Atlas: gesperrt', () => {
    const t = atlasSaatTeile(JETZT);
    expect(festeDosisPruefen(t, PLATZ_AT, true)).toEqual([{ feld: 'feste_dosis', grund: ATLAS }]);
    expect(
      gesperrt(
        aenderungPruefen(t, PLATZ_AT, {
          betriebsart: 'konstantpegel',
          festeDosis: true,
          intervalle: INTERVALLE.konstantpegel,
        }),
      ),
    ).toContain(ATLAS);
    // ausschalten ist im Atlas nichts (feste Dosis dort nie gesetzt)
    expect(festeDosisPruefen(t, PLATZ_AT, false)).toEqual([]);
    expect(zielgefaesse(t, ANLAGE_AT).some((z) => z.platzId === PLATZ_AT)).toBe(true);
  });
});
