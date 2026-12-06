// Verlauf im Gefäss als Kurven (Issue #346, Plan 346; VV-AK1, VV-AK2): lokale Datenbank mit den Demo-Daten und dem
// Testkonto (konto.ts; vorher npm run seed -- --ziel lokal und npm run demo -- --laden), ohne injizierte Uhr.
// Die Demo-Daten liegen relativ zum Ladetag und andere Tests schreiben Messungen: Der Test prüft Muster und liest
// Datum und letzte Werte aus der Tabelle, statt sie festzuschreiben.
import type { Page } from '@playwright/test';
import { expect, test } from './konto.ts';

const verlauf = (page: Page) => page.locator('section[aria-labelledby="verlauf-titel"]');
const RICHTUNG = '(steigt|fällt|gleich)';
const LAGE = '(im Zielbereich|über dem Zielbereich|unter dem Zielbereich)';

test('VV-AK1 Gefäss X-2.3 zeigt drei Kurven mit Zielband und zugänglichem Namen, der Ansatz ist als Marke beschriftet', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  await page.goto('/#/gefaess/X-2.3');
  const abschnitt = verlauf(page);
  await expect(abschnitt).toBeVisible({ timeout: 15_000 });
  await expect(abschnitt.getByRole('heading', { level: 2 })).toHaveText(
    /^Verlauf · \d+\.\d+\. bis \d+\.\d+\.$/,
  );

  // drei Kurven, je mit Name aus letztem Wert, Richtung und Lage
  const kurven = abschnitt.getByRole('img');
  await expect(kurven).toHaveCount(3);
  await expect(kurven.nth(0)).toHaveAccessibleName(new RegExp(`^pH \\d\\.\\d\\d, ${RICHTUNG}, ${LAGE}$`));
  await expect(kurven.nth(1)).toHaveAccessibleName(
    new RegExp(`^EC \\d\\.\\d\\d mS/cm, ${RICHTUNG}, ${LAGE}$`),
  );
  await expect(kurven.nth(2)).toHaveAccessibleName(
    new RegExp(`^Wassertemperatur \\d+\\.\\d °C, ${RICHTUNG}, ${LAGE}$`),
  );

  // Zielband und betonter letzter Punkt in jeder Kurve; unsichere Messungen als hohle Punkte mit Legende
  for (const k of await kurven.all()) {
    await expect(k.locator('.hv-verlaufskurve-band')).toHaveCount(1);
    await expect(k.locator('.hv-verlaufskurve-letzter')).toHaveCount(1);
  }
  expect(await abschnitt.locator('.hv-verlaufskurve-unsicher').count()).toBeGreaterThan(0);
  const legende = abschnitt.locator('.hv-verlaufskurve-legende');
  await expect(legende).toContainText('unsicher');
  await expect(legende).toContainText('Zielbereich');

  // Die Zahl im Kopf der Kurve ist der letzte Wert der Tabelle
  await abschnitt.getByRole('button', { name: 'Alle Werte anzeigen' }).click();
  const tabelle = abschnitt.getByRole('table');
  const ersteMessung = tabelle
    .locator('tbody tr')
    .filter({ hasText: /\d\.\d\d/ })
    .first();
  const [ph, ec, temp] = await ersteMessung.locator('td').allInnerTexts();
  const koepfe = abschnitt.locator('.hv-verlaufskurve-kopf');
  await expect(koepfe.nth(0)).toHaveText(new RegExp(`^pH\\s*${ph ?? ''}$`));
  await expect(koepfe.nth(1)).toHaveText(new RegExp(`^EC mS/cm\\s*${ec ?? ''}$`));
  await expect(koepfe.nth(2)).toHaveText(new RegExp(`^°C\\s*${temp ?? ''}$`));

  // Der Ansatz ist als Marke beschriftet, mit dem Tag aus der Tabellenzeile «Ansatz» («Di 24.11. 18:00 Ansatz»)
  const ansatzZeile = await tabelle
    .locator('tbody th')
    .filter({ hasText: / Ansatz$/ })
    .first()
    .innerText();
  const tag = /(\d+\.\d+\.)/.exec(ansatzZeile)?.[1];
  expect(tag, `Tag in «${ansatzZeile}»`).toBeTruthy();
  for (const k of await kurven.all())
    await expect(k.locator('.hv-verlaufskurve-marke text')).toHaveText(`Ansatz ${tag ?? ''}`);
  await expect(legende).toContainText('Ansatz');

  // kein seitliches Scrollen auf 360 dp
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('VV-AK2 Die Tabelle ist zu und nach «Alle Werte anzeigen» vollständig; X-1.1 mit einer Messung zeigt keine Kurve und die offene Tabelle', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  await page.goto('/#/gefaess/X-2.3');
  const abschnitt = verlauf(page);
  await expect(abschnitt).toBeVisible({ timeout: 15_000 });

  // zu: keine Tabelle im Dokument
  const knopf = abschnitt.getByRole('button', { name: 'Alle Werte anzeigen' });
  await expect(knopf).toHaveAttribute('aria-expanded', 'false');
  await expect(abschnitt.locator('table')).toHaveCount(0);
  expect((await knopf.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(68);

  // offen: Tabelle wie bisher mit Kopfzeile, Messzeilen und Ereigniszeilen
  await knopf.click();
  const tabelle = abschnitt.getByRole('table');
  await expect(tabelle).toBeVisible();
  await expect(tabelle.getByRole('columnheader')).toHaveText(['Tag', 'pH', 'EC', '°C']);
  const messzeilen = tabelle.locator('tbody tr').filter({ hasText: /\d\.\d\d/ });
  expect(await messzeilen.count()).toBeGreaterThanOrEqual(5);
  await expect(messzeilen.first().locator('th')).toHaveText(/^(Mo|Di|Mi|Do|Fr|Sa|So) \d+\.\d+\. \d\d:\d\d/);
  await expect(tabelle.getByText('unsicher').first()).toBeVisible();
  const ansatz = tabelle
    .locator('tbody tr')
    .filter({ has: page.locator('th', { hasText: / Ansatz$/ }) })
    .first();
  await expect(ansatz.locator('td')).toHaveText(['–', '–', '–']);
  await expect(tabelle.getByText(/^\s*Umgesetzt aus A1: \d+$/)).toBeVisible();

  // wieder zu
  const zu = abschnitt.getByRole('button', { name: 'Alle Werte einklappen' });
  await expect(zu).toHaveAttribute('aria-expanded', 'true');
  await zu.click();
  await expect(abschnitt.locator('table')).toHaveCount(0);

  // X-1.1 hat in den Demo-Daten eine einzige Messung: keine Kurve, Tabelle offen, keine Aufklappzeile
  await page.goto('/#/gefaess/X-1.1');
  const einzel = verlauf(page);
  await expect(einzel.getByRole('table')).toBeVisible({ timeout: 15_000 });
  await expect(einzel.getByRole('heading', { level: 2 })).toHaveText('Verlauf');
  await expect(einzel.locator('tbody tr').filter({ hasText: /\d\.\d\d/ })).toHaveCount(1);
  await expect(einzel.getByRole('img')).toHaveCount(0);
  await expect(einzel.locator('.hv-verlaufskurve')).toHaveCount(0);
  await expect(einzel.getByRole('button', { name: /Alle Werte/ })).toHaveCount(0);
});
