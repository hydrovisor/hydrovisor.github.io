// W15-AK2 [SQL] (Issue #290, W0 Runde 15; Plan docs/plaene/290.md, Konzept 9.3 und 9.4, 03_import_w0.md Abschnitt 8):
// Nach dem scharfen Seed aus data/ stehen die Werte der Runde 15 in den gültigen Zeilen von art (Systemeignung,
// Wuchshöhe, Wuchsform, Pythium, Wasserbedarf, umsetzen_bis_d), art_kulturform (Salat kulturdauer_typisch_d Babyleaf
// 25 und Schnitt 42), profilwert (pH der Tomaten-Anzucht 5.3 bis 5.7 auf Ebene Art und Kulturgruppe) und sorte
// (Katalogwerte von 11 Sorten); die Lücken ohne Quelle bleiben null. Nach einem Vorlauf mit dem Stand vor der Runde
// (Systemeignung Tomate kratky, Nüsslisalat und Spinat dwc, pH 5.6 bis 5.8, umsetzen_bis_d Tomate 16 und Chili 20,
// keine neuen Felder und Katalogwerte)
// schliesst der Seed die ersetzten Fassungen (gueltig_bis gesetzt, genau eine gültige Zeile je Art, Profilwert und
// Sorte).
// Vitest gegen die lokale Datenbank (supabase start); der Seed läuft mit dem kern des Ladeskripts in einer
// Transaktion und endet mit rollback, unabhängig vom lokalen Stand.
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commit 1e19bb8), die Tests sind deshalb sofort grün.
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
const JETZT_VORLAUF = new Date('2026-11-27T08:00:00Z');
const JETZT = new Date('2026-11-28T12:00:00Z');
const RUNDE15_DATUM = '2026-11-28';

const ART = 'data/wissensbasis/freigegeben/art.csv';
const PROFILWERT = 'data/wissensbasis/freigegeben/profilwert.csv';
const SORTEN = 'data/stammdaten/sorten.csv';

/** Korrektur #277 trägt dasselbe Datum, gehört aber zum Stand vor Runde 15 */
const KORREKTUR_277 = new Set([
  'ak.lactuca_sativa.schnitt.kulturdauer_max_d',
  'ak.valerianella_locusta.kopf.ernte_ab_d',
]);

/** Ersetzte Fassungen in art.csv (Stand origin/main 6d06f91): zeile_id, Wert, quelle_id, Evidenzklasse */
const ALT_ART: [string, string, string, string][] = [
  ['art.solanum_lycopersicum.systemeignung', 'kratky', 'uh-kratky-tomaten-2005', 'B1'],
  ['art.valerianella_locusta.systemeignung', 'dwc', 'plants-valerianella-salinity-2023', 'A'],
  ['art.spinacia_oleracea.systemeignung', 'dwc', 'medagrsci-spinat-floating-2022', 'A'],
  // Nachbesserung nach Prüfer Runde 1: umsetzen_bis_d Tomate 16 und Chili 20 (Stand 6d06f91), neu je 42
  ['art.solanum_lycopersicum.umsetzen_bis_d', '16', 'forkfarms-minitomaten-2026', 'B2'],
  ['art.capsicum_annuum.umsetzen_bis_d', '20', 'forkfarms-minipaprika-2026', 'B2'],
];

/** Ersetzte pH-Zeilen der Tomaten-Anzucht (Stand 6d06f91): 5.6 bis 5.8, greenhousecanada-rootzone14-2013 (B2) */
const ALT_PH = ['pw.solanum_lycopersicum.anzucht.ph', 'pw.fruchtgemuese.anzucht.ph'];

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

/**
 * Stand vor Runde 15 nachgestellt: die drei Systemeignungen, umsetzen_bis_d Tomate und Chili und die zwei pH-Zeilen mit Wert, Quelle und Datum der
 * alten Fassung, alle übrigen Zeilen der Runde 15 (freigegeben_am 2026-11-28 ohne die Korrektur #277) entfernt, die
 * Katalogwerte in sorten.csv leer.
 */
