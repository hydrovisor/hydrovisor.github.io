// «Anlagen» wischen mit Reitern (Issue #416, Plan 416, Entscheid 0066; AW-AK1 bis AW-AK4). REST nachgebildet
// (tests/e2e/rest.ts), Regal R und Atlas AT am Sa 9.1.2027 09:00 Zürich (tests/fixtures/lochwahl.ts), 360 × 640 mit
// Touch. Gewischt wird mit echten Berührungen über das DevTools-Protokoll, nicht über scrollTo.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { atlasMitLoechern, LOCH_JETZT } from '../fixtures/lochwahl.ts';
import { vereinen, weitereAnlage, type Teile } from '../fixtures/regal.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

test.use({ hasTouch: true, isMobile: true });

async function oeffnen(page: Page, teile: Teile, pfad: string): Promise<{ geschrieben: string[] }> {
  const geschrieben: string[] = [];
  const daten = structuredClone(teile);
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle) => geschrieben.push(tabelle),
  );
  await page.clock.setFixedTime(LOCH_JETZT);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { name: 'Anlagen', level: 1 })).toBeVisible({ timeout: 15_000 });
  return { geschrieben };
}

const reiter = (page: Page, name: string | RegExp) =>
  page.getByRole('tablist', { name: 'Anlagen', exact: true }).getByRole('tab', { name });
/** verborgene Seiten sind inert: weder antippbar noch fokussierbar noch vorgelesen */
const verborgen = (page: Page, kuerzel: string, ja = true) =>
  expect(page.locator(`[data-seite="${kuerzel}"]`)).toHaveJSProperty('inert', ja);
const karte = (page: Page, kuerzel: string) =>
  page.getByRole('link', { name: `Anlage ${kuerzel} öffnen`, exact: true });

/** waagrechter Wisch von x0 nach x1 auf der Höhe y */
async function wischen(page: Page, x0: number, x1: number, y = 400): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const bei = (x: number) => [{ x, y }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: bei(x0) });
  for (let i = 1; i <= 10; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: bei(x0 + ((x1 - x0) * i) / 10),
    });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** der Strich liegt genau unter dem gewählten Reiter */
async function strichUnter(page: Page, name: RegExp): Promise<void> {
  const strich = page.locator('.hv-reiter-strich');
  await expect
    .poll(async () => {
      const [s, t] = [await strich.boundingBox(), await reiter(page, name).boundingBox()];
      return s && t ? Math.max(Math.abs(s.x - t.x), Math.abs(s.width - t.width)) : 99;
    })
    .toBeLessThanOrEqual(1);
}

const mitte = (page: Page, text: string | RegExp) =>
  page.getByRole('heading', { name: text, level: 3 }).evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { links: r.left, oben: r.top };
  });

