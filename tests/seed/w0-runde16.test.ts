// W16-AK2 [SQL] (Issue #295, W0 Runde 16: Prüfaufträge des Nüsslisalats; Plan docs/plaene/295.md, Konzept R1.3 und
// R1.4, 03_import_w0.md Abschnitt 8): Nach dem scharfen Seed aus data/ liefert v_sollwert für die Sorte «Dunkelgrüner
// vollherziger 2» (Nüsslisalat) wachstum.wassertemp mit herkunft_ebene = art, 16/20/25, Klasse A und Quelle
// hortsci-valerianella-wurzeltemperatur-2011; anzucht.bbch, anzucht.wechselmerkmal und wachstum.bbch bleiben Klasse D
// aus der Kulturgruppe; v_vollstaendigkeit zählt für die Sorte 3 Prüfaufträge (vor der Runde 4, Bericht
// lead_entscheide_runde-16.md). Nach einem Vorlauf mit dem Stand vor der Runde (ohne die Zeile, Standardprofil) zieht
// der Seed die Zeile der Art nach.
// Vitest gegen die lokale Datenbank (supabase start); der Seed läuft mit dem kern des Ladeskripts in einer
// Transaktion und endet mit rollback, unabhängig vom lokalen Stand.
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commits 9ae0af8, e6bad9d), die Tests sind deshalb sofort grün.
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import { artAuswahl } from '../../src/domain/w0/auswahl.ts';
import { ladeplan } from '../../src/domain/w0/abbildung.ts';
import { seedKonstanten } from '../../src/domain/w0/konstanten.ts';
import type { W0Dateien } from '../../src/domain/w0/typen.ts';
import { pruefen } from '../../src/domain/w0/validator.ts';
import { dateienLesen } from '../../scripts/seed/dateien.ts';
import { ladeskript } from '../../scripts/seed/ladeskript.ts';

type Db = postgres.Sql;

const DB_URL = process.env['DB_URL'] ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = postgres(DB_URL, { max: 1, onnotice: () => undefined });
const WURZEL = fileURLToPath(new URL('../..', import.meta.url));
const JETZT_VORLAUF = new Date('2026-11-28T08:00:00Z');
const JETZT = new Date('2026-11-28T16:00:00Z');

const PROFILWERT = 'data/wissensbasis/freigegeben/profilwert.csv';
const SORTE = 'Dunkelgrüner vollherziger 2';
const WASSERTEMP = 'pw.valerianella_locusta.wachstum.wassertemp';
const QUELLE = 'hortsci-valerianella-wurzeltemperatur-2011';

/** Prüfaufträge ohne Quelle nach Runde 16: Kulturgruppe, Klasse D */
const BLEIBEN_D: [string, string][] = [
  ['anzucht', 'bbch'],
  ['anzucht', 'wechselmerkmal'],
  ['wachstum', 'bbch'],
];

afterAll(async () => {
  await sql.end();
});

class Zurueck extends Error {}
async function inTransaktion(f: (tx: Db) => Promise<void>): Promise<void> {
  try {
    await sql.begin(async (tx) => {
      await f(tx as unknown as Db);
      throw new Zurueck('rollback');
    });
  } catch (e) {
    if (!(e instanceof Zurueck)) throw e;
  }
}

/** frisch gelesene W0-Dateien aus data/, ohne Verstoss */
function ausData(): W0Dateien {
  const { dateien, verstoesse } = dateienLesen(WURZEL);
  expect(verstoesse).toEqual([]);
  expect(pruefen(dateien, { modus: 'freigegeben' }).verstoesse).toEqual([]);
  return dateien;
}

/** Stand vor Runde 16 nachgestellt: die Zeile wachstum.wassertemp des Nüsslisalats entfernt */
function mitAltemStand(dateien: W0Dateien): W0Dateien {
  const pw = dateien[PROFILWERT];
  expect(pw).toBeDefined();
  if (!pw) return dateien;
  const vorher = pw.zeilen.length;
  pw.zeilen = pw.zeilen.filter((z) => z['zeile_id'] !== WASSERTEMP);
  expect(pw.zeilen).toHaveLength(vorher - 1);
  return dateien;
}

/** scharfer Seed (wie npm run seed -- --ziel lokal) in der Transaktion des Tests */
async function seed(tx: Db, dateien: W0Dateien, jetzt: Date, commit: string): Promise<void> {
  const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
  const s = ladeskript(plan, { jetzt, commit, gesamtfreigabe: false, trocken: false });
  await tx.unsafe(s.vorbereitung);
  await tx.unsafe(s.kern);
}

