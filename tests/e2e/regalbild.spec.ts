// Regalbild (Issue #345, Plan 345): `#/anlagen` und das Ende von Heute zeichnen die Anlage als Regal. REST nachgebildet
// (tests/e2e/rest.ts) mit fester Uhr, 360 × 640 aus der Konfiguration. Datenstand rundgangTeile() (Regal R am
// 12.1.2027: 13 Gefässe, davon fünf auf Ebene 4, Boxen A1 bis A4, W) mit den fälligen Aufgaben
// 1.1 und 2.1 «Messen und nachfüllen» heute, 2.2 und 2.3 «Reinigen» überfällig, 3.1 «Messen» überfällig, 3.3 «Gefäss
// prüfen» überfällig; 3.2 belegt ohne Aufgabe, 1.2 ruht, Ebene 4 leer. Die Höhe von Heute misst der letzte Test gegen
// die lokale Datenbank mit den Demo-Daten (wie UH-AK3, 360 × 780, ohne injizierte Uhr).
//
// Erwartete Oberfläche (Vertrag des Leads, Plan 345, design-system/components/Regalbild.md):
// - `.hv-regalbild` (role group, Name «Regalbild <Name der Anlage>»), darin je Fach eine Liste `ul.hv-regalbild-fach`
//   mit dem Namen «Ebene 4» … «Ebene 1», «Anzucht», «Messstelle».
// - Feld `a.hv-regalbild-feld` mit `data-zustand` (leer, heute, ueberfaellig, ok), darin `.hv-regalbild-kennung`,
//   ein Symbol (`svg`, aria-hidden) und `.hv-regalbild-wort`; zugänglicher Name «1.1, messen, heute, 1 weitere».
// - Anlagen: unter dem Regalbild die Aufklappzeile «Belegung als Liste anzeigen», eingeklappt.
// - Heute: hinter «Alle Orte · n anzeigen», solange Aufgaben fällig sind; kein `.hv-orte-heute` mehr.
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { sichtenNachrechnen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { alleOrteZeigen } from './heute-orte.ts';
import { test as mitKonto } from './konto.ts';
import { restNachbilden } from './rest.ts';

async function oeffnen(page: Page, pfad: string, titel: string): Promise<void> {
  const daten: Teile = sichtenNachrechnen(structuredClone(rundgangTeile()));
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) zeileAufnehmen(daten, tabelle, z, JETZT);
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { name: titel, level: 1 })).toBeVisible({ timeout: 15_000 });
}

const regal = (page: Page) => page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true });
const feld = (page: Page, name: string) => regal(page).getByRole('link', { name, exact: true });
const fach = (page: Page, name: string) => regal(page).getByRole('list', { name, exact: true });

async function rechteck(l: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await l.boundingBox();
  if (!b) throw new Error('Element ohne Rechteck');
  return b;
}

const NAMEN = [
  '4.1, leer',
  '4.2, leer',
  '4.3, leer',
  '4.4, leer',
  '4.5, leer',
  '3.1, messen, überfällig, 1 weitere',
  '3.2, ok',
  '3.3, prüfen, überfällig',
  '2.1, messen, heute, 1 weitere',
  '2.2, reinigen, überfällig',
  '2.3, reinigen, überfällig',
  '1.1, messen, heute, 1 weitere',
  '1.2, ruht',
  'A1, leer',
  'A2, leer',
  'A3, leer',
  'A4, leer',
  'W, Leitungswasser',
];

