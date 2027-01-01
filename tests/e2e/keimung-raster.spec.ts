// Keimung am Würfelraster (Issue #344, Plan 344 Testliste E2E; VK-AK1 bis VK-AK3). Muster wie
// tests/e2e/keimung-gruppen.spec.ts:
// - VK-AK1 auf Z-A1 gegen die lokale Datenbank mit dem Testkonto (konto.ts) und den Demo-Daten (S9): Box 5 × 5,
//   14 Sätze à 1 Schwamm auf den Würfeln 1 bis 12, 16 und 21 (Lollo Rossa Loka, Genoveser, glatt), 11 Würfel frei;
//   Würfel 2.3 (Nr. 8) Genoveser mit 1 Samen. Die Daten stehen relativ zum Ladezeitpunkt, deshalb ohne injizierte Uhr;
//   nur lesend (das Thema «Dunkel» wird in der Antwort auf einstellung ersetzt, nicht geschrieben). 360 × 780.
// - Übrige Tests mit nachgebildetem REST und fester Uhr KEIM_JETZT (2027-01-11T08:00:00Z), Box R-A1 aus
//   tests/fixtures/keimraster.ts: Satz 90 Lollo Rossa (Würfel 1.1 bis 1.3, je 2 Samen), 91 Rucola (2.1, 2.2, je 1 Samen),
//   92 Eichblatt (2.3, 5 Samen), 93 Lollo Rossa nicht fällig (4.1); fällig 3 Sätze, 6 Würfel, 13 Samen.
//
// Erwartete Oberfläche (Plan 344 A3 bis A8, A14; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Raster als Gruppe (role group) «Anzuchtbox <Code>» («Anzuchtbox Z-A1», «Anzuchtbox R-A1»), Köpfe R1 bis R5, je
//   Würfel ein Element mit aria-label «Würfel <Reihe.Platz>, …»; fällige Würfel sind button mit dem Namen aus
//   wuerfelName() («Würfel 2.3, Genoveser, gekeimt», «…, teils, 4 von 5 Samen», «…, nicht gekeimt»), sichtbar das
//   Kürzel («Ge») und bei «teils» «4/5»; feste und leere Würfel sind kein button («Würfel 4.1, Lollo Rossa, nicht
//   fällig», «Würfel 3.5, frei» mit sichtbarem «3.5»).
// - Stepper bei «teils» für den zuletzt getippten Würfel: Gruppe «Würfel 2.3, Eichblatt» mit «Würfel 2.3, Eichblatt
//   weniger» und «… mehr», Anzeige «n von m», Bereich 1 bis m − 1.
// - Zähler als Marken mit Wort und Zahl («gekeimt 6», «teils 0», «nicht 0»), Legende «Kürzel Sorte», Summe
//   «n Sätze · x von y Samen (z %)» wie bisher.
// - Keimtemperatur im Rasterzweig als eine Taste: Name «Keimtemperatur …: offen», nach einem Tipp «…: eingehalten».
// - Sätze ohne Würfelplatz darunter als Liste aus #336 (Regionen je Sorte mit «Alle gekeimt» und «Abweichung»).
import { expect as erwarte, test as basis, type Browser, type Locator, type Page } from '@playwright/test';
import { KEIM_JETZT, keimRasterTeile, pflanzungId } from '../fixtures/keimraster.ts';
import type { Teile } from '../fixtures/regal.ts';
import { pflanzSichtenNachrechnen, sichtenNachrechnen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { expect, test } from './konto.ts';
import { REST, restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

const BOX = '/#/keimung/box/R-A1';
const nachrechnen = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));

const raster = (page: Page, code: string) =>
  page.getByRole('group', { name: `Anzuchtbox ${code}`, exact: true });
const wuerfel = (g: Locator) => g.locator('[aria-label^="Würfel "]');
const knopf = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true });
const region = (page: Page, name: string) => page.locator('main').getByRole('region', { name, exact: true });
const stepper = (page: Page, name: string) => page.locator('main').getByRole('group', { name, exact: true });
const mitName = (page: Page, name: string) => page.locator('main').locator(`[aria-label="${name}"]`);
const zaehler = (page: Page, wort: string, n: number) =>
  page
    .locator('main')
    .getByText(new RegExp(`^\\s*${wort}\\s*${n}\\s*$`))
    .first();
