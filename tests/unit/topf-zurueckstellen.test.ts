// Leeren Topf von der Station zurückstellen und Sperre beim Neuerfassen (Issue #414, Plan 414; R8.2, R8.3, R9.3).
// Rein, feste Uhr. verschiebTeile(): Ochsenherz (TOMATE) im Topf 2.1.2 auf der Station 4.2 Loch 1.
import { describe, expect, it } from 'vitest';
import { deckeltauschPruefen } from '../../src/domain/anlage/aendern.ts';
import { entfernenVorgang } from '../../src/domain/anlage/entfernen.ts';
import { erfassenPruefen, type ErfassenEingabe } from '../../src/domain/anlage/erfassen.ts';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { gefaessKopf } from '../../src/domain/anlage/gefaesskopf.ts';
import { lochLeiste } from '../../src/domain/anlage/lochwahl.ts';
import { gefaessAm } from '../../src/domain/anlage/teile.ts';
import { vorgangPruefen, type Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { endeWiederherstellenVorgang } from '../../src/domain/phasen/ende.ts';
import { topfOrt } from '../../src/domain/pflanzung/topf.ts';
import { zurueckstellVorgang, zurueckstellZiel } from '../../src/domain/pflanzung/zurueckstellen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { deckelId, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, saatTeile } from '../fixtures/saeen.ts';
import { sichtenNachrechnen, umsetzVorgangAnwenden } from '../fixtures/sichten.ts';
import { EICHBLATT_21, TOMATE, UMSETZ_JETZT, verschiebTeile } from '../fixtures/umsetzen.ts';

const J = UMSETZ_JETZT;
const SPAETER = new Date(J.getTime() + 60_000);
const NOCH_SPAETER = new Date(J.getTime() + 120_000);

let n = 0;
const ids = () => uid('5e', ++n);
const ereignis = (felder: Record<string, unknown>, jetzt = J): Vorgang => {
  const id = ids();
  return [
    {
      art: 'neu',
      tabelle: 'ereignis',
      felder: { client_id: id, id, gilt_ab: jetzt.toISOString(), ...felder },
    },
  ];
};
const stelle = (t: Teile, topf: string, gefaess: string, loch: number, jetzt = J) =>
  umsetzVorgangAnwenden(
    t,
    ereignis(
      {
        typ: 'verschieben',
        netztopf_id: netztopfId(topf),
        daten: { nach_platz_id: platzId(gefaess), nach_loch_nr: loch },
      },
      jetzt,
    ),
    jetzt,
  );
const ausfall = (t: Teile) =>
  umsetzVorgangAnwenden(
    t,
    ereignis({ typ: 'abschluss', pflanzung_id: TOMATE, daten: { grund: 'ausfall' } }),
    J,
  );
const zurueck = (t: Teile, topf: string, jetzt = SPAETER) =>
  umsetzVorgangAnwenden(t, zurueckstellVorgang(t, netztopfId(topf), ids, jetzt).vorgang, jetzt);
const entferne = (t: Teile, gefaess: string) =>
  sichtenNachrechnen(umsetzVorgangAnwenden(t, entfernenVorgang(platzId(gefaess), ids(), J), J));
const ort = (t: Teile, topf: string) => {
  const o = topfOrt(t, netztopfId(topf));
  return [o?.platzId, o?.lochNr];
};
/** Regal ohne Pflanzen */
const leer = () => umsetzVorgangAnwenden(saatTeile(J, { ohneSatzIn23: true }), [], J);
/** nach «Verschieben»: 2.3.1 steht in 2.1 Loch 5, sein Partner 2.1.5 in 2.3 Loch 1; danach 2.1.5 leer auf 4.2.1 */
const kette = () =>
  stelle(stelle(stelle(leer(), '2.3.1', '2.1', 5), '2.1.5', '2.3', 1), '2.1.5', '4.2', 1, SPAETER);

function leiste(t: Teile, code: string, nr: number) {
  const a = gefaessAnsicht(t, code, SPAETER, ZEITZONE);
  if (!a) throw new Error(`${code} fehlt in der Fixture`);
  const kopf = gefaessKopf(t, a, SPAETER, ZEITZONE);
  return lochLeiste({ a, kopf, teile: t, auswahl: { gewaehlt: [], markiert: nr }, direktsaat: false });
}

describe('ZS-AK1 leeren Topf von der Station zurückstellen (R8.3)', () => {
  it('ZS-AK1 nach dem Ausfall: ein Ereignis verschieben am Topf ohne Pflanzung, danach am Heimplatz', () => {
    const t = ausfall(verschiebTeile());
    expect(ort(t, '2.1.2')).toEqual([platzId('4.2'), 1]);
    const r = zurueckstellVorgang(t, netztopfId('2.1.2'), ids, SPAETER);
    expect(r.text).toBe('Topf 2.1.2 zurück in 2.1 Loch 2');
    expect(vorgangPruefen(r.vorgang)).toEqual([]);
    expect(r.vorgang).toHaveLength(1);
    const felder = r.vorgang[0]?.art === 'neu' ? r.vorgang[0].felder : {};
    expect(felder).toMatchObject({
      typ: 'verschieben',
      netztopf_id: netztopfId('2.1.2'),
      gilt_ab: SPAETER.toISOString(),
      daten: {
        von_platz_id: platzId('4.2'),
        von_loch_nr: 1,
        nach_platz_id: platzId('2.1'),
        nach_loch_nr: 2,
      },
    });
    expect(felder).not.toHaveProperty('pflanzung_id');
    expect(ort(umsetzVorgangAnwenden(t, r.vorgang, SPAETER), '2.1.2')).toEqual([platzId('2.1'), 2]);
  });

  it('ZS-AK1 der Deckeltausch ist danach am Heimgefäss und an der Station frei', () => {
    const t = stelle(leer(), '2.1.5', '4.2', 1);
    const sperren = (x: Teile) => [
      deckeltauschPruefen(x, platzId('2.1'), deckelId('D4')).length,
      deckeltauschPruefen(x, platzId('4.2'), deckelId('D2')).length,
    ];
    expect(sperren(t)).toEqual([1, 1]);
    expect(sperren(zurueck(t, '2.1.5'))).toEqual([0, 0]);
  });

  it('ZS-AK1 besetztes Heimloch: der Topf kommt in das Loch, das leer steht', () => {
    const t = kette();
    const r = zurueckstellVorgang(t, netztopfId('2.1.5'), ids, NOCH_SPAETER);
    expect(r.text).toBe('Topf 2.1.5 zurück in 2.3 Loch 1');
    const danach = umsetzVorgangAnwenden(t, r.vorgang, NOCH_SPAETER);
    expect(ort(danach, '2.1.5')).toEqual([platzId('2.3'), 1]);
    expect(ort(danach, '2.3.1')).toEqual([platzId('2.1'), 5]);
  });

  it('ZS-AK1 auch aus einer entfernten Station in ein entferntes Gefäss', () => {
    const t = entferne(entferne(stelle(leer(), '2.1.5', '4.2', 1), '2.1'), '4.2');
    expect(zurueckstellZiel(t, netztopfId('2.1.5'))).toMatchObject({ platzId: platzId('2.1'), lochNr: 5 });
  });
});

describe('ZS-AK2 wo die Taste erscheint (R8.3)', () => {
  it('ZS-AK2 im Loch der Station und im Heimloch, mit dem Ziel in der Zeile', () => {
    const t = ausfall(verschiebTeile());
    const erwartet = {
      art: 'loch',
      zurueckstellen: { netztopfId: netztopfId('2.1.2') },
      zeile: 'Leerer Topf: gehört in 2.1 Loch 2',
    };
    expect(leiste(t, 'R-4.2', 1)).toMatchObject(erwartet);
    expect(leiste(t, 'R-2.1', 2)).toMatchObject(erwartet);
    expect(leiste(t, 'R-4.2', 1)).not.toHaveProperty('verschiebenTopf');
  });

  it('ZS-AK2 besetztes Heimloch: die Zeile nennt beide Löcher', () => {
    expect(leiste(kette(), 'R-4.2', 1)).toMatchObject({
      zeile: 'Leerer Topf: kommt in 2.3 Loch 1, 2.1 Loch 5 ist besetzt',
    });
  });

  it('ZS-AK2 nie mit Pflanze im Topf, auch nicht vom Heimloch aus', () => {
    const t = verschiebTeile();
    expect(zurueckstellZiel(t, netztopfId('2.1.2'))).toBeUndefined();
    expect(zurueckstellVorgang(t, netztopfId('2.1.2'), ids, SPAETER).vorgang).toEqual([]);
    expect(leiste(t, 'R-4.2', 1)).not.toHaveProperty('zurueckstellen');
    expect(leiste(t, 'R-2.1', 2)).not.toHaveProperty('zurueckstellen');
  });

  it('ZS-AK2 Pflanze ohne eigenen Topf im selben Stationsloch: der Topf bleibt (A4)', () => {
    const t = verschiebTeile();
    for (const z of t['v_pflanzung_zustand'] ?? []) if (z['pflanzung_id'] === TOMATE) z['netztopf_id'] = null;
    expect(zurueckstellZiel(t, netztopfId('2.1.2'))).toBeUndefined();
  });

  it('ZS-AK2 neuer Topf mit Pflanze im selben Stationsloch: der leere Topf geht vom Heimloch aus zurück', () => {
    const t = stelle(verschiebTeile(), '2.1.4', '4.2', 1, SPAETER);
    expect(leiste(t, 'R-2.1', 4)).toMatchObject({ zurueckstellen: { netztopfId: netztopfId('2.1.4') } });
  });

  it('ZS-AK2 nicht am Heimplatz und nicht in einem Gefäss ohne feste Dosis', () => {
    const t = stelle(leer(), '2.1.5', '2.3', 1);
    expect(zurueckstellZiel(t, netztopfId('2.1.5'))).toBeUndefined();
    expect(zurueckstellZiel(t, netztopfId('2.1.4'))).toBeUndefined();
  });
});

describe('ZS-AK3 «Wiederherstellen» nach dem Zurückstellen (R8.2, R8.3)', () => {
  const wieder = (t: Teile) => endeWiederherstellenVorgang(t, TOMATE, ids, NOCH_SPAETER, ZEITZONE);
  const zustand = (t: Teile) =>
    (t['v_pflanzung_zustand'] ?? []).find((z) => z['pflanzung_id'] === TOMATE) ?? {};

  it('ZS-AK3 der Topf geht wieder auf die Station, mit Hinweis', () => {
    const t = zurueck(ausfall(verschiebTeile()), '2.1.2');
    const r = wieder(t);
    expect(r.hinweis).toBe('Topf 2.1.2 wieder auf 4.2.1 stellen');
    expect(vorgangPruefen(r.vorgang)).toEqual([]);
    const danach = umsetzVorgangAnwenden(t, r.vorgang, NOCH_SPAETER);
    expect(ort(danach, '2.1.2')).toEqual([platzId('4.2'), 1]);
    expect(zustand(danach)).toMatchObject({
      status: 'aktiv',
      platz_id: platzId('4.2'),
      loch_nr: 1,
      netztopf_id: netztopfId('2.1.2'),
    });
  });

  it('ZS-AK3 ohne Zurückstellen bleibt der Vorgang wie bisher', () => {
    const r = wieder(ausfall(verschiebTeile()));
    expect(r.vorgang).toHaveLength(1);
    expect(r.hinweis).toBeUndefined();
  });

  it('ZS-AK3 Topf inzwischen vergeben: Pflanze ohne Topf, der Topf bleibt, wo er ist', () => {
    const t = zurueck(ausfall(verschiebTeile()), '2.1.2');
    const r = { ...(t['reservierung'] ?? [])[0], id: uid('5f', 1), client_id: uid('5f', 1) };
    Object.assign(r, {
      pflanzung_id: EICHBLATT_21,
      netztopf_id: netztopfId('2.1.2'),
      gilt_ab: SPAETER.toISOString(),
      storniert_am: null,
    });
    t['reservierung'] = [...(t['reservierung'] ?? []), r];
    t['v_reservierung_aktiv'] = [...(t['v_reservierung_aktiv'] ?? []), r];
    const erg = wieder(t);
    expect(erg.hinweis).toContain('Zieltopf 2.1.2 inzwischen vergeben');
    const danach = umsetzVorgangAnwenden(t, erg.vorgang, NOCH_SPAETER);
    expect(ort(danach, '2.1.2')).toEqual([platzId('2.1'), 2]);
    expect(zustand(danach)).toMatchObject({ status: 'aktiv', platz_id: platzId('4.2'), netztopf_id: null });
  });

  it('ZS-AK3 Topf durch einen Deckeltausch weggefallen: Pflanze ohne Zieltopf, Reservierung storniert', () => {
    const t = zurueck(ausfall(verschiebTeile()), '2.1.2');
    for (const x of t['netztopf'] ?? [])
      if (x['id'] === netztopfId('2.1.2')) x['storniert_am'] = SPAETER.toISOString();
    const r = wieder(t);
    expect(r.hinweis).toBe('Zieltopf gibt es nicht mehr: Pflanze ohne Zieltopf');
    expect(r.vorgang.filter((s) => s.art === 'storno').map((s) => s.tabelle)).toEqual(['reservierung']);
    const danach = umsetzVorgangAnwenden(t, r.vorgang, NOCH_SPAETER);
    expect(zustand(danach)).toMatchObject({ status: 'aktiv', platz_id: platzId('4.2'), netztopf_id: null });
  });
});

describe('ZS-AK4 entferntes Gefäss neu erfassen (R9.3, R8.3)', () => {
  function eingabe(t: Teile, kennung: string, a: { deckel?: string; festeDosis?: boolean } = {}) {
    const g = gefaessAm(t, platzId(kennung));
    const p = (t['platz'] ?? []).find((x) => x['id'] === platzId(kennung));
    const e: ErfassenEingabe = {
      rolle: 'gefaess',
      anlageId: ANLAGE_R,
      bereichId: String(p?.['bereich_id']),
      position: Number(kennung.split('.')[1]),
      betriebsart: 'konstantpegel',
      festeDosis: a.festeDosis ?? g?.feste_dosis === true,
      luftpumpe: null,
      gefaessmodellId: String(g?.gefaessmodell_id),
      betriebsvolumenL: Number(g?.betriebsvolumen_l),
      deckeltypId: a.deckel ?? String(g?.deckeltyp_id),
      intervalle: { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
    };
    return e;
  }
  const grund = (wo: string) =>
    `Erfassen gesperrt: ${wo}. Zuerst zurückstellen oder Deckel und Station wie vorher wählen.`;

  it('ZS-AK4 eigener Topf auf der Station: anderer Deckel gesperrt, gleicher möglich, nach dem Zurückstellen frei', () => {
    const t = entferne(stelle(leer(), '2.1.5', '4.2', 1), '2.1');
    const anders = eingabe(t, '2.1', { deckel: deckelId('D4') });
    expect(erfassenPruefen(t, anders)).toEqual([
      { feld: 'deckel', grund: grund('Topf 2.1.5 steht noch auf 4.2.1') },
    ]);
    expect(erfassenPruefen(t, eingabe(t, '2.1'))).toEqual([]);
    expect(erfassenPruefen(sichtenNachrechnen(zurueck(t, '2.1.5')), anders)).toEqual([]);
  });

  it('ZS-AK4 gleicher Deckel, aber neu als Station: gesperrt', () => {
    const t = entferne(stelle(leer(), '2.1.5', '4.2', 1), '2.1');
    expect(erfassenPruefen(t, eingabe(t, '2.1', { festeDosis: true }))).toEqual([
      { feld: 'deckel', grund: grund('Topf 2.1.5 steht noch auf 4.2.1') },
    ]);
  });

  it('ZS-AK4 fremder Topf auf der entfernten Station: gesperrt mit Loch', () => {
    const t = entferne(stelle(leer(), '2.1.5', '4.2', 1), '4.2');
    expect(erfassenPruefen(t, eingabe(t, '4.2', { deckel: deckelId('D2') }))).toEqual([
      { feld: 'deckel', grund: grund('Topf 2.1.5 steht noch in Loch 1') },
    ]);
  });

  it('ZS-AK4 nach dem Entfernen wiederhergestellte Pflanze: gesperrt mit der Sorte', () => {
    const t = entferne(verschiebTeile(), '2.1');
    const [v] = erfassenPruefen(t, eingabe(t, '2.1', { deckel: deckelId('D4') }));
    expect(v?.feld).toBe('deckel');
    expect(v?.grund).toMatch(
      /^Erfassen gesperrt: im Gefäss stehen Pflanzen \(.+\)\. Zuerst umsetzen oder beenden\.$/,
    );
  });

  it('ZS-AK4 ohne Töpfe anderswo bleibt ein anderer Deckel möglich', () => {
    const t = entferne(leer(), '2.1');
    expect(erfassenPruefen(t, eingabe(t, '2.1', { deckel: deckelId('D4') }))).toEqual([]);
  });
});
