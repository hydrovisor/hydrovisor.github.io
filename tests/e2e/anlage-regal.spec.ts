// Maske «Anlage» mit dem Baustein Regalbild (Issue #355, Plan 355): dieselbe Darstellung des Regals wie in «Anlagen»
// und Heute. REST nachgebildet (Plan 18 A7), Regal R aus tests/fixtures/regal.ts; 360 × 640 aus der Konfiguration.
import { expect, test, type Page } from '@playwright/test';
import { regalTeile, type Teile } from '../fixtures/regal.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');

async function oeffnen(page: Page, pfad: string): Promise<void> {
  const daten: Teile = structuredClone(regalTeile(JETZT));
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    () => undefined,
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { name: 'Anlage R', level: 1 })).toBeVisible({ timeout: 15_000 });
}

const regal = (page: Page) => page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true });
const fach = (page: Page, name: string) => regal(page).getByRole('list', { name, exact: true });
const feld = (page: Page, kennung: string) =>
  regal(page).getByRole('link', { name: new RegExp(`^${kennung.replace('.', '\\.')}, \\S`) });

test('VA-AK1 Maske Anlage zeichnet das Regal mit Regalbild: Ebenen absteigend, Plätze aufsteigend, Anzucht und Messstelle in eigenen Reihen, Felder mit Kennung, Symbol und Wort, mindestens 72 × 80', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage');
  await expect(regal(page)).toBeVisible();
  // das ältere Regal ist weg
  await expect(page.locator('.hv-regal, .hv-regal-orte, main button.hv-tile')).toHaveCount(0);

  const titel = await regal(page)
    .getByRole('list')
    .evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
  expect(titel).toEqual(['Ebene 4', 'Ebene 3', 'Ebene 2', 'Ebene 1', 'Anzucht', 'Messstelle']);
  const oben: number[] = [];
  for (const t of titel) oben.push((await fach(page, t as string).boundingBox())?.y ?? NaN);
  expect(
    [...oben].sort((a, b) => a - b),
    'Fächer stehen untereinander in dieser Reihenfolge',
  ).toEqual(oben);

  const kennungen = (name: string) => fach(page, name).locator('.hv-regalbild-kennung');
  await expect(kennungen('Ebene 4')).toHaveText(['4.1', '4.2', '4.3', '4.4', '4.5']);
  await expect(kennungen('Ebene 3')).toHaveText(['3.1', '3.2', '3.3']);
  await expect(kennungen('Ebene 2')).toHaveText(['2.1', '2.2', '2.3']);
  await expect(kennungen('Ebene 1')).toHaveText(['1.1', '1.2']);
  await expect(kennungen('Anzucht')).toHaveText(['A1', 'A2', 'A3', 'A4']);
  await expect(kennungen('Messstelle')).toHaveText(['W']);

  // 13 Gefässe, 4 Anzuchtboxen und W: je ein Feld mit Kennung, Symbol und Wort, mindestens 72 × 80
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(18);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const f of await felder.all()) {
    await expect(f.locator('.hv-regalbild-kennung')).toHaveText(/\S/);
    await expect(f.locator('svg[aria-hidden="true"]').first()).toBeVisible();
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
    const box = await f.boundingBox();
    expect(box?.width ?? 0, 'Breite').toBeGreaterThanOrEqual(72);
    expect(box?.height ?? 0, 'Höhe').toBeGreaterThanOrEqual(80);
  }
});

test('VA-AK2 Felder führen zum selben Ziel wie bisher, Zustand als Symbol und Wort, Namen mit Kennung und Zustand', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage');
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(18);

  // Zustand nie nur über Farbe: Merkmal, Symbol und Wort an jedem Feld; der Name beginnt mit der Kennung
  for (const f of await felder.all()) {
    const kennung = (await f.locator('.hv-regalbild-kennung').innerText()).trim();
    expect(await f.getAttribute('data-zustand')).toMatch(/^(leer|heute|ueberfaellig|ok)$/);
    await expect(f.locator('svg[aria-hidden="true"]')).toHaveCount(1);
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
    const name = (await f.getAttribute('aria-label')) ?? '';
    expect(name.startsWith(`${kennung}, `), `Name «${name}» beginnt mit der Kennung`).toBe(true);
    expect(name.length, `Name «${name}» nennt den Zustand`).toBeGreaterThan(kennung.length + 2);
  }
  // Prüfstatus als Wort (wie die Badges des älteren Regals)
  await expect(feld(page, '1.2')).toHaveAccessibleName('1.2, ruht');
  await expect(feld(page, '1.2').locator('.hv-regalbild-wort')).toHaveText('ruht');
  await expect(feld(page, 'W')).toHaveAccessibleName('W, Leitungswasser');

  // Ziele wie bisher: Gefäss und Anzuchtbox öffnen die Maske «Gefäss», W die Messmaske
  await feld(page, '2.3').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.3$/);
  await page.goto('/#/anlage');
  await feld(page, 'A1').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-A1$/);
  await page.goto('/#/anlage');
  await feld(page, 'W').click();
  await expect(page).toHaveURL(/#\/messen\/R-W$/);
});

test('VA-AK3 Eigene Aufgaben, Pflege-Intervalle und «Gefäss erfassen» bleiben erreichbar; kein waagrechter Überlauf bei 360 × 640', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage?a=R');
  await expect(regal(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Eigene Aufgaben/, level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Pflege-Intervalle/, level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Etiketten drucken', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Anlage anlegen', exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
    'kein waagrechter Überlauf',
  ).toBeLessThanOrEqual(360);
  const rahmen = await regal(page).boundingBox();
  expect(
    (rahmen?.x ?? -1) >= 0 && (rahmen?.x ?? 0) + (rahmen?.width ?? 999) <= 360,
    'Regal im Viewport',
  ).toBe(true);
  await page.getByRole('link', { name: 'Gefäss erfassen', exact: true }).click();
  await expect(page).toHaveURL(/#\/gefaess-neu\?a=R$/);
});