function mitAltemStand(dateien: W0Dateien): W0Dateien {
  const art = dateien[ART];
  expect(art).toBeDefined();
  if (!art) return dateien;
  const ersetzt = new Set(ALT_ART.map(([id]) => id));
  art.zeilen = art.zeilen.filter(
    (z) =>
      z['freigegeben_am'] !== RUNDE15_DATUM ||
      KORREKTUR_277.has(z['zeile_id'] ?? '') ||
      ersetzt.has(z['zeile_id'] ?? ''),
  );
  for (const [id, wert, quelle, klasse] of ALT_ART) {
    const z = art.zeilen.find((x) => x['zeile_id'] === id);
    expect(z, id).toBeDefined();
    if (z) Object.assign(z, { wert, quelle_id: quelle, evidenzklasse: klasse, freigegeben_am: '2026-11-12' });
  }
  const pw = dateien[PROFILWERT];
  expect(pw).toBeDefined();
  for (const id of ALT_PH) {
    const z = pw?.zeilen.find((x) => x['zeile_id'] === id);
    expect(z, id).toBeDefined();
    if (z)
      Object.assign(z, {
        wert_min: '5.6',
        wert_max: '5.8',
        umgebung_quelle: 'gewaechshaus',
        quelle_id: 'greenhousecanada-rootzone14-2013',
        evidenzklasse: 'B2',
        freigegeben_am: '2026-11-12',
      });
  }
  for (const z of dateien[SORTEN]?.zeilen ?? []) {
    z['wuchshoehe_max_mm'] = null;
    z['wuchsform'] = null;
    z['katalog_quelle'] = null;
  }
  return dateien;
}

/** scharfer Seed (wie npm run seed -- --ziel lokal) in der Transaktion des Tests */
async function seed(tx: Db, dateien: W0Dateien, jetzt: Date, commit: string): Promise<void> {
  const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
  const s = ladeskript(plan, { jetzt, commit, gesamtfreigabe: false, trocken: false });
  await tx.unsafe(s.vorbereitung);
  await tx.unsafe(s.kern);
}

interface ArtZeile {
  art_id: string;
  systemeignung: string | null;
  wuchshoehe_max_mm: number | null;
  wuchsform: string | null;
  pythium: string | null;
  wasserbedarf_je_pflanze_l: string | null;
  liter_je_pflanze: string | null;
  umsetzen_ab_d: number | null;
  umsetzen_bis_d: number | null;
  gueltig_bis: string | null;
}

async function arten(tx: Db, nurGueltige: boolean): Promise<ArtZeile[]> {
  const alle = await tx<ArtZeile[]>`
    select art_id, systemeignung::text as systemeignung, wuchshoehe_max_mm, wuchsform::text as wuchsform,
           pythium::text as pythium, wasserbedarf_je_pflanze_l::text as wasserbedarf_je_pflanze_l,
           liter_je_pflanze::text as liter_je_pflanze, umsetzen_ab_d, umsetzen_bis_d,
           gueltig_bis::text as gueltig_bis
      from public.art
     order by art_id, gueltig_ab`;
  return nurGueltige ? alle.filter((a) => a.gueltig_bis === null) : alle;
}

interface Profilwert {
  zeile_id: string;
  ebene: string;
  art_id: string | null;
  kulturgruppe_id: string | null;
  wert_min: string | null;
  wert_max: string | null;
  quelle_id: string;
  gueltig_bis: string | null;
}

async function phAnzucht(tx: Db): Promise<Profilwert[]> {
  return tx<Profilwert[]>`
    select zeile_id, ebene::text as ebene, art_id, kulturgruppe_id, wert_min::text as wert_min,
           wert_max::text as wert_max, quelle_id, gueltig_bis::text as gueltig_bis
      from public.profilwert
     where zeile_id in ('pw.solanum_lycopersicum.anzucht.ph', 'pw.fruchtgemuese.anzucht.ph')
     order by zeile_id, gueltig_ab`;
}

interface Sorte {
  zeile_id: string;
  wuchshoehe_max_mm: number | null;
  wuchsform: string | null;
  gueltig_bis: string | null;
}

async function sorten(tx: Db): Promise<Sorte[]> {
  return tx<Sorte[]>`
    select zeile_id, wuchshoehe_max_mm, wuchsform::text as wuchsform, gueltig_bis::text as gueltig_bis
      from public.sorte
     order by zeile_id, gueltig_ab`;
}