const keimtemp = (page: Page, stand: 'offen' | 'eingehalten') =>
  page.locator('main').getByRole('button', { name: new RegExp(`^Keimtemperatur.*: ${stand}$`) });
const hoehe = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);
const breite = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

/** Bündel aus der Fixture über das nachgebildete REST; geschriebene Zeilen landen im Bündel und im Mitschnitt */
async function oeffnen(page: Page, start: Teile): Promise<[string, Zeile][]> {
  const daten = nachrechnen(structuredClone(start));
  const geschrieben: [string, Zeile][] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        geschrieben.push([tabelle, z]);
        zeileAufnehmen(daten, tabelle, z, KEIM_JETZT);
      }
      nachrechnen(daten);
    },
  );
  await page.clock.setFixedTime(KEIM_JETZT);
  await page.goto(BOX);
  await page.reload();
  await erwarte(page.getByText('R-A1 · 3 Sätze')).toBeVisible({ timeout: 15_000 });
  return geschrieben;
}

const keimungen = (geschrieben: readonly [string, Zeile][]) =>
  geschrieben.filter(([t, z]) => t === 'ereignis' && z['typ'] === 'keimung').map(([, z]) => z);

const gekeimtVon = (zeilen: readonly Zeile[], pflanzung: string) =>
  (zeilen.find((z) => z['pflanzung_id'] === pflanzung)?.['daten'] as Zeile | undefined)?.['samen_gekeimt'];

/**
 * Geschriebene Zeilen ohne id und client_id; Verweise auf IDs des eigenen Laufs (Ereignis-IDs in daten) werden
 * «<id>». Sortiert nach Tabelle, Pflanzung und Typ.
 */
function normiert(geschrieben: readonly [string, Zeile][]): Zeile[] {
  const ids = new Set<string>();
  for (const [, z] of geschrieben)
    for (const k of ['id', 'client_id']) if (typeof z[k] === 'string') ids.add(z[k] as string);
  const ersetzen = (x: unknown): unknown => {
    if (typeof x === 'string') return ids.has(x) ? '<id>' : x;
    if (Array.isArray(x)) return x.map(ersetzen);
    if (x && typeof x === 'object')
      return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ersetzen(v)]));
    return x;
  };
  return geschrieben
    .map(([tabelle, z]) => {
      const rest = Object.fromEntries(Object.entries(z).filter(([k]) => k !== 'id' && k !== 'client_id'));
      const zeile: Zeile = { tabelle, ...(ersetzen(rest) as Zeile) };
      return zeile;
    })
    .sort((a, b) =>
      JSON.stringify([a['tabelle'], a['pflanzung_id'] ?? '', a['typ'] ?? '', a]).localeCompare(
        JSON.stringify([b['tabelle'], b['pflanzung_id'] ?? '', b['typ'] ?? '', b]),
      ),
    );
}

async function neueSeite(browser: Browser): Promise<Page> {
  const kontext = await browser.newContext({
    baseURL: basis.info().project.use.baseURL,
    viewport: { width: 360, height: 640 },
  });
  return kontext.newPage();
}

// ---------------------------------------------------------------------------------------------------------------
// VK-AK1 auf den Demo-Daten (Z-A1)

