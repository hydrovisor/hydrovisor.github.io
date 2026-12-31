// Prüfung des Wasserwerts an der Messstelle W (Issue #386, Entscheid 0057; Konzept R4.1, R10.5). Injizierte Uhr
// Di 12.1.2027 18:00 Zürich, Hundertstel. Regal R und Anlage B aus tests/fixtures/regal.ts. Keine Personendaten.
import { describe, expect, it } from 'vitest';
import { hinweise, type Messart } from '../../src/domain/bewertung/hinweise.ts';
import { messergebnis } from '../../src/domain/messung/ergebnis.ts';
import { messkontext } from '../../src/domain/messung/messkontext.ts';
import { ortAufloesen } from '../../src/domain/ort.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { JETZT } from '../fixtures/messen.ts';
import { ANLAGE_R, regalTeile, vereinen, weitereAnlage, type Teile } from '../fixtures/regal.ts';

const pruefe = (ec: number, letzteW?: number, betriebsart: Messart = 'messstelle') =>
  hinweise(
    {
      betriebsart,
      werte: { ec },
      bewertungen: {},
      vorher: {},
      ansaetze: [],
      ...(letzteW !== undefined ? { letzteW } : {}),
    },
    JETZT,
    ZEITZONE,
  );
const ausloeser = (...e: Parameters<typeof pruefe>) => pruefe(...e).hinweise.map((h) => h.ausloeser);

describe('Wasserwert an der Messstelle W', () => {
  it('WW-AK1 EC 0.19 warnt, 0.20 nicht', () => {
    const r = pruefe(19);
    expect(r.hinweise).toHaveLength(1);
    expect(r.hinweise[0]).toMatchObject({
      ausloeser: 'wasser_pruefen',
      folge: 'EC unter 0.20 ist ungewöhnlich',
      massnahme: 'Messgerät oder Wasser prüfen',
      ton: 'warn',
    });
    expect(r.alarm).toBe(true);
    expect(ausloeser(20)).toEqual([]);
    // tief und abweichend: ein Hinweis, die untere Grenze geht vor
    expect(pruefe(19, 50).hinweise.map((h) => h.folge)).toEqual(['EC unter 0.20 ist ungewöhnlich']);
  });

  it('WW-AK1 ab 1.00 bleibt der bisherige Hinweis und ist der einzige', () => {
    expect(ausloeser(100, 50)).toEqual(['leitungswasser']);
    expect(ausloeser(150)).toEqual(['leitungswasser']);
    expect(ausloeser(99)).toEqual([]);
    expect(ausloeser(99, 50)).toEqual(['wasser_pruefen']);
  });

  it('WW-AK2 letzter Wert 0.50: 0.66 und 0.34 warnen mit beiden Werten, 0.65 und 0.35 nicht', () => {
    expect(pruefe(66, 50).hinweise[0]).toMatchObject({
      ausloeser: 'wasser_pruefen',
      folge: 'EC zuletzt 0.50, jetzt 0.66',
      massnahme: 'Messgerät oder Wasser prüfen',
    });
    expect(pruefe(34, 50).hinweise[0]?.folge).toBe('EC zuletzt 0.50, jetzt 0.34');
    for (const ec of [35, 50, 65]) expect(ausloeser(ec, 50), String(ec)).toEqual([]);
  });

  it('WW-AK2 an Gefässen nie', () => {
    for (const art of ['dwc', 'kratky', 'kratky_belueftet', 'konstantpegel', 'station'] as const)
      for (const ec of [10, 90, 120]) expect(ausloeser(ec, 50, art), `${art} ${String(ec)}`).toEqual([]);
  });
});

type Zeile = Record<string, unknown>;

/** Regal R mit einer weiteren Anlage B; `wasser` je Anlage (r, b) */
function mitWasser(datenart: 'echt' | 'demo', wasser: (b: string) => Zeile[]): Teile {
  const b = weitereAnlage('B', datenart);
  const t = vereinen(regalTeile(JETZT), b);
  t['v_ec_wasser'] = wasser((b['anlage'] ?? [])[0]?.['id'] as string);
  return t;
}
const zeile = (anlage: string, ec: number, gemessenAm: string | null, herkunft = 'messung'): Zeile => ({
  anlage_id: anlage,
  ec,
  gemessen_am: gemessenAm,
  herkunft,
});
function kontext(t: Teile, code = 'R-W') {
  const ort = ortAufloesen(code, t);
  if (!ort) throw new Error(`${code} fehlt`);
  return messkontext(t, ort, JETZT, ZEITZONE);
}

describe('Vergleichswert', () => {
  it('WW-AK3 letzte W-Messung der eigenen Anlage, auch älter als 14 Tage', () => {
    const t = mitWasser('echt', (b) => [
      zeile(b, 0.9, '2027-01-11T08:00:00Z'),
      zeile(ANLAGE_R, 0.5, '2026-10-14T07:00:00Z'),
    ]);
    const k = kontext(t);
    expect(k.letzteW).toBe(50);
    // bis in das Ergebnis der Messmaske
    expect(messergebnis({ ec: 72 }, k, JETZT, ZEITZONE).hinweise.map((h) => h.folge)).toEqual([
      'EC zuletzt 0.50, jetzt 0.72',
    ]);
    expect(messergebnis({ ec: 55 }, k, JETZT, ZEITZONE).hinweise).toEqual([]);
  });

  it('WW-AK3 ohne eigene Messung die andere Anlage derselben Datenart, nie die Demo', () => {
    const wasser = (b: string) => [
      zeile(ANLAGE_R, 0.5, null, 'annahme'),
      zeile(b, 0.7, '2027-01-11T08:00:00Z'),
    ];
    expect(kontext(mitWasser('echt', wasser)).letzteW).toBe(70);
    expect(kontext(mitWasser('demo', wasser)).letzteW).toBeUndefined();
  });

  it('WW-AK3 ohne Messung kein Vergleich, an Gefässen kein Vergleichswert', () => {
    const annahme = mitWasser('echt', () => [zeile(ANLAGE_R, 0.5, null, 'annahme')]);
    const k = kontext(annahme);
    expect(k.letzteW).toBeUndefined();
    expect(messergebnis({ ec: 90 }, k, JETZT, ZEITZONE).hinweise).toEqual([]);
    const gemessen = mitWasser('echt', () => [zeile(ANLAGE_R, 0.5, '2027-01-11T08:00:00Z')]);
    expect(kontext(gemessen, 'R-2.3').letzteW).toBeUndefined();
  });
});
