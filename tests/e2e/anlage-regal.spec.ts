// Maske «Anlage» mit dem Baustein Regalbild (Issue #355, Plan 355, Entscheid 0046): dieselbe Darstellung des Regals wie
// in «Anlagen» und Heute, dazu je Gefäss der schmale Fristbalken der Lösung und die Marke des Prüfstatus. REST nachgebildet (Plan 18 A7), Regal R aus tests/fixtures/regal.ts; 360 × 640 aus der Konfiguration.
import { expect, test, type Page } from '@playwright/test';
import { regalTeile, type Teile } from '../fixtures/regal.ts';
import { alleOrteZeigen } from './heute-orte.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');

async function oeffnen(page: Page, pfad: string, start: Teile = regalTeile(JETZT)): Promise<void> {
  const daten: Teile = structuredClone(start);
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    () => undefined,
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  if (!pfad.startsWith('/#/anlagen'))
    await expect(page.getByRole('heading', { name: 'Anlage R', level: 1 })).toBeVisible({ timeout: 15_000 });
}

const regal = (page: Page) => page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true });
const fach = (page: Page, name: string) => regal(page).getByRole('list', { name, exact: true });
const feld = (page: Page, kennung: string) =>
  regal(page).getByRole('link', { name: new RegExp(`^${kennung.replace('.', '\\.')}, \\S`) });

test('VA-AK1 Maske Anlage zeichnet das Regal mit Regalbild: Ebenen absteigend, Plätze aufsteigend, Anzucht und Messstelle in eigenen Reihen, Felder mit Kennung, Symbol und Wort, mindestens 72 × 80', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage');
  await expect(regal(page)).toBeVisible();
  // das ältere Regal ist weg
  await expect(page.locator('.hv-regal, .hv-regal-orte, main button.hv-tile')).toHaveCount(0);

  const titel = await regal(page)
    .getByRole('list')
    .evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
  expect(titel).toEqual(['Ebene 4', 'Ebene 3', 'Ebene 2', 'Ebene 1', 'Anzucht', 'Messstelle']);
  const oben: number[] = [];
  for (const t of titel) oben.push((await fach(page, t as string).boundingBox())?.y ?? NaN);
  expect(
    [...oben].sort((a, b) => a - b),
    'Fächer stehen untereinander in dieser Reihenfolge',
  ).toEqual(oben);

  const kennungen = (name: string) => fach(page, name).locator('.hv-regalbild-kennung');
  await expect(kennungen('Ebene 4')).toHaveText(['4.1', '4.2', '4.3', '4.4', '4.5']);
  await expect(kennungen('Ebene 3')).toHaveText(['3.1', '3.2', '3.3']);
  await expect(kennungen('Ebene 2')).toHaveText(['2.1', '2.2', '2.3']);
  await expect(kennungen('Ebene 1')).toHaveText(['1.1', '1.2']);
  await expect(kennungen('Anzucht')).toHaveText(['A1', 'A2', 'A3', 'A4']);
  await expect(kennungen('Messstelle')).toHaveText(['W']);

  // 13 Gefässe, 4 Anzuchtboxen und W: je ein Feld mit Kennung, Symbol und Wort, mindestens 72 × 80
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(18);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const f of await felder.all()) {
    await expect(f.locator('.hv-regalbild-kennung')).toHaveText(/\S/);
    await expect(f.locator('svg[aria-hidden="true"]').first()).toBeVisible();
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
    const box = await f.boundingBox();
    expect(box?.width ?? 0, 'Breite').toBeGreaterThanOrEqual(72);
    expect(box?.height ?? 0, 'Höhe').toBeGreaterThanOrEqual(80);
  }
});

