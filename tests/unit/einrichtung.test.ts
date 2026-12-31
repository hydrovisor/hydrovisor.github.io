// Einrichtungs-Checkliste und Thema (Plan 18 Testliste; UC0, K29, B-04, W7). Injizierte Uhr, Teile des Bündels
// in der Form von PostgREST. Seit Entscheid 0053 (Plan 376) acht Punkte ohne «Messgerät kalibrieren mit Gegenprobe».
import { describe, expect, it } from 'vitest';
import {
  checklisteZeigen,
  einrichtungsStand,
  EINWEICHEN_MS,
} from '../../src/domain/einrichtung/checkliste.ts';
import { themaAttribut, themaAus } from '../../src/domain/einrichtung/thema.ts';
import { restzeit } from '../../src/ui/bausteine/Checklist.tsx';
import { einrichtungsTeile, ID } from '../fixtures/einrichtung.ts';

const JETZT = new Date('2026-12-05T08:00:00Z');
const erledigte = (teile: Record<string, readonly unknown[]> | undefined, ende?: number) =>
  einrichtungsStand(teile, JETZT, ende)
    .punkte.filter((p) => p.erledigt)
    .map((p) => p.nr);

describe('Einrichtungs-Checkliste', () => {
  it('UC0-AK1 acht Punkte in fester Reihenfolge, ohne Daten alle offen und Punkt 1 aktiv', () => {
    const stand = einrichtungsStand(undefined, JETZT);
    expect(stand.punkte.map((p) => p.titel)).toEqual([
      'Anlage anlegen',
      'Messstift 12 h einweichen',
      'Leitungswasser-EC messen (W)',
      'Vorlagen für Box, Deckel und Platte',
      'Gefässe, Anzuchtboxen und Messstelle W erfassen',
      'Etiketten drucken und anbringen',
      'Gefässe prüfen, Schritte 1 bis 3',
      'Erste Aussaat',
    ]);
    expect(stand.punkte.map((p) => p.zustand)).toEqual(['aktiv', ...Array(7).fill('offen')]);
    expect(stand.vollstaendig).toBe(false);
    expect(checklisteZeigen(stand, false)).toBe(true);
  });

  it.each([1, 3, 4, 5, 6, 7, 8])('UC0-AK1 nach Punkt %i sind genau die Punkte bis dort erledigt', (n) => {
    const erwartet = Array.from({ length: n }, (_, i) => i + 1);
    expect(erledigte(einrichtungsTeile(n))).toEqual(erwartet);
  });

  it('UC0-AK1 nach allen acht Punkten ist die Liste vollständig und verschwindet', () => {
    const stand = einrichtungsStand(einrichtungsTeile(8), JETZT);
    expect(stand.vollstaendig).toBe(true);
    expect(checklisteZeigen(stand, false)).toBe(false);
  });

  it('UC0-AK1 Demo- und Testdaten haken nichts ab (A1)', () => {
    // die Vorlagen (Punkt 4) haben keine Datenart
    expect(erledigte(einrichtungsTeile(8, 'demo'))).toEqual([4]);
    expect(erledigte(einrichtungsTeile(8, 'test'))).toEqual([4]);
  });

  it('UC0-AK1 stornierte Zeilen zählen nicht', () => {
    const teile = einrichtungsTeile(3);
    teile['anlage'] = (teile['anlage'] as object[]).map((a) => ({
      ...a,
      storniert_am: '2026-12-02T00:00:00Z',
    }));
    expect(erledigte(teile)).toEqual([]);
    // eine stornierte Messung hakt das Einweichen nicht ab
    const messung = einrichtungsTeile(1);
    messung['platz'] = einrichtungsTeile(3)['platz'] ?? [];
    messung['messung'] = [
      {
        id: '1a000000-0000-4000-8000-000000000091',
        platz_id: ID.platzW,
        messart: 'w',
        ec: 0.42,
        gilt_ab: '2026-12-01T09:00:00Z',
        storniert_am: '2026-12-02T00:00:00Z',
      },
    ];
    expect(erledigte(messung)).toEqual([1]);
    messung['messung'] = [{ ...(messung['messung'][0] as object), storniert_am: null }];
    expect(erledigte(messung)).toEqual([1, 2]);
  });

  it('UC0-AK1 Einweichen: läuft mit Restzeit, nach 12 Stunden erledigt (injizierte Uhr)', () => {
    const teile = einrichtungsTeile(1);
    const ende = JETZT.getTime() + EINWEICHEN_MS;
    const laufend = einrichtungsStand(teile, JETZT, ende).punkte[1];
    expect(laufend?.erledigt).toBe(false);
    expect(laufend?.zustand).toBe('aktiv');
    expect(laufend?.timerEnde).toBe(ende);
    const spaeter = new Date(ende);
    expect(einrichtungsStand(teile, spaeter, ende).punkte[1]?.erledigt).toBe(true);
    expect(einrichtungsStand(teile, spaeter, ende).punkte[2]?.zustand).toBe('aktiv');
  });

  it('UC0-AK1 Punkt 3 öffnet die Messstelle W, sobald sie erfasst ist', () => {
    const teile = einrichtungsTeile(2);
    expect(einrichtungsStand(teile, JETZT).punkte[2]?.ziel).toEqual({
      art: 'gefaess-neu',
      rolle: 'messstelle',
    });
    teile['platz'] = [
      {
        id: ID.platzW,
        anlage_id: ID.anlage,
        kennung: 'W',
        rolle: 'messstelle',
        aktiv: true,
        storniert_am: null,
      },
    ];
    expect(einrichtungsStand(teile, JETZT).punkte[2]?.ziel).toEqual({ art: 'messen', code: 'R-W' });
  });

  it('UC0-AK1 Punkte 6 und 7 verlangen alle Orte bzw. alle Gefässe der echten Anlage', () => {
    const teile = einrichtungsTeile(7);
    teile['etikett'] = (teile['etikett'] as { platz_id: string }[]).filter((e) => e.platz_id !== ID.platzW);
    expect(erledigte(teile)).toEqual([1, 2, 3, 4, 5, 7]);
    const ohneStatus = einrichtungsTeile(7);
    ohneStatus['v_gefaess_status'] = [];
    expect(erledigte(ohneStatus)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('UC0-AK1 Punkt 7: ruhende Gefässe zählen nicht, ein ruhendes allein reicht nicht', () => {
    const ruht = einrichtungsTeile(7);
    ruht['v_gefaess_status'] = [{ gefaess_id: ID.gefaess, status: 'ruht' }];
    expect(erledigte(ruht)).toEqual([1, 2, 3, 4, 5, 6]);
    const betrieb = einrichtungsTeile(7);
    betrieb['v_gefaess_status'] = [{ gefaess_id: ID.gefaess, status: 'in_betrieb' }];
    expect(erledigte(betrieb)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('UC0-AK1 aktiv ist der erste offene Punkt, auch wenn spätere schon erfüllt sind', () => {
    // früher ohne Kalibrierung; seit Entscheid 0053 ohne gemessenen Wasserwert: Punkt 2 und 3 offen, Punkt 4 erfüllt
    const teile = einrichtungsTeile(4);
    teile['v_ec_wasser'] = [{ anlage_id: ID.anlage, ec: 0.5, gemessen_am: null, herkunft: 'annahme' }];
    const stand = einrichtungsStand(teile, JETZT);
    expect(stand.punkte.filter((p) => p.zustand === 'aktiv').map((p) => p.nr)).toEqual([2]);
    expect(stand.punkte[3]?.zustand).toBe('erledigt');
  });

  it('UC0-AK1 Punkt 8 «Erste Aussaat» öffnet seit I1a-06 Säen (Plan 23)', () => {
    const punkt = einrichtungsStand(einrichtungsTeile(7), JETZT).punkte[7];
    expect(punkt?.titel).toBe('Erste Aussaat');
    expect(punkt?.zustand).toBe('aktiv');
    expect(punkt?.ziel).toEqual({ art: 'saeen' });
  });

  it('UC0-AK1 ein gemerkter Abschluss hält die Liste weg (A4)', () => {
    expect(checklisteZeigen(einrichtungsStand(einrichtungsTeile(5), JETZT), true)).toBe(false);
  });
});

describe('Thema (W7)', () => {
  it('UC0-AK6 ohne Einstellung hell, auch bei dunklem Systemmodus', () => {
    expect(themaAttribut(undefined, true)).toBe('light');
    expect(themaAttribut('hell', true)).toBe('light');
    expect(themaAttribut('unbekannt', true)).toBe('light');
  });

  it('UC0-AK6 dunkel und wie System', () => {
    expect(themaAttribut('dunkel', false)).toBe('dark');
    expect(themaAttribut('system', true)).toBe('dark');
    expect(themaAttribut('system', false)).toBe('light');
    expect(themaAus({ einstellung: [{ thema: 'dunkel' }] })).toBe('dunkel');
    expect(themaAus(undefined)).toBeUndefined();
  });
});

describe('Restzeit der Checkliste', () => {
  it('UC0-AK1 Restzeit ab einer Stunde mit Stunden', () => {
    expect(restzeit(EINWEICHEN_MS, 0)).toBe('12:00:00');
    expect(restzeit(3_600_000, 1_000)).toBe('59:59');
    expect(restzeit(3_661_000, 0)).toBe('1:01:01');
  });
});
