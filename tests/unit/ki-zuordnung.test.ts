// Antwort der KI mit getrennter Zuordnung der Art (Issue #380, Plan 380 Schnittstellen; NS1-AK8; Entscheid 0055
// Punkt 3: die Tütenfelder bleiben streng beim Gedruckten, die Zuordnung steht getrennt). Rein, ohne Netz; die Claude
// API wird nie aufgerufen. Erfundene Sortennamen, keine Personendaten.
//
// Vorausgesetzt (Plan 380, Schnittstellen):
//   src/domain/ki/schema.ts
//     KULTURGRUPPEN (sechs Kulturgruppen), interface Artzuordnung { name_de; name_wiss; kulturgruppe },
//     ANTWORT_SCHEMA.properties = { tuete: TUETEN_SCHEMA, zuordnung }; TUETEN_SCHEMA unverändert;
//     antwortPruefen(text) nimmt verschachtelt { tuete, zuordnung } und flach (zwölf Felder), ok trägt
//     zuordnung: Artzuordnung | null (null, wenn ein Teil fehlt oder ungültig ist)
//   src/domain/ki/anfrage.ts anfrageBauen(eingabe, modell): Format ANTWORT_SCHEMA
import { describe, expect, it } from 'vitest';
import { anfrageBauen } from '../../src/domain/ki/anfrage.ts';
import {
  ANTWORT_SCHEMA,
  KULTURGRUPPEN,
  TUETEN_SCHEMA,
  antwortPruefen,
  type Artzuordnung,
} from '../../src/domain/ki/schema.ts';
import type { KiErgebnis } from '../../src/domain/ki/uebernahme.ts';

const FELDER = {
  name: 'Probeminze Hell',
  art: 'Minze',
  keimart: 'licht',
  keimtemperatur_min_c: 18,
  keimtemperatur_max_c: 22,
  keimdauer_min_d: 10,
  keimdauer_max_d: 21,
  kulturdauer_min_d: null,
  kulturdauer_max_d: null,
  aussaat_von_monat: 3,
  aussaat_bis_monat: 5,
  hersteller: 'Beispiel Saaten',
};
const ZUORDNUNG: Artzuordnung = {
  name_de: 'Minze',
  name_wiss: 'Mentha spicata',
  kulturgruppe: 'kraut_ausdauernd',
};

function geprueft(o: unknown) {
  const r = antwortPruefen(JSON.stringify(o));
  if (!r.ok) throw new Error(`erwartet ok, erhalten ${r.grund}`);
  return r;
}

type Knoten = Record<string, unknown>;

/** alle Teilschemata (properties, anyOf, items) einschliesslich der Wurzel */
function knoten(s: unknown, weg = '$'): [string, Knoten][] {
  if (s === null || typeof s !== 'object' || Array.isArray(s)) return [];
  const k = s as Knoten;
  const aus: [string, Knoten][] = [[weg, k]];
  const props = (k['properties'] ?? {}) as Record<string, unknown>;
  for (const [name, wert] of Object.entries(props)) aus.push(...knoten(wert, `${weg}.${name}`));
  for (const [i, wert] of ((k['anyOf'] ?? []) as unknown[]).entries())
    aus.push(...knoten(wert, `${weg}|${String(i)}`));
  if (k['items']) aus.push(...knoten(k['items'], `${weg}[]`));
  return aus;
}

const zuordnungsTeil = () => (ANTWORT_SCHEMA['properties'] as Record<string, unknown>)['zuordnung'];

