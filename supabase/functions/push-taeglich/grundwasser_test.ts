// Erinnerung «Grundwasser messen» in der Edge Function (Issue #369, Plan 369 Testliste «SQL und Deno»; GR-AK8; Konzept
// R5.1 «gleiche Aufgabenliste», R5.2; Entscheid 0051 Punkt 3). Läuft mit `deno test --allow-read --allow-env
// supabase/functions` ohne Netz und ohne Secrets: eine Attrappe des Supabase-Clients liefert die Zeilen der
// Aufgaben-Fixture tests/unit/aufgaben-fixture.ts (wie daten_test.ts), Uhr eingespritzt. Keine Personendaten.
// Vorausgesetzt (Plan 369 «Betroffene Dateien»):
// - AUFGABEN_TEILE_ZUSATZ (oder AUFGABEN_TEILE) nennt v_ec_wasser; damit lädt daten.ts die Sicht mit PUSH_TEILE.
// - Die Regel grundwasserMessen() liest v_ec_wasser: fällig 90 Kalendertage (Zürich) nach der jüngsten W-Messung
//   einer echten Anlage, Schlüssel grundwasser_messen|<anlage>|<tag>.
import {
  AUFGABEN_TEILE,
  AUFGABEN_TEILE_ZUSATZ,
  einstellungenAus,
  faelligeAufgaben,
} from '../../../src/domain/aufgaben.ts';
import { teileKuerzen } from '../../../src/domain/datenpfad/buendel.ts';
import { BUENDEL_TEILE } from '../../../src/domain/datenpfad/buendel-teile.ts';
import { ANLAGE, JETZT, ZONE, grundstand, type Teile } from '../../../tests/unit/aufgaben-fixture.ts';
import { supabaseDaten } from './daten.ts';

function gleich(ist: unknown, soll: unknown, was: string): void {
  const a = JSON.stringify(ist);
  const b = JSON.stringify(soll);
  if (a !== b) throw new Error(`${was}: erwartet ${b}, erhalten ${a}`);
}

function wahr(bedingung: boolean, was: string): void {
  if (!bedingung) throw new Error(was);
}

type Zeile = Record<string, unknown>;
type Op = [string, ...unknown[]];

/** Attrappe des Supabase-Clients: Filter is, eq, in werden angewandt, range schneidet wie PostgREST */
class FakeDb {
  abfragen: { tabelle: string; ops: Op[] }[] = [];
  constructor(private tabellen: Record<string, Zeile[]>) {}

  from(tabelle: string) {
    const abfrage = { tabelle, ops: [] as Op[] };
    this.abfragen.push(abfrage);
    const zeilen = () => {
      let z = [...(this.tabellen[tabelle] ?? [])];
      for (const [name, spalte, wert] of abfrage.ops) {
        if (name === 'is' && wert === null) z = z.filter((r) => (r[String(spalte)] ?? null) === null);
        if (name === 'eq') z = z.filter((r) => r[String(spalte)] === wert);
        if (name === 'in') z = z.filter((r) => (wert as unknown[]).includes(r[String(spalte)]));
      }
      const bereich = abfrage.ops.find((o) => o[0] === 'range');
      if (bereich) z = z.slice(Number(bereich[1]), Number(bereich[2]) + 1);
      const limit = abfrage.ops.find((o) => o[0] === 'limit');
      if (limit) z = z.slice(0, Number(limit[1]));
      return z;
    };
    const kette: Record<string, unknown> = {};
    for (const name of ['select', 'is', 'eq', 'in', 'gt', 'gte', 'lt', 'lte', 'order', 'range', 'limit'])
      kette[name] = (...args: unknown[]) => {
        abfrage.ops.push([name, ...args]);
        return kette;
      };
    kette['maybeSingle'] = () => Promise.resolve({ data: zeilen()[0] ?? null, error: null });
    kette['single'] = () => Promise.resolve({ data: zeilen()[0] ?? null, error: null });
    kette['then'] = (ok: (w: unknown) => unknown, nein?: (f: unknown) => unknown) =>
      Promise.resolve({ data: zeilen(), error: null, count: zeilen().length }).then(ok, nein);
    return kette;
  }
}

