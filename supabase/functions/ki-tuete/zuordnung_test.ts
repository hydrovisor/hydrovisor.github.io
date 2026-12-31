// Kern der Edge Function ki-tuete mit Zuordnung der Art (Issue #380, Plan 380 Schnittstellen; NS1-AK8; Entscheid
// 0055 Punkt 3). Deno test ohne Netz und ohne Secrets wie kern_test.ts: Fake KiDaten im Speicher, Fake ModellRufer,
// Uhr ohne echtes Warten (die Frist endet nur durch Abbruch). Die Claude API wird nie aufgerufen. Keine Personendaten.
//
// Vorausgesetzt (Plan 380, Schnittstellen):
//   kern.ts tueteLesen(eingabe, appVersion, abh) reicht zuordnung aus antwortPruefen durch: KiErgebnis ok mit
//   zuordnung: Artzuordnung | null; die Anfrage an das Modell verlangt ANTWORT_SCHEMA = { tuete: TUETEN_SCHEMA,
//   zuordnung }; die flache Antwort einer alten Anweisung bleibt gültig (zuordnung null).
import { strict as assert } from 'node:assert';
import { tueteLesen, type KiDaten, type ModellAntwort, type Zeitgeber } from './kern.ts';
import { ANTWORT_SCHEMA, TUETEN_SCHEMA } from '../../../src/domain/ki/schema.ts';
import type { KiEingabe } from '../../../src/domain/ki/anfrage.ts';

const ZUERICH = 'Europe/Zurich';
const APP = '0.1.0+abc1234';
// 31.12.2026 11:00 Zürich
const START = '2026-12-31T10:00:00.000Z';
const EINGABE: KiEingabe = { art: 'bilder', bilder: [{ base64: 'dm9ybmU=' }, { base64: 'aGludGVu' }] };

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
const ZUORDNUNG = { name_de: 'Minze', name_wiss: 'Mentha spicata', kulturgruppe: 'kraut_ausdauernd' };

/** Uhr fest auf START; warten endet nur durch Abbruch (das Modell antwortet sofort) */
const uhr: Zeitgeber = {
  jetzt: () => new Date(START),
  warten: (_ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();
      signal.addEventListener('abort', () => resolve(), { once: true });
    }),
};

function umgebung(antworttext: string) {
  const zeilen: { id: string; status: string }[] = [];
  const daten: KiDaten = {
    aufrufeSeit: () => Promise.resolve(0),
    aufrufBeginnen: () => {
      const id = crypto.randomUUID();
      zeilen.push({ id, status: 'gestartet' });
      return Promise.resolve(id);
    },
    aufrufBeenden: (id, z) => {
      const zeile = zeilen.find((x) => x.id === id);
      if (zeile) zeile.status = z.status;
      return Promise.resolve();
    },
  };
  const anfragen: Record<string, unknown>[] = [];
  const modell = (_m: string, anfrage: Record<string, unknown>): Promise<ModellAntwort> => {
    anfragen.push(anfrage);
    return Promise.resolve({ art: 'ok', text: antworttext, eingabeTokens: 2000, ausgabeTokens: 300 });
  };
  const lesen = () => tueteLesen(EINGABE, APP, { daten, modell, zeit: uhr, zeitzone: ZUERICH });
  return { zeilen, anfragen, lesen };
}

function ok(r: Awaited<ReturnType<typeof tueteLesen>>) {
  if (r.ergebnis !== 'ok') throw new Error(`erwartet ok, erhalten ${JSON.stringify(r)}`);
  return r;
}

Deno.test('NS1-AK8 Kern liefert die Zuordnung getrennt von den gedruckten Feldern', async () => {
  const u = umgebung(JSON.stringify({ tuete: FELDER, zuordnung: ZUORDNUNG }));
  const r = ok(await u.lesen());
  assert.deepEqual(r.felder, FELDER);
  assert.deepEqual(r.zuordnung, ZUORDNUNG);
  assert.deepEqual([...r.verworfen], []);
  // die Zuordnung steht nicht in den Tütenfeldern
  assert.ok(!('zuordnung' in r.felder));
  assert.deepEqual(
    u.zeilen.map((z) => z.status),
    ['ok'],
  );
});

Deno.test(
  'NS1-AK8 Anfrage an das Modell verlangt ANTWORT_SCHEMA mit TUETEN_SCHEMA als Teil «tuete»',
  async () => {
    const u = umgebung(JSON.stringify({ tuete: FELDER, zuordnung: ZUORDNUNG }));
    ok(await u.lesen());
    assert.equal(u.anfragen.length, 1);
    const format = (u.anfragen[0]?.['output_config'] as { format?: { schema?: Record<string, unknown> } })
      .format;
    assert.deepEqual(format?.schema, ANTWORT_SCHEMA);
    assert.deepEqual((format?.schema?.['properties'] as Record<string, unknown>)['tuete'], TUETEN_SCHEMA);
  },
);

Deno.test('NS1-AK8 flache Antwort bleibt gültig: Felder wie bisher, Zuordnung null', async () => {
  const u = umgebung(JSON.stringify(FELDER));
  const r = ok(await u.lesen());
  assert.deepEqual(r.felder, FELDER);
  assert.equal(r.zuordnung ?? null, null);
  assert.ok('zuordnung' in r, 'zuordnung wird durchgereicht, auch als null');
});

Deno.test('NS1-AK8 ungültige Zuordnung: Zuordnung null, Tütenfelder unverändert, Aufruf ok', async () => {
  for (const zuordnung of [
    { ...ZUORDNUNG, kulturgruppe: 'kraeuter' },
    { name_de: 'Minze', kulturgruppe: 'kraut_ausdauernd' },
    null,
  ]) {
    const u = umgebung(JSON.stringify({ tuete: FELDER, zuordnung }));
    const r = ok(await u.lesen());
    assert.deepEqual(r.felder, FELDER, JSON.stringify(zuordnung));
    assert.equal(r.zuordnung, null, JSON.stringify(zuordnung));
    assert.deepEqual(
      u.zeilen.map((z) => z.status),
      ['ok'],
    );
  }
});
