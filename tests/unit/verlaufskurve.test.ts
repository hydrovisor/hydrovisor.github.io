// Verlaufskurven im Gefäss (Issue #346, Plan 346; VV-AK3): Umrechnung Messungen → Punkte als reine Funktion.
// Injizierte Uhr 2026-12-06T09:00:00Z, Zeitzone Europe/Zurich; Werte in Hundertsteln (G3).
//
// Vertrag für src/domain/messung/verlaufskurve.ts:
//   kurve(groesse, werte, band, marken, achse): Kurve | undefined
//     x und y als Anteil 0 bis 1 (x: Zeit von achse.von bis achse.bis, y: 0 unten, 1 oben auf der Skala)
//   verlaufskurven(teile, platzId, jetzt, zeitzone): { zeitraum, kurven } | undefined
import { describe, expect, it } from 'vitest';
import { kurve, verlaufskurven, type KurvenWert } from '../../src/domain/messung/verlaufskurve.ts';

const TAG = 86_400_000;
const T0 = Date.parse('2026-11-24T17:00:00Z');
const JETZT = new Date('2026-12-06T09:00:00Z');
const Z = 'Europe/Zurich';

/** Werte im Abstand von einem Tag ab T0 */
const reihe = (werte: readonly (number | undefined)[]): KurvenWert[] =>
  werte.map((wert, i) => ({ zeit: T0 + i * TAG, wert }));
const achse = (n: number) => ({ von: T0, bis: T0 + (n - 1) * TAG });
const PH = { min: 560, max: 600 };

