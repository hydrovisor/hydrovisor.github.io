// Pflege-Intervalle: Card nach Teilerfolg und fehlgeschlagenem Nachladen (Issue #330, Plan 330; PR-AK1, PR-AK4,
// PR-AK6; Restpunkte R1 und R2 aus #326). REST nachgebildet wie pflege-intervalle.spec.ts, Datenstand regalTeile()
// (1.1 bis 2.3 DWC, ohne Zeile anlage_intervall), feste Uhr Do 10.12.2026 10:00 Zürich. Keine Personendaten.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { regalTeile, type Teile } from '../fixtures/regal.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { REST, restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;
const JETZT = new Date('2026-12-10T09:00:00.000Z');

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
}

async function nachbilden(page: Page): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: sichtenNachrechnen(structuredClone(regalTeile(JETZT))), geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        // Upsert auf client_id: eine wiederholte Sendung ergibt keine zweite Zeile (on conflict do nothing)
        if ((m.daten[tabelle] ?? []).some((v) => v['client_id'] === z['client_id'])) continue;
        const neu: Zeile = { ...z };
        if (tabelle === 'anlage_intervall') neu['erfasst_am'] ??= JETZT.toISOString();
        zeileAufnehmen(m.daten, tabelle, neu, JETZT);
      }
      sichtenNachrechnen(m.daten);
    },
    (tabelle, clientId) => {
      stornoAufnehmen(m.daten, tabelle, clientId, JETZT);
      sichtenNachrechnen(m.daten);
    },
  );
  return m;
}

/** das erste Einfügen in die Tabelle scheitert einmal mit 500; liefert die gesendeten Client-UUIDs */
async function einmalAblehnen(page: Page, tabelle: string): Promise<string[]> {
  const gesendet: string[] = [];
  let abgelehnt = false;
  await page.route(`${REST}/${tabelle}**`, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    const koerper: unknown = route.request().postDataJSON();
    const zeile = (Array.isArray(koerper) ? koerper[0] : koerper) as Zeile;
    gesendet.push(String(zeile['client_id']));
    if (!abgelehnt) {
      abgelehnt = true;
      return route.fulfill({ status: 500, json: { message: 'Testfehler' } });
    }
    return route.fallback();
  });
  return gesendet;
}

async function dwcOeffnen(page: Page): Promise<Locator> {
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/anlage?a=R');
  await page.reload();
  const dwc = page
    .locator('.hv-card')
    .filter({ has: page.getByRole('heading', { level: 3, name: /^DWC\b/ }) });
  await expect(dwc).toBeVisible({ timeout: 15_000 });
  return dwc;
}

const taste = (ort: Locator, name: string | RegExp) =>
  ort.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });

test('PR-AK1 Teilerfolg: Bündel lädt nach, Card bleibt fest, «Erneut senden» schickt denselben Vorgang', async ({
  page,
}) => {
  const m = await nachbilden(page);
  const gesendet = await einmalAblehnen(page, 'gefaess');
  const dwc = await dwcOeffnen(page);
  await expect(dwc).toContainText('Startwerte');
  for (let i = 0; i < 2; i += 1) await taste(dwc, 'Messen alle mehr').click();
  await taste(dwc, /^Auf bestehende Gefässe anwenden/).click();
  await taste(dwc, /^Speichern/).click();

  // Teilerfolg: Standard geschrieben, Gefässe noch nicht
  const erneut = taste(dwc, 'Erneut senden');
  await expect(erneut).toBeVisible();
  expect(m.geschrieben.filter(([t]) => t === 'anlage_intervall')).toHaveLength(1);
  expect(m.geschrieben.filter(([t]) => t === 'gefaess')).toHaveLength(0);
  // das Bündel lädt nach: die Card zeigt den geschriebenen Standard
  await expect(dwc).toContainText('eingestellt am 10.12.');
  await expect(dwc).not.toContainText('Startwerte');
  // weiter fest, nur «Erneut senden» offen
  await expect(taste(dwc, 'Messen alle mehr')).toBeDisabled();
  await expect(taste(dwc, 'Messen alle weniger')).toBeDisabled();
  await expect(taste(dwc, /^Auf bestehende Gefässe anwenden/)).toBeDisabled();
  await expect(erneut).toBeEnabled();
  // die Vorschau des nachgeladenen Stands passt nicht zum gebundenen Vorgang: ein Satz statt «eigener Wert · bleibt»
  await expect(
    dwc.getByText('Ein Teil ist schon gespeichert. «Erneut senden» schreibt den Rest.'),
  ).toBeVisible();
  await expect(dwc.getByRole('list', { name: 'Vorschau der Gefässe' })).toHaveCount(0);
  await expect(taste(dwc, /^Eigene Werte überschreiben/)).toHaveCount(0);

  await erneut.click();
  await expect(page.getByText('Gespeichert, 5 Gefässe angepasst')).toBeVisible();
  // derselbe Vorgang: dieselbe Standardzeile, dieselbe Client-UUID beim zweiten Versuch (TO2)
  expect(
    new Set(m.geschrieben.filter(([t]) => t === 'anlage_intervall').map(([, z]) => z['client_id'])).size,
  ).toBe(1);
  expect(
    (m.daten['anlage_intervall'] ?? []).filter((z) => (z['storniert_am'] ?? null) === null),
  ).toHaveLength(1);
  const gefaesse = m.geschrieben.filter(([t]) => t === 'gefaess').map(([, z]) => z);
  expect(gefaesse).toHaveLength(5);
  for (const z of gefaesse) expect(z).toMatchObject({ intervall_messen_d: 4, intervall_wechseln_d: 14 });
  expect(gesendet[1]).toBe(gesendet[0]);
  expect(new Set(gesendet).size).toBe(5);
  // nach dem Nachladen wieder frei
  await expect(taste(dwc, 'Messen alle mehr')).toBeEnabled();
});

