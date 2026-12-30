// Issue #335 (Plan 335): volles Feld nach dem Antippen überschreiben (UM-AK1), «weiter» ohne Sprung nach dem
// automatischen Feldwechsel (UM-AK2), Grund an der Marke «unsicher» nach dem Speichern (UM-AK4). REST nachgebildet
// (tests/e2e/rest.ts), Regal R aus tests/fixtures/messen.ts, feste Uhr 12.1.2027 18:00 Zürich; 360 × 640 aus der
// Konfiguration, dazu 360 × 780 (Honor-Viewport).
import { expect, test, type Page } from '@playwright/test';
import { JETZT, messTeile, mitKalibrierung } from '../fixtures/messen.ts';
import type { Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

async function mitDaten(page: Page, start: Teile, code: string): Promise<void> {
  const daten = structuredClone(start);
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
  await page.goto(`/#/messen/${code}`);
  await expect(kachel(page, 'EC')).toBeVisible({ timeout: 15_000 });
}

const kachel = (page: Page, bezeichnung: 'pH' | 'EC' | '°C') =>
  page.getByRole('button', { name: new RegExp(`^${bezeichnung}( |$)`) });
const wert = (page: Page, bezeichnung: 'pH' | 'EC' | '°C') =>
  kachel(page, bezeichnung).locator('.hv-tile-value');
const taste = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const ziffernblock = (page: Page) => page.getByRole('group', { name: 'Ziffernblock' });
const zone = (page: Page) => page.locator('.hv-ergebniszone');

/** tippt über den Ziffernblock; zwischen zwei Tipps mehr als die 80 ms des Prellfilters */
async function ziffern(page: Page, folge: string): Promise<void> {
  for (const zeichen of folge) {
    await taste(page, zeichen === '.' ? 'Punkt' : `Ziffer ${zeichen}`).click();
    await page.waitForTimeout(120);
  }
}

async function ohneScrollen(page: Page): Promise<void> {
  const { hoehe, fenster } = await page.evaluate(() => ({
    hoehe: document.scrollingElement?.scrollHeight ?? document.body.scrollHeight,
    fenster: window.innerHeight,
  }));
  expect(hoehe, 'Seitenhöhe').toBeLessThanOrEqual(fenster);
}

/** letzte echte Kalibrierung am 1.12.2026: am 12.1.2027 überfällig */
function ueberfaellig(): Teile {
  const t = mitKalibrierung(messTeile());
  for (const k of t['kalibrierung'] ?? []) k['gilt_ab'] = '2026-12-01T08:00:00.000Z';
  return t;
}

test('UM-AK1 °C mit «1.4» antippen und «1 9 . 5» tippen: das Feld zeigt 19.5 ohne «leeren»; Rücktaste auf einem gefüllten Feld löscht nur die letzte Stelle', async ({
  page,
}) => {
  await mitDaten(page, mitKalibrierung(messTeile()), 'R-2.3');
  await ziffern(page, '590');
  await ziffern(page, '120');
  await ziffern(page, '1.4');
  await expect(wert(page, '°C')).toHaveText('1.4');
  await expect(zone(page)).toBeVisible();

  await kachel(page, '°C').click();
  await expect(ziffernblock(page)).toBeVisible();
  // der Wert ist als «wird ersetzt» gekennzeichnet, nicht nur über die Farbe
  await expect(kachel(page, '°C')).toHaveClass(/hv-tile-ersetzen/);
  await expect(kachel(page, '°C')).toHaveAccessibleName(/wird ersetzt/);
  await ziffern(page, '1');
  await expect(wert(page, '°C')).toHaveText('1');
  await expect(kachel(page, '°C')).not.toHaveClass(/hv-tile-ersetzen/);
  await ziffern(page, '9.5');
  await expect(wert(page, '°C')).toHaveText('19.5');
  await expect(wert(page, 'pH')).toHaveText('5.90');
  await expect(wert(page, 'EC')).toHaveText('1.20');
  // das letzte Feld ist wieder vollständig: Ergebniszone
  await expect(zone(page)).toBeVisible();
  await ohneScrollen(page);

  // Rücktaste auf dem gefüllten, angetippten Feld löscht nur die letzte Stelle
  await kachel(page, 'EC').click();
  await taste(page, 'Rücktaste').click();
  await expect(wert(page, 'EC')).toHaveText('1.2');
  await page.waitForTimeout(120);
  await ziffern(page, '5');
  await expect(wert(page, 'EC')).toHaveText('1.25');
  // +0.1 ändert den bestehenden Wert
  await kachel(page, 'pH').click();
  await taste(page, 'plus 0.1').click();
  await expect(wert(page, 'pH')).toHaveText('6.00');
  await ohneScrollen(page);
});

test('UM-AK2 pH «5 9 0» und sofort «weiter»: EC ist das aktive Feld, °C bleibt unberührt; nach 600 ms wirkt «weiter» wieder', async ({
  page,
}) => {
  await mitDaten(page, mitKalibrierung(messTeile()), 'R-2.3');
  for (const hoehe of [640, 780]) {
    await page.setViewportSize({ width: 360, height: hoehe });
    await page.reload();
    await expect(kachel(page, 'EC')).toBeVisible({ timeout: 15_000 });
    await ziffern(page, '590');
    await taste(page, 'weiter').click();
    await expect(kachel(page, 'EC')).toHaveAttribute('aria-pressed', 'true');
    await expect(kachel(page, '°C')).toHaveAttribute('aria-pressed', 'false');
    await expect(wert(page, 'EC')).toHaveText('–');
    await expect(wert(page, '°C')).toHaveText('–');
    await ohneScrollen(page);
    // bewusstes Überspringen bleibt möglich
    await page.waitForTimeout(700);
    await taste(page, 'weiter').click();
    await expect(kachel(page, '°C')).toHaveAttribute('aria-pressed', 'true');
    await expect(wert(page, 'EC')).toHaveText('–');
  }
});

test('UM-AK4 überfällige Kalibrierung: die Marke nach dem Speichern nennt den Grund «Kalibrierung überfällig», ohne Scrollen', async ({
  page,
}) => {
  await mitDaten(page, ueberfaellig(), 'R-2.3');
  await expect(page.getByText('Kalibrierung überfällig: Werte unsicher')).toBeVisible();
  await ziffern(page, '610');
  await ziffern(page, '120');
  await ziffern(page, '210');
  await taste(page, 'Speichern').click();
  await expect(page.getByText(/^Gespeichert \d{2}:\d{2}/)).toBeVisible();
  const marke = page.locator('.hv-badge-uncertain');
  await expect(marke).toHaveCount(1);
  await expect(marke).toHaveText('unsicher: Kalibrierung überfällig');
  await expect(marke.locator('svg')).toHaveCount(1);
  await ohneScrollen(page);
});

test('UM-AK4 ohne Kalibrierung nennt die Marke «noch nie kalibriert»', async ({ page }) => {
  await mitDaten(page, messTeile(), 'R-2.3');
  await ziffern(page, '610');
  await ziffern(page, '120');
  await ziffern(page, '210');
  await taste(page, 'Speichern').click();
  await expect(page.getByText(/^Gespeichert \d{2}:\d{2}/)).toBeVisible();
  await expect(page.locator('.hv-badge-uncertain')).toHaveText('unsicher: noch nie kalibriert');
});
