// Hilfe für E2E-Tests, die in Heute Kacheln des Orte-Rasters brauchen (Issue #334, Plan 334 Stufe 2c): solange Aufgaben
// fällig sind, steht das Raster eingeklappt hinter der Aufklappzeile «Alle Orte · n anzeigen» (wie die Einrichtung,
// tests/e2e/hilfen.ts einrichtungZeigen()). Ohne fällige Aufgaben ist es schon offen.
import { expect, type Page } from '@playwright/test';

/** Aufklappzeile des Orte-Rasters in Heute (eingeklappt «… anzeigen», offen «… einklappen») */
export const orteZeile = (page: Page) =>
  page.getByRole('button', { name: /^Alle Orte · \d+ (anzeigen|einklappen)$/ });

/**
 * Öffnet das Orte-Raster in Heute mit einem Tipper, falls es eingeklappt ist, und wartet auf die erste Kachel. Erst
 * aufrufen, wenn Heute offen ist; wartet selbst, bis die Übersicht geladen ist (Zeile oder Kachel sichtbar).
 */
export async function alleOrteZeigen(page: Page): Promise<void> {
  const zeile = page.getByRole('button', { name: /^Alle Orte · \d+ anzeigen$/ });
  // seit #345 Felder des Regalbilds statt Kacheln des Rasters
  const kachel = page.locator('main .hv-orte .hv-tile, main a.hv-regalbild-feld').first();
  await expect(zeile.or(kachel).first()).toBeVisible({ timeout: 15_000 });
  if ((await zeile.count()) > 0) await zeile.click();
  await expect(kachel).toBeVisible();
}
