// Prüfer Runde 1 zu #414 (Plan 414 «Runde 1»): zwei Töpfe im selben Stationsloch beim «Wiederherstellen», Rat beim
// Neuerfassen, reservierter Topf (A3). Eigene Datei, die Tests des ersten Commits bleiben unverändert. Rein, feste Uhr.
import { describe, expect, it } from 'vitest';
import { entfernenVorgang } from '../../src/domain/anlage/entfernen.ts';
import { erfassenPruefen, type ErfassenEingabe } from '../../src/domain/anlage/erfassen.ts';
import { gefaessAm } from '../../src/domain/anlage/teile.ts';
import type { Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { endeWiederherstellenVorgang, endzustand } from '../../src/domain/phasen/ende.ts';
import { topfOrt } from '../../src/domain/pflanzung/topf.ts';
import { zurueckstellVorgang, zurueckstellZiel } from '../../src/domain/pflanzung/zurueckstellen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { deckelId, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, saatTeile } from '../fixtures/saeen.ts';
import { sichtenNachrechnen, umsetzVorgangAnwenden } from '../fixtures/sichten.ts';
import { TOMATE, UMSETZ_JETZT, verschiebTeile } from '../fixtures/umsetzen.ts';

const J = UMSETZ_JETZT;
const SPAETER = new Date(J.getTime() + 60_000);
const NOCH_SPAETER = new Date(J.getTime() + 120_000);
const ZULETZT = new Date(J.getTime() + 180_000);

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

describe('ZS-AK3 «Wiederherstellen» mit einem fremden Topf im Stationsloch (R8.2, R8.3)', () => {
  const wieder = (t: Teile) => endeWiederherstellenVorgang(t, TOMATE, ids, ZULETZT, ZEITZONE);
  const SPERRE = 'Loch 4.2.1 inzwischen mit Topf 2.1.4 belegt, zuerst zurückstellen';

  it('ZS-AK3 anderer leerer Topf im Loch: gesperrt mit Topf und Loch, nach dem Zurückstellen möglich', () => {
    const t = stelle(zurueck(ausfall(verschiebTeile()), '2.1.2'), '2.1.4', '4.2', 1, NOCH_SPAETER);
    expect(endzustand(t, TOMATE, ZULETZT, ZEITZONE)).toMatchObject({ gesperrt: SPERRE });
    expect(wieder(t)).toEqual({ vorgang: [], hinweis: SPERRE });

    const frei = zurueck(t, '2.1.4', ZULETZT);
    const r = wieder(frei);
    expect(r.hinweis).toBe('Topf 2.1.2 wieder auf 4.2.1 stellen');
    const danach = umsetzVorgangAnwenden(frei, r.vorgang, ZULETZT);
    expect([ort(danach, '2.1.2'), ort(danach, '2.1.4')]).toEqual([
      [platzId('4.2'), 1],
      [platzId('2.1'), 4],
    ]);
  });

  it('ZS-AK3 der eigene Topf im Loch und ein Topf in einem anderen Loch sperren nicht', () => {
    const t = stelle(ausfall(verschiebTeile()), '2.1.4', '4.2', 2, SPAETER);
    expect(endzustand(t, TOMATE, ZULETZT, ZEITZONE)).not.toHaveProperty('gesperrt');
    expect(wieder(t).vorgang).toHaveLength(1);
  });
});

describe('ZS-AK1 reservierter leerer Topf (A3)', () => {
  it('ZS-AK1 er geht zurück, seine Reservierung gilt am Heimplatz weiter', () => {
    const t = stelle(verschiebTeile(), '2.3.6', '4.2', 2);
    const reserviert = (x: Teile) =>
      (x['v_reservierung_aktiv'] ?? []).filter((r) => r['netztopf_id'] === netztopfId('2.3.6')).length;
    expect(reserviert(t)).toBe(1);
    const danach = zurueck(t, '2.3.6');
    expect(ort(danach, '2.3.6')).toEqual([platzId('2.3'), 6]);
    expect(reserviert(danach)).toBe(1);
  });
});

describe('ZS-AK4 Rat in der Meldung (R9.3)', () => {
  it('ZS-AK4 Topf auf einem Gefäss ohne «Zurückstellen»: der Rat nennt den Weg über den gleichen Deckel', () => {
    const t = entferne(stelle(leer(), '2.1.5', '2.3', 1), '2.1');
    expect(zurueckstellZiel(t, netztopfId('2.1.5'))).toBeUndefined();
    const g = gefaessAm(t, platzId('2.1'));
    const p = (t['platz'] ?? []).find((x) => x['id'] === platzId('2.1'));
    const e: ErfassenEingabe = {
      rolle: 'gefaess',
      anlageId: ANLAGE_R,
      bereichId: String(p?.['bereich_id']),
      position: 1,
      betriebsart: 'konstantpegel',
      festeDosis: false,
      luftpumpe: null,
      gefaessmodellId: String(g?.gefaessmodell_id),
      betriebsvolumenL: Number(g?.betriebsvolumen_l),
      deckeltypId: deckelId('D4'),
      intervalle: { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
    };
    expect(erfassenPruefen(t, e)).toEqual([
      {
        feld: 'deckel',
        grund:
          'Erfassen gesperrt: Topf 2.1.5 steht noch auf 2.3.1. Zuerst Deckel und Station wie vorher wählen, danach verschieben.',
      },
    ]);
  });
});