describe('VV-AK3 Umrechnung Messungen → Punkte', () => {
  it('VV-AK3 Skala ist das Band ± eine Bandbreite; Punkte liegen als Anteil auf Zeit und Skala', () => {
    const k = kurve('ph', reihe([560, 580, 600]), PH, [], achse(3));
    expect(k?.skala).toEqual({ min: 520, max: 640 });
    expect(k?.band?.von).toBeCloseTo(1 / 3, 5);
    expect(k?.band?.bis).toBeCloseTo(2 / 3, 5);
    expect(k?.punkte.map((p) => p.x)).toEqual([0, 0.5, 1]);
    expect(k?.punkte[0]?.y).toBeCloseTo(1 / 3, 5);
    expect(k?.punkte[1]?.y).toBeCloseTo(0.5, 5);
    expect(k?.punkte[2]?.y).toBeCloseTo(2 / 3, 5);
    expect(k?.punkte.every((p) => p.geklemmt === undefined)).toBe(true);
  });

  it('VV-AK3 Werte ausserhalb der Skala werden an den Rand gesetzt und markiert', () => {
    const k = kurve('ph', reihe([700, 580, 480, 640, 520]), PH, [], achse(5));
    expect(k?.punkte.map((p) => [p.y, p.geklemmt])).toEqual([
      [1, 'oben'],
      [0.5, undefined],
      [0, 'unten'],
      // genau auf dem Rand der Skala: nicht geklemmt
      [1, undefined],
      [0, undefined],
    ]);
    // der Wert selbst bleibt erhalten
    expect(k?.punkte[0]?.wert).toBe(700);
  });

  it('VV-AK3 ein fehlender Wert unterbricht die Linie', () => {
    const k = kurve('ec', reihe([120, 125, undefined, 130, 135, 140]), { min: 120, max: 150 }, [], achse(6));
    expect(k?.punkte).toHaveLength(5);
    expect(k?.linien.map((l) => l.map((p) => p.wert))).toEqual([
      [120, 125],
      [130, 135, 140],
    ]);
    // die Zeit des fehlenden Werts bleibt als Lücke auf der Achse
    expect(k?.punkte.map((p) => p.x)).toEqual([0, 0.2, 0.6, 0.8, 1]);
  });

  it('VV-AK3 die Richtung folgt aus den letzten zwei Werten', () => {
    const r = (w: readonly (number | undefined)[]) =>
      kurve('ph', reihe(w), PH, [], achse(w.length))?.richtung;
    expect(r([600, 570, 580])).toBe('steigt');
    expect(r([560, 590, 580])).toBe('faellt');
    expect(r([560, 580, 580])).toBe('gleich');
    // fehlende Werte zählen nicht: die letzten zwei vorhandenen
    expect(r([570, 580, undefined])).toBe('steigt');
    expect(r([580, undefined, 570])).toBe('faellt');
    // ein einziger Wert: keine Richtung
    expect(r([undefined, 580])).toBeUndefined();
  });

  it('VV-AK3 Lage des letzten Werts zum Zielbereich, Grenzen gehören dazu', () => {
    const l = (w: number) => kurve('ph', reihe([580, w]), PH, [], achse(2))?.lage;
    expect(l(600)).toBe('im');
    expect(l(560)).toBe('im');
    expect(l(601)).toBe('ueber');
    expect(l(559)).toBe('unter');
  });

  it('VV-AK3 zugänglicher Name mit letztem Wert, Richtung und Lage; Stellen wie in der Tabelle', () => {
    expect(kurve('ph', reihe([590, 600]), PH, [], achse(2))?.name).toBe('pH 6.00, steigt, im Zielbereich');
    expect(kurve('ec', reihe([142, 160]), { min: 120, max: 150 }, [], achse(2))?.name).toBe(
      'EC 1.60 mS/cm, steigt, über dem Zielbereich',
    );
    expect(kurve('temperatur', reihe([1970, 1700]), { min: 1800, max: 2200 }, [], achse(2))?.name).toBe(
      'Wassertemperatur 17.0 °C, fällt, unter dem Zielbereich',
    );
    expect(kurve('ph', reihe([600, 600]), PH, [], achse(2))?.name).toBe('pH 6.00, gleich, im Zielbereich');
    expect(kurve('ph', reihe([600]), PH, [], achse(1))?.name).toBe('pH 6.00, im Zielbereich');
    expect(kurve('ph', reihe([590, 600]), PH, [], achse(2))?.letzter).toEqual({ wert: 600, text: '6.00' });
  });

  it('VV-AK3 ohne Zielbereich kein Band und keine Lage; die Skala folgt den Werten, nichts wird geklemmt', () => {
    const k = kurve('ec', reihe([100, 180, 140]), undefined, [], achse(3));
    expect(k?.band).toBeUndefined();
    expect(k?.lage).toBeUndefined();
    expect(k?.name).toBe('EC 1.40 mS/cm, fällt');
    expect(k?.skala.min).toBeLessThan(100);
    expect(k?.skala.max).toBeGreaterThan(180);
    expect(k?.punkte.every((p) => p.geklemmt === undefined && p.y > 0 && p.y < 1)).toBe(true);
    // lauter gleiche Werte: Skala hat trotzdem eine Höhe
    const flach = kurve('ec', reihe([140, 140]), undefined, [], achse(2));
    expect((flach?.skala.max ?? 0) - (flach?.skala.min ?? 0)).toBeGreaterThan(0);
    expect(flach?.punkte[0]?.y).toBeCloseTo(0.5, 5);
  });

  // seit Entscheid 0053 (Plan 376) gibt es keine unsicheren Punkte mehr (früher hohler Punkt)
  it('VV-AK3 Punkte ohne Kennzeichen «unsicher»; Marken liegen auf der Zeitachse; ohne Wert keine Kurve', () => {
    const k = kurve(
      'ph',
      reihe([580, 590, 600]),
      PH,
      [
        { zeit: T0 + TAG, text: 'Ansatz 25.11.' },
        { zeit: T0 - TAG, text: 'davor' },
      ],
      achse(3),
    );
    expect(k?.punkte).toHaveLength(3);
    expect(k?.punkte.some((p) => 'unsicher' in p)).toBe(false);
    expect(k?.marken).toEqual([{ x: 0.5, text: 'Ansatz 25.11.' }]);
    expect(kurve('ph', reihe([undefined, undefined]), PH, [], achse(2))).toBeUndefined();
    // alle Messungen zur selben Zeit: kein Teilen durch null
    const gleichzeitig = kurve('ph', reihe([580]), PH, [], { von: T0, bis: T0 });
    expect(Number.isFinite(gleichzeitig?.punkte[0]?.x)).toBe(true);
  });
});

