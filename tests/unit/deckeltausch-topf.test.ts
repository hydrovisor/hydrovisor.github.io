// Deckeltausch mit einem Topf ohne Pflanze zwischen zwei Gefässen (Issue #407, Plan 407; R8.3). Rein, feste Uhr.
import { describe, expect, it } from 'vitest';
import { aenderungPruefen, aenderungVorgang, deckeltauschPruefen } from '../../src/domain/anlage/aendern.ts';
import { verschiebenPruefen } from '../../src/domain/pflanzung/verschieben.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { deckelId, netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { saatTeile } from '../fixtures/saeen.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');
const leer = () => saatTeile(JETZT, { ohneSatzIn23: true });

function stelle(t: Teile, topf: string, gefaess: string, loch: number): void {
  const n = (t['v_netztopf_platz'] ?? []).find((x) => x['netztopf_id'] === netztopfId(topf));
  if (!n) throw new Error(`Topf ${topf} fehlt in der Fixture`);
  Object.assign(n, {
    platz_id: platzId(gefaess),
    loch_nr: loch,
    ausser_heim: topf !== `${gefaess}.${String(loch)}`,
  });
}

/** wie nach «Verschieben»: 2.3.1 steht in 2.1 Loch 5, der leere Partner 2.1.5 in 2.3 Loch 1 */
function paar(): Teile {
  const t = leer();
  stelle(t, '2.3.1', '2.1', 5);
  stelle(t, '2.1.5', '2.3', 1);
  return t;
}

describe('DT-AK1 Topf ohne Pflanze zwischen zwei Gefässen sperrt den Deckeltausch (R8.3)', () => {
  it('DT-AK1 eigener Topf auf der Station: gesperrt mit Kennung und Ort', () => {
    const t = leer();
    stelle(t, '2.1.3', '4.2', 1);
    const erwartet = [{ feld: 'deckel', grund: 'Deckeltausch gesperrt: Topf 2.1.3 steht noch auf 4.2.1' }];
    expect(deckeltauschPruefen(t, platzId('2.1'), deckelId('D4'))).toEqual(erwartet);
    expect(aenderungPruefen(t, platzId('2.1'), { deckeltypId: deckelId('D4') })).toEqual(erwartet);
  });

  it('DT-AK1 zwei eigene Töpfe anderswo: beide genannt', () => {
    const t = leer();
    stelle(t, '2.1.3', '4.2', 1);
    stelle(t, '2.1.4', '4.2', 2);
    expect(deckeltauschPruefen(t, platzId('2.1'), deckelId('D4'))).toEqual([
      {
        feld: 'deckel',
        grund: 'Deckeltausch gesperrt: Topf 2.1.3 steht noch auf 4.2.1, Topf 2.1.4 steht noch auf 4.2.2',
      },
    ]);
  });

  it('DT-AK1 Topfpaar nach «Verschieben»: an beiden Gefässen gesperrt, nach dem Zurückstellen frei', () => {
    const t = paar();
    expect(deckeltauschPruefen(t, platzId('2.1'), deckelId('D4'))).toEqual([
      { feld: 'deckel', grund: 'Deckeltausch gesperrt: Topf 2.3.1 steht noch in Loch 5' },
    ]);
    expect(deckeltauschPruefen(t, platzId('2.3'), deckelId('D4'))).toEqual([
      { feld: 'deckel', grund: 'Deckeltausch gesperrt: Topf 2.1.5 steht noch in Loch 1' },
    ]);
    // der genannte Topf lässt sich zurückstellen; der Partner geht dabei mit
    const zurueck = { netztopfId: netztopfId('2.3.1'), zielPlatzId: platzId('2.3'), zielLochNr: 1 };
    expect(verschiebenPruefen(t, zurueck, JETZT, ZEITZONE)).toEqual([]);
    stelle(t, '2.3.1', '2.3', 1);
    stelle(t, '2.1.5', '2.1', 5);
    expect(deckeltauschPruefen(t, platzId('2.1'), deckelId('D4'))).toEqual([]);
    expect(deckeltauschPruefen(t, platzId('2.3'), deckelId('D4'))).toEqual([]);
  });
});

describe('DT-AK2 Deckeltausch bleibt frei oder meldet wie bisher (R8.3, UC3-AK6)', () => {
  it('DT-AK2 gleiches Lochbild: nicht gesperrt, der Topf bleibt bestehen', () => {
    const t = leer();
    stelle(t, '2.1.3', '4.2', 1);
    (t['deckeltyp'] ??= []).push({
      id: uid('2f', 20),
      client_id: uid('2f', 20),
      name: 'D2b',
      topfdurchmesser_mm: 80,
      loecher_je_reihe: [3, 3],
      service_oeffnung: true,
      storniert_am: null,
    });
    expect(deckeltauschPruefen(t, platzId('2.1'), uid('2f', 20))).toEqual([]);
    let n = 0;
    const v = aenderungVorgang(
      t,
      platzId('2.1'),
      { deckeltypId: uid('2f', 20) },
      () => uid('4d', ++n),
      JETZT,
    );
    expect(v.length).toBeGreaterThan(0);
    expect(v.filter((s) => s.tabelle === 'netztopf')).toEqual([]);
  });

  it('DT-AK2 eigene Töpfe im selben Gefäss vertauscht: nicht gesperrt', () => {
    const t = leer();
    stelle(t, '2.1.1', '2.1', 2);
    stelle(t, '2.1.2', '2.1', 1);
    expect(deckeltauschPruefen(t, platzId('2.1'), deckelId('D4'))).toEqual([]);
  });

  it('DT-AK2 Pflanzen im Gefäss gehen vor: Meldung wie bisher, ohne Topf', () => {
    const t = saatTeile(JETZT);
    stelle(t, '2.3.6', '4.2', 1);
    const v = deckeltauschPruefen(t, platzId('2.3'), deckelId('D4'));
    expect(v).toHaveLength(1);
    expect(v[0]?.grund).toContain('Deckeltausch gesperrt: im Gefäss stehen Pflanzen (');
    expect(v[0]?.grund).not.toContain('2.3.6');
  });
});