test('AW-AK1 zwei Anlagen: je Anlage ein Reiter mit Name und Fälligkeit, Hauptanlage zuerst, ohne Indoor und Outdoor; axe ohne Befund', async ({
  page,
}) => {
  // Tims Regal heisst länger als das der Fixtures: der Name passt ungekürzt in den halben Schirm
  const t = atlasMitLoechern();
  t['anlage'] = (t['anlage'] ?? []).map((a) =>
    a['kuerzel'] === 'R' ? { ...a, name: 'Indoor Hydrovisor' } : a,
  );
  await oeffnen(page, t, '/#/anlagen');
  const alle = page.getByRole('tab');
  await expect(alle).toHaveText([
    /^Indoor Hydrovisor\d+ überfällig$/,
    /^Atlas(\d+ (überfällig|heute)|nichts fällig)$/,
  ]);
  await expect(reiter(page, /^Indoor Hydrovisor/)).toHaveAttribute('aria-selected', 'true');
  await expect(reiter(page, /^Atlas/)).toHaveAttribute('aria-selected', 'false');
  for (const n of await page.locator('.hv-reiter-name').all())
    expect(await n.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await strichUnter(page, /^Indoor Hydrovisor/);
  await expect(page.getByRole('button', { name: /^(Indoor|Outdoor)/ })).toHaveCount(0);
  for (const a of await alle.all()) expect((await a.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(56);
  const breite = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(breite[0]).toBeLessThanOrEqual(breite[1] as number);
  // h3 direkt unter h1 gab es auf der Karte schon vor #416 (Card.tsx)
  const axe = await new AxeBuilder({ page })
    .include('.hv-reiterband')
    .disableRules(['heading-order'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('AW-AK1 drei Anlagen: der Reiter trägt das Kürzel, der zugängliche Name beides', async ({ page }) => {
  await oeffnen(page, vereinen(atlasMitLoechern(), weitereAnlage('D', 'echt')), '/#/anlagen');
  await expect(page.locator('.hv-reiter-name')).toHaveText(['R', 'AT', 'D']);
  await reiter(page, /^D, Anlage D, /).click();
  await strichUnter(page, /^D, /);
  await expect(page).toHaveURL(/#\/anlagen\?a=D$/);
  await expect(karte(page, 'D')).toBeVisible();
});

test('AW-AK2 Wischen zeigt den Atlas und zurück; die Höhe folgt, die verborgene Anlage ist nicht bedienbar', async ({
  page,
}) => {
  const { geschrieben } = await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  await verborgen(page, 'R', false);
  await verborgen(page, 'AT');
  const hoehe = () => page.locator('.hv-reiterband-band').evaluate((e) => e.clientHeight);
  const hoch = await hoehe();

  await wischen(page, 280, 80);
  await expect(page).toHaveURL(/#\/anlagen\?a=AT$/);
  await expect(reiter(page, /^Atlas/)).toHaveAttribute('aria-selected', 'true');
  await expect(karte(page, 'AT')).toBeInViewport({ ratio: 1 });
  await verborgen(page, 'AT', false);
  await verborgen(page, 'R');
  await strichUnter(page, /^Atlas/);
  expect(await hoehe()).toBeLessThan(hoch / 2);
  expect((await mitte(page, 'AT · Atlas')).links).toBeGreaterThan(16);
  // «Anlage anlegen» steht gleich unter dem Atlas, ohne leeren Raum
  await expect(page.getByRole('link', { name: 'Anlage anlegen', exact: true })).toBeInViewport();

  await wischen(page, 80, 280, 300);
  await expect(page).toHaveURL(/#\/anlagen\?a=R$/);
  await verborgen(page, 'R', false);
  expect(await hoehe()).toBe(hoch);
  expect(geschrieben).toEqual([]);
});

test('AW-AK2 Tipp auf den Reiter wechselt; aus der Tiefe des Regals beginnt der Atlas oben unter den Reitern', async ({
  page,
}) => {
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  await karte(page, 'R').scrollIntoViewIfNeeded();
  // die Reiter haften oben und bleiben antippbar
  await expect(reiter(page, /^Atlas/)).toBeInViewport({ ratio: 1 });
  await reiter(page, /^Atlas/).click();
  await expect(page).toHaveURL(/#\/anlagen\?a=AT$/);
  await expect(page.getByRole('heading', { name: 'AT · Atlas', level: 3 })).toBeInViewport({ ratio: 1 });
  await expect(karte(page, 'AT')).toBeInViewport({ ratio: 1 });
  // Pfeiltaste auf dem Reiter als Weg ohne Zeigegerät
  await reiter(page, /^Atlas/).press('ArrowLeft');
  await expect(page).toHaveURL(/#\/anlagen\?a=R$/);
  await expect(reiter(page, /^Indoor-Regal/)).toBeFocused();
});

test('AW-AK2 zwei Pfeiltasten kurz nacheinander führen zurück; Reiter mit Fokus und gezeigte Anlage stimmen überein', async ({
  page,
}) => {
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  const erster = reiter(page, /^Indoor-Regal/);
  await erster.focus();
  // beide Tasten im selben Bild, das Band hat sich dazwischen noch nicht bewegt
  await erster.evaluate((e) => {
    for (const key of ['ArrowRight', 'ArrowLeft'])
      (document.activeElement ?? e).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
  await expect(erster).toBeFocused();
  await page.waitForTimeout(600);
  await expect(erster).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/#\/anlagen$/);
});

test('AW-AK2 «Belegung als Liste» aufklappen: das Band wächst mit, ohne Fehlermeldung des Browsers', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __fehler: string[] };
    w.__fehler = [];
    window.addEventListener('error', (e) => w.__fehler.push(e.message));
  });
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  const r = page.locator('[data-seite="R"]');
  const hoehen = () =>
    Promise.all([
      page.locator('.hv-reiterband-band').evaluate((e) => e.clientHeight),
      r.evaluate((e) => (e as HTMLElement).offsetHeight),
    ]);
  await expect(karte(page, 'R')).toHaveCount(1);
  const [vorher] = await hoehen();
  await r.getByRole('button', { name: 'Belegung als Liste anzeigen', exact: true }).click();
  await expect.poll(async () => (await hoehen())[0]).toBeGreaterThan(vorher + 500);
  const [band, seite] = await hoehen();
  expect(Math.abs(band - seite)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => (window as unknown as { __fehler: string[] }).__fehler)).toEqual([]);
});

test('AW-AK2 ein senkrechter Wisch rollt die Seite und wechselt die Anlage nicht', async ({ page }) => {
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  await expect(karte(page, 'R')).toHaveCount(1);
  const cdp = await page.context().newCDPSession(page);
  const bei = (y: number) => [{ x: 180, y }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: bei(500) });
  for (let i = 1; i <= 10; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: bei(500 - i * 25) });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await expect(page).toHaveURL(/#\/anlagen$/);
  await expect(reiter(page, /^Indoor-Regal/)).toHaveAttribute('aria-selected', 'true');
});

test('AW-AK3 Wischen legt keinen Verlauf an; aus dem Gefäss führt «Zurück» zum Atlas; die Anlage für den Rundgang bleibt', async ({
  page,
}) => {
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen');
  await expect(karte(page, 'R')).toHaveCount(1);
  const laenge = await page.evaluate(() => window.history.length);
  await wischen(page, 280, 80);
  await expect(page).toHaveURL(/#\/anlagen\?a=AT$/);
  expect(await page.evaluate(() => window.history.length)).toBe(laenge);
  expect(await page.evaluate(() => window.localStorage.getItem('hv-anlage'))).toBeNull();

  await page.getByRole('group', { name: 'Regalbild Atlas' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/#\/gefaess\/AT-1\.1$/);
  await page.goBack();
  await expect(reiter(page, /^Atlas/)).toHaveAttribute('aria-selected', 'true');
  await expect(karte(page, 'AT')).toBeInViewport({ ratio: 1 });
  // «Anlagen» in der Leiste führt zur Hauptanlage
  await page.getByRole('navigation').getByRole('link', { name: 'Anlagen', exact: true }).click();
  await expect(reiter(page, /^Indoor-Regal/)).toHaveAttribute('aria-selected', 'true');
});

test('AW-AK4 eine Anlage: weder Reiter noch Band', async ({ page }) => {
  const t = atlasMitLoechern();
  t['anlage'] = (t['anlage'] ?? []).filter((a) => a['kuerzel'] === 'R');
  await oeffnen(page, t, '/#/anlagen');
  await expect(karte(page, 'R')).toHaveCount(1);
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.locator('.hv-reiterband')).toHaveCount(0);
});

test('AW-AK4 «Weiter säen» stellt das Band auf die Anlage des Vorgangs: R mit den Anzuchtboxen, AT mit dem Regalbild', async ({
  page,
}) => {
  await oeffnen(page, atlasMitLoechern(), '/#/anlagen?anzucht=AT');
  await expect(reiter(page, /^Atlas/)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('group', { name: 'Regalbild Atlas' })).toBeInViewport();
  await page.goto('/#/heute');
  await page.goto('/#/anlagen?anzucht=R');
  await expect(reiter(page, /^Indoor-Regal/)).toHaveAttribute('aria-selected', 'true');
  await expect(
    page.getByRole('list', { name: 'Anzucht', exact: true }).getByRole('link').first(),
  ).toBeInViewport({ ratio: 1 });
});