describe('NS1-AK8 Schema der Antwort', () => {
  it('NS1-AK8 ANTWORT_SCHEMA hat genau die Teile tuete und zuordnung, tuete ist TUETEN_SCHEMA unverändert', () => {
    expect(ANTWORT_SCHEMA['type']).toBe('object');
    const props = ANTWORT_SCHEMA['properties'] as Record<string, unknown>;
    expect(Object.keys(props).sort()).toEqual(['tuete', 'zuordnung']);
    expect(props['tuete']).toEqual(TUETEN_SCHEMA);
    expect([...(ANTWORT_SCHEMA['required'] as string[])].sort()).toEqual(['tuete', 'zuordnung']);
    expect(ANTWORT_SCHEMA['additionalProperties']).toBe(false);
    // TUETEN_SCHEMA bleibt bei den zwölf gedruckten Feldern, ohne Zuordnung
    const tuete = Object.keys(TUETEN_SCHEMA['properties'] as Record<string, unknown>);
    expect(tuete).toHaveLength(12);
    expect(tuete).not.toContain('zuordnung');
    expect(tuete).not.toContain('name_wiss');
    expect(tuete).not.toContain('kulturgruppe');
  });

  it('NS1-AK8 ANTWORT_SCHEMA ist streng: jedes Objekt ohne zusätzliche Eigenschaften, alle Eigenschaften Pflicht', () => {
    const objekte = knoten(ANTWORT_SCHEMA).filter(([, k]) => k['type'] === 'object');
    expect(objekte.length).toBeGreaterThanOrEqual(3);
    for (const [weg, k] of objekte) {
      expect(k['additionalProperties'], weg).toBe(false);
      const props = Object.keys((k['properties'] ?? {}) as Record<string, unknown>).sort();
      expect([...((k['required'] ?? []) as string[])].sort(), weg).toEqual(props);
    }
  });

  it('NS1-AK8 Zuordnung mit name_de, name_wiss und kulturgruppe; kulturgruppe nur aus KULTURGRUPPEN', () => {
    expect([...KULTURGRUPPEN]).toEqual([
      'fruchtgemuese',
      'blattsalat',
      'kohl',
      'kraut_einjaehrig',
      'kraut_ausdauernd',
      'fuchsschwanz',
    ]);
    const teil = knoten(zuordnungsTeil()).find(
      ([, k]) => k['type'] === 'object' && 'kulturgruppe' in ((k['properties'] ?? {}) as object),
    );
    expect(teil, 'Objekt der Zuordnung').toBeDefined();
    const props = (teil?.[1]['properties'] ?? {}) as Record<string, Knoten>;
    expect(Object.keys(props).sort()).toEqual(['kulturgruppe', 'name_de', 'name_wiss']);
    const enumWerte = knoten(props['kulturgruppe'])
      .flatMap(([, k]) => (Array.isArray(k['enum']) ? (k['enum'] as unknown[]) : []))
      .filter((w) => w !== null);
    expect([...enumWerte].sort()).toEqual([...KULTURGRUPPEN].sort());
    // keine pH-, EC- oder Phasenangaben in der Antwort
    expect(JSON.stringify(ANTWORT_SCHEMA)).not.toMatch(/"(ph|ec|phase)"/);
  });
});