/** Tabellen der Datenbank aus den Teilen der Fixture: die Ereignis-Teile liegen in einer Tabelle ereignis */
function tabellenAus(t: Teile): Record<string, Zeile[]> {
  const tab: Record<string, Zeile[]> = {};
  for (const teil of BUENDEL_TEILE) {
    const name = teil.tabelle ?? teil.name;
    const dazu = (t[teil.name] ?? []).map((z) => ({ ...z }));
    const bisher = tab[name] ?? [];
    const ids = new Set(bisher.map((z) => String(z['id'])));
    tab[name] = [...bisher, ...dazu.filter((z) => !ids.has(String(z['id'])))];
  }
  return tab;
}

/** Grundstand mit der letzten W-Messung der Anlage R am 14.10.2026 09:00 Zürich (12.1.2027 = Tag 90) */
function mitWassermessung(): Teile {
  const t = grundstand();
  t['v_ec_wasser'] = [
    { anlage_id: ANLAGE.R, ec: 0.45, gemessen_am: '2026-10-14T07:00:00.000Z', herkunft: 'messung' },
    { anlage_id: ANLAGE.X, ec: 0.5, gemessen_am: null, herkunft: 'annahme' },
  ];
  return t;
}

const schluessel = (t: Record<string, unknown[]>) =>
  faelligeAufgaben(t as Teile, einstellungenAus(t as Teile), JETZT, ZONE).map((a) => a.schluessel);

Deno.test(
  'GR-AK8 PUSH_TEILE enthält v_ec_wasser: die Edge Function lädt die Sicht wie das Bündel',
  async () => {
    wahr(
      AUFGABEN_TEILE.includes('v_ec_wasser') || AUFGABEN_TEILE_ZUSATZ.includes('v_ec_wasser'),
      'v_ec_wasser in AUFGABEN_TEILE oder AUFGABEN_TEILE_ZUSATZ',
    );
    wahr(
      BUENDEL_TEILE.some((t) => t.name === 'v_ec_wasser'),
      'v_ec_wasser in BUENDEL_TEILE',
    );
    const db = new FakeDb(tabellenAus(mitWassermessung()));
    const teile = await supabaseDaten(db as unknown as Parameters<typeof supabaseDaten>[0]).teile(JETZT);
    wahr(
      db.abfragen.some((a) => a.tabelle === 'v_ec_wasser'),
      'Abfrage auf v_ec_wasser',
    );
    gleich(
      (teile['v_ec_wasser'] as Zeile[] | undefined)?.map((z) => z['anlage_id']),
      [ANLAGE.R, ANLAGE.X],
      'v_ec_wasser geladen',
    );
  },
);

Deno.test(
  'GR-AK8 Client und Edge Function liefern mit v_ec_wasser dieselbe Liste mit grundwasser_messen',
  async () => {
    const t = mitWassermessung();
    // Client: Bündel nach teileKuerzen()
    const client = schluessel(teileKuerzen(structuredClone(t)) as Record<string, unknown[]>);
    // Edge Function: Teile über supabaseDaten() aus der Datenbank (PUSH_TEILE), ebenfalls gekürzt
    const db = new FakeDb(tabellenAus(t));
    const edge = schluessel(
      await supabaseDaten(db as unknown as Parameters<typeof supabaseDaten>[0]).teile(JETZT),
    );
    const erwartet = `grundwasser_messen|${ANLAGE.R}|2027-01-12`;
    wahr(client.includes(erwartet), `Client enthält ${erwartet}`);
    wahr(edge.includes(erwartet), `Edge Function enthält ${erwartet}`);
    gleich(edge, client, 'gleiche Liste');
  },
);
