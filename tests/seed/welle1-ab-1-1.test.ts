// W1-AK2, W1-AK3, W1-AK4 [SQL] (Issue #299, Plan 299 Testliste; Entscheid 0037, Konzept 8.3 und 14.4 mit E36).
// Gegen die lokale Datenbank (supabase start, vorher supabase db reset) wie tests/seed/konstanten-ohne-w0.test.ts:
// der Seed mit den Dateien des Repositorys ohne W0 (nur die Seed-Konstanten zählen hier). Jeder Test läuft in
// einer äusseren Transaktion und endet mit rollback; Abbrüche und der Trockenlauf laufen in einem Savepoint.
// Uhr injiziert: JETZT1 = 24.11.2026 09:00, JETZT2 = 25.11.2026 09:00 Europe/Zurich; keine Abhängigkeit von now().
//
// Schnittstelle (Plan 299): seedKonstanten.auswertungFenster = { name 'testbetrieb', von 1.1.2027 00:00 Zürich,
// bis 1.4.2027 00:00 Zürich, fruehereBeginne [7.1.2027 00:00 Zürich] }. Der Seed führt eine bestehende Zeile mit
// gleichem name, gleichem bis und einem von aus fruehereBeginne auf den neuen von nach (gleiche id, app_version =
// laufende Version) und schreibt einen Hinweis mit «Auswertungsfenster» und «Entscheid 0037» in den Bericht.
// Jede andere Abweichung bricht mit einer Ausnahme ab, die auswertung_fenster nennt.
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { artAuswahl } from '../../src/domain/w0/auswahl.ts';
import { ladeplan } from '../../src/domain/w0/abbildung.ts';
import { seedKonstanten } from '../../src/domain/w0/konstanten.ts';
import { dateienLesen } from '../../scripts/seed/dateien.ts';
import { TROCKENLAUF, ladeskript } from '../../scripts/seed/ladeskript.ts';

type Db = postgres.Sql;
interface Bericht {
  hinweise?: string[];
}
interface FensterZeile {
  id: string;
  von: string;
  bis: string;
  app_version: string;
}

const DB_URL = process.env['DB_URL'] ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = postgres(DB_URL, { max: 1, onnotice: () => undefined });
const WURZEL = fileURLToPath(new URL('../..', import.meta.url));
const JETZT1 = new Date('2026-11-24T08:00:00Z');
const JETZT2 = new Date('2026-11-25T08:00:00Z');

const VON_NEU = `'2027-01-01 00:00 Europe/Zurich'::timestamptz`;
const VON_ALT = `'2027-01-07 00:00 Europe/Zurich'::timestamptz`;
const BIS = `'2027-04-01 00:00 Europe/Zurich'::timestamptz`;

// Fixture W1-AK4: Anlage mit Datenart echt, ein Gefäss, ein Messgerät (feste UUIDs, keine Personendaten)
const ANLAGE = 'f2990000-0000-4000-8000-000000000001';
const PLATZ = 'f2990000-0000-4000-8000-000000000011';
const GERAET = 'f2990000-0000-4000-8000-000000000021';

afterAll(async () => {
  await sql.end();
});

beforeAll(async () => {
  // Ausgangslage: supabase db reset, noch kein Auswertungsfenster
  const [z] = await sql<{ n: number }[]>`select count(*)::int as n from public.auswertung_fenster`;
  if ((z?.n ?? 0) > 0)
    throw new Error('auswertung_fenster ist nicht leer; vorher supabase db reset ausführen');
});

class Zurueck extends Error {}
/** Äussere Transaktion, endet immer mit rollback */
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

/** Seed-Skript wie in deploy.yml mit den Dateien des Repositorys ohne W0 (wie konstanten-ohne-w0.test.ts) */
function skript(jetzt: Date, commit: string, trocken = false) {
  const { dateien: alle, verstoesse } = dateienLesen(WURZEL);
  expect(verstoesse).toEqual([]);
  const dateien = Object.fromEntries(
    Object.entries(alle).filter(
      ([pfad]) =>
        !pfad.startsWith('data/wissensbasis/freigegeben/') &&
        pfad !== 'data/stammdaten/duengerschema.csv' &&
        !pfad.startsWith('data/wissen/'),
    ),
  ) as typeof alle;
  const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
  return ladeskript(plan, { jetzt, commit, gesamtfreigabe: false, trocken });
}

