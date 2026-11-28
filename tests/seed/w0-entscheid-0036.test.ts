// W36-AK2 [SQL] (Issue #292, W0 nach Tims Antworten zur Passungsmatrix; Entscheid 0036, Plan docs/plaene/292.md,
// Konzept 7.2 R3.2, 03_import_w0.md Abschnitt 8): Nach dem scharfen Seed aus data/ trägt art_kulturform.entspitzen
// für Petersilie und Schnittlauch (Dauerkultur Blatt) true; Basilikum (Dauerkultur Blatt) und Tomate (Dauerkultur
// Frucht) bleiben true, Nüsslisalat und Pak Choi (nicht geschnitten) false. Nach einem Vorlauf mit dem Stand vor dem
// Paket (ohne die zwei Zeilen, entspitzen false) schliesst der Seed die alte Fassung (gueltig_bis gesetzt, genau eine
// gültige Zeile je Art und Kulturform).
// Vitest gegen die lokale Datenbank (supabase start); der Seed läuft mit dem kern des Ladeskripts in einer
// Transaktion und endet mit rollback, unabhängig vom lokalen Stand.
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commit 8a328ca), die Tests sind deshalb sofort grün.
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

const ART = 'data/wissensbasis/freigegeben/art.csv';

/** die zwei Zeilen nach Entscheid 0036 Punkt 3 */
const NEU_0036 = [
  'ak.petroselinum_crispum.dauerkultur_blatt.entspitzen',
  'ak.allium_schoenoprasum.dauerkultur_blatt.entspitzen',
];
const GESCHNITTEN: [string, string][] = [
  ['petroselinum_crispum', 'dauerkultur_blatt'],
  ['allium_schoenoprasum', 'dauerkultur_blatt'],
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

/** Stand vor #292 nachgestellt: die zwei Zeilen entspitzen = ja entfernt */
function mitAltemStand(dateien: W0Dateien): W0Dateien {
  const art = dateien[ART];
  expect(art).toBeDefined();
  if (!art) return dateien;
  const vorher = art.zeilen.length;
  art.zeilen = art.zeilen.filter((z) => !NEU_0036.includes(z['zeile_id'] ?? ''));
  expect(art.zeilen).toHaveLength(vorher - 2);
  return dateien;
}

/** scharfer Seed (wie npm run seed -- --ziel lokal) in der Transaktion des Tests */
async function seed(tx: Db, dateien: W0Dateien, jetzt: Date, commit: string): Promise<void> {
  const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
  const s = ladeskript(plan, { jetzt, commit, gesamtfreigabe: false, trocken: false });
  await tx.unsafe(s.vorbereitung);
  await tx.unsafe(s.kern);
}

interface Kulturform {
  art_id: string;
  kulturform: string;
  entspitzen: boolean;
  ernteintervall_d: number | null;
  gueltig_bis: string | null;
}

async function kulturformen(tx: Db): Promise<Kulturform[]> {
  return tx<Kulturform[]>`
    select art_id, kulturform::text as kulturform, entspitzen, ernteintervall_d, gueltig_bis::text as gueltig_bis
      from public.art_kulturform
     order by art_id, kulturform, gueltig_ab`;
}

const gueltig = (alle: Kulturform[], artId: string, form: string): Kulturform[] =>
  alle.filter((f) => f.art_id === artId && f.kulturform === form && f.gueltig_bis === null);

describe('W36-AK2 Entscheid 0036 nach dem Seed in art_kulturform', () => {
  it('W36-AK2 Petersilie und Schnittlauch (Dauerkultur Blatt) tragen nach dem Seed entspitzen = true', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test292');
      const alle = await kulturformen(tx);
      for (const [artId, form] of GESCHNITTEN) {
        const g = gueltig(alle, artId, form);
        expect(g, `${artId}.${form}`).toHaveLength(1);
        expect(g[0]?.entspitzen, `${artId}.${form}`).toBe(true);
      }
    });
  });

  it('W36-AK2 Basilikum und Tomate bleiben entspitzen = true, Nüsslisalat und Pak Choi (nicht geschnitten) false', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test292');
      const alle = await kulturformen(tx);
      const basilikum = gueltig(alle, 'ocimum_basilicum', 'dauerkultur_blatt');
      expect(basilikum).toHaveLength(1);
      expect(basilikum[0]?.entspitzen).toBe(true);
      const tomate = gueltig(alle, 'solanum_lycopersicum', 'dauerkultur_frucht');
      expect(tomate).toHaveLength(1);
      expect(tomate[0]?.entspitzen).toBe(true);
      for (const artId of ['valerianella_locusta', 'brassica_rapa_chinensis']) {
        const formen = alle.filter((f) => f.art_id === artId && f.gueltig_bis === null);
        expect(formen.length, artId).toBeGreaterThan(0);
        for (const f of formen) expect(f.entspitzen, `${artId}.${f.kulturform}`).toBe(false);
      }
      // genau vier gültige Kulturformen mit entspitzen
      expect(
        alle
          .filter((f) => f.gueltig_bis === null && f.entspitzen)
          .map((f) => `${f.art_id}.${f.kulturform}`)
          .sort(),
      ).toEqual(
        [
          'allium_schoenoprasum.dauerkultur_blatt',
          'ocimum_basilicum.dauerkultur_blatt',
          'petroselinum_crispum.dauerkultur_blatt',
          'solanum_lycopersicum.dauerkultur_frucht',
        ].sort(),
      );
    });
  });

  it('W36-AK2 nach einem Vorlauf mit dem Stand vor dem Paket (entspitzen false) schliesst der Seed die alte Fassung, je Kulturform genau eine gültige Zeile', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, mitAltemStand(ausData()), JETZT_VORLAUF, 'test292-vorlauf');
      const vorher = await kulturformen(tx);
      for (const [artId, form] of GESCHNITTEN) {
        const g = gueltig(vorher, artId, form);
        expect(g, `${artId}.${form} vorher`).toHaveLength(1);
        expect(g[0]?.entspitzen, `${artId}.${form} vorher`).toBe(false);
      }

      await seed(tx, ausData(), JETZT, 'test292');

      const alle = await kulturformen(tx);
      for (const [artId, form] of GESCHNITTEN) {
        const fassungen = alle.filter((f) => f.art_id === artId && f.kulturform === form);
        const g = fassungen.filter((f) => f.gueltig_bis === null);
        expect(g, `${artId}.${form}`).toHaveLength(1);
        expect(g[0]?.entspitzen, `${artId}.${form}`).toBe(true);
        const alt = fassungen.filter((f) => f.gueltig_bis !== null);
        expect(alt, `${artId}.${form} alt`).toHaveLength(1);
        expect(alt[0]?.entspitzen, `${artId}.${form} alt`).toBe(false);
        // übrige Felder der Kulturform bleiben (Ernteintervall unverändert)
        expect(g[0]?.ernteintervall_d, `${artId}.${form}`).toBe(alt[0]?.ernteintervall_d);
      }
    });
  });
});
