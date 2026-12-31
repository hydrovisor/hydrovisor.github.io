// Prüfung des Wasserwerts in der Messmaske W (Issue #386, WW-AK4; Entscheid 0057). REST nachgebildet, feste Uhr
// Di 12.1.2027 09:00 Zürich, 360 × 640 aus der Konfiguration. Nach dem Speichern liefert v_ec_wasser wie in der
// Datenbank den neuen Wert; der Hinweis bleibt trotzdem stehen. Keine Personendaten.
import { expect, test, type Page } from '@playwright/test';
import { ANLAGE_R } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const wasser = (ec: number, am: string) => [
  { anlage_id: ANLAGE_R, ec, gemessen_am: am, herkunft: 'messung' },
];

async function oeffnen(page: Page): Promise<Record<string, unknown>[]> {
  const daten = rundgangTeile();
  daten['v_ec_wasser'] = wasser(0.5, '2026-10-14T07:00:00.000Z');
  const gesendet: Record<string, unknown>[] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        zeileAufnehmen(daten, tabelle, z, JETZT);
        if (tabelle !== 'messung') continue;
        gesendet.push(z);
        daten['v_ec_wasser'] = wasser(Number(z['ec']), String(z['gilt_ab']));
      }
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/messen/R-W');
  await expect(page.getByRole('button', { name: /^EC/ })).toBeVisible({ timeout: 15_000 });
  return gesendet;
}

async function ziffern(page: Page, folge: string): Promise<void> {
  for (const z of folge) {
    await page.getByRole('button', { name: `Ziffer ${z}`, exact: true }).click();
    await page.waitForTimeout(120);
  }
}

const hinweis = (page: Page) => page.getByRole('status').filter({ hasText: /prüfen/ });
async function ohneScrollen(page: Page): Promise<void> {
  const m = await page.evaluate(() => ({
    hoehe: document.scrollingElement?.scrollHeight ?? 0,
    fenster: window.innerHeight,
  }));
  expect(m.hoehe).toBeLessThanOrEqual(m.fenster);
}

test('WW-AK4 Abweichung: Hinweis vor und nach dem Speichern, Speichern bleibt möglich, ohne Scrollen', async ({
  page,
}) => {
  const gesendet = await oeffnen(page);
  await ziffern(page, '07');
  await expect(hinweis(page)).toHaveCount(0);
  await ziffern(page, '2');
  await expect(hinweis(page)).toHaveText('EC zuletzt 0.50, jetzt 0.72: Messgerät oder Wasser prüfen');
  await ohneScrollen(page);

  // das Bündel lädt nach dem Schreiben neu und bringt den neuen Wert als Vergleichswert
  const neuGeladen = page.waitForResponse((r) => r.url().includes('/v_ec_wasser'), { timeout: 15_000 });
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByText(/^Gespeichert \d{2}:\d{2}/)).toBeVisible();
  expect(gesendet).toHaveLength(1);
  expect(gesendet[0]).toMatchObject({ ec: 0.72, messart: 'w' });
  expect(await (await neuGeladen).json()).toMatchObject([{ ec: 0.72 }]);
  await page.waitForTimeout(300);
  await expect(hinweis(page)).toHaveText('EC zuletzt 0.50, jetzt 0.72: Messgerät oder Wasser prüfen');
  await ohneScrollen(page);

  await page.getByRole('button', { name: 'Rückgängig machen', exact: true }).click();
  await expect(page.getByText('Rückgängig gemacht')).toBeVisible();
  await expect(hinweis(page)).toHaveCount(0);
});

test('WW-AK4 unter 0.20 ein Hinweis, ein glaubwürdiger Wert ohne Hinweis', async ({ page }) => {
  await oeffnen(page);
  await ziffern(page, '01');
  await expect(hinweis(page)).toHaveCount(0);
  await ziffern(page, '9');
  await expect(hinweis(page)).toHaveText('EC unter 0.20 ist ungewöhnlich: Messgerät oder Wasser prüfen');
  await ohneScrollen(page);
  // Feld antippen und neu tippen
  await page.getByRole('button', { name: /^EC/ }).click();
  await ziffern(page, '052');
  await expect(hinweis(page)).toHaveCount(0);
});
