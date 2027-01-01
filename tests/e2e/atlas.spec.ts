// Zweite echte Anlage «Atlas» in Heute und Säen (Issue #327, Plan 327 AK-Tabelle AT-AK7 und AT-AK8, Punkte 2 und 5,
// A9; Konzept 5.1, 5.8 E46). REST und Auth über page.route nachgebildet (tests/e2e/rest.ts, wie anlage.spec.ts UC1-AK5
// und saeen-box-zuerst.spec.ts); feste Uhr Sa 9.1.2027 09:00 Zürich; 360 × 640 aus der Konfiguration. Teile aus
// tests/unit/atlas-fixture.ts (Regal R mit Boxen, Anlage AT mit Gefäss AT-1.1, Deckel 6, 5, 6 mit 40-mm-Töpfen).
// Die Claude API wird nicht berührt. Keine Personendaten.
//
// Erwartete Oberfläche (Plan 327 Punkt 2 und 5, «Vertrag für neue Namen»; vom Testentwickler festgelegt, wo offen):
// - Anlagenauswahl: Baustein Choice mit Segmenten, Gruppe role=group mit aria-label «Anlage», Optionen als Knöpfe
//   mit dem Namen des Kürzels («R», «AT») und aria-pressed; Vorgabe die Hauptanlage R. Mit einer echten Anlage
//   (Demo und Test zählen nicht) gibt es keine solche Gruppe.
// - Heute gruppiert je Anlage mit Überschrift h2 «Anlage R · Indoor-Regal» und «Anlage AT · Atlas» (wie UC1-AK5);
//   Aufgaben am Ort nennen den Code «AT-1.1» bzw. «R-…» im Namen des Ort-Knopfs.
// - Säen (#/saeen): Anlagenauswahl in Schritt 1; mit AT führt «Wählen und weiter» zu Schritt 2 mit einer Überschrift
//   h2, die «Ins Loch» enthält, und dem Deckel mit 17 Löchern als Knöpfe «Loch n, …» (gewählt «Loch n, gewählt für
//   <Sorte>»), ohne «In die Box», ohne Würfelraster «Anzuchtbox …» und ohne «Ziel jetzt reservieren». Speichern mit
//   «Säen speichern» (heutiger Knopf, Saeen.tsx), Bestätigung «Gespeichert: 1 Satz».
import { expect, test, type Page } from '@playwright/test';
import { platzId, uid, vereinen, weitereAnlage, type Teile } from '../fixtures/regal.ts';
import { saatTeile } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { atlasSaatTeile, PLATZ_AT, SORTE_GENOVESER, topfAt } from '../unit/atlas-fixture.ts';
import { alleOrteZeigen } from './heute-orte.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteOeffnen } from './sortenwahl-hilfe.ts';

/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00Z');

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
}

async function oeffnen(page: Page, start: Teile, pfad: string): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, JETZT);
      }
    },
    () => undefined,
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  return m;
}

const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const anlagenwahl = (page: Page) => page.getByRole('group', { name: 'Anlage', exact: true });
const option = (page: Page, kuerzel: string) =>
  anlagenwahl(page).getByRole('button', { name: kuerzel, exact: true });

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

/**
 * Regal R und Atlas AT, beide echt: AT-1.1 mit Lösung seit 4.1. (Neuansatz), ohne Messung → Aufgaben am Ort
 * AT-1.1; R mit dem Bestand aus regalTeile() (2.3 mit Lösung und Messungen, übrige Gefässe).
 */
function zweiAnlagen(): Teile {
  const t = atlasSaatTeile(JETZT);
  (t['naehrloesungsansatz'] ??= []).push({
    id: uid('21', 60),
    client_id: uid('21', 60),
    platz_id: PLATZ_AT,
    typ: 'neuansatz',
    status: 'abgeschlossen',
    begonnen_am: '2027-01-04T09:00:00.000Z',
    volumen_l: 8,
    schnappschuss: {},
    gilt_ab: '2027-01-04T09:00:00.000Z',
    storniert_am: null,
  });
  t['v_fuellzustand'] = (t['v_fuellzustand'] ?? []).map((z) =>
    z['platz_id'] === PLATZ_AT
      ? { ...z, fuellzustand: 'loesung', letzter_ansatz: '2027-01-04T09:00:00.000Z' }
      : z,
  );
  return t;
}

