// Plan 205 (Entscheid 0023): Säen, Schritt 1 nach Gemüse. Fixture tests/fixtures/saeen.ts: Salat (Lollo Rossa,
// Eichblatt; Kulturformen Babyleaf, Schnitt, Kopf, Vorgabe Kopf), Tomate (Ochsenherz), Chili (Cayenne), Petersilie
// (Mooskrause), Rucola. Ohne Satz in 2.3, damit keine Sorte «Wie letztes Mal» trägt. Feste Uhr 7.1.2027, 360 × 640.
import { expect, test, type Page } from '@playwright/test';
import { saatTeile, SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import type { Teile } from '../fixtures/regal.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { gemueseKachel, sorteOeffnen, sortenZeile, sorteWaehlen } from './sortenwahl-hilfe.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');

async function oeffnen(
  page: Page,
  anpassen?: (t: Teile) => void,
): Promise<[string, Record<string, unknown>][]> {
  const daten: Teile = structuredClone(saatTeile(JETZT, { ohneSatzIn23: true }));
  anpassen?.(daten);
  const geschrieben: [string, Record<string, unknown>][] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        geschrieben.push([tabelle, z]);
        zeileAufnehmen(daten, tabelle, z, JETZT);
      }
    },
    () => undefined,
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/saeen?box=R-A1');
  await expect(page.getByRole('heading', { name: 'Säen', level: 1 })).toBeVisible();
  return geschrieben;
}

const knopf = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Salat mit botanischem Namen, Vollständigkeit und Erntewerten Kopf (nur in diesem Test, die Fixture bleibt) */
function salatMitWissen(t: Teile): void {
  for (const a of t['art'] ?? []) if (a['art_id'] === 'lactuca_sativa') a['name_wiss'] = 'Lactuca sativa L.';
  t['v_vollstaendigkeit'] = [{ sorte_id: SORTE.lollo, vollstaendig: false, fehlende_groessen: 3 }];
  t['art_kulturform'] = [
    {
      art_id: 'lactuca_sativa',
      kulturform: 'kopf',
      ernteart: 'einmalig',
      ernte_ab_d: 24,
      kulturdauer_typisch_d: 35,
      gueltig_bis: null,
    },
  ];
}

