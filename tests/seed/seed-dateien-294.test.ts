// WK-AK3 [SQL] (Issue #294, Plan docs/plaene/294.md Testliste; 03_import_w0.md Abschnitt 8 Schritt 7, UC12-AK1,
// R7.2): Der Seed aus data/ mit Gesamtfreigabe (wie npm run seed -- --ziel lokal --gesamtfreigabe) bricht nicht ab;
// der Bericht nennt weder «Nicht geliefert» noch «Wissenskarten fehlen». Zähltest: nach dem Seed sind in
// duengerschema 6 und in wissenseintrag so viele gültige Fassungen aus den zwei Dateien wie die CSV Zeilen hat.
// Vitest gegen die lokale Datenbank (supabase start, vorher supabase db reset); der Seed läuft mit dem kern des
// Ladeskripts in einer Transaktion und endet mit rollback, unabhängig vom lokalen Stand. Uhr injiziert
// (28.11.2026 17:00 Europe/Zurich); die Daten sind nicht zeitabhängig.
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import { artAuswahl } from '../../src/domain/w0/auswahl.ts';
import { ladeplan } from '../../src/domain/w0/abbildung.ts';
import { seedKonstanten } from '../../src/domain/w0/konstanten.ts';
import type { W0Dateien } from '../../src/domain/w0/typen.ts';
import { pruefen } from '../../src/domain/w0/validator.ts';
import { alsBericht, berichtMarkdown, type SeedBericht } from '../../scripts/seed/bericht.ts';
import { dateienLesen } from '../../scripts/seed/dateien.ts';
import { ladeskript } from '../../scripts/seed/ladeskript.ts';

type Db = postgres.Sql;

const DB_URL = process.env['DB_URL'] ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = postgres(DB_URL, { max: 1, onnotice: () => undefined });
const WURZEL = fileURLToPath(new URL('../..', import.meta.url));
const JETZT = new Date('2026-11-28T16:00:00Z');

const DUENGERSCHEMA = 'data/stammdaten/duengerschema.csv';
const WISSENSEINTRAG = 'data/wissen/wissenseintrag.csv';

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

/** scharfer Seed in der Transaktion des Tests, danach der Bericht */
async function seed(tx: Db, dateien: W0Dateien, gesamtfreigabe: boolean): Promise<SeedBericht> {
  const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
  const s = ladeskript(plan, { jetzt: JETZT, commit: 'test294', gesamtfreigabe, trocken: false });
  await tx.unsafe(s.vorbereitung);
  await tx.unsafe(s.kern);
  const [z] = await tx.unsafe(s.berichtAbfrage);
  expect(z).toBeDefined();
  return alsBericht(z?.['bericht']);
}

const markdown = (b: SeedBericht): string =>
  berichtMarkdown(b, { ziel: 'lokal', commit: 'test294', trocken: false });

async function gueltig(
  tx: Db,
  tabelle: 'duengerschema' | 'wissenseintrag',
  quelldatei: string,
): Promise<number> {
  const [z] = await tx.unsafe(
    `select count(*)::int as n from public.${tabelle} where quelldatei = $1 and gueltig_bis is null`,
    [quelldatei],
  );
  return Number(z?.['n']);
}

describe('WK-AK3 Seed lokal mit Gesamtfreigabe ohne «Nicht geliefert» und «Wissenskarten fehlen»', () => {
  it('WK-AK3a Seed mit Gesamtfreigabe läuft ohne Abbruch; der Bericht nennt weder «Nicht geliefert» noch «Wissenskarten fehlen»', async () => {
    await inTransaktion(async (tx) => {
      const bericht = await seed(tx, ausData(), true);
      expect(bericht.fehlendeDateien).toEqual([]);
      expect(bericht.wissenLuecken ?? []).toEqual([]);
      const text = markdown(bericht);
      expect(text).not.toContain('Nicht geliefert');
      expect(text).not.toContain('Wissenskarten fehlen');
    });
  });

  it('WK-AK3a auch ohne Gesamtfreigabe meldet der Bericht keine fehlende Datei und keine fehlende Wissenskarte', async () => {
    await inTransaktion(async (tx) => {
      const bericht = await seed(tx, ausData(), false);
      expect(bericht.fehlendeDateien).toEqual([]);
      expect(bericht.wissenLuecken ?? []).toEqual([]);
      const text = markdown(bericht);
      expect(text).not.toContain('Nicht geliefert');
      expect(text).not.toContain('Wissenskarten fehlen');
    });
  });

  it('WK-AK3b Zähltest: 6 gültige Fassungen in duengerschema, in wissenseintrag so viele wie die CSV Zeilen hat', async () => {
    const dateien = ausData();
    const karten = dateien[WISSENSEINTRAG];
    expect(dateien[DUENGERSCHEMA], `${DUENGERSCHEMA} nicht geliefert`).toBeDefined();
    expect(karten, `${WISSENSEINTRAG} nicht geliefert`).toBeDefined();
    await inTransaktion(async (tx) => {
      await seed(tx, dateien, false);
      expect(await gueltig(tx, 'duengerschema', DUENGERSCHEMA)).toBe(6);
      expect(await gueltig(tx, 'wissenseintrag', WISSENSEINTRAG)).toBe(karten?.zeilen.length);
    });
  });
});
