// Messgerät ohne Kalibrierung in der App (Plan 376 Testliste «E2E», Entscheid 0053; OK-AK3, OK-AK4; R4.6, R5.2,
// 05_masken.md 3.1, 3.4, 3.5). REST nachgebildet (tests/e2e/rest.ts), die lokale Datenbank wird nicht berührt; feste
// Uhr mit page.clock; 360 × 640 aus der Konfiguration. Daten: Regal R aus tests/fixtures/messen.ts (messTeile() mit
// Messgerät, ohne Kalibrierung: früher «Erstkalibrierung» in Heute und Banner «Noch nie kalibriert» in der Messmaske)
// und aus tests/fixtures/ansatz.ts (Abhakliste 2.3). Keine Personendaten.
//
// Erwartete Oberfläche nach Plan 376:
// - Heute, Mehr und die Messmaske R-2.3 (vor und nach dem Speichern) zeigen im sichtbaren Text weder «Kalibr…» noch
//   «unsicher»; Heute hat keinen Kopf «Messgerät» und keinen Knopf «Kalibrieren».
// - #/kalibrieren und #/kalibrieren?datenart=demo ersetzt der Rahmen durch #/heute (A9).
// - Die Abhakliste 2.3 beginnt mit Zeile 1 «Alte Lösung absaugen» (aktiv), 14 Zeilen ohne 0, 3, 6 und 8.
import { expect, test, type Page } from '@playwright/test';
import { ansatzTeile, um } from '../fixtures/ansatz.ts';
import { JETZT, messTeile } from '../fixtures/messen.ts';
import { type Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const KALIBR = /kalibr/i;
const UNSICHER = /unsicher/i;

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
}

/** REST nachbilden, Uhr setzen, Pfad öffnen; geschriebene Zeilen landen im Datenstand */
async function mitDaten(page: Page, start: Teile, pfad: string, uhr: Date): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        const zeile = tabelle === 'naehrloesungsansatz' ? { status: 'laufend', ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, uhr);
      }
    },
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
  return m;
}

const sichtbarerText = (page: Page) => page.locator('body').innerText();

async function ohneKalibrierText(page: Page, was: string): Promise<void> {
  const text = await sichtbarerText(page);
  expect(text, `${was}: «Kalibr…»`).not.toMatch(KALIBR);
  expect(text, `${was}: «unsicher»`).not.toMatch(UNSICHER);
}

const taste = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const kachel = (page: Page, bezeichnung: 'pH' | 'EC' | '°C') =>
  page.getByRole('button', { name: new RegExp(`^${bezeichnung}( |$)`) });
const hash = (page: Page) => page.evaluate(() => window.location.hash);

/** tippt Ziffern über den Ziffernblock; zwischen zwei Tipps mehr als die 80 ms des Prellfilters */
async function ziffern(page: Page, folge: string): Promise<void> {
  for (const zeichen of folge) {
    await taste(page, zeichen === '.' ? 'Punkt' : `Ziffer ${zeichen}`).click();
    await page.waitForTimeout(120);
  }
}

test('OK-AK3 Heute, Mehr und Messmaske ohne Kalibrierung zeigen weder «Kalibrier» noch «unsicher»', async ({
  page,
}) => {
  const m = await mitDaten(page, messTeile(), '/#/heute', JETZT);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  // Heute: kein Kopf «Messgerät», kein Knopf «Kalibrieren», keine «Erstkalibrierung»
  await expect(page.getByText('Messgerät', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Kalibrier/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Kalibrier/ })).toHaveCount(0);
  await ohneKalibrierText(page, 'Heute');

  // Mehr: kein Eintrag «Kalibrierung», Stromausfall bleibt
  await page.goto('/#/mehr');
  await expect(page.getByRole('heading', { name: 'Mehr', level: 1 })).toBeVisible({ timeout: 15_000 });
  const eintraege = page.getByRole('list', { name: 'Mehr', exact: true }).getByRole('link');
  await expect(eintraege.nth(0)).toHaveText(/^Stromausfall/);
  await expect(eintraege.filter({ hasText: KALIBR })).toHaveCount(0);
  await ohneKalibrierText(page, 'Mehr');

  // Messmaske R-2.3 vor dem Speichern: kein Banner «Noch nie kalibriert: Werte unsicher»
  await page.goto('/#/messen/R-2.3');
  await expect(kachel(page, 'EC')).toBeVisible({ timeout: 15_000 });
  await ohneKalibrierText(page, 'Messmaske vor dem Speichern');

  // drei Werte ohne Sprung (EC vorher 1.20), speichern; eine allfällige Rückfrage bestätigen
  await ziffern(page, '620');
  await ziffern(page, '125');
  await ziffern(page, '205');
  await expect(page.locator('.hv-ergebniszone')).toBeVisible();
  await ohneKalibrierText(page, 'Ergebniszone');
  await taste(page, 'Speichern').click();
  const ja = taste(page, 'Ja, speichern');
  await page.waitForTimeout(450);
  if (await ja.isVisible()) await ja.click();
  await expect(page.getByText(/^Gespeichert \d{2}:\d{2}/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => m.geschrieben.filter(([t]) => t === 'messung').length).toBe(1);
  await ohneKalibrierText(page, 'Messmaske nach dem Speichern');
});

test('OK-AK3 #/kalibrieren und #/kalibrieren?datenart=demo öffnen Heute', async ({ page }) => {
  await mitDaten(page, messTeile(), '/#/kalibrieren', JETZT);
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => hash(page)).toBe('#/heute');
  await expect(page.getByRole('heading', { name: /kalibrieren/i })).toHaveCount(0);

  await page.goto('/#/kalibrieren?datenart=demo');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => hash(page)).toBe('#/heute');
  await ohneKalibrierText(page, 'Heute nach #/kalibrieren?datenart=demo');
});

test('OK-AK4 Lösungswechsel in R-2.3 beginnt mit «Alte Lösung absaugen», ohne Kalibrierzeile', async ({
  page,
}) => {
  await mitDaten(page, ansatzTeile(), '/#/ansatz/R-2.3', um('18:30'));
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  const zeilen = page.locator('ol.hv-checklist li.hv-check-row');
  // 10 Zeilen: 1, 2, 4, 5, 7, 9, 12, 14, 15, 17 (ohne 0, 3, 6, 8 und seit Entscheid 0064 ohne 10, 11, 13, 16)
  await expect(zeilen).toHaveCount(10, { timeout: 15_000 });
  await expect(zeilen.locator('.hv-check-nr')).toHaveText([
    '1',
    '2',
    '4',
    '5',
    '7',
    '9',
    '12',
    '14',
    '15',
    '17',
  ]);
  const erste = zeilen.first();
  await expect(erste).toContainText('Alte Lösung absaugen');
  await expect(erste).toHaveAttribute('data-zustand', 'aktiv');
  await expect(taste(page, 'Zeile 1 abhaken')).toBeEnabled();
  await expect(taste(page, 'Zeile 0 abhaken')).toHaveCount(0);
  await expect(page.locator('ol.hv-checklist')).not.toContainText(KALIBR);
  await ohneKalibrierText(page, 'Abhakliste');

  // Zeile 1 abhaken: danach ist Zeile 2 aktiv
  await taste(page, 'Zeile 1 abhaken').click();
  await expect(erste).toHaveAttribute('data-zustand', 'erledigt');
  await expect(zeilen.nth(1)).toHaveAttribute('data-zustand', 'aktiv');
});