interface Sollwert {
  phase: string;
  groesse: string;
  wert_min: string | null;
  wert_typ: string | null;
  wert_max: string | null;
  herkunft_ebene: string;
  quelle_id: string | null;
  evidenzklasse: string;
}

async function sorteId(tx: Db): Promise<string> {
  const z = await tx<{ sorte_id: string }[]>`
    select sorte_id::text as sorte_id from public.sorte where name = ${SORTE} and gueltig_bis is null`;
  expect(z, SORTE).toHaveLength(1);
  return z[0]?.sorte_id ?? '';
}

async function sollwerte(tx: Db, id: string): Promise<Sollwert[]> {
  return tx<Sollwert[]>`
    select phase::text as phase, groesse::text as groesse, wert_min::text as wert_min, wert_typ::text as wert_typ,
           wert_max::text as wert_max, herkunft_ebene::text as herkunft_ebene, quelle_id, evidenzklasse
      from public.v_sollwert where sorte_id = ${id}::uuid order by phase, groesse`;
}

async function pruefauftraege(tx: Db, id: string): Promise<number> {
  const z = await tx<{ pruefauftraege: number }[]>`
    select pruefauftraege::int as pruefauftraege from public.v_vollstaendigkeit where sorte_id = ${id}::uuid`;
  expect(z).toHaveLength(1);
  return z[0]?.pruefauftraege ?? -1;
}

const finde = (alle: Sollwert[], phase: string, groesse: string): Sollwert | undefined =>
  alle.find((s) => s.phase === phase && s.groesse === groesse);

describe('W16-AK2 Runde 16 nach dem Seed in v_sollwert und v_vollstaendigkeit', () => {
  it('W16-AK2 v_sollwert liefert für «Dunkelgrüner vollherziger 2» wachstum.wassertemp auf Ebene Art mit 16/20/25 und Klasse A', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test295');
      const s = finde(await sollwerte(tx, await sorteId(tx)), 'wachstum', 'wassertemp');
      expect(s).toBeDefined();
      expect(s?.herkunft_ebene).toBe('art');
      expect(Number(s?.wert_min)).toBe(16);
      expect(Number(s?.wert_typ)).toBe(20);
      expect(Number(s?.wert_max)).toBe(25);
      expect(s?.quelle_id).toBe(QUELLE);
      expect(s?.evidenzklasse).toBe('A');
    });
  });

  it('W16-AK2 anzucht.bbch, anzucht.wechselmerkmal und wachstum.bbch bleiben Klasse D aus der Kulturgruppe', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test295');
      const alle = await sollwerte(tx, await sorteId(tx));
      for (const [phase, groesse] of BLEIBEN_D) {
        const s = finde(alle, phase, groesse);
        expect(s, `${phase}.${groesse}`).toBeDefined();
        expect(s?.herkunft_ebene, `${phase}.${groesse}`).toBe('kulturgruppe');
        expect(s?.evidenzklasse, `${phase}.${groesse}`).toBe('D');
      }
    });
  });

  it('W16-AK2 v_vollstaendigkeit zählt für «Dunkelgrüner vollherziger 2» 3 Prüfaufträge', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test295');
      expect(await pruefauftraege(tx, await sorteId(tx))).toBe(3);
    });
  });

  it('W16-AK2 nach einem Vorlauf mit dem Stand vor der Runde (Standardprofil, 4 Prüfaufträge) zieht der Seed die Zeile der Art nach (3 Prüfaufträge)', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, mitAltemStand(ausData()), JETZT_VORLAUF, 'test295-vorlauf');
      const id = await sorteId(tx);
      const vorher = finde(await sollwerte(tx, id), 'wachstum', 'wassertemp');
      expect(vorher?.herkunft_ebene).toBe('standard');
      expect(vorher?.evidenzklasse).toBe('D');
      expect(await pruefauftraege(tx, id)).toBe(4);

      await seed(tx, ausData(), JETZT, 'test295');

      const nachher = finde(await sollwerte(tx, await sorteId(tx)), 'wachstum', 'wassertemp');
      expect(nachher?.herkunft_ebene).toBe('art');
      expect(Number(nachher?.wert_min)).toBe(16);
      expect(Number(nachher?.wert_max)).toBe(25);
      expect(await pruefauftraege(tx, await sorteId(tx))).toBe(3);
      // genau eine gültige Zeile der Art in profilwert
      const zeilen = await tx<{ n: number }[]>`
        select count(*)::int as n from public.profilwert where zeile_id = ${WASSERTEMP} and gueltig_bis is null`;
      expect(zeilen[0]?.n).toBe(1);
    });
  });
});
