// Pflege-Intervalle: Teilerfolg beim Speichern (Issue #326, Prüfer Runde 1 Befund 1; PI-AK5, TO2; Plan 326 Risiko
// «Teilerfolg»). Vom Lead ergänzt. REST nachgebildet wie pflege-intervalle.spec.ts; das erste Einfügen in gefaess
// scheitert einmal mit 500. Erwartet: Eingabe fest, «Erneut senden» schickt denselben Vorgang (gleiche Client-UUIDs),
// danach ist alles geschrieben, ohne zweite Zeile anlage_intervall.
import { expect, test } from '@playwright/test';
import { regalTeile, type Teile } from '../fixtures/regal.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { REST, restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;
const JETZT = new Date('2026-12-10T09:00:00.000Z');

test('PI-AK5 TO2 Teilerfolg: Eingabe fest, «Erneut senden» schickt denselben Vorgang und schreibt keine zweite Standardzeile', async ({
  page,
}) => {
  const daten: Teile = sichtenNachrechnen(structuredClone(regalTeile(JETZT)));
  const geschrieben: [string, Zeile][] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        geschrieben.push([tabelle, z]);
        // Upsert auf client_id: eine wiederholte Sendung ergibt keine zweite Zeile (on conflict do nothing)
        if ((daten[tabelle] ?? []).some((v) => v['client_id'] === z['client_id'])) continue;
        const neu: Zeile = { ...z };
        if (tabelle === 'anlage_intervall') neu['erfasst_am'] ??= JETZT.toISOString();
        zeileAufnehmen(daten, tabelle, neu, JETZT);
      }
      sichtenNachrechnen(daten);
    },
    (tabelle, clientId) => {
      stornoAufnehmen(daten, tabelle, clientId, JETZT);
      sichtenNachrechnen(daten);
    },
  );
  // das erste Einfügen in gefaess scheitert, alle weiteren gehen durch
  let abgelehnt = 0;
  const gesendet: string[] = [];
  await page.route(`${REST}/gefaess**`, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    const koerper: unknown = route.request().postDataJSON();
    const zeile = (Array.isArray(koerper) ? koerper[0] : koerper) as Zeile;
    gesendet.push(String(zeile['client_id']));
    if (abgelehnt === 0) {
      abgelehnt += 1;
      return route.fulfill({ status: 500, json: { message: 'Testfehler' } });
    }
    return route.fallback();
  });
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/anlage?a=R');
  await page.reload();
  const dwc = page
    .locator('.hv-card')
    .filter({ has: page.getByRole('heading', { level: 3, name: /^DWC\b/ }) });
  await expect(dwc).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 2; i += 1)
    await dwc.getByRole('button', { name: 'Messen alle mehr', exact: true }).click();
  await dwc.getByRole('button', { name: /^Auf bestehende Gefässe anwenden/ }).click();
  await dwc.getByRole('button', { name: /^Speichern/ }).click();

  // Teilerfolg: Standard geschrieben, Gefässe noch nicht; Eingabe fest, nur «Erneut senden» offen
  const erneut = dwc.getByRole('button', { name: 'Erneut senden', exact: true });
  await expect(erneut).toBeVisible();
  await expect(dwc.getByRole('alert')).toBeVisible();
  expect(geschrieben.filter(([t]) => t === 'anlage_intervall')).toHaveLength(1);
  expect(geschrieben.filter(([t]) => t === 'gefaess')).toHaveLength(0);
  await expect(dwc.getByRole('button', { name: 'Messen alle mehr', exact: true })).toBeDisabled();
  await expect(dwc.getByRole('button', { name: 'Messen alle weniger', exact: true })).toBeDisabled();
  await expect(dwc.getByRole('button', { name: /^Auf bestehende Gefässe anwenden/ })).toBeDisabled();

  await erneut.click();
  await expect(page.getByText('Gespeichert, 5 Gefässe angepasst')).toBeVisible();
  // die Wiederholung sendet die Standardzeile mit derselben Client-UUID noch einmal (Upsert, keine zweite Zeile)
  expect(
    new Set(geschrieben.filter(([t]) => t === 'anlage_intervall').map(([, z]) => z['client_id'])).size,
  ).toBe(1);
  expect((daten['anlage_intervall'] ?? []).filter((z) => (z['storniert_am'] ?? null) === null)).toHaveLength(
    1,
  );
  const gefaesse = geschrieben.filter(([t]) => t === 'gefaess').map(([, z]) => z);
  expect(gefaesse).toHaveLength(5);
  for (const z of gefaesse) expect(z).toMatchObject({ intervall_messen_d: 4, intervall_wechseln_d: 14 });
  // dieselbe Client-UUID beim zweiten Versuch (TO2)
  expect(gesendet[1]).toBe(gesendet[0]);
  expect(new Set(gesendet).size).toBe(5);
});