test('VA-AK2 Felder führen zum selben Ziel wie bisher, Zustand als Symbol und Wort, Namen mit Kennung und Zustand', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage');
  const felder = regal(page).locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(18);

  // Zustand nie nur über Farbe: Merkmal, Symbol und Wort an jedem Feld; der Name beginnt mit der Kennung
  for (const f of await felder.all()) {
    const kennung = (await f.locator('.hv-regalbild-kennung').innerText()).trim();
    expect(await f.getAttribute('data-zustand')).toMatch(/^(leer|heute|ueberfaellig|ok)$/);
    await expect(f.locator('svg[aria-hidden="true"]:not(.hv-regalbild-marke)')).toHaveCount(1);
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
    const name = (await f.getAttribute('aria-label')) ?? '';
    expect(name.startsWith(`${kennung}, `), `Name «${name}» beginnt mit der Kennung`).toBe(true);
    expect(name.length, `Name «${name}» nennt den Zustand`).toBeGreaterThan(kennung.length + 2);
  }
  // Prüfstatus als Wort (wie die Badges des älteren Regals)
  await expect(feld(page, '1.2')).toHaveAccessibleName('1.2, ruht, ohne Lösung');
  await expect(feld(page, '1.2').locator('.hv-regalbild-wort')).toHaveText('ruht');
  await expect(feld(page, 'W')).toHaveAccessibleName('W, Leitungswasser');

  // Ziele wie bisher: Gefäss und Anzuchtbox öffnen die Maske «Gefäss», W die Messmaske
  await feld(page, '2.3').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.3$/);
  await page.goto('/#/anlage');
  await feld(page, 'A1').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-A1$/);
  await page.goto('/#/anlage');
  await feld(page, 'W').click();
  await expect(page).toHaveURL(/#\/messen\/R-W$/);
});