/** Werte der Runde 15 je Art in art (null = Lücke ohne Quelle, Klasse D) */
const ARTWERTE: Record<string, Partial<Omit<ArtZeile, 'art_id' | 'gueltig_bis'>>> = {
  solanum_lycopersicum: {
    systemeignung: 'beide',
    wuchshoehe_max_mm: null,
    wuchsform: null,
    pythium: null,
    wasserbedarf_je_pflanze_l: '168',
    umsetzen_ab_d: 10,
    umsetzen_bis_d: 42,
  },
  capsicum_annuum: {
    systemeignung: 'dwc',
    wuchshoehe_max_mm: null,
    wuchsform: null,
    wasserbedarf_je_pflanze_l: null,
    umsetzen_ab_d: 10,
    umsetzen_bis_d: 42,
  },
  valerianella_locusta: {
    systemeignung: 'beide',
    wuchshoehe_max_mm: 76,
    wuchsform: 'rosette',
    pythium: null,
    wasserbedarf_je_pflanze_l: null,
    liter_je_pflanze: null,
    umsetzen_bis_d: null,
  },
  spinacia_oleracea: {
    systemeignung: 'beide',
    wuchshoehe_max_mm: 305,
    wuchsform: 'rosette',
    pythium: 'hoch',
    umsetzen_bis_d: null,
  },
  beta_vulgaris_cicla: {
    systemeignung: 'dwc',
    wuchshoehe_max_mm: 610,
    wuchsform: 'aufrecht',
    pythium: 'gering',
  },
  beta_vulgaris_conditiva: {
    systemeignung: null,
    wuchshoehe_max_mm: 457,
    wuchsform: 'aufrecht',
    pythium: null,
  },
  brassica_rapa_chinensis: {
    wuchshoehe_max_mm: 457,
    wasserbedarf_je_pflanze_l: null,
    umsetzen_ab_d: 14,
    umsetzen_bis_d: 16,
  },
  lactuca_sativa: { wuchshoehe_max_mm: 305, wasserbedarf_je_pflanze_l: '5.7', pythium: null },
  ocimum_basilicum: { wuchshoehe_max_mm: 700, wuchsform: null, umsetzen_ab_d: 14, umsetzen_bis_d: 41 },
  petroselinum_crispum: { wuchshoehe_max_mm: 600, wuchsform: 'aufrecht' },
  allium_schoenoprasum: {
    systemeignung: null,
    wuchshoehe_max_mm: 460,
    wuchsform: null,
    umsetzen_ab_d: 28,
    umsetzen_bis_d: 42,
  },
};

/** Katalogwerte der Runde 15 in sorte: zeile_id, Wuchshöhe, Wuchsform */
const KATALOG: [string, number | null, string][] = [
  ['sorte-tomate-vilma-f1', 300, 'buschig'],
  ['sorte-tomate-balconi-red', null, 'buschig'],
  ['sorte-tomate-ampelo-gelb-f1', null, 'haengend'],
  ['sorte-tomate-tumbling-tom', null, 'haengend'],
  ['sorte-tomate-balconi-yellow', null, 'buschig'],
  ['sorte-chili-basket-of-fire-f1', 300, 'buschig'],
  ['sorte-chili-prairie-fire', null, 'buschig'],
  ['sorte-pak-choi-misome', null, 'rosette'],
  ['sorte-schnittlauch-twiggy', null, 'aufrecht'],
  ['sorte-nuesslisalat-dunkelgruener-vollherziger-2', null, 'rosette'],
  ['sorte-basilikum-pourpre', null, 'buschig'],
];

/** Zahl als Text ohne nachgestellte Nullen (numeric aus der Datenbank, z. B. '5.70' → '5.7') */
const zahl = (x: string | null): string | null => (x === null ? null : String(Number(x)));