test('VR-AK1 #/anlagen zeigt die Anlage als Regalbild: Ebene 4 über Ebene 1, Anzucht in eigener Reihe, jedes Feld mit Kennung, Symbol, Wort und Namen', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlagen', 'Anlagen');
  await expect(page.getByRole('heading', { name: 'R · Indoor-Regal', level: 3 })).toBeVisible();
  await expect(regal(page)).toBeVisible();
  // die Angabe der Töpfe bleibt als Zeile
  await expect(page.getByText(/^Töpfe: /)).toBeVisible();

  // Fächer von oben nach unten
  await expect(regal(page).getByRole('list')).toHaveCount(6);
  const titel = await regal(page)
    .getByRole('list')
    .evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
  expect(titel).toEqual(['Ebene 4', 'Ebene 3', 'Ebene 2', 'Ebene 1', 'Anzucht', 'Messstelle']);
  const oben: number[] = [];
  for (const t of titel) oben.push((await rechteck(fach(page, t as string))).y);
  expect(
    [...oben].sort((a, b) => a - b),
    'Fächer stehen untereinander in dieser Reihenfolge',
  ).toEqual(oben);
  await expect(fach(page, 'Anzucht').getByRole('link')).toHaveCount(4);
  await expect(fach(page, 'Ebene 2').locator('.hv-regalbild-kennung')).toHaveText(['2.1', '2.2', '2.3']);

  // jedes Feld: zugänglicher Name, Kennung ohne Kürzel, Symbol, Wort
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(NAMEN.length);
  for (const name of NAMEN) await expect(feld(page, name), name).toBeVisible();
  for (const f of await felder.all()) {
    await expect(f.locator('.hv-regalbild-kennung')).not.toHaveText(/^R-/);
    await expect(f.locator('.hv-regalbild-kennung')).toHaveText(/\S/);
    await expect(f.locator('svg[aria-hidden="true"]').first()).toBeVisible();
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
  }

  // Zustand als Wort und als Merkmal, nie nur als Farbe
  await expect(feld(page, '1.1, messen, heute, 1 weitere')).toHaveAttribute('data-zustand', 'heute');
  await expect(feld(page, '1.1, messen, heute, 1 weitere').locator('.hv-regalbild-wort')).toHaveText(
    'messen +1',
  );
  await expect(feld(page, '2.2, reinigen, überfällig')).toHaveAttribute('data-zustand', 'ueberfaellig');
  await expect(feld(page, '2.2, reinigen, überfällig').locator('.hv-regalbild-wort')).toHaveText(
    'überfällig',
  );
  await expect(feld(page, '3.2, ok')).toHaveAttribute('data-zustand', 'ok');
  await expect(feld(page, '3.2, ok').locator('.hv-regalbild-wort')).toHaveText('ok');
  await expect(feld(page, '4.1, leer')).toHaveAttribute('data-zustand', 'leer');
  await expect(feld(page, '1.2, ruht').locator('.hv-regalbild-wort')).toHaveText('ruht');
  await expect(feld(page, 'W, Leitungswasser').locator('.hv-regalbild-wort')).toHaveText('Wasser');

  // die Liste steht eingeklappt darunter
  await expect(
    page.getByRole('button', { name: 'Belegung als Liste anzeigen', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('a.hv-belegung')).toHaveCount(0);
});

test('VR-AK2 kein Feld kleiner als 72 × 80, Ebene 4 mit fünf Gefässen bricht in 3 + 2 um, kein waagrechtes Scrollen (360 × 640)', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlagen', 'Anlagen');
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(NAMEN.length);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const f of await felder.all()) {
    const b = await rechteck(f);
    const name = (await f.getAttribute('aria-label')) ?? '';
    expect(b.width, `${name}: Breite`).toBeGreaterThanOrEqual(72);
    expect(b.height, `${name}: Höhe`).toBeGreaterThanOrEqual(80);
    expect(b.x, `${name}: links im Bild`).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width, `${name}: rechts im Bild`).toBeLessThanOrEqual(360);
    // nichts ragt aus dem Feld
    const ragt = await f.evaluate((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight);
    expect(ragt, `${name}: Inhalt im Feld`).toBe(false);
  }

  // Ebene 4: 4.1 bis 4.3 in der ersten Reihe, 4.4 und 4.5 darunter, alle im selben Fach über Ebene 3
  const y = async (kennung: string) => (await rechteck(feld(page, `${kennung}, leer`))).y;
  const erste = [await y('4.1'), await y('4.2'), await y('4.3')];
  const zweite = [await y('4.4'), await y('4.5')];
  expect(new Set(erste).size, 'erste Reihe auf einer Höhe').toBe(1);
  expect(new Set(zweite).size, 'zweite Reihe auf einer Höhe').toBe(1);
  expect(zweite[0] as number).toBeGreaterThanOrEqual((erste[0] as number) + 80);
  const ebene3 = (await rechteck(fach(page, 'Ebene 3'))).y;
  expect(ebene3).toBeGreaterThanOrEqual((zweite[0] as number) + 80);
  await expect(fach(page, 'Ebene 4').getByRole('link')).toHaveCount(5);
  // eine Ebene mit drei Gefässen bricht nicht um
  const drei = await Promise.all(
    ['3.1, messen, überfällig, 1 weitere', '3.2, ok', '3.3, prüfen, überfällig'].map(
      async (n) => (await rechteck(feld(page, n))).y,
    ),
  );
  expect(new Set(drei).size).toBe(1);

  const breite = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(breite[0]).toBeLessThanOrEqual(breite[1] as number);
  expect(breite[1]).toBe(360);
});