test('PR-AK4 Nachladen scheitert nach «Gespeichert»: Stepper wieder frei', async ({ page }) => {
  const m = await nachbilden(page);
  let ladenScheitert = false;
  await page.route(`${REST}/**`, async (route) => {
    if (ladenScheitert && route.request().method() === 'GET')
      return route.fulfill({ status: 500, json: { message: 'Testfehler' } });
    return route.fallback();
  });
  const dwc = await dwcOeffnen(page);
  await taste(dwc, 'Messen alle mehr').click();
  ladenScheitert = true;
  await taste(dwc, /^Speichern/).click();
  await expect(dwc.getByText('Gespeichert', { exact: true })).toBeVisible();
  expect(m.geschrieben.filter(([t]) => t === 'anlage_intervall')).toHaveLength(1);
  // das Bündel bleibt alt (Startwerte), die Card ist trotzdem wieder bedienbar
  await expect(taste(dwc, 'Messen alle mehr')).toBeEnabled({ timeout: 20_000 });
  await expect(taste(dwc, 'Messen alle weniger')).toBeEnabled();
  await expect(taste(dwc, /^Auf bestehende Gefässe anwenden/)).toBeEnabled();
  await expect(dwc).toContainText('Startwerte');
});

test('PR-AK6 erstes Einfügen in anlage_intervall scheitert: Stepper frei, geänderte Eingabe zeigt «Speichern»', async ({
  page,
}) => {
  const m = await nachbilden(page);
  await einmalAblehnen(page, 'anlage_intervall');
  const dwc = await dwcOeffnen(page);
  for (let i = 0; i < 2; i += 1) await taste(dwc, 'Messen alle mehr').click();
  await taste(dwc, /^Speichern/).click();

  // kein Schritt bestätigt: Fehler sichtbar, Eingabe bleibt frei
  await expect(taste(dwc, 'Erneut senden')).toBeVisible();
  await expect(dwc.getByRole('alert')).toBeVisible();
  expect(m.geschrieben.filter(([t]) => t === 'anlage_intervall')).toHaveLength(0);
  await expect(taste(dwc, 'Messen alle mehr')).toBeEnabled();
  await expect(taste(dwc, 'Messen alle weniger')).toBeEnabled();
  await expect(taste(dwc, /^Auf bestehende Gefässe anwenden/)).toBeEnabled();

  await taste(dwc, 'Messen alle mehr').click();
  const speichern = taste(dwc, 'Speichern: DWC');
  await expect(speichern).toBeEnabled();
  await expect(speichern).toHaveText('Speichern');
  await expect(taste(dwc, 'Erneut senden')).toHaveCount(0);
  await speichern.click();
  await expect(dwc.getByText('Gespeichert', { exact: true })).toBeVisible();
  const zeilen = m.geschrieben.filter(([t]) => t === 'anlage_intervall').map(([, z]) => z);
  expect(zeilen).toHaveLength(1);
  expect(zeilen[0]).toMatchObject({ betriebsart: 'dwc', intervall_messen_d: 5 });
});
