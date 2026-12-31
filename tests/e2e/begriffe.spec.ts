// Begriffe klären (Issue #337, Plan 337; UB-AK1 bis UB-AK3): Blockleiste ohne «Zeile 0» und «im Block», Ansatz ohne
// Pflanzen ohne «niemand», Zielbereich im Gefäss genau einmal. Seit Entscheid 0053 (Plan 376) beginnt der Wechsel mit
// Zeile 1 «Absaugen» statt «Kalibrierung prüfen».
// UB-AK1: REST nachgebildet (tests/e2e/rest.ts), feste Uhr 12.1.2027 18:50, Regal R aus tests/fixtures/wechselblock.ts
// («Lösung wechseln» fällig in 1.1 und 2.1, 2.3 läuft). UB-AK2 und UB-AK3: lokale Datenbank mit den Demo-Daten und dem
// Testkonto (konto.ts; vorher npm run seed -- --ziel lokal und npm run demo -- --laden), ohne injizierte Uhr.
import { expect as erwarte, test as nachgebildet, type Page } from '@playwright/test';
import { wechselblockTeile, um } from '../fixtures/wechselblock.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { expect, test } from './konto.ts';
import { restNachbilden } from './rest.ts';

const sichtbarerText = async (page: Page) => (await page.locator('main').innerText()).replace(/\s+/g, ' ');

nachgebildet(
  'UB-AK1 Heute und Ansatz nennen den Schritt ohne «Zeile 0» und ohne «im Block», die Kacheln nennen die Tätigkeit',
  async ({ page }) => {
    const daten = wechselblockTeile();
    await sitzungSpeichern(page);
    await authNachbilden(page);
    await restNachbilden(
      page,
      () => daten,
      () => undefined,
      () => undefined,
      () => undefined,
    );
    await page.clock.setFixedTime(um('18:50'));
    await page.goto('/#/heute');

    const block = page.locator('section[aria-label="Wechselblock"]');
    await erwarte(block).toBeVisible({ timeout: 15_000 });
    await erwarte(block).toContainText('Lösung wechseln 1.1: Absaugen');
    await erwarte(block).not.toContainText(/kalibr/i);
    // die Kachel beginnt mit dem Verb und nennt das Gefäss; «Beginnen» allein gibt es nicht mehr
    for (const name of [/^Wechseln 1\.1/, /^Wechseln 2\.1/]) {
      const kachel = block.getByRole('link', { name });
      await erwarte(kachel).toHaveCount(1);
      await erwarte(kachel).toContainText('noch nicht begonnen');
    }
    await erwarte(block.getByRole('link', { name: /^Beginnen/ })).toHaveCount(0);
    const heute = await sichtbarerText(page);
    erwarte(heute).not.toContain('Zeile 0');
    erwarte(heute).not.toContain('im Block');
    erwarte(heute).not.toContain('Nächster Schritt');

    // Ansatz 1.1: nach dem ersten Haken liegt der nächste Schritt in 2.1, die Leiste führt dorthin
    await block.getByRole('link', { name: 'Weiter', exact: true }).click();
    await erwarte(page).toHaveURL(/#\/ansatz\/R-1\.1$/);
    await page.getByRole('button', { name: 'Zeile 1 abhaken', exact: true }).click();
    const leiste = page.locator('main').getByRole('link', { name: 'Weiter mit 2.1: Absaugen' });
    await erwarte(leiste).toBeVisible();
    const ansatz = await sichtbarerText(page);
    erwarte(ansatz).not.toContain('Zeile 0');
    erwarte(ansatz).not.toContain('im Block');
    await leiste.click();
    await erwarte(page).toHaveURL(/#\/ansatz\/R-2\.1$/);
  },
);

test('UB-AK2 Ansatz eines Gefässes ohne Pflanzen sagt «ohne Pflanzen», nicht «niemand»', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  await page.goto('/#/ansatz/Z-2.1');
  const maske = page.locator('main[data-density="regal"]');
  await expect(maske.locator('ol.hv-checklist li.hv-check-row').first()).toBeVisible({ timeout: 15_000 });
  await expect(maske.locator('header.hv-messen-kopf')).toContainText(
    'ohne Pflanzen: Ziel-EC und Stadium von Hand',
  );
  await expect(
    maske
      .locator('ol.hv-checklist')
      .getByText('Ohne Pflanzen: Ziel-EC und Stadium von Hand', { exact: true }),
  ).toHaveCount(1);
  const text = await sichtbarerText(page);
  expect(text).not.toContain('niemand');
  expect(text).not.toContain('Gerechnet für');
});

test('UB-AK3 Gefäss X-2.3 zeigt den Zielbereich aus den Pflanzen genau einmal im Kopf', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  await page.goto('/#/gefaess/X-2.3');
  const zustand = page.locator('section[aria-label="Zustand"]');
  await expect(zustand).toBeVisible({ timeout: 15_000 });
  const wert = zustand.locator('dt', { hasText: /^Zielbereich$/ }).locator('xpath=following-sibling::dd[1]');
  await expect(wert).toContainText('pH 5.6–6.0 · EC 1.2–1.5');
  await expect(wert).toContainText('4 Pflanzen');
  const text = await sichtbarerText(page);
  expect(text.split('pH 5.6–6.0 · EC 1.2–1.5').length - 1).toBe(1);
  expect(text.split('Zielbereich').length - 1).toBe(1);
  expect(text).not.toContain('noch kein Zielbereich');
});