/** Ein Lauf mit dem kern des Skripts in der Transaktion des Tests; liefert den Bericht */
async function kernLauf(tx: Db, jetzt: Date, commit: string): Promise<Bericht> {
  const s = skript(jetzt, commit);
  await tx.unsafe(s.vorbereitung);
  await tx.unsafe(s.kern);
  const [z] = await tx.unsafe(s.berichtAbfrage);
  const wert: unknown = z?.['bericht'];
  return (typeof wert === 'string' ? JSON.parse(wert) : wert) as Bericht;
}

/** Lauf in einem Savepoint, der Fehler wird als Meldung zurückgegeben (die äussere Transaktion bleibt nutzbar) */
async function abbruch(tx: Db, f: (sp: Db) => Promise<unknown>): Promise<string> {
  const e = await (tx as unknown as postgres.TransactionSql)
    .savepoint(async (sp) => f(sp as unknown as Db))
    .then(
      () => null,
      (x: unknown) => x,
    );
  expect(e, 'Lauf hätte abbrechen sollen').toBeInstanceOf(Error);
  return (e as Error).message;
}

async function fenster(tx: Db): Promise<FensterZeile[]> {
  return tx.unsafe<FensterZeile[]>(
    `select id::text, to_char(von at time zone 'Europe/Zurich', 'YYYY-MM-DD HH24:MI') as von,
            to_char(bis at time zone 'Europe/Zurich', 'YYYY-MM-DD HH24:MI') as bis, app_version
       from public.auswertung_fenster where name = 'testbetrieb' order by id`,
  );
}

async function alteZeileEinfuegen(tx: Db, von: string, bis: string): Promise<string> {
  const [z] = await tx.unsafe<{ id: string }[]>(
    `insert into public.auswertung_fenster (name, von, bis, app_version)
     values ('testbetrieb', ${von}, ${bis}, 'alt') returning id::text`,
  );
  return String(z?.id);
}

const hinweis0037 = (b: Bericht): string[] =>
  (b.hinweise ?? []).filter((h) => h.includes('Auswertungsfenster') && h.includes('Entscheid 0037'));

// ---------------------------------------------------------------------------------------------------------
// W1-AK2 leere Datenbank
// ---------------------------------------------------------------------------------------------------------

describe('W1-AK2 Seed legt das Fenster ab 1.1.2027 an', () => {
  it('W1-AK2 leere Datenbank: genau eine Zeile «testbetrieb» vom 1.1.2027 00:00 bis 1.4.2027 00:00 Zürich; zweiter Lauf ändert nichts', async () => {
    await inTransaktion(async (tx) => {
      expect(await fenster(tx)).toEqual([]);
      const b1 = await kernLauf(tx, JETZT1, 'w1-1');
      const nach1 = await fenster(tx);
      expect(nach1).toHaveLength(1);
      expect(nach1[0]).toMatchObject({
        von: '2027-01-01 00:00',
        bis: '2027-04-01 00:00',
        app_version: 'seed@w1-1',
      });
      const [n] = await tx.unsafe<{ n: number }[]>(
        `select count(*)::int as n from public.auswertung_fenster
          where name = 'testbetrieb' and von = ${VON_NEU} and bis = ${BIS}`,
      );
      expect(n?.n).toBe(1);
      // auf leerer Datenbank gibt es nichts nachzuführen
      expect(hinweis0037(b1)).toEqual([]);

      const b2 = await kernLauf(tx, JETZT2, 'w1-2');
      expect(await fenster(tx)).toEqual(nach1);
      expect(hinweis0037(b2)).toEqual([]);
    });
  });
});

// ---------------------------------------------------------------------------------------------------------
// W1-AK3 Nachführung einer bestehenden Zeile mit altem Beginn 7.1.2027
// ---------------------------------------------------------------------------------------------------------