describe('NS1-AK8 antwortPruefen mit Zuordnung', () => {
  it('NS1-AK8 verschachtelte Antwort: Tütenfelder aus tuete, Zuordnung getrennt', () => {
    const r = geprueft({ tuete: FELDER, zuordnung: ZUORDNUNG });
    expect(r.felder).toEqual(FELDER);
    expect(r.zuordnung).toEqual(ZUORDNUNG);
    expect(r.verworfen).toEqual([]);
  });

  it('NS1-AK8 verschachtelte Antwort: Leerzeichen in der Zuordnung werden getrimmt', () => {
    const r = geprueft({
      tuete: FELDER,
      zuordnung: { name_de: ' Minze ', name_wiss: 'Mentha spicata ', kulturgruppe: 'kraut_ausdauernd' },
    });
    expect(r.zuordnung).toEqual(ZUORDNUNG);
  });

  it('NS1-AK8 flache Antwort (alte Function) bleibt gültig, Zuordnung null', () => {
    const r = geprueft(FELDER);
    expect(r.felder).toEqual(FELDER);
    expect(r.zuordnung).toBeNull();
    expect(r.verworfen).toEqual([]);
  });

  it('NS1-AK8 Zuordnung null von der KI: Tütenfelder bleiben, Zuordnung null', () => {
    const r = geprueft({ tuete: FELDER, zuordnung: null });
    expect(r.felder).toEqual(FELDER);
    expect(r.zuordnung).toBeNull();
  });

  it('NS1-AK8 ungültige oder unvollständige Zuordnung ergibt null und lässt die Tütenfelder unverändert', () => {
    const faelle: [string, unknown][] = [
      ['Kulturgruppe unbekannt', { ...ZUORDNUNG, kulturgruppe: 'kraeuter' }],
      ['name_wiss fehlt', { name_de: 'Minze', kulturgruppe: 'kraut_ausdauernd' }],
      ['name_de fehlt', { name_wiss: 'Mentha spicata', kulturgruppe: 'kraut_ausdauernd' }],
      ['kulturgruppe fehlt', { name_de: 'Minze', name_wiss: 'Mentha spicata' }],
      ['name_de leer', { ...ZUORDNUNG, name_de: '   ' }],
      ['name_wiss leer', { ...ZUORDNUNG, name_wiss: '' }],
      ['name_wiss keine Zeichenkette', { ...ZUORDNUNG, name_wiss: 42 }],
      ['Zuordnung als Text', 'Mentha spicata'],
      ['Zuordnung als Liste', [ZUORDNUNG]],
      ['Zuordnung fehlt', undefined],
    ];
    for (const [fall, zuordnung] of faelle) {
      const antwort: Record<string, unknown> = { tuete: FELDER };
      if (zuordnung !== undefined) antwort['zuordnung'] = zuordnung;
      const r = geprueft(antwort);
      expect(r.zuordnung, fall).toBeNull();
      expect(r.felder, fall).toEqual(FELDER);
    }
  });

  it('NS1-AK8 fremde Felder in tuete werden weiter verworfen; die Zuordnung füllt kein Tütenfeld', () => {
    const r = geprueft({ tuete: { ...FELDER, art: null, ph: 6.0 }, zuordnung: ZUORDNUNG });
    expect(r.felder.art).toBeNull();
    expect(r.felder.name).toBe('Probeminze Hell');
    expect(Object.keys(r.felder)).not.toContain('ph');
    expect(r.verworfen.some((v) => v.includes('ph'))).toBe(true);
    expect(r.zuordnung).toEqual(ZUORDNUNG);
  });

  it('NS1-AK8 Antwort ohne JSON oder ohne Objekt bleibt ein Fehler', () => {
    expect(antwortPruefen('{"tuete": {"name": "Probe')).toEqual({ ok: false, grund: 'kein_json' });
    expect(antwortPruefen('[1, 2]')).toEqual({ ok: false, grund: 'kein_objekt' });
  });

  it('NS1-AK8 KiErgebnis ok trägt die Zuordnung (optional, null erlaubt)', () => {
    const mit: KiErgebnis = {
      ergebnis: 'ok',
      modell: 'claude-haiku-5-5',
      felder: geprueft(FELDER).felder,
      verworfen: [],
      dauerMs: 1200,
      ausweichmodell: false,
      zuordnung: ZUORDNUNG,
    };
    const ohne: KiErgebnis = { ...mit, zuordnung: null };
    expect(mit.ergebnis === 'ok' ? mit.zuordnung : undefined).toEqual(ZUORDNUNG);
    expect(ohne.ergebnis === 'ok' ? ohne.zuordnung : undefined).toBeNull();
  });
});

describe('NS1-AK8 Anfrage an die KI', () => {
  const bilder = { art: 'bilder' as const, bilder: [{ base64: 'dm9ybmU=' }, { base64: 'aGludGVu' }] };

  it('NS1-AK8 Anfrage verlangt ANTWORT_SCHEMA und enthält weiterhin TUETEN_SCHEMA', () => {
    for (const eingabe of [bilder, { art: 'text' as const, text: 'Minze, Lichtkeimer' }]) {
      const body = anfrageBauen(eingabe, 'claude-haiku-5-5');
      const format = (body['output_config'] as { format?: { type?: string; schema?: unknown } }).format;
      expect(format?.type).toBe('json_schema');
      expect(format?.schema).toEqual(ANTWORT_SCHEMA);
      const tuete = ((format?.schema as Knoten)['properties'] as Record<string, unknown>)['tuete'];
      expect(tuete).toEqual(TUETEN_SCHEMA);
    }
  });

  it('NS1-AK8 Anweisung trennt das Gedruckte von der Einordnung', () => {
    const body = anfrageBauen(bilder, 'claude-haiku-5-5');
    const system = JSON.stringify(body['system']);
    // das Gedruckte bleibt streng (K3), die Einordnung ist eigens genannt
    expect(system).toMatch(/gedruckt/);
    expect(system).toMatch(/zuordnung|einordn/i);
  });
});
