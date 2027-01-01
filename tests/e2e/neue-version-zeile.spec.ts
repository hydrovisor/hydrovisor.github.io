// Issue #365 (Entscheid 0049): Zeile «Neue Version bereit» in allen Masken. Die neue Version entsteht wie in TO7, indem der
// Test dist/sw.js ändert und das Update des Service Workers anstösst. REST nachgebildet, Regal R aus tests/fixtures.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { JETZT, messTeile, mitKalibrierung } from '../fixtures/messen.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen } from './sortenwahl-hilfe.ts';

const SW = resolve(import.meta.dirname, '../../dist/sw.js');
const ORIGINAL = readFileSync(SW, 'utf8');
// kein Rundgang: Heute räumt Rundgänge ohne Datum von heute auf (Plan 30 A6)
const ABLAUF = { id: 'nachmessen:e2e', art: 'nachmessen', letzteAktionAm: JETZT.toISOString() };

const zeile = (page: Page) => page.locator('.hv-neue-version');
const knopf = (page: Page) => zeile(page).getByRole('button', { name: 'Neu laden', exact: true });
const wartet = (page: Page) => page.locator('[data-neue-version="wartet"]');

test.afterEach(() => writeFileSync(SW, ORIGINAL));

async function installiert(page: Page, hash: string): Promise<void> {
  const daten = mitKalibrierung(messTeile());
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(page, () => daten);
  await page.clock.setFixedTime(JETZT);
  await page.goto(`/#${hash}`);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

async function ausliefern(page: Page): Promise<void> {
  writeFileSync(SW, `${ORIGINAL}\n// neue Version ${Date.now()}\n`);
  await page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())?.update()));
  await expect(wartet(page)).toBeAttached({ timeout: 15_000 });
}

/** Stand in «ablaeufe»: setzt ABLAUF und liefert die Anzahl Einträge */
function ablauf(page: Page, setzen: boolean): Promise<number> {
  return page.evaluate(
    ([e, neu]) =>
      new Promise<number>((erfuellen, ablehnen) => {
        const anfrage = indexedDB.open('hydrovisor');
        anfrage.onerror = () => ablehnen(anfrage.error);
        anfrage.onsuccess = () => {
          const tx = anfrage.result.transaction('ablaeufe', 'readwrite');
          const speicher = tx.objectStore('ablaeufe');
          if (neu) speicher.put(e);
          const zahl = speicher.count();
          tx.oncomplete = () => {
            anfrage.result.close();
            erfuellen(zahl.result);
          };
          tx.onerror = () => ablehnen(tx.error);
        };
      }),
    [ABLAUF, setzen] as const,
  );
}

const waagrecht = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('NV-AK2 Säen Schritt 1: Zeile erst mit der neuen Version, «Neu laden» übernimmt sie, danach ist die Zeile weg', async ({
  page,
}) => {
  await installiert(page, '/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(zeile(page)).toHaveCount(0);

  await ausliefern(page);
  await expect(zeile(page).getByText('Neue Version bereit', { exact: true })).toBeVisible();
  await expect(knopf(page)).toBeInViewport();
  expect(await waagrecht(page)).toBeLessThanOrEqual(0);

  await Promise.all([page.waitForEvent('load'), knopf(page).click()]);
  await expect(page.locator('[data-neue-version="keine"]')).toBeAttached({ timeout: 15_000 });
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await expect(zeile(page)).toHaveCount(0);
});

test('NV-AK2 Säen mit gewählter Sorte: auch nach «Zurück» aus Schritt 2 kein Knopf, die Wahl bleibt', async ({
  page,
}) => {
  await installiert(page, '/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await ausliefern(page);
  await expect(knopf(page)).toBeVisible();
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(knopf(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await expect(zeile(page).getByText('In Heute laden', { exact: true })).toBeVisible();
  await expect(knopf(page)).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Salat Lollo Rossa');
});

test('NV-AK3 offener Ablauf: Zeile ohne Knopf in Säen und Heute, der Ablauf bleibt erhalten', async ({
  page,
}) => {
  await installiert(page, '/mehr');
  await ablauf(page, true);
  await ausliefern(page);
  for (const hash of ['/saeen', '/heute']) {
    await page.goto(`/#${hash}`);
    await expect(zeile(page).getByText('Nach dem Ablauf laden', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Neu laden', exact: true })).toHaveCount(0);
    expect((await zeile(page).boundingBox())?.height ?? 999, hash).toBeLessThanOrEqual(72);
  }
  expect(await ablauf(page, false)).toBe(1);
});

test('NV-AK4 Messmaske ohne Zeile und ohne Scrollen; übrige Masken mit Zeile ohne Überstand; Heute mit einem Hinweis', async ({
  page,
}) => {
  await installiert(page, '/messen/R-2.3');
  await expect(page.getByRole('group', { name: 'Ziffernblock' })).toBeVisible({ timeout: 15_000 });
  await ausliefern(page);
  await expect(zeile(page)).toBeHidden();
  expect(
    await page.evaluate(() => (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight),
  ).toBeLessThanOrEqual(0);

  // Hauptseiten und Info (Entscheid 0050) mit Knopf, Unterseiten mit dem Weg über Heute
  for (const [hash, mitKnopf] of [
    ['/anlagen', true],
    ['/ernte', true],
    ['/saatgut', true],
    ['/mehr', true],
    ['/info', true],
    ['/gefaess/R-2.3', false],
    ['/einstellungen', false],
  ] as const) {
    await page.goto(`/#${hash}`);
    await expect(zeile(page).getByText('Neue Version bereit', { exact: true }), hash).toBeVisible();
    await expect(knopf(page), hash).toHaveCount(mitKnopf ? 1 : 0);
    await expect(zeile(page).getByText('In Heute laden', { exact: true }), hash).toHaveCount(
      mitKnopf ? 0 : 1,
    );
    expect(await waagrecht(page), hash).toBeLessThanOrEqual(0);
    expect((await zeile(page).boundingBox())?.height ?? 999, hash).toBeLessThanOrEqual(72);
  }

  await page.goto('/#/heute');
  await expect(page.getByText('Neue Version, neu laden', { exact: true })).toBeVisible();
  await expect(zeile(page)).toHaveCount(0);
});