const PLATZ = 'p-23';
const messung = (id: string, giltAb: string, ph: number | null, ec: number | null, t: number | null) => ({
  id,
  platz_id: PLATZ,
  ph,
  ec,
  temperatur: t,
  gilt_ab: giltAb,
  storniert_am: null,
});
const ansatz = (id: string, typ: string, begonnenAm: string, mehr: Record<string, unknown> = {}) => ({
  id,
  platz_id: PLATZ,
  typ,
  status: 'abgeschlossen',
  begonnen_am: begonnenAm,
  storniert_am: null,
  ...mehr,
});
const ZIEL = {
  platz_id: PLATZ,
  zaehlende_pflanzungen: 4,
  ph_min: 5.6,
  ph_max: 6.0,
  ec_min: 1.2,
  ec_max: 1.5,
  temp_min: null,
  temp_max: null,
};

function teile(mehr: Record<string, readonly unknown[]> = {}) {
  return {
    messung: [
      messung('m0', '2026-11-22T07:00:00Z', 6.2, 1.1, 19.0),
      messung('m1', '2026-11-26T07:00:00Z', 5.7, 1.28, 19.4),
      messung('m2', '2026-11-30T07:00:00Z', 5.9, 1.35, null),
      messung('m3', '2026-12-04T07:00:00Z', 6.0, 1.42, 19.7),
      { ...messung('m4', '2026-12-05T07:00:00Z', 9.9, 9.9, 9.9), storniert_am: '2026-12-05T08:00:00Z' },
      { ...messung('m5', '2026-12-05T07:00:00Z', 9.9, 9.9, 9.9), platz_id: 'anderer' },
    ],
    naehrloesungsansatz: [ansatz('a1', 'neuansatz', '2026-11-24T17:00:00Z')],
    // ein altes Bündel mit v_messung_unsicher wirkt nicht mehr (Entscheid 0053)
    v_messung_unsicher: [{ messung_id: 'm3' }],
    v_zielbereich: [ZIEL],
    gefaess: [],
    platz: [],
    ...mehr,
  };
}

