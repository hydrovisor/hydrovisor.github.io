// Gefäss mit Messanzeigen, Fristbalken und Pflanzen im Lochbild (Issue #343, Plan 343; VG-AK1 bis VG-AK4).
// Lokale Datenbank mit den Demo-Daten und dem Testkonto (konto.ts; vorher npm run seed -- --ziel lokal und
// npm run demo -- --laden am selben Tag), ohne injizierte Uhr. Demo X-2.3: Lösung seit 12 Tagen bei Intervall 14,
// Deckel 3 + 3 mit je zwei Lollo Rossa Loka und Roxette im Wachstum, Zielbereich aus den Pflanzen pH 5.6–6.0;
// X-1.2 ist leer.
import type { Page } from '@playwright/test';
import { expect, test } from './konto.ts';

const STATUS = '(Im grünen Bereich|Knapp daneben|Ausserhalb|nicht bewertet)';

async function oeffnen(page: Page, code: string) {
  await page.goto(`/#/gefaess/${code}`);
  const zustand = page.locator('section[aria-label="Zustand"]');
  await expect(zustand).toBeVisible({ timeout: 15_000 });
  return zustand;
}

test('VG-AK1 Gefäss X-2.3 zeigt drei Messanzeigen mit Namen aus Wert, Zielbereich und Status; keine Textzeile «pH … · EC … · … °C» im Kopf', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  const zustand = await oeffnen(page, 'X-2.3');
  const anzeigen = zustand.getByRole('img');
  await expect(anzeigen).toHaveCount(3);
  await expect(anzeigen.nth(0)).toHaveAccessibleName(
    new RegExp(`^pH \\d\\.\\d\\d, Zielbereich 5\\.6–6\\.0, ${STATUS}$`),
  );
  await expect(anzeigen.nth(1)).toHaveAccessibleName(
    new RegExp(`^EC \\d\\.\\d\\d, Zielbereich 1\\.2–1\\.5, ${STATUS}$`),
  );
  await expect(anzeigen.nth(2)).toHaveAccessibleName(
    new RegExp(`^°C \\d\\d\\.\\d, Zielbereich \\d\\d–\\d\\d, ${STATUS}$`),
  );
  for (const a of await anzeigen.all()) {
    // Skala mit Zielband und Marke des Werts wie in der Messmaske, Statuswort sichtbar
    await expect(a.locator('.hv-tile-spur-band')).toHaveCount(1);
    await expect(a.locator('.hv-tile-spur-neu')).toHaveCount(1);
    await expect(a.locator('.hv-tile-status')).toHaveText(new RegExp(`^${STATUS}$`));
  }
  // vom Kopf bis zur Haupttaste keine Fliesstextzeile der Messung
  const kopf = (await page.locator('header.hv-gefaess-kopf').innerText()) + ' ' + (await zustand.innerText());
  expect(kopf.replace(/\s+/g, ' ')).not.toMatch(/pH \d\.\d\d · EC \d\.\d\d · \d\d\.\d °C/);
});

test('VG-AK2 Alter der Lösung als Balken «Tag 12 von 14» mit Marke aus Symbol und Wort; leeres Gefäss ohne Balken', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  const zustand = await oeffnen(page, 'X-2.3');
  const frist = zustand.locator('.hv-frist');
  await expect(frist).toHaveCount(1);
  await expect(frist).toContainText('Lösung · Tag 12 von 14');
  await expect(frist.locator('.hv-frist-balken .hv-frist-feld')).toHaveCount(14);
  await expect(frist.locator('.hv-frist-feld-voll, .hv-frist-feld-warn')).toHaveCount(12);
  const marke = frist.locator('.hv-frist-marke');
  await expect(marke).toHaveText('Wechsel in 2 Tagen');
  await expect(marke.locator('svg')).toHaveCount(1);
  expect((await zustand.innerText()).replace(/\s+/g, ' ')).not.toContain('Lösung 12/14 Tage');

  const leer = await oeffnen(page, 'X-1.2');
  await expect(leer.getByText('leer · bereit')).toBeVisible();
  await expect(leer.locator('.hv-frist')).toHaveCount(0);
});

