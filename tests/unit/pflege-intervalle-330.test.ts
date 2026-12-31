// Pflege-Intervalle: Card nach Teilerfolg und fehlgeschlagenem Nachladen (Issue #330, Plan 330; PR-AK2, PR-AK3,
// PR-AK5; Restpunkte R1, R2, R4 aus #326). Reine Helfer in src/domain/anlage/intervalle.ts; Teile aus
// tests/fixtures/regal.ts. Keine Personendaten.
import { describe, expect, it } from 'vitest';
import {
  bestaetigtVor,
  entwurfWaehlen,
  sperreHaelt,
  sperreNachSpeichern,
  standardVorgang,
} from '../../src/domain/anlage/intervalle.ts';
import type { Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import { ANLAGE_R, regalTeile, uid, type Teile } from '../fixtures/regal.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');
const folge = (praefix = '50') => {
  let n = 0;
  return () => uid(praefix, ++n);
};

/** Storno der alten Standardzeile, neue Standardzeile, Storno und Korrekturzeile eines Gefässes */
const VORGANG: Vorgang = [
  { art: 'storno', tabelle: 'anlage_intervall', clientId: uid('5a', 1), grund: 'korrektur' },
  {
    art: 'neu',
    tabelle: 'anlage_intervall',
    felder: {
      client_id: uid('50', 1),
      id: uid('50', 1),
      anlage_id: ANLAGE_R,
      betriebsart: 'dwc',
      intervall_messen_d: 4,
      intervall_nachfuellen_d: 4,
      intervall_wechseln_d: 25,
    },
  },
  { art: 'storno', tabelle: 'gefaess', clientId: uid('2c', 1), grund: 'korrektur' },
  { art: 'neu', tabelle: 'gefaess', felder: { client_id: uid('50', 2), id: uid('50', 2) } },
] as Vorgang;

const mitZeile = (t: Teile, tabelle: string, id: string): Teile => ({
  ...t,
  [tabelle]: [...(t[tabelle] ?? []), { id, client_id: id }],
});

describe('Entwurf der Card (R1)', () => {
  const entwurf = { schluessel: 'a', vorgang: VORGANG, anzahl: 1 };

  it('PR-AK2 Entwurf gilt während Teilerfolg ohne Schlüsselvergleich', () => {
    expect(entwurfWaehlen(entwurf, 'b', true)).toBe(entwurf);
    expect(entwurfWaehlen(entwurf, 'a', true)).toBe(entwurf);
  });

  it('PR-AK2 TO2 ohne Teilerfolg gilt der Entwurf nur bei gleichem Schlüssel', () => {
    expect(entwurfWaehlen(entwurf, 'a', false)).toBe(entwurf);
    expect(entwurfWaehlen(entwurf, 'b', false)).toBeUndefined();
    expect(entwurfWaehlen(undefined, 'a', true)).toBeUndefined();
  });
});

describe('Sperre nach dem Speichern (R2)', () => {
  const alt = regalTeile(JETZT);

  it('PR-AK3 Sperre hält bis zur client_id im Bündel, löst sich nach Ladefehler', () => {
    const sperre = sperreNachSpeichern(VORGANG, 2);
    // der zuletzt geschriebene Schritt «neu»
    expect(sperre).toEqual({ tabelle: 'gefaess', clientId: uid('50', 2), ladefehler: 2 });
    expect(sperreHaelt(sperre, alt, 2)).toBe(true);
    // ein paralleles Nachladen liefert ein neues Bündel ohne die Zeile: weiter gesperrt
    expect(sperreHaelt(sperre, structuredClone(alt), 2)).toBe(true);
    // nur die Standardzeile ist da, die Gefässzeile noch nicht
    expect(sperreHaelt(sperre, mitZeile(alt, 'anlage_intervall', uid('50', 1)), 2)).toBe(true);
    expect(sperreHaelt(sperre, mitZeile(alt, 'gefaess', uid('50', 2)), 2)).toBe(false);
    // das Nachladen ist gescheitert
    expect(sperreHaelt(sperre, alt, 3)).toBe(false);
  });

  it('PR-AK3 nur Standard: die Sperre wartet auf die Zeile anlage_intervall', () => {
    const vorgang = standardVorgang(
      alt,
      ANLAGE_R,
      'dwc',
      { messenD: 4, nachfuellenD: 4, wechselnD: 25 },
      folge(),
    );
    const sperre = sperreNachSpeichern(vorgang, 0);
    expect(sperre).toEqual({ tabelle: 'anlage_intervall', clientId: uid('50', 1), ladefehler: 0 });
    expect(sperreHaelt(sperre, alt, 0)).toBe(true);
    expect(sperreHaelt(sperre, mitZeile(alt, 'anlage_intervall', uid('50', 1)), 0)).toBe(false);
  });

  it('PR-AK3 ohne geschriebene Zeile keine Sperre', () => {
    expect(sperreNachSpeichern([], 0)).toBeUndefined();
    expect(sperreHaelt(undefined, alt, 0)).toBe(false);
  });
});

describe('Ergebnis abweichend (R4)', () => {
  it('PR-AK5 abweichend nach bestätigtem Schritt zählt als Teilerfolg', () => {
    expect(bestaetigtVor(VORGANG, uid('50', 2))).toBe(3);
    expect(bestaetigtVor(VORGANG, uid('50', 1))).toBe(1);
  });

  it('PR-AK5 abweichend am ersten Schritt ist kein Teilerfolg', () => {
    expect(bestaetigtVor(VORGANG.slice(1), uid('50', 1))).toBe(0);
    expect(bestaetigtVor(VORGANG, uid('50', 9))).toBe(0);
  });
});