describe('VV-AK3 Verlaufskurven aus dem Bündel', () => {
  it('VV-AK3 drei Kurven seit dem letzten Ansatz mit Band aus der Bewertung und Marke am Ansatz', () => {
    const v = verlaufskurven(teile(), PLATZ, JETZT, Z);
    expect(v?.zeitraum).toBe('24.11. bis 4.12.');
    expect(v?.kurven.map((k) => k.groesse)).toEqual(['ph', 'ec', 'temperatur']);
    const [ph, ec, temp] = v?.kurven ?? [];
    // die Messung vor dem Ansatz, die stornierte und die des fremden Platzes zählen nicht
    expect(ph?.punkte.map((p) => p.wert)).toEqual([570, 590, 600]);
    expect(ph?.punkte.some((p) => 'unsicher' in p)).toBe(false);
    expect(ph?.name).toBe('pH 6.00, steigt, im Zielbereich');
    expect(ec?.name).toBe('EC 1.42 mS/cm, steigt, im Zielbereich');
    // Temperatur: Standard der Bewertung 18–22 °C; die Messung ohne Temperatur unterbricht die Linie
    expect(temp?.skala).toEqual({ min: 1400, max: 2600 });
    expect(temp?.linien.map((l) => l.length)).toEqual([1, 1]);
    expect(temp?.name).toBe('Wassertemperatur 19.7 °C, steigt, im Zielbereich');
    // Marke am Anfang der Achse: der Ansatz liegt vor der ersten Messung
    expect(ph?.marken).toEqual([{ x: 0, text: 'Ansatz 24.11.' }]);
    expect(ph?.punkte[0]?.x).toBeGreaterThan(0);
    expect(ph?.punkte[2]?.x).toBe(1);
  });

  it('VV-AK3 weniger als zwei Messungen im Fenster: keine Kurven', () => {
    const eine = teile({ messung: [messung('m1', '2026-12-03T07:00:00Z', 5.8, 1.3, 19.5)] });
    expect(verlaufskurven(eine, PLATZ, JETZT, Z)).toBeUndefined();
    expect(verlaufskurven(teile({ messung: [] }), PLATZ, JETZT, Z)).toBeUndefined();
    // zwei Messungen, aber nur eine seit dem Ansatz
    const neuerAnsatz = teile({
      naehrloesungsansatz: [ansatz('a2', 'neuansatz', '2026-12-01T10:00:00Z')],
    });
    expect(verlaufskurven(neuerAnsatz, PLATZ, JETZT, Z)).toBeUndefined();
  });

  it('VV-AK3 höchstens die letzten 14 Tage, auch ohne Ansatz; Messungen nach «jetzt» zählen nicht', () => {
    const ohne = teile({ naehrloesungsansatz: [] });
    const v = verlaufskurven(ohne, PLATZ, JETZT, Z);
    // 22.11. 07:00 UTC liegt mehr als 14 Tage vor dem 6.12. 09:00 UTC
    expect(v?.kurven[0]?.punkte.map((p) => p.wert)).toEqual([570, 590, 600]);
    expect(v?.kurven[0]?.marken).toEqual([]);
    expect(v?.zeitraum).toBe('26.11. bis 4.12.');
    const frueher = verlaufskurven(ohne, PLATZ, new Date('2026-12-01T09:00:00Z'), Z);
    expect(frueher?.kurven[0]?.punkte.map((p) => p.wert)).toEqual([620, 570, 590]);
  });

  it('VV-AK3 Teilwechsel ist Marke und Fensterbeginn; Nachfüllen, abgebrochene und stornierte Ansätze nicht', () => {
    const t = teile({
      naehrloesungsansatz: [
        ansatz('a1', 'neuansatz', '2026-11-24T17:00:00Z'),
        ansatz('a2', 'teilwechsel', '2026-11-25T17:00:00Z'),
        ansatz('a3', 'nachfuellen', '2026-12-01T17:00:00Z'),
        ansatz('a4', 'neuansatz', '2026-12-03T17:00:00Z', { status: 'abgebrochen' }),
        ansatz('a5', 'neuansatz', '2026-12-03T18:00:00Z', { storniert_am: '2026-12-03T19:00:00Z' }),
      ],
    });
    const v = verlaufskurven(t, PLATZ, JETZT, Z);
    expect(v?.kurven[0]?.marken.map((m) => m.text)).toEqual(['Teilwechsel 25.11.']);
    expect(v?.kurven[0]?.punkte).toHaveLength(3);
  });

  it('VV-AK3 TZ Datum der Marke ist der Kalendertag in Zürich', () => {
    const t = teile({ naehrloesungsansatz: [ansatz('a1', 'neuansatz', '2026-11-24T23:30:00Z')] });
    expect(verlaufskurven(t, PLATZ, JETZT, Z)?.kurven[0]?.marken[0]?.text).toBe('Ansatz 25.11.');
  });

  it('VV-AK3 ohne Sollband kein Band, auch nicht für die Temperatur', () => {
    const v = verlaufskurven(teile({ v_zielbereich: [] }), PLATZ, JETZT, Z);
    expect(v?.kurven.map((k) => k.band)).toEqual([undefined, undefined, undefined]);
    expect(v?.kurven[2]?.name).toBe('Wassertemperatur 19.7 °C, steigt');
  });
});
