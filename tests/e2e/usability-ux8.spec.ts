// UX8 (Issue #230, Plan 230, Usability-Runde vom 14.11.2026 Punkt 14): Spülen in der Dosierzeile. Die Abhakliste
// Lösungswechsel zeigt 15 Zeilen (seit Entscheid 0053 ohne Zeile 0 nur 14, Plan 376); «Messbecher spülen» stand als
// Hinweis an Micro (5) und Grow (7), nicht mehr als eigene Zeile 6 und 8; seit Issue #369 (Entscheid 0051 Punkt 3,
// GR-AK8) entfällt auch Zeile 3 «Frischwasser messen». Seit Entscheid 0064 (Issue #410, LK-AK1) entfallen Umrühren
// und Wartezeit (Zeilen 10, 11, 13, 16) und der Spülhinweis: 10 Zeilen. REST nachgebildet (tests/e2e/rest.ts), Daten
// ansatzTeile() (2.3, Micro 7.0, Grow 10.5, Bloom 3.5 ml, je ein Aufzug, keine Leitkulturwahl); feste Uhr am 12.1.2027
// (Zürich) ohne Pause über 2 min vor einer Zugabe; 360 × 640 aus der Konfiguration.
//
// Zählweise (A4): nur Tipps auf «Zeile N abhaken» der Zeilen 1 bis 13 (bis Entscheid 0053 ab 0), bis die Kontrollmessung (Zeile 14) aktiv ist.
// Vor UX8 14, mit UX8 12, ohne Zeile 3 (Issue #369) 11, ohne Zeile 0 (Entscheid 0053) 10, ohne Zeilen 10, 11 und 13
// (Entscheid 0064) 7; die Frischwassermessung entfällt mit der Zeile.
import { expect, test, type Page } from '@playwright/test';
import { ansatzTeile, um } from '../fixtures/ansatz.ts';
import type { Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

const SPUELHINWEIS = 'danach Messbecher spülen';

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  tipper: number;
}

async function oeffnen(page: Page, start: Teile, pfad: string, uhr: Date): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], tipper: 0 };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        // Default der Spalte status wie in der Datenbank
        const zeile = tabelle === 'naehrloesungsansatz' ? { status: 'laufend', ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, uhr);
      }
    },
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
  return m;
}

const zeilen = (page: Page) => page.locator('ol.hv-checklist li.hv-check-row');
/** Zeile über ihre Nummer (Lücken 3, 6 und 8), nicht über den Index */
const zeile = (page: Page, nr: number) =>
  zeilen(page).filter({ has: page.locator('.hv-check-nr', { hasText: new RegExp(`^${String(nr)}$`) }) });
const hakenKnopf = (page: Page, nr: number) =>
  page.getByRole('button', { name: `Zeile ${nr} abhaken`, exact: true });

/** ein gezählter Tipp auf den Haken der Zeile nr */
async function haken(page: Page, m: Mitschnitt, nr: number): Promise<void> {
  await expect(hakenKnopf(page, nr)).toBeEnabled({ timeout: 5_000 });
  await hakenKnopf(page, nr).click();
  m.tipper += 1;
  await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'erledigt');
}

test('UX8-AK3 GR-AK8 LK-AK1 Tipperzahl Lösung wechseln: Zeilen 1 bis 13 mit 7 Haken (vorher 14, mit UX8 12, ohne Zeile 3 11, ohne Zeile 0 10), keine Messung in Zeile 3, kein Timer; 10 Zeilen, kein «Messbecher spülen»', async ({
  page,
}) => {
  const m = await oeffnen(page, ansatzTeile(), '/#/ansatz/R-2.3', um('18:30'));
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  await expect(zeilen(page)).toHaveCount(10, { timeout: 15_000 });
  const nummern = (await zeilen(page).locator('.hv-check-nr').allInnerTexts()).map((t) => Number(t.trim()));
  expect(nummern).toEqual([1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
  await expect(page.getByText('Frischwasser messen')).toHaveCount(0);
  await expect(
    zeilen(page).filter({ has: page.locator('.hv-check-titel', { hasText: 'spülen' }) }),
  ).toHaveCount(0);
  // Entscheid 0064: auch der Hinweis an Micro und Grow entfällt
  await expect(page.locator('main')).not.toContainText(SPUELHINWEIS);

  // Zeilen 1 und 2, je eine Minute
  let t = um('18:30');
  const minute = async () => {
    t = new Date(t.getTime() + 60_000);
    await page.clock.setFixedTime(t);
  };
  for (const nr of [1, 2]) {
    await haken(page, m, nr);
    await minute();
  }
  // Zeile 4 schreibt den Kopf (Zeile 3 gibt es nicht mehr); Micro, Grow, Bloom ohne Pause über 2 min (keine
  // Rückfrage); danach pH sofort, ohne Umrühren und Timer
  for (const nr of [4, 5, 7, 9]) {
    await haken(page, m, nr);
    await minute();
  }
  await expect(page.getByText('Zuletzt bestätigt:')).toHaveCount(0);
  await expect(page.getByRole('timer')).toHaveCount(0);
  await haken(page, m, 12);

  await expect(zeile(page, 14)).toHaveAttribute('data-zustand', 'aktiv');
  expect(m.tipper, 'Haken der Zeilen 1 bis 13').toBe(7);
  // keine Schritte 6, 8, 10, 11 und 13 gesendet, die Dosierzeilen schon
  const gesendet = () =>
    m.geschrieben.filter(([tab]) => tab === 'ansatz_schritt').map(([, z]) => Number(z['nr']));
  // der Schritt des letzten Hakens wird nach dem Tipp gesendet: warten, bis er angekommen ist
  await expect.poll(gesendet).toEqual(expect.arrayContaining([5, 7, 9, 12]));
  for (const nr of [6, 8, 10, 11, 13]) expect(gesendet()).not.toContain(nr);
});
