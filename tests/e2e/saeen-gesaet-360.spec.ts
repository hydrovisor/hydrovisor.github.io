// SF1 (Issue #304, Folgeposten aus #278; Plan 304 Testliste E2E): In Säen Schritt 3 steht der Wert des Steppers
// «Gesät» bei 360 × 640 ganz zwischen «Gesät weniger» und «Gesät mehr». Der Wert ist nur das Datum («18.1.»), die
// Zusatzzeile sagt «Heute» bzw. «vor n Tagen» (A1). REST und Auth sind über page.route nachgebildet (tests/e2e/rest.ts,
// wie usability-ux6.spec.ts); feste Uhr ZB_JETZT (Mo 18.1.2027 09:00 Zürich). Keine Personendaten.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { type Teile } from '../fixtures/regal.ts';
import { passungTeile, ZB_JETZT } from '../fixtures/passung.ts';
import { saatWissen } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen } from './sortenwahl-hilfe.ts';

function regal(): Teile {
  const t = passungTeile();
  t['einstellung'] = saatWissen()['einstellung'] ?? [];
  return t;
}

async function schritt3(page: Page): Promise<void> {
  const daten = structuredClone(regal());
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) zeileAufnehmen(daten, tabelle, z, ZB_JETZT);
    },
    () => undefined,
  );
  await page.clock.setFixedTime(ZB_JETZT);
  await page.goto('/#/saeen');
  await expect(page.getByText('Schritt 1 von 3')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => ziel.click(), { weiter: true });
  await expect(page.getByText('Schritt 2 von 3')).toBeVisible();
  await page.getByRole('button', { name: 'Alle freien wählen und weiter', exact: true }).click();
  await expect(page.getByText('Schritt 3 von 3')).toBeVisible();
}

const gesaet = (page: Page) => page.getByRole('group', { name: 'Gesät', exact: true });

async function box(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('kein Rahmen');
  return b;
}

/** Wert liegt rechts vom «−», links vom «+» und innerhalb der Seite */
async function ohneUeberlappung(page: Page): Promise<void> {
  const g = gesaet(page);
  const wert = await box(g.locator('.hv-stepper-wert'));
  const minus = await box(g.getByRole('button', { name: 'Gesät weniger' }));
  const plus = await box(g.getByRole('button', { name: 'Gesät mehr' }));
  // Breite des Textes selbst (nicht der Zelle): Range über den Inhalt
  const text = await g.locator('.hv-stepper-wert').evaluate((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    return { links: b.left, rechts: b.right };
  });
  expect(text.links).toBeGreaterThanOrEqual(minus.x + minus.width);
  expect(text.rechts).toBeLessThanOrEqual(plus.x);
  expect(wert.x).toBeGreaterThanOrEqual(minus.x + minus.width);
  expect(wert.x + wert.width).toBeLessThanOrEqual(plus.x);
  expect(plus.x + plus.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 360);
}

test('SF1-AK1 Gesät zeigt 18.1. und Heute ohne Überlappung', async ({ page }) => {
  await schritt3(page);
  const g = gesaet(page);
  await expect(g.locator('.hv-stepper-wert')).toHaveText('18.1.');
  await expect(g.locator('.hv-stepper-hinweis')).toHaveText('Heute');
  await ohneUeberlappung(page);
});

test('SF1-AK2 zwei Tage zurück: 16.1. und vor 2 Tagen, gleiche Höhe', async ({ page }) => {
  await schritt3(page);
  const g = gesaet(page);
  const vorher = (await box(g)).height;
  await g.getByRole('button', { name: 'Gesät weniger' }).click();
  await expect(g.locator('.hv-stepper-hinweis')).toHaveText('vor 1 Tag');
  await g.getByRole('button', { name: 'Gesät weniger' }).click();
  await expect(g.locator('.hv-stepper-wert')).toHaveText('16.1.');
  await expect(g.locator('.hv-stepper-hinweis')).toHaveText('vor 2 Tagen');
  await ohneUeberlappung(page);
  expect((await box(g)).height).toBe(vorher);
});
