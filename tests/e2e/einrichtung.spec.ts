// Einrichtungs-Checkliste in Heute und Thema (Plan 18 Testliste; UC0-AK1, UC0-AK6). REST nachgebildet (A7),
// Datenstände aus tests/fixtures/einrichtung.ts; 360 × 640 aus der Konfiguration. Seit Entscheid 0053 (Plan 376) acht
// Punkte ohne «Messgerät kalibrieren mit Gegenprobe»; einrichtungsTeile(n) ist der Stand nach Punkt n der acht.
import { expect, test, type Page } from '@playwright/test';
import { einrichtungsTeile } from '../fixtures/einrichtung.ts';
import { authNachbilden, einrichtungZeigen, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const HELL = 'rgb(242, 245, 244)'; // --surface im hellen Thema (design-system/tokens.css)
const DUNKEL = 'rgb(17, 25, 28)'; // --surface im dunklen Thema

const TITEL = [
  'Anlage anlegen',
  'Messstift 12 h einweichen',
  'Leitungswasser-EC messen (W)',
  'Vorlagen für Box, Deckel und Platte',
  'Gefässe, Anzuchtboxen und Messstelle W erfassen',
  'Etiketten drucken und anbringen',
  'Gefässe prüfen, Schritte 1 bis 3',
  'Erste Aussaat',
];

const liste = (page: Page) => page.getByRole('list', { name: 'Einrichtung' });
// U-04 (B6): die Zeile «Punkte 1 bis n erledigt» trägt keinen Zustand; gezählt werden die acht Punkte
const zustaende = (page: Page) =>
  liste(page)
    .locator('li[data-zustand]')
    .evaluateAll((li) => li.map((e) => e.getAttribute('data-zustand')));

/** U-04 (B6): erledigte Punkte am Anfang stehen eingeklappt in einer Zeile; aufklappen zeigt sie wieder einzeln */
async function aufklappen(page: Page): Promise<void> {
  // UX1: mit fälligen Aufgaben (ab den erfassten Gefässen) ist die Einrichtung selbst eingeklappt
  await einrichtungZeigen(page);
  const zeile = liste(page).getByRole('button', { name: /^Punkte? 1( bis \d)? erledigt/ });
  await zeile.click();
  await expect(zeile).toHaveAttribute('aria-expanded', 'true');
}

async function heuteMit(page: Page, teile: () => Record<string, unknown[]>): Promise<void> {
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(page, teile);
  await page.goto('/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
}

test('UC0-AK1 acht Punkte in fester Reihenfolge, jeder hakt sich selbst ab, danach verschwindet die Liste', async ({
  page,
}) => {
  let stufe = 0;
  await heuteMit(page, () => einrichtungsTeile(stufe));
  await expect(liste(page)).toBeVisible();
  await expect(liste(page).locator('.hv-check-titel')).toHaveText(TITEL);
  await expect(page.getByRole('heading', { name: 'Einrichtung · 0 von 8 erledigt' })).toBeVisible();
  expect(await zustaende(page)).toEqual(['aktiv', ...Array(7).fill('offen')]);
  // Status nie nur über Farbe: jede Zeile hat ein benanntes Symbol
  await expect(liste(page).getByRole('img', { name: 'als Nächstes' })).toHaveCount(1);
  await expect(liste(page).getByRole('img', { name: 'offen' })).toHaveCount(7);
  await expect(liste(page)).not.toContainText(/kalibr/i);

  // Datenstand nach Punkt n: genau die ersten n Punkte erledigt (Punkt 3, der gemessene Wasserwert, hakt das
  // Einweichen mit ab, Plan 376 A5)
  for (const n of [1, 3, 4, 5, 6, 7]) {
    stufe = n;
    await page.reload();
    await expect(page.getByRole('heading', { name: `Einrichtung · ${n} von 8 erledigt` })).toBeVisible();
    await aufklappen(page);
    expect(await zustaende(page)).toEqual([
      ...Array(n).fill('erledigt'),
      'aktiv',
      ...Array(7 - n).fill('offen'),
    ]);
    await expect(liste(page).getByRole('img', { name: 'erledigt' })).toHaveCount(n);
  }

  stufe = 8;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(liste(page)).toHaveCount(0);
  // UX1 (Prüfer Runde 1): auch die eingeklappte Zeile «Einrichtung · n von 8 erledigt» ist weg
  await expect(page.getByRole('heading', { name: /^Einrichtung ·/ })).toHaveCount(0);

  // Abschluss bleibt: ein später erfasstes Gefäss in Prüfung bringt die Liste nicht zurück (A4)
  stufe = 6;
  const geladen = page.waitForResponse((r) => r.url().includes('/rest/v1/einstellung'));
  await page.reload();
  await geladen;
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(liste(page)).toHaveCount(0);
  // UX1 (Prüfer Runde 1): auch die eingeklappte Zeile «Einrichtung · n von 8 erledigt» ist weg
  await expect(page.getByRole('heading', { name: /^Einrichtung ·/ })).toHaveCount(0);
});

// seit Entscheid 0053 (Plan 376) folgt auf das Einweichen direkt Punkt 3 «Leitungswasser-EC messen (W)» (früher
// «Kalibrieren»): ohne Messstelle W öffnet er den Assistenten mit Rolle Messstelle («Messstelle W erfassen»), mit W die
// Messmaske von W («Leitungswasser messen»), checkliste.ts Punkt 3
test('UC0-AK1 der aktive Punkt öffnet seinen Ablauf: Einweichen und Leitungswasser messen', async ({
  page,
}) => {
  let teile = einrichtungsTeile(1);
  await page.clock.install();
  await heuteMit(page, () => teile);
  // Punkt 2 aktiv: Timer starten
  await liste(page).getByRole('button', { name: 'Einweichen starten' }).click();
  await expect(liste(page).getByRole('timer')).toHaveText('12:00:00');
  await page.clock.fastForward('06:00:00');
  await expect(liste(page).getByRole('timer')).toHaveText(/^6:00:0\d$/);
  await page.clock.fastForward('06:00:01');
  // einrichtungsTeile(1) hat noch keine Messstelle W
  const messstelle = liste(page).getByRole('link', { name: 'Messstelle W erfassen' });
  await expect(messstelle).toBeVisible();
  await expect(messstelle).toHaveAttribute('href', /#\/gefaess-neu\?rolle=messstelle$/);
  await expect(liste(page).getByRole('link', { name: /Kalibrier/ })).toHaveCount(0);
  await aufklappen(page);
  expect((await zustaende(page)).slice(0, 3)).toEqual(['erledigt', 'erledigt', 'aktiv']);
  // der Timer überlebt das Neuladen (absolute Endzeit im Gerätespeicher)
  await page.reload();
  await expect(liste(page).getByRole('link', { name: 'Messstelle W erfassen' })).toBeVisible();

  // mit erfasster Messstelle W führt Punkt 3 in die Messmaske von W
  teile = einrichtungsTeile(2);
  teile['platz'] = einrichtungsTeile(3)['platz'] ?? [];
  await page.goto('/#/heute');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Einrichtung · 2 von 8 erledigt' })).toBeVisible();
  await einrichtungZeigen(page);
  await liste(page).getByRole('link', { name: 'Leitungswasser messen' }).click();
  await expect(page).toHaveURL(/#\/messen\/R-W$/);
});

test('UC0-AK1 Demo-Daten haken nichts ab, Punkt 1 öffnet «Anlage anlegen»', async ({ page }) => {
  await heuteMit(page, () => einrichtungsTeile(8, 'demo'));
  await expect(page.getByRole('heading', { name: 'Einrichtung · 1 von 8 erledigt' })).toBeVisible();
  // die Vorlagen (Punkt 4) haben keine Datenart
  expect(await zustaende(page)).toEqual([
    'aktiv',
    'offen',
    'offen',
    'erledigt',
    'offen',
    'offen',
    'offen',
    'offen',
  ]);
  // Punkt 1 öffnet seit I1a-02 «Anlage anlegen» (Plan 20)
  await liste(page).getByRole('link', { name: 'Anlage anlegen' }).click();
  await expect(page).toHaveURL(/#\/anlage\/neu$/);
});

test('UC0-AK1 Punkt 8 öffnet seit I1a-06 Säen', async ({ page }) => {
  // Vorlagen haben seit I1a-03 einen Ablauf (Plan 19), Gefässe seit I1a-04 (Plan 21), Etiketten seit I1a-05 (Plan 22),
  // «Erste Aussaat» seit I1a-06 (Plan 23): kein Punkt zeigt mehr «Ablauf folgt»; seit Entscheid 0053 Punkte 4 bis 8
  await heuteMit(page, () => einrichtungsTeile(7));
  await expect(page.getByRole('heading', { name: 'Einrichtung · 7 von 8 erledigt' })).toBeVisible();
  await einrichtungZeigen(page);
  await expect(liste(page).getByText('Ablauf folgt mit einer der nächsten Versionen')).toHaveCount(0);
  await liste(page).getByRole('link', { name: 'Aussaat erfassen' }).click();
  await expect(page).toHaveURL(/#\/saeen$/);
  await expect(page.getByRole('heading', { name: 'Säen', level: 1 })).toBeVisible();
});

test('UC0-AK1 Punkt 6 öffnet seit I1a-05 die Etiketten der Anlage', async ({ page }) => {
  await heuteMit(page, () => einrichtungsTeile(5));
  await expect(page.getByRole('heading', { name: 'Einrichtung · 5 von 8 erledigt' })).toBeVisible();
  await einrichtungZeigen(page);
  await expect(liste(page).getByText('Ablauf folgt mit einer der nächsten Versionen')).toHaveCount(0);
  await liste(page).getByRole('link', { name: 'Etiketten drucken' }).click();
  await expect(page).toHaveURL(/#\/etiketten\?a=R$/);
  await expect(page.getByRole('heading', { name: 'Etiketten', level: 1 })).toBeVisible();
});

test('UC0-AK1 Punkt 4 öffnet seit I1a-03 die Vorlagen', async ({ page }) => {
  await heuteMit(page, () => einrichtungsTeile(3));
  await expect(page.getByRole('heading', { name: 'Einrichtung · 3 von 8 erledigt' })).toBeVisible();
  await einrichtungZeigen(page);
  await liste(page).getByRole('link', { name: 'Vorlagen erfassen' }).click();
  await expect(page).toHaveURL(/#\/vorlagen$/);
  await expect(page.getByRole('heading', { name: 'Vorlagen', level: 1 })).toBeVisible();
});

test('UC0-AK6 Thema standardmässig Hell, auch bei dunklem Systemmodus', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // ohne Sitzung: Anmeldung
  await page.goto('/#/heute');
  await expect(page.getByRole('button', { name: 'Anmelden' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', HELL);
  // mit Sitzung und Bündel ohne Einstellung: Heute bleibt hell
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(page, () => einrichtungsTeile(0));
  await page.reload();
  await expect(liste(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', HELL);
});

test('UC0-AK6 Einstellung «hell» bleibt hell, «dunkel» und «wie System» folgen der Einstellung', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  let thema = 'hell';
  await heuteMit(page, () => ({ ...einrichtungsTeile(0), einstellung: [{ id: 'e1', thema }] }));
  await expect(liste(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  thema = 'dunkel';
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', DUNKEL);
  thema = 'system';
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