describe('W1-AK3 Seed führt den Beginn von 7.1. auf 1.1.2027 nach', () => {
  it('W1-AK3 alte Zeile (7.1.2027, gleiches Ende): von wird 1.1.2027 ohne Abbruch, gleiche id, Hinweis im Bericht; zweiter Lauf ändert nichts', async () => {
    await inTransaktion(async (tx) => {
      const id = await alteZeileEinfuegen(tx, VON_ALT, BIS);
      const b1 = await kernLauf(tx, JETZT1, 'w1-1');
      const nach1 = await fenster(tx);
      expect(nach1).toEqual([
        { id, von: '2027-01-01 00:00', bis: '2027-04-01 00:00', app_version: 'seed@w1-1' },
      ]);
      expect(hinweis0037(b1)).toHaveLength(1);

      const b2 = await kernLauf(tx, JETZT2, 'w1-2');
      expect(await fenster(tx)).toEqual(nach1);
      expect(hinweis0037(b2)).toEqual([]);
    });
  });

  it('W1-AK3 Trockenlauf auf der alten Zeile ändert nichts und meldet die Nachführung', async () => {
    await inTransaktion(async (tx) => {
      await alteZeileEinfuegen(tx, VON_ALT, BIS);
      const vorher = await fenster(tx);
      const s = skript(JETZT1, 'w1-trocken', true);
      const meldung = await abbruch(tx, async (sp) => {
        await sp.unsafe(s.vorbereitung);
        await sp.unsafe(s.kern);
      });
      expect(meldung).toContain(TROCKENLAUF);
      expect(meldung).toContain('Entscheid 0037');
      expect(await fenster(tx)).toEqual(vorher);
      expect(vorher[0]).toMatchObject({ von: '2027-01-07 00:00', app_version: 'alt' });
    });
  });

  it('W1-AK3 Grenzfall: Zeile mit Beginn 7.1.2027 und anderem Ende bricht mit auswertung_fenster ab', async () => {
    await inTransaktion(async (tx) => {
      await alteZeileEinfuegen(tx, VON_ALT, `'2027-03-01 00:00 Europe/Zurich'::timestamptz`);
      const vorher = await fenster(tx);
      const meldung = await abbruch(tx, (sp) => kernLauf(sp, JETZT1, 'w1-1'));
      expect(meldung).toContain('auswertung_fenster');
      expect(await fenster(tx)).toEqual(vorher);
    });
  });

  it('W1-AK3 Grenzfall: Zeile mit Beginn 5.1.2027 (nicht in fruehereBeginne) bricht mit auswertung_fenster ab', async () => {
    await inTransaktion(async (tx) => {
      await alteZeileEinfuegen(tx, `'2027-01-05 00:00 Europe/Zurich'::timestamptz`, BIS);
      const vorher = await fenster(tx);
      const meldung = await abbruch(tx, (sp) => kernLauf(sp, JETZT1, 'w1-1'));
      expect(meldung).toContain('auswertung_fenster');
      expect(await fenster(tx)).toEqual(vorher);
    });
  });
});

// ---------------------------------------------------------------------------------------------------------
// W1-AK4 Auswertungssicht zählt ab 1.1.2027
// ---------------------------------------------------------------------------------------------------------

describe('W1-AK4 Auswertung ab 1.1.2027', () => {
  it('W1-AK4 echte Messung vom 1.1.2027 10:00 Zürich zählt in v_ek6_messdauer, eine vom 31.12.2026 10:00 nicht', async () => {
    await inTransaktion(async (tx) => {
      await kernLauf(tx, JETZT1, 'w1-1');
      await tx.unsafe(
        `insert into public.messgeraet (id, modell, app_version) values ('${GERAET}', 'Testgeraet W1', 'w1-test');
         insert into public.anlage (id, name, kuerzel, datenart, app_version)
           values ('${ANLAGE}', 'Testregal W1', 'WT', 'echt', 'w1-test');
         insert into public.platz (id, anlage_id, kennung, rolle, app_version)
           values ('${PLATZ}', '${ANLAGE}', '2.3', 'gefaess', 'w1-test');
         insert into public.messung (client_id, platz_id, messgeraet_id, messart, ec, temperatur, erfassungsdauer_s,
                                     schnappschuss, gilt_ab, app_version)
         values (gen_random_uuid(), '${PLATZ}', '${GERAET}', 'rundgang', 1.20, 20.0, 40, '{"betriebsart":"dwc"}',
                 '2027-01-01 10:00 Europe/Zurich', 'w1-test'),
                (gen_random_uuid(), '${PLATZ}', '${GERAET}', 'rundgang', 1.20, 20.0, 50, '{"betriebsart":"dwc"}',
                 '2026-12-31 10:00 Europe/Zurich', 'w1-test');`,
      );
      const zeilen = await tx.unsafe<{ anzahl: number; median_s: number }[]>(
        `select anzahl::int as anzahl, median_s::float8 as median_s from public.v_ek6_messdauer`,
      );
      // genau die Messung vom 1.1.2027 (Dauer 40 s) zählt, die vom 31.12.2026 (50 s) liegt vor dem Fenster
      expect(zeilen).toEqual([{ anzahl: 1, median_s: 40 }]);
    });
  });
});
