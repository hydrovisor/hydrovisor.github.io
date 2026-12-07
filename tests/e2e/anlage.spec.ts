// Anlage, Regalbild und Maske «Gefäss» (Plan 20 Testliste; UC1-AK1, AK2, AK4, AK5). REST nachgebildet (Plan 18 A7),
// Regal R aus tests/fixtures/regal.ts; 360 × 640 aus der Konfiguration.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { regalTeile, vereinen, weitereAnlage, type Teile } from '../fixtures/regal.ts';
import { alleOrteZeigen } from './heute-orte.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const JETZT = new Date('2026-12-10T08:00:00Z');

async function mitDaten(
  page: Page,
  start: Teile,
  pfad: string,
): Promise<{ geschrieben: [string, Record<string, unknown>][] }> {
  const daten: Teile = structuredClone(start);
  const geschrieben: [string, Record<string, unknown>][] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        geschrieben.push([tabelle, z]);
        (daten[tabelle] ??= []).push({ storniert_am: null, aktiv: true, ...z });
      }
    },
  );
  // feste Uhr: Lösungsalter und Pflanzdauer sind Kalendertage in Zürich (G2), unabhängig von Laufzeit und Sommerzeit
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  return { geschrieben };
}

/** unterer Rand liegt im Viewport (ohne Scrollen sichtbar) */
async function ohneScrollen(page: Page, ort: Locator): Promise<void> {
  const box = await ort.boundingBox();
  const hoehe = page.viewportSize()?.height ?? 0;
  expect((box?.y ?? Infinity) + (box?.height ?? 0), 'unterer Rand im Viewport').toBeLessThanOrEqual(hoehe);
}

test('UC1-AK1 Übersicht mit 13 Gefässen, 4 Anzuchtboxen und W als Regalbild, Felder mindestens 72 × 80, ohne Scrollen bei 360 × 780', async ({
  page,
}) => {
  // seit #355 zeichnet der Baustein Regalbild das Regal (Fächer je Ebene, Anzucht und Messstelle in eigenen Reihen,
  // Kennung 20 sp); «ohne Scrollen» gilt wie bei der Maske «Gefäss» (#343) für den Honor-Viewport 360 × 780
  await page.setViewportSize({ width: 360, height: 780 });
  await mitDaten(page, regalTeile(JETZT), '/#/anlage');
  const regal = page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true });
  await expect(regal).toBeVisible();
  expect(
    await regal.getByRole('list').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label'))),
  ).toEqual(['Ebene 4', 'Ebene 3', 'Ebene 2', 'Ebene 1', 'Anzucht', 'Messstelle']);
  await expect(regal.getByRole('list', { name: 'Anzucht' }).locator('.hv-regalbild-kennung')).toHaveText([
    'A1',
    'A2',
    'A3',
    'A4',
  ]);
  await expect(regal.getByRole('list', { name: 'Ebene 4' }).locator('.hv-regalbild-kennung')).toHaveText([
    '4.1',
    '4.2',
    '4.3',
    '4.4',
    '4.5',
  ]);
  await expect(regal.getByRole('list', { name: 'Messstelle' }).locator('.hv-regalbild-kennung')).toHaveText([
    'W',
  ]);

  const felder = regal.locator('a.hv-regalbild-feld');
  await expect(felder).toHaveCount(18);
  for (const k of await felder.all()) {
    const box = await k.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(72);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(80);
    await ohneScrollen(page, k);
  }
  // kein seitliches Scrollen; unter dem Regalbild dürfen Angaben und «Anlage anlegen» folgen
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // Tipp auf 2.3 öffnet die Maske «Gefäss», W die Messmaske
  await regal.getByRole('link', { name: /^2\.3,/ }).click();
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.3$/);
  await page.goto('/#/anlage');
  await regal.getByRole('link', { name: /^W,/ }).click();
  await expect(page).toHaveURL(/#\/messen\/R-W$/);
});

