// Grundwasser fest (Issue #369, Plan 369 Testliste «E2E tests/e2e/grundwasser-fest.spec.ts»; GR-AK8; Konzept R4.6,
// R5.1, R5.2; Entscheid 0051 Punkt 3, Plan 369 A10, A11). REST nachgebildet (tests/e2e/rest.ts), feste Uhr mit
// page.clock, Europe/Zurich und 360 × 640 aus der Konfiguration. Keine Personendaten, keine Claude API.
// - Abhakliste Lösungswechsel in 2.3 aus tests/fixtures/ansatz.ts (12.1.2027 18:30 Zürich): ohne Zeile 3
//   «Frischwasser messen», seit Entscheid 0053 (Plan 376) ohne Zeile 0 und seit Entscheid 0064 (Issue #410) ohne 10,
//   11, 13, 16: 10 Zeilen (Nummern bleiben: 1, 2, 4, 5, 7, 9, 12, …);
//   ein laufender Wechsel aus dem Bündel mit erledigtem Schritt 3 (frischwasser_messen, anderes Gerät) setzt bei Zeile 5 fort.
// - Erinnerung in Heute aus tests/fixtures/rundgang.ts (Di 12.1.2027 09:00 Zürich): v_ec_wasser der Anlage R mit
//   Herkunft «messung»; «Grundwasser messen» erscheint 90 Kalendertage nach der letzten Wassermessung, am Tag davor
//   (89 Tage) nicht.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ansatzTeile, laufenderWechsel, um } from '../fixtures/ansatz.ts';
import { ANLAGE_R, type Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

async function mitDaten(page: Page, start: Teile, pfad: string, uhr: Date): Promise<void> {
  const daten = structuredClone(start);
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen)
        zeileAufnehmen(
          daten,
          tabelle,
          tabelle === 'naehrloesungsansatz' ? { status: 'laufend', ...z } : z,
          uhr,
        );
    },
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
}

const zeilen = (page: Page) => page.locator('ol.hv-checklist li.hv-check-row');
const zeile = (page: Page, nr: number) =>
  zeilen(page).filter({ has: page.locator('.hv-check-nr', { hasText: new RegExp(`^${String(nr)}$`) }) });
const abhaken = (page: Page, nr: number) =>
  page.getByRole('button', { name: `Zeile ${nr} abhaken`, exact: true });
const nummern = async (page: Page) =>
  (await zeilen(page).locator('.hv-check-nr').allInnerTexts()).map((t) => Number(t.trim()));

async function listeGeladen(page: Page): Promise<void> {
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  await expect(zeilen(page)).toHaveCount(10, { timeout: 15_000 });
}

/** Eintrag in Heute mit seinem Knopf (Knopf oder Link) */
function heuteKnopf(page: Page, text: RegExp | string, name: string): Locator {
  const eintrag = page.getByText(text).first().locator('xpath=ancestor-or-self::*[.//button or .//a][1]');
  return eintrag.getByRole('button', { name }).or(eintrag.getByRole('link', { name })).first();
}

const NUMMERN = [1, 2, 4, 5, 7, 9, 12, 14, 15, 17];

test('GR-AK8 Lösungswechsel ohne Zeile Frischwasser messen, 10 Zeilen', async ({ page }) => {
  await mitDaten(page, ansatzTeile(), '/#/ansatz/R-2.3', um('18:30'));
  await listeGeladen(page);
  expect(await nummern(page)).toEqual(NUMMERN);
  await expect(page.getByText('Frischwasser messen')).toHaveCount(0);
  await expect(page.locator('a[href*="zeile=3"]')).toHaveCount(0);
  // nach Zeile 2 ist Zeile 4 aktiv
  for (const [nr, uhr] of [
    [1, '18:31'],
    [2, '18:33'],
  ] as const) {
    await page.clock.setFixedTime(um(uhr));
    await abhaken(page, nr).click();
    await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'erledigt');
  }
  await expect(zeile(page, 4)).toHaveAttribute('data-zustand', 'aktiv');
  await expect(abhaken(page, 4)).toBeEnabled();
});

test('GR-AK8 laufender Wechsel mit erledigter Zeile 3 aus dem Bündel geht bei Zeile 5 weiter', async ({
  page,
}) => {
  // Kopf und Schritte 0 bis 4 einschliesslich frischwasser_messen (3) aus einem anderen Gerät
  await mitDaten(page, laufenderWechsel(ansatzTeile(), 4), '/#/heute', um('18:40'));
  await expect(page.getByText(/2\.3 Wechsel läuft · Zeile 5/)).toBeVisible({ timeout: 15_000 });
  await heuteKnopf(page, /2\.3 Wechsel läuft · Zeile 5/, 'Fortsetzen').click();
  await expect(page).toHaveURL(/#\/ansatz\/R-2\.3$/);
  await listeGeladen(page);
  expect(await nummern(page)).toEqual(NUMMERN);
  // der alte Schritt 0 aus dem Bündel steht nicht mehr in der Liste (Entscheid 0053)
  for (const nr of [1, 2, 4])
    await expect(zeile(page, nr), `Zeile ${nr}`).toHaveAttribute('data-zustand', 'erledigt');
  await expect(zeile(page, 5)).toHaveAttribute('data-zustand', 'aktiv');
  await expect(zeile(page, 5)).toContainText('7.0 ml');
  await expect(abhaken(page, 5)).toBeEnabled();
  await expect(page.getByText('Frischwasser messen')).toHaveCount(0);
});

/** Regal R mit der letzten Wassermessung am Zeitpunkt `gemessenAm` (v_ec_wasser, Herkunft messung) */
function mitWassermessung(gemessenAm: string): Teile {
  const t = rundgangTeile();
  t['v_ec_wasser'] = [{ anlage_id: ANLAGE_R, ec: 0.45, gemessen_am: gemessenAm, herkunft: 'messung' }];
  return t;
}

async function heuteGeladen(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  // die Liste ist da: Kurzprüfung R-1.1 aus der Fixture
  await expect(page.getByText(/Kurzprüfung/).first()).toBeVisible({ timeout: 15_000 });
}

test('GR-AK8 Heute zeigt Grundwasser messen 90 Tage nach der letzten Wassermessung, am Tag davor nicht', async ({
  page,
}) => {
  // 14.10.2026 09:00 Zürich + 90 Tage = 12.1.2027
  await mitDaten(page, mitWassermessung('2026-10-14T07:00:00.000Z'), '/#/heute', JETZT);
  await heuteGeladen(page);
  await expect(page.getByText(/Grundwasser messen/).first()).toBeVisible({ timeout: 15_000 });

  // 15.10.2026: 89 Tage, noch keine Erinnerung
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mitDaten(page, mitWassermessung('2026-10-15T07:00:00.000Z'), '/#/heute', JETZT);
  await page.reload();
  await heuteGeladen(page);
  await expect(page.getByText(/Grundwasser messen/)).toHaveCount(0);
});