test('VA-AK3 Eigene Aufgaben, Pflege-Intervalle und «Gefäss erfassen» bleiben erreichbar; kein waagrechter Überlauf bei 360 × 640', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage?a=R');
  await expect(regal(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Eigene Aufgaben/, level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Pflege-Intervalle/, level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Etiketten drucken', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Anlage anlegen', exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
    'kein waagrechter Überlauf',
  ).toBeLessThanOrEqual(360);
  const rahmen = await regal(page).boundingBox();
  expect(
    (rahmen?.x ?? -1) >= 0 && (rahmen?.x ?? 0) + (rahmen?.width ?? 999) <= 360,
    'Regal im Viewport',
  ).toBe(true);
  await page.getByRole('link', { name: 'Gefäss erfassen', exact: true }).click();
  await expect(page).toHaveURL(/#\/gefaess-neu\?a=R$/);
});

test('VA-AK5 Gefäss mit Lösung trägt den schmalen Fristbalken, der Name nennt Tag x von y; leer und fällig sind ohne Farbe unterscheidbar; Anlagen und Heute ohne Fristbalken', async ({
  page,
}) => {
  // 2.3: Lösung seit 12 Tagen, Wechsel alle 14 Tage; 2.1: ohne Lösung
  await oeffnen(page, '/#/anlage');
  const laeuft = feld(page, '2.3');
  await expect(laeuft).toHaveAccessibleName(/^2\.3, .*Lösung, Tag 12 von 14$/);
  const balken = laeuft.locator('.hv-frist-balken.hv-frist-schmal');
  await expect(balken).toHaveAttribute('data-frist', 'laeuft');
  await expect(balken).toHaveAttribute('aria-hidden', 'true');
  await expect(balken.locator('.hv-frist-feld')).toHaveCount(14);
  await expect(balken.locator('.hv-frist-feld-voll, .hv-frist-feld-warn')).toHaveCount(12);
  // ohne sichtbaren Text: der Balken hat keinen Titel und keine Marke
  await expect(laeuft.locator('.hv-frist-titel, .hv-frist-marke')).toHaveCount(0);
  await expect(laeuft.locator('.hv-regalbild-frist')).toHaveText('');
  // am unteren Feldrand, unter dem Wort
  const wort = await laeuft.locator('.hv-regalbild-wort').boundingBox();
  const b = await balken.boundingBox();
  const f = await laeuft.boundingBox();
  expect(b?.y ?? 0, 'Balken unter dem Wort').toBeGreaterThanOrEqual((wort?.y ?? 0) + (wort?.height ?? 0) - 1);
  expect((b?.y ?? 0) + (b?.height ?? 0), 'Balken im Feld').toBeLessThanOrEqual(
    (f?.y ?? 0) + (f?.height ?? 0),
  );
  expect(f?.width ?? 0).toBeGreaterThanOrEqual(72);
  expect(f?.height ?? 0).toBeGreaterThanOrEqual(80);

  // ohne Lösung: leere Spur, gestrichelt und hohl
  const leer = feld(page, '2.1');
  await expect(leer).toHaveAccessibleName(/, ohne Lösung$/);
  const spur = leer.locator('.hv-frist-balken.hv-frist-schmal');
  await expect(spur).toHaveAttribute('data-frist', 'leer');
  await expect(spur.locator('.hv-frist-feld')).toHaveCount(0);
  expect(await spur.evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('dashed');

  // Anzuchtbox und Messstelle haben keinen Füllzustand
  await expect(feld(page, 'A1').locator('.hv-frist-balken')).toHaveCount(0);
  await expect(feld(page, 'W').locator('.hv-frist-balken')).toHaveCount(0);
  await expect(feld(page, 'W')).toHaveAccessibleName('W, Leitungswasser');

  // «Anlagen» bleibt ohne Fristbalken und ohne Marke
  await oeffnen(page, '/#/anlagen');
  await expect(regal(page).locator('a.hv-regalbild-feld')).toHaveCount(18);
  await expect(regal(page).locator('.hv-frist-balken, .hv-regalbild-marke')).toHaveCount(0);

  // Heute ebenso: das Regalbild hinter «Alle Orte» trägt weder Fristbalken noch Marke
  await page.goto('/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await alleOrteZeigen(page);
  await expect(regal(page).locator('a.hv-regalbild-feld')).toHaveCount(18);
  await expect(page.locator('main .hv-frist-balken, main .hv-regalbild-marke')).toHaveCount(0);
});

test('VA-AK5 erreichte Frist: der Fristbalken ist höher und schraffiert, der Name nennt «Wechsel fällig»', async ({
  page,
}) => {
  // Zeitstempel drei Tage älter: Lösung in 2.3 seit 15 Tagen bei Wechsel alle 14 Tage
  await oeffnen(page, '/#/anlage', regalTeile(new Date(JETZT.getTime() - 3 * 86_400_000)));
  const faellig = feld(page, '2.3');
  await expect(faellig).toHaveAccessibleName(/Lösung, Tag 15 von 14, Wechsel fällig$/);
  const voll = faellig.locator('.hv-frist-balken.hv-frist-schmal');
  await expect(voll).toHaveAttribute('data-frist', 'faellig');
  const stil = await voll.evaluate((e) => {
    const s = getComputedStyle(e);
    return { bild: s.backgroundImage, rand: s.borderTopStyle, hoehe: e.getBoundingClientRect().height };
  });
  expect(stil.bild, 'Muster statt Fläche').toContain('repeating-linear-gradient');
  expect(stil.rand).toBe('solid');
  // höher als die laufende Frist und die leere Spur (6 dp)
  const leer = await feld(page, '2.1').locator('.hv-frist-balken.hv-frist-schmal').boundingBox();
  expect(stil.hoehe).toBeGreaterThan((leer?.height ?? 99) + 1);
});

test('VA-AK6 Marke für den Prüfstatus steht im Feld und im Namen, auch neben einer fälligen Aufgabe', async ({
  page,
}) => {
  await oeffnen(page, '/#/anlage');
  // 3.3 ist in Prüfung und hat die fällige Aufgabe «Gefäss prüfen»: das Wort zeigt die Aufgabe, die Marke den Status
  const pruefung = feld(page, '3.3');
  await expect(pruefung).toHaveAccessibleName('3.3, prüfen, überfällig, nicht geprüft, ohne Lösung');
  await expect(pruefung).toHaveAttribute('data-zustand', 'ueberfaellig');
  await expect(pruefung.locator('.hv-regalbild-wort')).toHaveText('überfällig');
  const marke = pruefung.locator('svg.hv-regalbild-marke');
  await expect(marke).toBeVisible();
  await expect(marke).toHaveAttribute('data-marke', 'nicht_geprueft');
  const m = await marke.boundingBox();
  const f = await pruefung.boundingBox();
  expect(m && f && m.x >= f.x && m.y >= f.y && m.x + m.width <= f.x + f.width, 'Marke im Feld').toBe(true);

  // ruht: andere Form, der Status steht einmal im Namen
  const ruht = feld(page, '1.2');
  await expect(ruht.locator('svg.hv-regalbild-marke')).toHaveAttribute('data-marke', 'ruht');
  await expect(ruht).toHaveAccessibleName('1.2, ruht, ohne Lösung');
  // die Formen unterscheiden sich in der Zeichnung, nicht nur in der Farbe
  expect(await marke.innerHTML()).not.toBe(await ruht.locator('svg.hv-regalbild-marke').innerHTML());

  // Gefäss in Betrieb: keine Marke
  await expect(feld(page, '2.3').locator('.hv-regalbild-marke')).toHaveCount(0);
});