describe('W15-AK2 W0 Runde 15 nach dem Seed in art, art_kulturform, profilwert und sorte', () => {
  it('W15-AK2 art: Systemeignung, Wuchshöhe, Wuchsform, Pythium, Wasserbedarf und umsetzen_bis_d der Runde 15, Lücken null', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test290');
      const gueltig = await arten(tx, true);
      for (const [artId, werte] of Object.entries(ARTWERTE)) {
        const a = gueltig.filter((x) => x.art_id === artId);
        expect(a, artId).toHaveLength(1);
        for (const [spalte, soll] of Object.entries(werte)) {
          const ist = a[0]?.[spalte as keyof ArtZeile] ?? null;
          const vergleich =
            spalte === 'wasserbedarf_je_pflanze_l' || spalte === 'liter_je_pflanze'
              ? zahl(ist as string | null)
              : ist;
          expect(vergleich, `${artId}.${spalte}`).toBe(soll);
        }
      }
    });
  });

  it('W15-AK2 art_kulturform: Salat kulturdauer_typisch_d Babyleaf 25 und Schnitt 42', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test290');
      const formen = await tx<
        { kulturform: string; kulturdauer_typisch_d: number | null; kulturdauer_max_d: number | null }[]
      >`
        select kulturform::text as kulturform, kulturdauer_typisch_d, kulturdauer_max_d
          from public.art_kulturform
         where art_id = 'lactuca_sativa' and gueltig_bis is null
         order by kulturform`;
      const je = Object.fromEntries(formen.map((f) => [f.kulturform, f]));
      expect(je['babyleaf']?.kulturdauer_typisch_d).toBe(25);
      expect(je['babyleaf']?.kulturdauer_max_d).toBe(30);
      expect(je['schnitt']?.kulturdauer_typisch_d).toBe(42);
      expect(je['schnitt']?.kulturdauer_max_d).toBe(56);
      expect(je['kopf']?.kulturdauer_typisch_d).toBe(35);
    });
  });

  it('W15-AK2 profilwert: pH der Tomaten-Anzucht 5.3 bis 5.7 auf Ebene Art und Kulturgruppe', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test290');
      const ph = (await phAnzucht(tx)).filter((p) => p.gueltig_bis === null);
      expect(ph).toHaveLength(2);
      const art = ph.find((p) => p.zeile_id === 'pw.solanum_lycopersicum.anzucht.ph');
      expect(art?.ebene).toBe('art');
      expect(art?.art_id).toBe('solanum_lycopersicum');
      const gruppe = ph.find((p) => p.zeile_id === 'pw.fruchtgemuese.anzucht.ph');
      expect(gruppe?.ebene).toBe('kulturgruppe');
      expect(gruppe?.kulturgruppe_id).toBe('fruchtgemuese');
      for (const p of ph) {
        expect(zahl(p.wert_min), p.zeile_id).toBe('5.3');
        expect(zahl(p.wert_max), p.zeile_id).toBe('5.7');
        expect(p.quelle_id, p.zeile_id).toBe('frontiers-led-saemlinge-2023');
      }
    });
  });

  it('W15-AK2 sorte: Katalogwerte von 11 Sorten (Tumbling Tom und Ampelo Gelb F1 haengend, Vilma F1 300 mm buschig), übrige leer', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, ausData(), JETZT, 'test290');
      const gueltig = (await sorten(tx)).filter((s) => s.gueltig_bis === null);
      expect(gueltig).toHaveLength(22);
      const katalog = new Map(KATALOG.map(([id, hoehe, form]) => [id, { hoehe, form }]));
      for (const s of gueltig) {
        const k = katalog.get(s.zeile_id);
        expect(s.wuchsform, `${s.zeile_id}.wuchsform`).toBe(k?.form ?? null);
        expect(s.wuchshoehe_max_mm, `${s.zeile_id}.wuchshoehe_max_mm`).toBe(k?.hoehe ?? null);
      }
      for (const id of katalog.keys())
        expect(
          gueltig.map((s) => s.zeile_id),
          id,
        ).toContain(id);
    });
  });

  it('W15-AK2 nach einem Vorlauf mit dem Stand vor der Runde schliesst der Seed die ersetzten Fassungen (gueltig_bis), je Schlüssel genau eine gültige Zeile', async () => {
    await inTransaktion(async (tx) => {
      await seed(tx, mitAltemStand(ausData()), JETZT_VORLAUF, 'test290-vorlauf');
      const vorher = await arten(tx, true);
      const eignung = (liste: ArtZeile[], artId: string) =>
        liste.find((a) => a.art_id === artId)?.systemeignung;
      expect(eignung(vorher, 'solanum_lycopersicum')).toBe('kratky');
      expect(eignung(vorher, 'valerianella_locusta')).toBe('dwc');
      expect(eignung(vorher, 'spinacia_oleracea')).toBe('dwc');
      const bisVorher = (artId: string) => vorher.find((a) => a.art_id === artId)?.umsetzen_bis_d;
      expect(bisVorher('solanum_lycopersicum')).toBe(16);
      expect(bisVorher('capsicum_annuum')).toBe(20);
      expect(vorher.find((a) => a.art_id === 'ocimum_basilicum')?.umsetzen_bis_d ?? null).toBeNull();
      expect((await phAnzucht(tx)).map((p) => `${zahl(p.wert_min) ?? ''}/${zahl(p.wert_max) ?? ''}`)).toEqual(
        ['5.6/5.8', '5.6/5.8'],
      );
      expect((await sorten(tx)).every((s) => s.wuchsform === null && s.wuchshoehe_max_mm === null)).toBe(
        true,
      );

      await seed(tx, ausData(), JETZT, 'test290');

      // art: je Art genau eine gültige Fassung; die alten Systemeignungen sind geschlossen
      const alle = await arten(tx, false);
      for (const artId of Object.keys(ARTWERTE)) {
        const gueltig = alle.filter((a) => a.art_id === artId && a.gueltig_bis === null);
        expect(gueltig, artId).toHaveLength(1);
      }
      for (const [artId, alt, neu] of [
        ['solanum_lycopersicum', 'kratky', 'beide'],
        ['valerianella_locusta', 'dwc', 'beide'],
        ['spinacia_oleracea', 'dwc', 'beide'],
      ] as const) {
        const fassungen = alle.filter((a) => a.art_id === artId);
        expect(fassungen.find((a) => a.gueltig_bis === null)?.systemeignung, artId).toBe(neu);
        const alte = fassungen.filter((a) => a.systemeignung === alt);
        expect(alte, `${artId} ${alt}`).toHaveLength(1);
        expect(alte[0]?.gueltig_bis, `${artId} ${alt}`).not.toBeNull();
      }
      // umsetzen_bis_d Tomate 16 und Chili 20: alte Fassung geschlossen, gültig 42, umsetzen_ab_d bleibt 10
      for (const [artId, alt] of [
        ['solanum_lycopersicum', 16],
        ['capsicum_annuum', 20],
      ] as const) {
        const fassungen = alle.filter((a) => a.art_id === artId);
        const gueltig = fassungen.filter((a) => a.gueltig_bis === null);
        expect(gueltig, artId).toHaveLength(1);
        expect(gueltig[0]?.umsetzen_bis_d, artId).toBe(42);
        expect(gueltig[0]?.umsetzen_ab_d, artId).toBe(10);
        const alte = fassungen.filter((a) => a.umsetzen_bis_d === alt);
        expect(alte, `${artId} ${String(alt)}`).toHaveLength(1);
        expect(alte[0]?.gueltig_bis, `${artId} ${String(alt)}`).not.toBeNull();
      }
      // auch Arten mit nur neuen Feldern erhalten eine neue Fassung, die alte ist geschlossen
      const basilikum = alle.filter((a) => a.art_id === 'ocimum_basilicum');
      expect(basilikum.find((a) => a.gueltig_bis === null)?.umsetzen_bis_d).toBe(41);
      expect(basilikum.filter((a) => a.gueltig_bis !== null && a.umsetzen_bis_d === null)).toHaveLength(1);

      // profilwert: die Fassungen 5.6 bis 5.8 sind geschlossen, 5.3 bis 5.7 gültig
      const ph = await phAnzucht(tx);
      for (const id of ALT_PH) {
        const fassungen = ph.filter((p) => p.zeile_id === id);
        const gueltig = fassungen.filter((p) => p.gueltig_bis === null);
        expect(gueltig, id).toHaveLength(1);
        expect(
          `${zahl(gueltig[0]?.wert_min ?? null) ?? ''}/${zahl(gueltig[0]?.wert_max ?? null) ?? ''}`,
          id,
        ).toBe('5.3/5.7');
        const alt = fassungen.filter((p) => zahl(p.wert_min) === '5.6' && zahl(p.wert_max) === '5.8');
        expect(alt, id).toHaveLength(1);
        expect(alt[0]?.gueltig_bis, id).not.toBeNull();
        expect(alt[0]?.quelle_id, id).toBe('greenhousecanada-rootzone14-2013');
      }

      // sorte: je Sorte mit Katalogwert eine geschlossene Fassung ohne Wert und eine gültige mit Wert
      const s = await sorten(tx);
      for (const [id, hoehe, form] of KATALOG) {
        const fassungen = s.filter((x) => x.zeile_id === id);
        const gueltig = fassungen.filter((x) => x.gueltig_bis === null);
        expect(gueltig, id).toHaveLength(1);
        expect(gueltig[0]?.wuchsform, id).toBe(form);
        expect(gueltig[0]?.wuchshoehe_max_mm, id).toBe(hoehe);
        const alt = fassungen.filter((x) => x.gueltig_bis !== null);
        expect(alt, id).toHaveLength(1);
        expect(alt[0]?.wuchsform, id).toBeNull();
      }
    });
  });
});