test('VG-AK3 Lochbild mit vier belegten Löchern und Kürzel; Tipp auf ein belegtes Loch führt über «Pflanze öffnen» zur Pflanze; Legende nennt Sorte, Phase und Tag', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  const zustand = await oeffnen(page, 'X-2.3');
  // ein Lochbild je Maske
  await expect(page.getByRole('group', { name: 'Deckel' })).toHaveCount(1);
  const deckel = zustand.getByRole('group', { name: 'Deckel' });
  await expect(deckel.getByRole('button')).toHaveCount(6);
  const belegt = deckel.getByRole('button', { name: /belegt/ });
  await expect(belegt).toHaveCount(4);
  const kuerzel = await belegt.allInnerTexts();
  expect(kuerzel.map((k) => k.trim()).sort()).toEqual(['LR', 'LR', 'Ro', 'Ro']);
  await expect(zustand.getByText('Deckel · 4 von 6 belegt')).toBeVisible();

  const legende = zustand.getByRole('list', { name: 'Pflanzen' }).getByRole('listitem');
  await expect(legende).toHaveCount(2);
  await expect(legende.nth(0)).toContainText('LR');
  await expect(legende.nth(0)).toContainText('Salat Lollo Rossa Loka');
  await expect(legende.nth(0)).toContainText(/Wachstum · Tag \d+/);
  await expect(legende.nth(1)).toContainText('Ro');
  await expect(legende.nth(1)).toContainText('Roxette');
  await expect(legende.nth(1)).toContainText(/Wachstum · Tag \d+/);
  // die Textliste «2 × … · seit 40 Tagen» entfällt
  expect((await zustand.innerText()).replace(/\s+/g, ' ')).not.toMatch(/\d × .* · seit \d+ Tagen/);

  // das erste belegte Loch trägt eine Lollo Rossa Loka: die Pflanzenansicht nennt dieselbe Sorte
  await expect(belegt.first()).toHaveAccessibleName(/Salat Lollo Rossa Loka/);
  await belegt.first().click();
  // seit #390 (Entscheid 0058 Punkt 8) zeigt der Tipp das Loch in der Leiste unten; dort «Pflanze öffnen»
  await page
    .getByRole('region', { name: 'Auswahl', exact: true })
    .getByRole('link', { name: 'Pflanze öffnen' })
    .click();
  await expect(page).toHaveURL(/#\/pflanze\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: 'Pflanze', level: 1 })).toBeVisible();
  await expect(page.locator('main')).toContainText('Salat Lollo Rossa Loka');
  await expect(page.locator('main')).not.toContainText('Roxette');
});

test('VG-AK4 Kopf bis und mit Haupttaste bei 360 × 780 ohne Scrollen; kein waagrechtes Scrollen bei 360 × 640', async ({
  page,
  konto,
}) => {
  await konto.anmelden(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await oeffnen(page, 'X-2.3');
  // die Haupttaste, nicht die gleichnamige Taste einer offenen Aufgabe
  const haupt = page.locator('main a.hv-gefaess-haupt');
  await expect(haupt).toHaveText(/^(Jetzt: )?Messen$/);
  await expect(haupt).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const box = await haupt.boundingBox();
  expect((box?.y ?? Infinity) + (box?.height ?? 0), 'unterer Rand der Haupttaste').toBeLessThanOrEqual(780);
  expect(box?.height ?? 0, 'Haupttaste in Regal-Grösse').toBeGreaterThanOrEqual(68);
  const breite = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await breite()).toBeLessThanOrEqual(360);

  await page.setViewportSize({ width: 360, height: 640 });
  await oeffnen(page, 'X-2.3');
  expect(await breite()).toBeLessThanOrEqual(360);
  // auch der Deckelrahmen scrollt nicht waagrecht (keine Wischgeste am Regal)
  const rahmen = page.locator('.hv-deckel-rahmen');
  expect(await rahmen.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});