test('AT-AK7 zwei echte Anlagen bei 360 × 640: Anlagenauswahl sichtbar, Heute nennt je Aufgabe die Anlage, Säen in Atlas ohne Box zum Lochbild und speichert', async ({
  page,
}) => {
  const m = await oeffnen(page, zweiAnlagen(), '/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  // Plan 334 (Stufe 2c): das Orte-Raster ist mit fälligen Aufgaben eingeklappt
  await alleOrteZeigen(page);

  // Anlagenauswahl in Heute: R (Hauptanlage) vorgewählt, AT wählbar
  await expect(anlagenwahl(page)).toBeVisible();
  await expect(option(page, 'R')).toHaveAttribute('aria-pressed', 'true');
  await expect(option(page, 'AT')).toHaveAttribute('aria-pressed', 'false');

  // Heute gruppiert je Anlage; die Aufgaben nennen die Anlage als Text (Code)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Anlage R · Indoor-Regal' }).first(),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Anlage AT · Atlas' }).first()).toBeVisible();
  // seit #345 je Anlage ein Regalbild; die Felder tragen die Kennung ohne Kürzel
  await expect(
    page.getByRole('group', { name: 'Regalbild Atlas' }).getByRole('link', { name: /^1\.1,/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'Regalbild Indoor-Regal' }).getByRole('link', { name: /^\d/ }).first(),
  ).toBeVisible();
  await expect(page.locator('main')).toContainText('AT-1.1');
  // R steht vor AT (Hauptanlage zuerst)
  const kopfR = await page
    .getByRole('heading', { level: 2, name: 'Anlage R · Indoor-Regal' })
    .first()
    .boundingBox();
  const kopfAt = await page
    .getByRole('heading', { level: 2, name: 'Anlage AT · Atlas' })
    .first()
    .boundingBox();
  expect(kopfR?.y ?? Infinity).toBeLessThan(kopfAt?.y ?? -Infinity);
  await ohneWaagrechtesScrollen(page);

  // Säen: Anlagenauswahl in Schritt 1, AT wählen
  await page.goto('/#/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(anlagenwahl(page)).toBeVisible();
  await option(page, 'AT').click();
  await expect(option(page, 'AT')).toHaveAttribute('aria-pressed', 'true');

  // Basilikum «Genoveser» (einzige Sorte der Kachel) wählen und weiter
  await sorteOeffnen(page, 'Basilikum', 'Genoveser');
  await page.getByRole('button', { name: 'Wählen und weiter', exact: true }).click();

  // Schritt 2 «Ins Loch»: Deckel mit 17 Löchern, ohne Box, ohne Würfel, ohne Reservierung
  await expect(page.getByRole('heading', { level: 2, name: /Ins Loch/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'In die Box' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: /^Anzuchtbox / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Ziel jetzt reservieren/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Loch \d+,/ })).toHaveCount(17);
  await page.getByRole('button', { name: /^Loch 3,/ }).click();
  await expect(page.getByRole('button', { name: /^Loch 3, gewählt für Basilikum Genoveser/ })).toBeVisible();
  await ohneWaagrechtesScrollen(page);

  await page.getByRole('button', { name: 'Säen speichern', exact: true }).click();
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });

  // geschrieben: Satz mit Direktsaat in AT-1.1, Pflanzung ohne Würfel, Ortsereignis in Loch 3, keine Reservierung
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBeGreaterThan(0);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_GENOVESER, direktsaat_platz_id: PLATZ_AT });
  expect(saetze[0]?.['anzuchtort_platz_id'] ?? null).toBeNull();
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  const pflanzungen = zeilenVon(m, 'pflanzung');
  expect(pflanzungen).toHaveLength(1);
  expect(pflanzungen[0]?.['wuerfel_nr'] ?? null).toBeNull();
  const orte = zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben');
  expect(orte).toHaveLength(1);
  expect(orte[0]).toMatchObject({
    pflanzung_id: pflanzungen[0]?.['id'],
    netztopf_id: topfAt(3),
    daten: { nach_platz_id: PLATZ_AT, nach_loch_nr: 3 },
  });
  // nichts an R
  expect(saetze.some((s) => s['anzuchtort_platz_id'] === platzId('A1'))).toBe(false);
});

test('AT-AK8 eine echte Anlage: keine Anlagenauswahl in Heute und Säen', async ({ page }) => {
  // R echt mit Demo X und Test Y: keine Auswahl, keine Gruppen
  const start = vereinen(
    saatTeile(JETZT, { ohneSatzIn23: true }),
    weitereAnlage('X', 'demo'),
    weitereAnlage('Y', 'test'),
  );
  await oeffnen(page, start, '/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  // Plan 334 (Stufe 2c): das Orte-Raster ist mit fälligen Aufgaben eingeklappt
  await alleOrteZeigen(page);
  // seit #345 je Anlage ein Regalbild; das Feld trägt die Kennung ohne Kürzel
  await expect(
    page.getByRole('group', { name: 'Regalbild Anlage X' }).getByRole('link', { name: /^2\.3,/ }),
  ).toBeVisible();
  await expect(anlagenwahl(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: /^Anlage / })).toHaveCount(0);

  await page.goto('/#/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(anlagenwahl(page)).toHaveCount(0);
  await expect(page.getByText(/^Säen · /)).toHaveCount(0);
  await ohneWaagrechtesScrollen(page);
});
