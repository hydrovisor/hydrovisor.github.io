// Timer-Push nur für pH-Korrekturen (Issue #410, Plan 410 Testliste «supabase/functions/push-taeglich/
// wechsel_kurz_test.ts»; LK-AK9; Konzept v1.26 E61 R4.6, R7 Timer-Push; Entscheid 0064). Läuft mit `deno test
// --allow-read --allow-env supabase/functions` ohne Netz. Eine Attrappe des Supabase-Clients wie in daten_test.ts
// zeichnet je Abfrage die Filter auf und wendet eq und is an; gt und lte bleiben ungeprüft (die Zeitgrenzen prüft
// daten_test.ts, TP5). Die verschachtelte Spalte platz liegt in den Zeilen schon aufgelöst vor.
// Vorausgesetzt (Plan 410 «Betroffene Dateien»): laufendeTimer(von, bis) filtert zusätzlich eq('typ', 'ph_korrektur');
// ein laufender Lösungswechsel (typ neuansatz) mit timer_ende im Fenster löst keine Push aus.
import { supabaseDaten } from './daten.ts';

type Zeile = Record<string, unknown>;
type Op = [string, ...unknown[]];
interface Abfrage {
  tabelle: string;
  ops: Op[];
}

function gleich(ist: unknown, soll: unknown, was: string): void {
  const a = JSON.stringify(ist);
  const b = JSON.stringify(soll);
  if (a !== b) throw new Error(`${was}: erwartet ${b}, erhalten ${a}`);
}

class FakeDb {
  abfragen: Abfrage[] = [];
  constructor(private tabellen: Record<string, Zeile[]>) {}

  from(tabelle: string) {
    const abfrage: Abfrage = { tabelle, ops: [] };
    this.abfragen.push(abfrage);
    const zeilen = () => {
      let z = [...(this.tabellen[tabelle] ?? [])];
      for (const [name, spalte, wert] of abfrage.ops) {
        if (name === 'is' && wert === null) z = z.filter((r) => (r[String(spalte)] ?? null) === null);
        if (name === 'eq') z = z.filter((r) => r[String(spalte)] === wert);
        if (name === 'in') z = z.filter((r) => (wert as unknown[]).includes(r[String(spalte)]));
      }
      return z;
    };
    const kette: Record<string, unknown> = {};
    for (const name of [
      'select',
      'is',
      'eq',
      'neq',
      'in',
      'gt',
      'gte',
      'lt',
      'lte',
      'not',
      'or',
      'order',
      'limit',
    ])
      kette[name] = (...args: unknown[]) => {
        abfrage.ops.push([name, ...args]);
        return kette;
      };
    kette['then'] = (ok: (w: unknown) => unknown, nein?: (f: unknown) => unknown) =>
      Promise.resolve({ data: zeilen(), error: null, count: zeilen().length }).then(ok, nein);
    return kette;
  }
}

const id = (n: number) => `0e410000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const platz = { kennung: '2.3', anlage: { kuerzel: 'R', datenart: 'echt' } };
const ansatz = (n: number, typ: string): Zeile => ({
  id: id(n),
  typ,
  status: 'laufend',
  storniert_am: null,
  timer_ende: '2027-01-20T09:55:00.000Z',
  platz,
});

Deno.test('LK-AK9 laufendeTimer filtert typ ph_korrektur', async () => {
  // laufender Lösungswechsel mit timer_ende aus ansatz_zustand_nachrechnen() und eine laufende pH-Korrektur, beide
  // im Fenster 09:45 bis 10:00 UTC
  const db = new FakeDb({ naehrloesungsansatz: [ansatz(1, 'neuansatz'), ansatz(2, 'ph_korrektur')] });
  const daten = supabaseDaten(db as unknown as Parameters<typeof supabaseDaten>[0]);
  const timer = await daten.laufendeTimer(
    new Date('2027-01-20T09:45:00.000Z'),
    new Date('2027-01-20T10:00:00.000Z'),
  );

  const a = db.abfragen.find((x) => x.tabelle === 'naehrloesungsansatz');
  if (!a) throw new Error('keine Abfrage auf naehrloesungsansatz');
  gleich(
    a.ops.filter((o) => o[0] === 'eq' && o[1] === 'typ').map((o) => o[2]),
    ['ph_korrektur'],
    'Filter eq typ',
  );
  gleich(
    timer.map((t) => [t.ansatz_id, t.typ, t.code]),
    [[id(2), 'ph_korrektur', 'R-2.3']],
    'nur die pH-Korrektur, kein Lösungswechsel',
  );
});