test('VR-AK3 Antippen eines Felds öffnet das Gefäss, die Box oder bei W die Messmaske', async ({ page }) => {
  await oeffnen(page, '/#/anlagen', 'Anlagen');
  await feld(page, '2.3, reinigen, überfällig').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.3$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('2.3');

  await page.goBack();
  await feld(page, 'A3, leer').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-A3$/);

  await page.goBack();
  await feld(page, 'W, Leitungswasser').click();
  await expect(page).toHaveURL(/#\/messen\/R-W$/);
});

test('VR-AK3 Heute zeigt statt des Orte-Rasters das Regalbild; ein Feld öffnet das Gefäss', async ({
  page,
}) => {
  await oeffnen(page, '/#/heute', 'Heute');
  await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible();
  // mit fälligen Aufgaben eingeklappt (Plan 334 Stufe 2c); n zählt alle Felder
  const zeile = page.getByRole('button', { name: 'Alle Orte · 18 anzeigen', exact: true });
  await expect(zeile).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main .hv-regalbild')).toHaveCount(0);
  await alleOrteZeigen(page);

  await expect(regal(page)).toBeVisible();
  await expect(page.locator('main .hv-orte-heute')).toHaveCount(0);
  await expect(regal(page).locator('a.hv-regalbild-feld')).toHaveCount(NAMEN.length);
  for (const name of NAMEN) await expect(feld(page, name), name).toBeVisible();
  for (const f of await regal(page).locator('a.hv-regalbild-feld').all()) {
    const b = await rechteck(f);
    expect(b.width).toBeGreaterThanOrEqual(72);
    expect(b.height).toBeGreaterThanOrEqual(80);
  }
  const breite = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(breite[0]).toBeLessThanOrEqual(breite[1] as number);

  await feld(page, '3.1, messen, überfällig, 1 weitere').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-3\.1$/);
});

mitKonto(
  'VR-AK3 Heute mit den Demo-Daten bei 360 × 780 höchstens 6 600 px hoch; aufgeklappt steht das Regalbild der Anlage X',
  async ({ page, konto }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await konto.anmelden(page);
    await page.goto('/#/heute');
    await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible({ timeout: 20_000 });
    // seit Entscheid 0053 (Plan 376) ohne Kopf «Messgerät»
    await expect(page.getByRole('region', { name: 'Messgerät' })).toHaveCount(0);
    const zeile = page.getByRole('button', { name: /^Alle Orte · \d+ anzeigen$/ });
    await expect(zeile).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const hoehe = await page.evaluate(() => document.documentElement.scrollHeight);
    await testInfo.attach('heute-hoehe.txt', { body: String(hoehe), contentType: 'text/plain' });
    expect(hoehe, 'Höhe von Heute').toBeLessThanOrEqual(6600);

    await zeile.click();
    // Demo-Anlage X: Ebenen 1 bis 4 und die Anzuchtboxen A1 bis A4
    const x = page.getByRole('group', { name: /^Regalbild / }).first();
    await expect(x).toBeVisible();
    await expect(page.locator('main .hv-orte-heute')).toHaveCount(0);
    expect(await page.locator('main a.hv-regalbild-feld').count()).toBeGreaterThanOrEqual(17);
    for (const f of await page.locator('main a.hv-regalbild-feld').all()) {
      const b = await rechteck(f);
      expect(b.width).toBeGreaterThanOrEqual(72);
      expect(b.height).toBeGreaterThanOrEqual(80);
    }
    const breite = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(breite[0]).toBeLessThanOrEqual(breite[1] as number);
  },
);
