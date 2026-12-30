// Issue #367 (Entscheid 0050): «Nach neuer Version suchen» in Info. Neue Version wie in TO7 über dist/sw.js; der Server
// nennt über dist/version.json einen anderen Commit.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';

const SW = resolve(import.meta.dirname, '../../dist/sw.js');
const VERSION = resolve(import.meta.dirname, '../../dist/version.json');
const SW_ORIGINAL = readFileSync(SW, 'utf8');
const VERSION_ORIGINAL = readFileSync(VERSION, 'utf8');

const suchen = (page: Page) => page.getByRole('button', { name: 'Nach neuer Version suchen', exact: true });
const neuLaden = (page: Page) => page.getByRole('button', { name: 'Neu laden', exact: true });

test.afterEach(() => {
  writeFileSync(SW, SW_ORIGINAL);
  writeFileSync(VERSION, VERSION_ORIGINAL);
});

async function infoInstalliert(page: Page): Promise<void> {
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await page.goto('/#/info');
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(suchen(page)).toBeEnabled();
}

const fassung = (gebaut: number) =>
  JSON.stringify({ version: '0.1.0+abcdef1', commit: `abcdef1${'0'.repeat(33)}`, gebaut });
const wartenderDienst = (page: Page) =>
  page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting));

const ausliefern = () => writeFileSync(SW, `${SW_ORIGINAL}\n// neue Version ${Date.now()}\n`);

test('VS-AK2 Suche findet die ausgelieferte Version, «Neu laden» in Info übernimmt sie', async ({ page }) => {
  await infoInstalliert(page);
  ausliefern();
  await expect(neuLaden(page)).toHaveCount(0);
  await suchen(page).click();
  await expect(page.getByText('Neue Version gefunden', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(neuLaden(page)).toHaveCount(1);
  expect(await wartenderDienst(page)).toBe(true);
  await Promise.all([page.waitForEvent('load'), neuLaden(page).click()]);
  // die gefundene Version läuft: keine wartet mehr, und eine neue Suche findet nichts
  await expect.poll(() => wartenderDienst(page)).toBe(false);
  await expect(page.locator('[data-neue-version="keine"]')).toBeAttached({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Info', level: 1 })).toBeVisible();
  await suchen(page).click();
  await expect(page.getByText('Du hast die neueste Version', { exact: true })).toBeVisible();
  await expect(neuLaden(page)).toHaveCount(0);
});

test('VS-AK2 «Neu laden» lädt auch, wenn die gefundene Version nicht mehr wartet (zweites Fenster)', async ({
  page,
}) => {
  await infoInstalliert(page);
  ausliefern();
  await suchen(page).click();
  await expect(neuLaden(page)).toBeVisible({ timeout: 15_000 });
  // für die Seite wartet keine Version mehr, wie nach der Übernahme in einem zweiten Fenster
  await page.evaluate(() =>
    Object.defineProperty(ServiceWorkerRegistration.prototype, 'waiting', { get: () => null }),
  );
  await Promise.all([page.waitForEvent('load', { timeout: 5_000 }), neuLaden(page).click()]);
  await expect(page.getByRole('heading', { name: 'Info', level: 1 })).toBeVisible();
});

test('VS-AK2 bei offenem Ablauf findet die Suche die Version, aber ohne «Neu laden»', async ({ page }) => {
  await infoInstalliert(page);
  await page.evaluate(
    () =>
      new Promise<void>((erfuellen, ablehnen) => {
        const anfrage = indexedDB.open('hydrovisor');
        anfrage.onerror = () => ablehnen(anfrage.error);
        anfrage.onsuccess = () => {
          const tx = anfrage.result.transaction('ablaeufe', 'readwrite');
          tx.objectStore('ablaeufe').put({ id: 'nachmessen:e2e', art: 'nachmessen' });
          tx.oncomplete = () => {
            anfrage.result.close();
            erfuellen();
          };
          tx.onerror = () => ablehnen(tx.error);
        };
      }),
  );
  await page.reload();
  ausliefern();
  await suchen(page).click();
  await expect(page.getByText('Neue Version gefunden', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Nach dem Ablauf laden', { exact: true })).toBeVisible();
  await expect(neuLaden(page)).toHaveCount(0);
});

test('VS-AK3 ohne neue Version, mit einer noch nicht verteilten und ohne Netz sagt die Maske, was gilt', async ({
  page,
  context,
}) => {
  await infoInstalliert(page);
  await suchen(page).click();
  await expect(page.getByText('Du hast die neueste Version', { exact: true })).toBeVisible();
  await expect(page.getByText(/bis zu 10 Minuten/)).toBeVisible();

  writeFileSync(VERSION, fassung(Date.now() + 60_000));
  await suchen(page).click();
  await expect(page.getByText('Version abcdef1 ist unterwegs', { exact: true })).toBeVisible();
  await expect(page.getByText(/Suche in 10 Minuten nochmals/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);

  // ältere Fassung aus dem Zwischenspeicher: kein Fehlalarm
  writeFileSync(VERSION, fassung(1));
  await suchen(page).click();
  await expect(page.getByText('Du hast die neueste Version', { exact: true })).toBeVisible();

  await context.setOffline(true);
  await suchen(page).click();
  await expect(page.getByText('Kein Netz, Suche nicht möglich', { exact: true })).toBeVisible();
  await context.setOffline(false);
});