test('SW1-AK2 Kacheln je Gemüse, Sorten mit gemeinsamen Angaben und «Alle Gemüse», eine Sorte öffnet direkt das Detail', async ({
  page,
}) => {
  await oeffnen(page);
  const kacheln = page.getByRole('group', { name: 'Gemüse' }).getByRole('button');
  // Start aus A1 (Lichtkeimer): seit #323 (Entscheid 0042, BZ-AK2) Gemüse mit passender Keimart zuerst
  await expect(kacheln).toHaveText([/^Rucola/, /^Salat/, /^Tomate/, /^Chili/, /^Petersilie/]);
  await expect(gemueseKachel(page, 'Salat')).toContainText('2 Sorten');
  for (const k of await kacheln.all())
    expect((await k.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(68);

  await gemueseKachel(page, 'Salat').click();
  await expect(page.getByRole('heading', { name: 'Salat', level: 2 })).toBeVisible();
  await expect(page.getByText(/^Für alle 2 Sorten: Lichtkeimer · /)).toBeVisible();
  await expect(page.locator('.hv-sortenzeile-titel')).toHaveText(['Eichblatt', 'Lollo Rossa']);
  await knopf(page, 'Alle Gemüse').click();
  await expect(kacheln).toHaveCount(5);

  // Tomate hat eine Sorte: direkt das Detail, zurück zu allen Gemüsen
  await gemueseKachel(page, 'Tomate').click();
  await expect(page.getByRole('heading', { name: 'Ochsenherz', level: 2 })).toBeVisible();
  await knopf(page, 'Zurück zu allen Gemüsen').click();
  await expect(kacheln).toHaveCount(5);
});

test('SW1-AK3 Detail mit Platzhalter, «Alle Angaben» mit botanischem Namen und Faktenliste, fehlende Werte als Text statt leerem Feld', async ({
  page,
}) => {
  await oeffnen(page, salatMitWissen);
  await sorteOeffnen(page, 'Salat', 'Lollo Rossa');
  await expect(page.getByRole('img', { name: 'Noch kein Tütenfoto' })).toBeVisible();
  await expect(page.getByText('Salat · Blattkultur')).toBeVisible();
  const fakten = page.getByRole('definition');
  const begriffe = page.getByRole('term');
  // Plan 401: die Faktenliste steht hinter «Alle Angaben», der botanische Name ist ihre erste Zeile
  await expect(begriffe).toHaveCount(0);
  await knopf(page, 'Alle Angaben anzeigen').click();
  await expect(begriffe).toHaveText([
    'Botanisch',
    'Keimung',
    'Keimtemperatur',
    'Keimdauer',
    'Saatmenge',
    'Umsetzen',
    'Packung',
    'Bezug',
    'Wissen',
  ]);
  await expect(fakten.nth(0)).toHaveText('Lactuca sativa L.');
  // Fachbegriff nie allein: Lichtkeimer mit Erklärung
  await expect(fakten.nth(1)).toHaveText(/^Lichtkeimer.*braucht Licht zum Keimen/);
  await expect(fakten.nth(2)).toHaveText(/^15\u2060–\u206020\s°C\s*meist 18\s°C$/);
  await expect(fakten.nth(3)).toHaveText(/^2\u2060–\u20607\sTage\s*meist 4 Tage$/);
  await expect(fakten.nth(4)).toContainText('1 Samen je Schwamm');
  await expect(fakten.nth(5)).toHaveText('ab Tag 21 nach der Saat');
  await expect(fakten.nth(6)).toContainText('gekauft 20.11.2026');
  // Plan 215 Abweichung 5: das Säen-Detail zeigt keinen Bestand in Korn
  await expect(fakten.nth(6)).not.toContainText('Korn');
  // ohne Shop-Link: Text statt leerem Feld; Wissen mit Wort und Zahl der Lücken
  await expect(fakten.nth(7)).toHaveText('keine Angabe');
  await expect(fakten.nth(8)).toHaveText(/^unvollständig\s*3 Angaben fehlen noch$/);
  // im Detail kein «Weiter», sondern «Weitere» und «Diese säen»
  await expect(knopf(page, 'Weiter')).toHaveCount(0);
  await expect(knopf(page, 'Weitere Sorte wählen')).toBeVisible();
  await expect(knopf(page, 'Diese säen')).toBeVisible();

  // Eichblatt ohne Zeile in v_vollstaendigkeit: «nicht bekannt» statt leerem Feld
  await knopf(page, 'Zurück zu Salat').click();
  await sorteOeffnen(page, 'Salat', 'Eichblatt');
  await knopf(page, 'Alle Angaben anzeigen').click();
  await expect(fakten.nth(8)).toHaveText('nicht bekannt');
  await expect(page.locator('.hv-fakten-offen')).not.toHaveCount(0);
});

test('SW1-AK4 Kulturform als Vorgabe, «Kulturform ändern» nur bei mehreren Formen, Wahl ändert die Saatmenge und den Satz', async ({
  page,
}) => {
  const geschrieben = await oeffnen(page, salatMitWissen);
  await sorteOeffnen(page, 'Tomate', 'Ochsenherz');
  const block = page.locator('.hv-kulturform');
  await expect(block).toContainText('Dauerkultur Frucht');
  await expect(block).toContainText('Vorgabe');
  await expect(knopf(page, 'Kulturform ändern')).toHaveCount(0);
  await knopf(page, 'Zurück zu allen Gemüsen').click();

  await sorteOeffnen(page, 'Salat', 'Lollo Rossa');
  await expect(block.locator('.hv-kulturform-titel')).toHaveText('Kopf Vorgabe');
  await expect(block).toContainText('die ganze Pflanze wächst aus und wird einmal geerntet');
  // Erntewerte aus art_kulturform
  await expect(block).toContainText('einmal ernten, erste Ernte ab etwa Tag 24, fertig nach etwa 35 Tagen');
  await knopf(page, 'Kulturform ändern').click();
  const formen = page.getByRole('group', { name: 'Kulturform wählen' }).getByRole('button');
  await expect(formen).toHaveCount(3);
  await expect(page.getByRole('button', { name: /^Kopf · Vorgabe/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Schnitt/ }).click();
  await expect(block.locator('.hv-kulturform-titel')).toHaveText('Schnitt geändert');
  await expect(page.getByRole('list', { name: 'Steckbrief Lollo Rossa' })).toContainText(
    '3 Samen je Schwamm',
  );
  await knopf(page, 'Alle Angaben anzeigen').click();
  await expect(page.getByRole('definition').filter({ hasText: 'für Schnitt' })).toContainText(
    '3 Samen je Schwamm',
  );

  await knopf(page, 'Weitere Sorte wählen').click();
  await expect(sortenZeile(page, 'Lollo Rossa')).toContainText('gewählt · Schnitt');
  await expect(page.getByLabel('Gewählte Sorten')).toHaveText('Gewählt: Salat Lollo Rossa (Schnitt)');
  await knopf(page, 'Weiter').click();
  // Plan 323: kein Knopf «Ziel später»; ohne Zieltöpfe trägt die Satzkarte in Schritt 2 «Ziel später»
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(knopf(page, 'Ziel später')).toHaveCount(0);
  await expect(page.getByText('Salat Lollo Rossa · Schnitt · Ziel später')).toBeVisible();
  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  const satz = geschrieben.filter(([t]) => t === 'satz').map(([, z]) => z);
  expect(satz[0]?.['kulturform']).toBe('schnitt');
});

test('SW1-AK5 Zeile «Gewählt» nennt alle gewählten Sorten, «Abwählen» im Detail entfernt eine, «Weiter» führt zu Schritt 2', async ({
  page,
}) => {
  await oeffnen(page);
  await expect(knopf(page, 'Weiter')).toBeDisabled();
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa');
  // weitere Salate: die Sortenliste bleibt offen (Plan 205 A1)
  await expect(page.getByRole('heading', { name: 'Salat', level: 2 })).toBeVisible();
  await sorteWaehlen(page, 'Salat', 'Eichblatt');
  await sorteWaehlen(page, 'Chili', 'Cayenne');
  // Chili hat eine Sorte: zurück zu den Kacheln, die Kachel zeigt «1 gewählt»
  await expect(gemueseKachel(page, 'Chili')).toContainText('1 gewählt');
  await expect(gemueseKachel(page, 'Salat')).toContainText('2 gewählt');
  const zeile = page.getByLabel('Gewählte Sorten');
  await expect(zeile).toHaveText(
    'Gewählt: Salat Lollo Rossa (Kopf), Salat Eichblatt (Kopf), Chili Cayenne (Dauerkultur Frucht)',
  );
  // alle Kacheln bleiben ohne Scrollen sichtbar (360 × 640)
  for (const k of await page.getByRole('group', { name: 'Gemüse' }).getByRole('button').all())
    expect(((await k.boundingBox())?.y ?? 999) + ((await k.boundingBox())?.height ?? 0)).toBeLessThanOrEqual(
      640 - 84,
    );

  // im Detail abwählen
  await sorteOeffnen(page, 'Salat', 'Eichblatt');
  await knopf(page, 'Abwählen').click();
  await expect(knopf(page, 'Weitere Sorte wählen')).toBeVisible();
  await knopf(page, 'Zurück zu Salat').click();
  await expect(zeile).toHaveText('Gewählt: Salat Lollo Rossa (Kopf), Chili Cayenne (Dauerkultur Frucht)');
  await knopf(page, 'Alle Gemüse').click();
  await expect(gemueseKachel(page, 'Salat')).toContainText('1 gewählt');

  await knopf(page, 'Weiter').click();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  // «Zurück» aus Schritt 2 zeigt wieder die Kacheln, nicht das Detail der letzten Sorte (Runde 1 Befund 7)
  await knopf(page, 'Zurück').click();
  await expect(gemueseKachel(page, 'Salat')).toContainText('1 gewählt');
  await expect(page.getByLabel('Gewählte Sorten')).toHaveText(
    'Gewählt: Salat Lollo Rossa (Kopf), Chili Cayenne (Dauerkultur Frucht)',
  );
});