test.describe('Z-A1 der Demo-Daten bei 360 × 780', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('VK-AK1 Z-A1 der Demo-Daten zeigt das Raster 5 × 5 mit Kürzel und Zustand; «Würfel 2.3, Genoveser, gekeimt»; höchstens 1 600 px bei 360 × 780', async ({
    page,
    konto,
  }) => {
    await konto.anmelden(page);
    await page.goto('/#/keimung/box/Z-A1');
    await expect(page.getByRole('heading', { name: 'Keimung prüfen', level: 1 })).toBeVisible();
    await expect(page.getByText('Z-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });

    const box = raster(page, 'Z-A1');
    await expect(box).toBeVisible();
    await expect(wuerfel(box)).toHaveCount(25);
    for (let r = 1; r <= 5; r += 1) await expect(box.getByText(`R${r}`, { exact: true })).toHaveCount(1);
    // 14 fällige Würfel sind Tasten, 11 freie nicht
    await expect(box.getByRole('button')).toHaveCount(14);
    await expect(box.locator('[aria-label^="Würfel "]:not(button)')).toHaveCount(11);
    await expect(box.locator('[aria-label$=", frei"]')).toHaveCount(11);

    // Würfel 2.3: Genoveser, gekeimt (vorbelegt), Kürzel sichtbar
    const ge = knopf(page, 'Würfel 2.3, Basilikum Genoveser, gekeimt');
    await expect(ge).toBeVisible();
    await expect(ge).toContainText('Ge');
    await expect(box.getByRole('button', { name: /, gekeimt$/ })).toHaveCount(14);

    // Legende mit Kürzel und Sorte, Zähler über die Würfel
    const main = page.locator('main');
    await expect(main).toContainText(/Lo\s*Salat Lollo Rossa Loka/);
    await expect(main).toContainText(/Ge\s*Basilikum Genoveser/);
    await expect(main).toContainText(/glatt/);
    await expect(zaehler(page, 'gekeimt', 14)).toBeVisible();
    await expect(zaehler(page, 'teils', 0)).toBeVisible();
    await expect(zaehler(page, 'nicht', 0)).toBeVisible();

    expect(await hoehe(page)).toBeLessThanOrEqual(1600);
    expect(await breite(page)).toBeLessThanOrEqual(360);
    // je Würfel mindestens 56 × 56 dp (size-wuerfel-tipp)
    for (const w of await wuerfel(box).all()) {
      const b = await w.boundingBox();
      expect(b, (await w.getAttribute('aria-label')) ?? 'Würfel').not.toBeNull();
      expect(b?.width ?? 0).toBeGreaterThanOrEqual(55.5);
      expect(b?.height ?? 0).toBeGreaterThanOrEqual(55.5);
    }
  });

  test('VK-AK1 im Thema «Dunkel» sind die Würfel mit Kürzel und Namen sichtbar (kein Schnappschuss)', async ({
    page,
    konto,
  }) => {
    await konto.anmelden(page);
    // nur lesend: die Antwort auf einstellung trägt das Thema «dunkel», die Datenbank bleibt unverändert
    await page.route(`${REST}/einstellung**`, async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const antwort = await route.fetch();
      const zeilen = (await antwort.json()) as Zeile[];
      return route.fulfill({
        response: antwort,
        json: Array.isArray(zeilen) ? zeilen.map((z) => ({ ...z, thema: 'dunkel' })) : zeilen,
      });
    });
    await page.goto('/#/keimung/box/Z-A1');
    await expect(page.getByText('Z-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const box = raster(page, 'Z-A1');
    await expect(wuerfel(box)).toHaveCount(25);
    const ge = knopf(page, 'Würfel 2.3, Basilikum Genoveser, gekeimt');
    await expect(ge).toBeVisible();
    await expect(ge).toContainText('Ge');
    for (const w of await box.getByRole('button').all()) await expect(w).toBeVisible();
    await expect(zaehler(page, 'gekeimt', 14)).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Nachgebildetes REST mit keimRasterTeile()

basis(
  'VK-AK1 leere Würfel zeigen ihren Platz, Würfel nicht fälliger Sätze sind gedämpft; beide nicht antippbar',
  async ({ page }) => {
    await oeffnen(page, keimRasterTeile());
    const box = raster(page, 'R-A1');
    await erwarte(wuerfel(box)).toHaveCount(25);
    await erwarte(box.getByRole('button')).toHaveCount(6);

    const frei = mitName(page, 'Würfel 3.5, frei');
    await erwarte(frei).toHaveCount(1);
    await erwarte(frei).toContainText('3.5');
    await erwarte(knopf(page, 'Würfel 3.5, frei')).toHaveCount(0);

    const spaet = mitName(page, 'Würfel 4.1, Salat Lollo Rossa, nicht fällig');
    await erwarte(spaet).toHaveCount(1);
    await erwarte(spaet).toContainText('Lo');
    await erwarte(knopf(page, 'Würfel 4.1, Salat Lollo Rossa, nicht fällig')).toHaveCount(0);

    // fällige Würfel mit Kürzel; Zähler und Summe über die 6 fälligen Würfel
    await erwarte(knopf(page, 'Würfel 1.1, Salat Lollo Rossa, gekeimt')).toContainText('Lo');
    await erwarte(knopf(page, 'Würfel 2.1, Rucola, gekeimt')).toContainText('Ru');
    await erwarte(knopf(page, 'Würfel 2.3, Salat Eichblatt, gekeimt')).toContainText('Ei');
    await erwarte(zaehler(page, 'gekeimt', 6)).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 13 von 13 Samen (100 %)')).toBeVisible();

    // ein Tipp auf feste oder leere Würfel ändert nichts
    await frei.click();
    await spaet.click();
    await erwarte(zaehler(page, 'gekeimt', 6)).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 13 von 13 Samen (100 %)')).toBeVisible();
    await erwarte(stepper(page, 'Würfel 4.1, Salat Lollo Rossa')).toHaveCount(0);
  },
);

basis(
  'VK-AK2 ein Tipp setzt «teils» mit Stepper, zwei Tipps «nicht gekeimt», drei wieder «gekeimt»; Zähler und Summe folgen ohne Neuladen',
  async ({ page }) => {
    await oeffnen(page, keimRasterTeile());
    let laden = 0;
    page.on('load', () => {
      laden += 1;
    });
    await erwarte(zaehler(page, 'gekeimt', 6)).toBeVisible();
    await erwarte(zaehler(page, 'teils', 0)).toBeVisible();
    await erwarte(zaehler(page, 'nicht', 0)).toBeVisible();

    // erster Tipp: teils, 4 von 5 Samen; Stepper für diesen Würfel
    await knopf(page, 'Würfel 2.3, Salat Eichblatt, gekeimt').click();
    const teils4 = knopf(page, 'Würfel 2.3, Salat Eichblatt, teils, 4 von 5 Samen');
    await erwarte(teils4).toBeVisible();
    await erwarte(teils4).toContainText('4/5');
    const st = stepper(page, 'Würfel 2.3, Salat Eichblatt');
    await erwarte(st).toBeVisible();
    await erwarte(st).toContainText('4 von 5');
    await erwarte(page.getByText('3 Sätze · 12 von 13 Samen (92 %)')).toBeVisible();
    await erwarte(zaehler(page, 'gekeimt', 5)).toBeVisible();
    await erwarte(zaehler(page, 'teils', 1)).toBeVisible();

    // Grenzen 1 und m − 1: «mehr» bei 4 gesperrt, «weniger» bei 1 gesperrt
    const mehr = knopf(page, 'Würfel 2.3, Salat Eichblatt mehr');
    const weniger = knopf(page, 'Würfel 2.3, Salat Eichblatt weniger');
    await erwarte(mehr).toBeDisabled();
    await weniger.click();
    await erwarte(st).toContainText('3 von 5');
    await erwarte(knopf(page, 'Würfel 2.3, Salat Eichblatt, teils, 3 von 5 Samen')).toContainText('3/5');
    await erwarte(page.getByText('3 Sätze · 11 von 13 Samen (85 %)')).toBeVisible();
    await weniger.click();
    await weniger.click();
    await erwarte(st).toContainText('1 von 5');
    await erwarte(weniger).toBeDisabled();
    await erwarte(mehr).toBeEnabled();
    await mehr.click();
    await mehr.click();
    await erwarte(st).toContainText('3 von 5');
    await erwarte(page.getByText('3 Sätze · 11 von 13 Samen (85 %)')).toBeVisible();

    // zweiter Tipp: nicht gekeimt, Stepper weg
    await knopf(page, 'Würfel 2.3, Salat Eichblatt, teils, 3 von 5 Samen').click();
    await erwarte(knopf(page, 'Würfel 2.3, Salat Eichblatt, nicht gekeimt')).toBeVisible();
    await erwarte(st).toHaveCount(0);
    await erwarte(zaehler(page, 'nicht', 1)).toBeVisible();
    await erwarte(zaehler(page, 'teils', 0)).toBeVisible();
    await erwarte(zaehler(page, 'gekeimt', 5)).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 8 von 13 Samen (62 %)')).toBeVisible();

    // dritter Tipp: wieder gekeimt
    await knopf(page, 'Würfel 2.3, Salat Eichblatt, nicht gekeimt').click();
    await erwarte(knopf(page, 'Würfel 2.3, Salat Eichblatt, gekeimt')).toBeVisible();
    await erwarte(zaehler(page, 'gekeimt', 6)).toBeVisible();
    await erwarte(zaehler(page, 'nicht', 0)).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 13 von 13 Samen (100 %)')).toBeVisible();
    erwarte(laden).toBe(0);
  },
);

basis('VK-AK2 Würfel mit einem Samen wechselt gekeimt und nicht gekeimt ohne «teils»', async ({ page }) => {
  await oeffnen(page, keimRasterTeile());
  await knopf(page, 'Würfel 2.1, Rucola, gekeimt').click();
  await erwarte(knopf(page, 'Würfel 2.1, Rucola, nicht gekeimt')).toBeVisible();
  await erwarte(stepper(page, 'Würfel 2.1, Rucola')).toHaveCount(0);
  await erwarte(zaehler(page, 'teils', 0)).toBeVisible();
  await erwarte(zaehler(page, 'nicht', 1)).toBeVisible();
  await erwarte(page.getByText('3 Sätze · 12 von 13 Samen (92 %)')).toBeVisible();
  await knopf(page, 'Würfel 2.1, Rucola, nicht gekeimt').click();
  await erwarte(knopf(page, 'Würfel 2.1, Rucola, gekeimt')).toBeVisible();
  await erwarte(zaehler(page, 'gekeimt', 6)).toBeVisible();
  await erwarte(page.getByText('3 Sätze · 13 von 13 Samen (100 %)')).toBeVisible();
});

basis(
  'VK-AK3 gleiche Eingabe über Raster und über die Liste aus #336 schreibt dieselben Zeilen bis auf id und client_id',
  async ({ page, browser }) => {
    // Lauf A: Raster. Würfel 1.2 nicht gekeimt, Würfel 2.3 teils 3 von 5, Keimtemperatur eingehalten
    const a = await oeffnen(page, keimRasterTeile());
    await knopf(page, 'Würfel 1.2, Salat Lollo Rossa, gekeimt').click();
    await knopf(page, 'Würfel 1.2, Salat Lollo Rossa, teils, 1 von 2 Samen').click();
    await erwarte(knopf(page, 'Würfel 1.2, Salat Lollo Rossa, nicht gekeimt')).toBeVisible();
    await knopf(page, 'Würfel 2.3, Salat Eichblatt, gekeimt').click();
    await knopf(page, 'Würfel 2.3, Salat Eichblatt weniger').click();
    await erwarte(knopf(page, 'Würfel 2.3, Salat Eichblatt, teils, 3 von 5 Samen')).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 9 von 13 Samen (69 %)')).toBeVisible();
    await keimtemp(page, 'offen').click();
    await erwarte(keimtemp(page, 'eingehalten')).toBeVisible();
    await knopf(page, 'Keimung speichern').click();
    await erwarte(page.getByText(/Gespeichert: 3 Sätze · 9 von 13 Samen/)).toBeVisible();

    // Lauf B: neuer Kontext, alle Sätze ohne Würfelplatz → Liste aus #336 mit denselben Werten
    const seite = await neueSeite(browser);
    try {
      const b = await oeffnen(seite, keimRasterTeile({ alleOhneWuerfel: true }));
      await erwarte(raster(seite, 'R-A1')).toHaveCount(0);
      const lollo = region(seite, 'Salat Lollo Rossa');
      await lollo.getByRole('button', { name: 'Abweichung', exact: true }).click();
      const schwamm2 = lollo.getByRole('button', { name: 'Schwamm 2 weniger', exact: true });
      await schwamm2.click();
      await schwamm2.click();
      const eich = region(seite, 'Salat Eichblatt');
      await eich.getByRole('button', { name: 'Abweichung', exact: true }).click();
      const schwamm1 = eich.getByRole('button', { name: 'Schwamm 1 weniger', exact: true });
      await schwamm1.click();
      await schwamm1.click();
      await erwarte(seite.getByText('3 Sätze · 9 von 13 Samen (69 %)')).toBeVisible();
      await knopf(seite, 'Ja').click();
      await knopf(seite, 'Keimung speichern').click();
      await erwarte(seite.getByText(/Gespeichert: 3 Sätze · 9 von 13 Samen/)).toBeVisible();

      // je offenem Schwamm eine Zeile keimung, Werte wie eingegeben
      const ka = keimungen(a);
      erwarte(ka).toHaveLength(6);
      const erwartet: [string, number][] = [
        [pflanzungId(90, 1), 2],
        [pflanzungId(90, 2), 0],
        [pflanzungId(90, 3), 2],
        [pflanzungId(91, 1), 1],
        [pflanzungId(91, 2), 1],
        [pflanzungId(92, 1), 3],
      ];
      for (const [p, n] of erwartet) erwarte(gekeimtVon(ka, p), p).toBe(n);
      // dieselben Zeilen in beiden Läufen (Tabelle, Pflanzung, Typ, Daten, Station), bis auf id und client_id
      erwarte(normiert(b)).toEqual(normiert(a));
    } finally {
      await seite.context().close();
    }
  },
);

basis(
  'VK-AK3 Sätze ohne Würfelplatz bleiben unter dem Raster über die gruppierte Liste beantwortbar',
  async ({ page }) => {
    const geschrieben = await oeffnen(page, keimRasterTeile({ ohneWuerfel: [92] }));
    const box = raster(page, 'R-A1');
    await erwarte(box).toBeVisible();
    await erwarte(box.getByRole('button')).toHaveCount(5);
    await erwarte(mitName(page, 'Würfel 2.3, frei')).toHaveCount(1);

    // Eichblatt darunter als Liste aus #336
    const eich = region(page, 'Salat Eichblatt');
    await erwarte(eich).toBeVisible();
    await erwarte(eich.getByRole('button', { name: 'Alle gekeimt', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await erwarte(region(page, 'Salat Lollo Rossa')).toHaveCount(0);
    await erwarte(region(page, 'Rucola')).toHaveCount(0);
    // die Liste steht unter dem Raster
    const oben = (await box.boundingBox())?.y ?? 0;
    const unten = (await eich.boundingBox())?.y ?? 0;
    erwarte(unten).toBeGreaterThan(oben);

    // Abweichung 2 von 5 über die Liste, Würfel 1.1 über das Raster
    await eich.getByRole('button', { name: 'Abweichung', exact: true }).click();
    const weniger = eich.getByRole('button', { name: 'Schwamm 1 weniger', exact: true });
    await weniger.click();
    await weniger.click();
    await weniger.click();
    await erwarte(eich).toContainText('2 von 5');
    await knopf(page, 'Würfel 1.1, Salat Lollo Rossa, gekeimt').click();
    await erwarte(knopf(page, 'Würfel 1.1, Salat Lollo Rossa, teils, 1 von 2 Samen')).toBeVisible();
    await erwarte(page.getByText('3 Sätze · 9 von 13 Samen (69 %)')).toBeVisible();

    // gesperrt, bis die Keimtemperatur beantwortet ist
    const speichern = knopf(page, 'Keimung speichern');
    await erwarte(speichern).toBeDisabled();
    await keimtemp(page, 'offen').click();
    await erwarte(speichern).toBeEnabled();
    await speichern.click();
    await erwarte(page.getByText(/Gespeichert: 3 Sätze · 9 von 13 Samen/)).toBeVisible();

    // je Pflanzung genau eine Zeile keimung, Werte wie eingegeben, client_id alle verschieden
    const k = keimungen(geschrieben);
    erwarte(k).toHaveLength(6);
    erwarte(k.map((z) => String(z['pflanzung_id'])).sort()).toEqual(
      [
        pflanzungId(90, 1),
        pflanzungId(90, 2),
        pflanzungId(90, 3),
        pflanzungId(91, 1),
        pflanzungId(91, 2),
        pflanzungId(92, 1),
      ].sort(),
    );
    erwarte(gekeimtVon(k, pflanzungId(90, 1))).toBe(1);
    erwarte(gekeimtVon(k, pflanzungId(90, 2))).toBe(2);
    erwarte(gekeimtVon(k, pflanzungId(91, 1))).toBe(1);
    erwarte(gekeimtVon(k, pflanzungId(92, 1))).toBe(2);
    const ids = geschrieben.map(([, z]) => String(z['client_id']));
    erwarte(new Set(ids).size).toBe(ids.length);
  },
);
