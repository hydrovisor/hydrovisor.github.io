// Pfeile zum Nachbargefäss im Kopf der Maske «Gefäss» (Issue #417, Plan 417, Entscheid 0066 Punkt 2; GP-AK2 bis
// GP-AK4). REST nachgebildet, Regal R am Di 12.1.2027 09:00 Zürich (tests/fixtures/rundgang.ts), 360 × 640.
import { expect, test, type Page } from '@playwright/test';
import { atlasMitLoechern, LOCH_JETZT } from '../fixtures/lochwahl.ts';
import type { Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import { sichtenNachrechnen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

async function oeffnen(page: Page, teile: Teile, jetzt: Date, pfad: string): Promise<string[]> {
  const geschrieben: string[] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => teile,
    (tabelle) => geschrieben.push(tabelle),
    (tabelle) => geschrieben.push(tabelle),
  );
  await page.clock.setFixedTime(jetzt);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
  return geschrieben;
}
/** ohne Laufweg gilt die Ordnung nach Ebenen: … 2.2, 2.3, 1.1, 1.2 (GP-AK1) */
const regal = () => sichtenNachrechnen(structuredClone(rundgangTeile({ laufweg: [] })));
const titel = (page: Page, kennung: string) =>
  expect(page.getByRole('heading', { name: kennung, level: 1, exact: true })).toBeVisible();
const pfeil = (page: Page, name: string) => page.locator('header').getByRole('link', { name, exact: true });

test('GP-AK2 links und rechts der Kennung je ein Pfeil mit Ziel, 68 dp hoch; ein Tipp öffnet das Nachbargefäss', async ({
  page,
}) => {
  await oeffnen(page, regal(), JETZT, '/#/gefaess/R-2.2');
  await titel(page, '2.2');
  const links = pfeil(page, 'Zurück zu Gefäss 2.1');
  const rechts = pfeil(page, 'Weiter zu Gefäss 2.3');
  await expect(links).toHaveText('2.1');
  await expect(rechts).toHaveText('2.3');
  const [l, h, r] = [
    await links.boundingBox(),
    await page.getByRole('heading', { level: 1 }).boundingBox(),
    await rechts.boundingBox(),
  ];
  if (!l || !h || !r) throw new Error('Kopf ohne Rechteck');
  for (const b of [l, r]) {
    expect(b.height).toBeGreaterThanOrEqual(68);
    expect(b.width).toBeGreaterThanOrEqual(48);
  }
  expect(l.x + l.width).toBeLessThanOrEqual(h.x);
  expect(h.x + h.width).toBeLessThanOrEqual(r.x);

  await rechts.click();
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.3$/);
  await titel(page, '2.3');
  // der Fokus bleibt auf demselben Pfeil, zweimal weiter geht ohne Suchen
  await expect(page.locator('[data-richtung="naechster"]')).toBeFocused();
  await pfeil(page, 'Zurück zu Gefäss 2.2').click();
  await titel(page, '2.2');
});

test('GP-AK2 Anzuchtbox blättert zur nächsten Box; der Atlas mit einem Gefäss hat keine Pfeile', async ({
  page,
}) => {
  await oeffnen(page, atlasMitLoechern(), LOCH_JETZT, '/#/gefaess/R-A4');
  await titel(page, 'A4');
  await pfeil(page, 'Weiter zu Anzuchtbox A1').click();
  await titel(page, 'A1');
  await page.goto('/#/gefaess/AT-1.1');
  await titel(page, '1.1');
  await expect(page.locator('.hv-gefaess-pfeil')).toHaveCount(0);
});

test('GP-AK3 der Wechsel legt keinen Verlauf an, übernimmt kein offenes Blatt und speichert nichts', async ({
  page,
}) => {
  const geschrieben = await oeffnen(page, regal(), JETZT, '/#/anlagen');
  await page
    .getByRole('link', { name: /^1\.1, / })
    .first()
    .click();
  await titel(page, '1.1');
  const laenge = await page.evaluate(() => window.history.length);
  // Blatt «Nachfüllen» von 1.1 offen, dann über die Tastatur des Kopfs weiter: in 1.2 ist es zu
  await page.getByRole('button', { name: 'Nachfüllen', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.locator('[data-richtung="vorher"]').evaluate((e) => (e as HTMLElement).click());
  await titel(page, '2.3');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('[data-richtung="naechster"]').click();
  await titel(page, '1.1');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.history.length)).toBe(laenge);
  expect(geschrieben).toEqual([]);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Anlagen', level: 1 })).toBeVisible();
});

test('GP-AK3 gewählte Würfel gelten nur für ihre Box', async ({ page }) => {
  await oeffnen(page, atlasMitLoechern(), LOCH_JETZT, '/#/gefaess/R-A1');
  await page.getByRole('button', { name: 'Würfel 1.1, frei', exact: true }).click();
  await expect(page.getByRole('link', { name: '1 Würfel säen' })).toBeVisible();
  await pfeil(page, 'Weiter zu Anzuchtbox A2').click();
  await titel(page, 'A2');
  await expect(page.getByRole('link', { name: '1 Würfel säen' })).toHaveCount(0);
});

test('GP-AK4 Kopf bis und mit Hauptknopf bei 360 × 780 ohne Scrollen; kein waagrechtes Scrollen bei 360 × 640', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await oeffnen(page, regal(), JETZT, '/#/gefaess/R-2.1');
  await titel(page, '2.1');
  const haupt = await page.locator('main a.hv-gefaess-haupt').boundingBox();
  expect((haupt?.y ?? Infinity) + (haupt?.height ?? 0)).toBeLessThanOrEqual(780);
  // die Pfeile machen den Kopf nicht höher: die Zeile bleibt so hoch wie die Kennung
  const zeile = await page.locator('.hv-gefaess-ort').boundingBox();
  const kennung = await page.getByRole('heading', { level: 1 }).boundingBox();
  expect(zeile?.height).toBe(kennung?.height);
  for (const code of ['R-2.1', 'R-A3', 'R-4.5']) {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`/#/gefaess/${code}`);
    await titel(page, code.slice(2));
    const kopf = await page.locator('.hv-gefaess-kopf').evaluate((e) => [e.scrollWidth, e.clientWidth]);
    expect(kopf[0]).toBeLessThanOrEqual(kopf[1] as number);
  }
});
