// Stand je Anlage im Reiter von «Anlagen» (Issue #416, Plan 416): gezählt werden die Orte des Regalbilds.
import { describe, expect, it } from 'vitest';
import {
  regalFelder,
  regalStand,
  type FeldZustand,
  type RegalFach,
  type RegalFeld,
} from '../../src/domain/anlage/regalbild.ts';
import { einstellungenAus } from '../../src/domain/aufgaben.ts';
import { verteilteAufgaben } from '../../src/domain/aufgaben-verteilung.ts';
import { ANLAGE_R } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { sichtenNachrechnen } from '../fixtures/sichten.ts';

const fach = (...zustaende: FeldZustand[]): RegalFach<RegalFeld> => ({
  art: 'ebene',
  titel: 'Ebene 1',
  reihen: [zustaende.map((zustand) => ({ zustand }) as RegalFeld)],
});

describe('regalStand', () => {
  it('AW-AK5 überfällige Orte gehen vor, auch über mehrere Fächer', () => {
    expect(regalStand([fach('ok', 'ueberfaellig', 'heute'), fach('ueberfaellig')])).toEqual({
      text: '2 überfällig',
      ueberfaellig: true,
    });
  });

  it('AW-AK5 ohne Überfälliges zählen die Orte von heute, sonst «nichts fällig»', () => {
    expect(regalStand([fach('heute', 'ok', 'leer')])).toEqual({ text: '1 heute', ueberfaellig: false });
    expect(regalStand([fach('ok', 'leer')])).toEqual({ text: 'nichts fällig', ueberfaellig: false });
    expect(regalStand([])).toEqual({ text: 'nichts fällig', ueberfaellig: false });
  });

  it('AW-AK5 Regal am 12.1.2027: 2.2, 2.3, 3.1 und 3.3 sind überfällig', () => {
    const t = sichtenNachrechnen(structuredClone(rundgangTeile()));
    const faellig = verteilteAufgaben(t, einstellungenAus(t), JETZT, 'Europe/Zurich');
    expect(regalStand(regalFelder(t, ANLAGE_R, faellig))).toEqual({
      text: '4 überfällig',
      ueberfaellig: true,
    });
  });
});