test('UC1-AK2 Maske Gefäss: Kopf, Zustand und Hauptknopf ohne Scrollen; Pflanzdauer, Phase, Zielbereich, Dosis je Komponente', async ({
  page,
}) => {
  // seit #343 (VG-AK4) gilt «ohne Scrollen» für den Honor-Viewport 360 × 780; der Kopf zeigt Messanzeigen, den
  // Fristbalken der Lösung und die Pflanzen im Lochbild statt der Textzeilen
  await page.setViewportSize({ width: 360, height: 780 });
  await mitDaten(page, regalTeile(JETZT), '/#/gefaess/R-2.3');
  const kopf = page.getByRole('heading', { name: '2.3', level: 1 });
  await expect(kopf).toBeVisible();
  await expect(page.getByText('Anlage R · DWC · 9 l')).toBeVisible();
  const zustand = page.getByRole('region', { name: 'Zustand' });
  await expect(zustand.getByText('Lösung · Tag 12 von 14')).toBeVisible();
  await expect(zustand.getByText('pH 5.8–6.3 · EC 1.0–1.4 · 18–22 °C')).toBeVisible();
  for (const name of [
    'pH 6.40, Zielbereich 5.8–6.3, Knapp daneben',
    'EC 1.45, Zielbereich 1.0–1.4, Knapp daneben',
    '°C 20.5, Zielbereich 18–22, Im grünen Bereich',
  ])
    await expect(zustand.getByRole('img', { name, exact: true })).toBeVisible();
  await expect(zustand.getByText('Grow 2.33 · Micro 1.56 · Bloom 0.78 ml/L')).toBeVisible();
  const satz = zustand.getByRole('list', { name: 'Pflanzen' }).getByRole('listitem');
  await expect(satz).toHaveCount(1);
  await expect(satz).toContainText('Lollo Rossa');
  await expect(satz).toContainText('Wachstum · Tag 30');
  await expect(
    zustand.getByRole('group', { name: 'Deckel' }).getByRole('button', { name: /belegt/ }),
  ).toHaveCount(3);
  const haupt = page.getByRole('link', { name: /Messen$/ });
  await expect(haupt).toBeVisible();
  for (const ort of [kopf, zustand, haupt]) await ohneScrollen(page, ort);
  expect((await haupt.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(72);
  // darunter der Verlauf (darf scrollen): seit #346 Kurven, die Zahlenreihe liegt hinter «Alle Werte anzeigen»
  await page.getByRole('button', { name: 'Alle Werte anzeigen' }).click();
  const verlauf = page.getByRole('table');
  await expect(verlauf.getByRole('row')).toHaveCount(5);
  await expect(verlauf.getByText('Ansatz')).toBeVisible();
  await haupt.click();
  await expect(page).toHaveURL(/#\/messen\/R-2\.3$/);
});

// Die Demo-Gefässe der lokalen Datenbank erhalten von anderen Tests Messungen; darum mit festen Daten (#346)
test('VV-AK2 ein Gefäss mit einer Messung zeigt keine Kurve und die offene Tabelle', async ({ page }) => {
  const teile = regalTeile(JETZT);
  teile['messung'] = (teile['messung'] ?? []).slice(-1);
  await mitDaten(page, teile, '/#/gefaess/R-2.3');
  const abschnitt = page.locator('section[aria-labelledby="verlauf-titel"]');
  await expect(abschnitt.getByRole('table')).toBeVisible();
  await expect(abschnitt.getByRole('heading', { level: 2 })).toHaveText(/^Verlauf$/);
  // Zeilen mit einem pH-Wert (das Datum «10.12.» zählt nicht)
  await expect(
    abschnitt.locator('tbody tr').filter({ has: page.locator('td', { hasText: /^\d\.\d\d$/ }) }),
  ).toHaveCount(1);
  await expect(abschnitt.getByRole('img')).toHaveCount(0);
  await expect(abschnitt.locator('.hv-verlaufskurve')).toHaveCount(0);
  await expect(abschnitt.getByRole('button', { name: /Alle Werte/ })).toHaveCount(0);
  await expect(abschnitt.getByText('Letztes Ereignis')).toHaveCount(0);
});

test('UC1-AK4 kein Status nur über Farbe in Übersicht und Gefäss', async ({ page }) => {
  await mitDaten(page, regalTeile(JETZT), '/#/anlage');
  // seit #355 Felder des Regalbilds: Zustand als Symbol und Wort
  const regal = page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true });
  // 3.3 ist in Prüfung: das Feld zeigt die fällige Aufgabe «Gefäss prüfen» der Prüfstatus steht als Marke und im Namen (Entscheid 0045)
  const pruefen = regal.getByRole('link', { name: /^3\.3, prüfen, überfällig, nicht geprüft/ });
  await expect(pruefen.getByText('überfällig')).toBeVisible();
  await expect(pruefen).toHaveAttribute('data-zustand', 'ueberfaellig');
  await expect(regal.getByRole('link', { name: /^1\.2,/ }).getByText('ruht')).toBeVisible();
  for (const f of await regal.locator('a.hv-regalbild-feld').all()) {
    await expect(f.locator('.hv-regalbild-wort')).toHaveText(/\S/);
    await expect(f.locator('svg[aria-hidden="true"]:not(.hv-regalbild-marke)')).toHaveCount(1);
  }

  await page.goto('/#/gefaess/R-2.3');
  // seit #343 steht die Bewertung je Messanzeige als Symbol und Wort (VG-AK1)
  const bewertung = page
    .getByRole('region', { name: 'Zustand' })
    .getByRole('img', { name: /^pH .*Knapp daneben$/ });
  await expect(bewertung.locator('.hv-tile-status')).toHaveText('Knapp daneben');
  await expect(bewertung.locator('.hv-status-icon')).toHaveCount(1);
  await page.goto('/#/gefaess/R-3.3');
  // Prüfstatus als Wort im Kopf (Plan 343 A7)
  await expect(page.locator('header.hv-gefaess-kopf').getByText('nicht geprüft')).toBeVisible();
});

test('UC1-AK5 zweite echte Anlage T anlegen: R unverändert, Heute gruppiert erst danach; X und Y gruppieren nicht', async ({
  page,
}) => {
  const start = vereinen(regalTeile(JETZT), weitereAnlage('X', 'demo'), weitereAnlage('Y', 'test'));
  const { geschrieben } = await mitDaten(page, start, '/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  // Plan 334 (Stufe 2c): das Orte-Raster ist mit fälligen Aufgaben eingeklappt
  await alleOrteZeigen(page);
  // seit #345 je Anlage ein Regalbild; das Feld trägt die Kennung ohne Kürzel
  await expect(
    page.getByRole('group', { name: 'Regalbild Anlage X' }).getByRole('link', { name: /^2\.3,/ }),
  ).toBeVisible();
  // eine echte Anlage mit Demo X und Test Y: keine Gruppen
  await expect(page.getByRole('heading', { level: 2, name: /^Anlage / })).toHaveCount(0);

  // seit N1 (Entscheid 0025) über die Leiste unten: «Anlagen», dann die Anlage-Maske von R
  await page
    .getByRole('navigation', { name: 'Hauptnavigation' })
    .getByRole('link', { name: 'Anlagen', exact: true })
    .click();
  await page.getByRole('link', { name: 'Anlage R öffnen', exact: true }).click();
  await page.getByRole('link', { name: 'Anlage anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Anlage anlegen', level: 1 })).toBeVisible();
  await page.getByLabel('Name', { exact: true }).fill('Zweites Regal');
  await page.getByLabel('Kürzel', { exact: true }).fill('R');
  await page.getByRole('button', { name: 'Anlage speichern' }).click();
  await expect(page.getByText('Kürzel R ist schon vergeben.')).toBeVisible();
  expect(geschrieben).toHaveLength(0);
  await page.getByLabel('Kürzel', { exact: true }).fill('t');
  // Anzahl Ebenen per Drehrad (#147)
  await page
    .getByRole('listbox', { name: 'Anzahl Ebenen' })
    .getByRole('option', { name: '2', exact: true })
    .click();
  await page.getByRole('button', { name: 'Anlage speichern' }).click();
  await expect(page).toHaveURL(/#\/anlage\?a=T$/);
  await expect(page.getByRole('heading', { name: 'Anlage T', level: 1 })).toBeVisible();

  // geschrieben: eine Anlage T (echt) und zwei Bereiche, nichts an R
  expect(geschrieben.map(([t]) => t)).toEqual(['anlage', 'bereich', 'bereich']);
  const t = geschrieben[0]?.[1] ?? {};
  expect(t).toMatchObject({ kuerzel: 'T', datenart: 'echt', name: 'Zweites Regal' });
  expect(geschrieben.slice(1).every(([, z]) => z['anlage_id'] === t['id'])).toBe(true);
  expect(geschrieben.some(([, z]) => z['anlage_id'] === start['anlage']?.[0]?.['id'])).toBe(false);

  // Kennungen von R unverändert: das Regalbild von R zeigt dieselben 18 Orte
  await page.getByRole('link', { name: 'R', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'Regalbild Indoor-Regal', exact: true }).locator('a.hv-regalbild-feld'),
  ).toHaveCount(18);

  // Heute gruppiert jetzt nach Anlage: R zuerst, Demo X und Test Y je in ihrer Gruppe
  await page.goto('/#/heute');
  await alleOrteZeigen(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Anlage R · Indoor-Regal' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Anlage X · Anlage X' })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Anlage R' }).getByRole('link', { name: /^2\.3,/ }),
  ).toBeVisible();
});
