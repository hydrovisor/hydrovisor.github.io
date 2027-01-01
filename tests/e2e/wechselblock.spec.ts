// Wechselblock in Heute und Block-Leiste in der Maske Ansatz (Plan 139 Testliste; WB-AK4, WB-AK5; Konzept R5.6, R4.6,
// 8.1 Regel 2; 05_masken.md 3.1, 3.5; 04_architektur 4.3). REST nachgebildet (tests/e2e/rest.ts), feste Uhr mit
// page.clock am 12.1.2027 (Zürich), 360 × 640 aus der Konfiguration. Regal R aus tests/fixtures/wechselblock.ts:
// 2.3 läuft aus dem Bündel bis Bloom (Zeile 9); seit Entscheid 0064 (Issue #410) ohne Umrühren und Wartezeit, also
// sofort auf Zeile 12 «pH einstellen»; «Lösung wechseln» fällig in 1.1 und 2.1.
//
// Erwartete Oberfläche (Plan 139 Lösungsweg 5, A9):
// - Heute: <section aria-label="Wechselblock"> mit der Kopfzeile «Lösung wechseln <Kennung>: <Schritt>» (seit #337) und Knopf
//   «Weiter» (Link oder Button zu #/ansatz/<Code>); danach je Glied eine Zeile: nicht begonnen «Wechseln 1.1» mit
//   «noch nicht begonnen» (seit #337), laufend die bestehende Zeile «2.3 Wechsel läuft · Zeile 12 …» ohne «weiter ab»
//   (Entscheid 0064) mit «Fortsetzen» – nur innerhalb des Abschnitts, jede genau einmal.
// - Maske Ansatz: Block-Leiste «Weiter mit 2.1: Absaugen» (seit #337; seit Entscheid 0053, Plan 376, beginnt der
//   Wechsel mit Zeile 1 «Absaugen» statt Zeile 0 «Kalibrierung prüfen») (Link oder Button), wenn der nächste Schritt in
//   einem anderen Gefäss liegt.
// - Bis Zeile 3 sendet die App nichts (Plan 29); die Stände liegen in IndexedDB «hydrovisor», Speicher «ablaeufe»,
//   Schlüssel abhakliste:<platzId>.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { um, wechselblockTeile } from '../fixtures/wechselblock.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
}

async function mitDaten(page: Page, start: Teile, pfad: string, uhr: Date): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        const zeile = tabelle === 'naehrloesungsansatz' ? { status: 'laufend', ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, uhr);
      }
    },
    () => undefined,
    () => undefined,
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
  return m;
}

const block = (page: Page) => page.locator('section[aria-label="Wechselblock"]');
const knopfIn = (bereich: Locator, name: string | RegExp) =>
  bereich.getByRole('link', { name }).or(bereich.getByRole('button', { name })).first();
/** Zeile des Abschnitts mit ihrem Knopf */
const zeileMitKnopf = (bereich: Locator, text: RegExp, name: string) =>
  knopfIn(bereich.getByText(text).first().locator('xpath=ancestor-or-self::*[.//button or .//a][1]'), name);

const zeilen = (page: Page) => page.locator('ol.hv-checklist li.hv-check-row');
const abhaken = (page: Page, nr: number) =>
  page.getByRole('button', { name: `Zeile ${nr} abhaken`, exact: true });

async function listeGeladen(page: Page): Promise<void> {
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  // 10 Zeilen: ohne 6 und 8 (UX8), ohne 3 «Frischwasser messen» (Issue #369, GR-AK8), ohne 0 (Entscheid 0053) und
  // ohne 10, 11, 13, 16 (Entscheid 0064)
  await expect(zeilen(page)).toHaveCount(10, { timeout: 15_000 });
}

async function hash(page: Page, ziel: string): Promise<void> {
  await page.evaluate((h) => {
    window.location.hash = h;
  }, ziel);
}

const ZEILE_23 = /2\.3 Wechsel läuft · Zeile 12(?!\d)/;
const ansatzSchreiben = (m: Mitschnitt) =>
  m.geschrieben.filter(([t]) => ['naehrloesungsansatz', 'ansatz_schritt'].includes(t));

/** Aus Heute «Weiter» nach 1.1, Zeile 1 abhaken, über die Block-Leiste nach 2.1, Zeile 1 abhaken */
async function zweiSchritte(page: Page): Promise<void> {
  await expect(block(page)).toBeVisible({ timeout: 15_000 });
  await knopfIn(block(page), 'Weiter').click();
  await expect(page).toHaveURL(/#\/ansatz\/R-1\.1$/);
  await listeGeladen(page);
  await abhaken(page, 1).click();
  await expect(zeilen(page).nth(0)).toHaveAttribute('data-zustand', 'erledigt');

  const leiste = knopfIn(page.locator('main'), /Weiter mit 2\.1: Absaugen/);
  await expect(leiste).toBeVisible();
  await leiste.click();
  await expect(page).toHaveURL(/#\/ansatz\/R-2\.1$/);
  await listeGeladen(page);
  await abhaken(page, 1).click();
  await expect(zeilen(page).nth(0)).toHaveAttribute('data-zustand', 'erledigt');
}

/** Heute nach den zwei Schritten: 1.1 und 2.1 auf Zeile 2 «Frischwasser», 2.3 unverändert */
async function heuteNachZweiSchritten(page: Page): Promise<void> {
  const b = block(page);
  await expect(b).toBeVisible({ timeout: 15_000 });
  await expect(b).toContainText('Lösung wechseln 1.1: Frischwasser');
  await expect(b.getByText(/1\.1 Wechsel läuft · Zeile 2(?!\d)/)).toHaveCount(1);
  await expect(b.getByText(/2\.1 Wechsel läuft · Zeile 2(?!\d)/)).toHaveCount(1);
  await expect(b.getByText(ZEILE_23)).toHaveCount(1);
  await expect(page.getByText(/noch nicht begonnen/)).toHaveCount(0);
  await expect(page.getByText(/Wechsel läuft/)).toHaveCount(3);
}

async function ablauf(page: Page, id: string): Promise<unknown> {
  return page.evaluate(
    (schluessel) =>
      new Promise((erfuellen, ablehnen) => {
        const anfrage = indexedDB.open('hydrovisor');
        anfrage.onerror = () => ablehnen(anfrage.error);
        anfrage.onsuccess = () => {
          const lesen = anfrage.result.transaction('ablaeufe').objectStore('ablaeufe').get(schluessel);
          lesen.onsuccess = () => {
            anfrage.result.close();
            erfuellen(lesen.result);
          };
          lesen.onerror = () => ablehnen(lesen.error);
        };
      }),
    id,
  );
}

test('WB-AK4 Heute zeigt Wechselblock mit allen Gliedern', async ({ page }) => {
  await mitDaten(page, wechselblockTeile(), '/#/heute', um('18:50'));
  const b = block(page);
  await expect(b).toBeVisible({ timeout: 15_000 });
  await expect(b).toContainText('Lösung wechseln 1.1: Absaugen');
  await expect(b).not.toContainText(/kalibr/i);
  await expect(knopfIn(b, 'Weiter')).toBeVisible();

  await expect(b.getByRole('link', { name: /^Wechseln 1\.1\s*noch nicht begonnen$/ })).toHaveCount(1);
  await expect(b.getByRole('link', { name: /^Wechseln 2\.1\s*noch nicht begonnen$/ })).toHaveCount(1);
  await expect(b.getByText(ZEILE_23)).toHaveCount(1);
  await expect(b).not.toContainText('weiter ab');
  // jede Zeile genau einmal auf der ganzen Seite, die laufende nur innerhalb des Abschnitts (A9)
  await expect(page.getByRole('link', { name: /^Wechseln 1\.1/ })).toHaveCount(1);
  await expect(page.getByRole('link', { name: /^Wechseln 2\.1/ })).toHaveCount(1);
  await expect(page.getByText(/2\.3 Wechsel läuft/)).toHaveCount(1);

  await expect(knopfIn(b, /^Wechseln 1\.1/)).toHaveAttribute('href', /#\/ansatz\/R-1\.1$/);
  await expect(knopfIn(b, /^Wechseln 2\.1/)).toHaveAttribute('href', /#\/ansatz\/R-2\.1$/);
  await expect(zeileMitKnopf(b, ZEILE_23, 'Fortsetzen')).toBeVisible();

  // Reihenfolge nach Code: 1.1, 2.1, 2.3
  const text = (await b.innerText()).replace(/\s+/g, ' ');
  const pos = ['Wechseln 1.1', 'Wechseln 2.1', '2.3 Wechsel läuft'].map((x) => text.indexOf(x));
  expect(pos.every((p) => p >= 0)).toBe(true);
  expect([...pos].sort((x, y) => x - y)).toEqual(pos);

  // «Fortsetzen» führt in die Abhakliste von 2.3
  await zeileMitKnopf(b, ZEILE_23, 'Fortsetzen').click();
  await expect(page).toHaveURL(/#\/ansatz\/R-2\.3$/);
});

test('WB-AK4 LK-AK1 laufender Wechsel ohne Wartezeit: kein Timer, kein «weiter ab», «Fortsetzen» auf Zeile 12', async ({
  page,
}) => {
  // 19:03 lag früher nach dem Timer von Zeile 11 («Wartezeit vorbei»); ohne Timer gilt dasselbe Bild wie um 18:50
  await mitDaten(page, wechselblockTeile(), '/#/heute', um('19:03'));
  const b = block(page);
  await expect(b).toBeVisible({ timeout: 15_000 });
  await expect(b.getByText(ZEILE_23)).toHaveCount(1);
  await expect(b).not.toContainText('weiter ab');
  await expect(b).not.toContainText('Wartezeit vorbei');
  await expect(b).not.toContainText('Alle Timer laufen');
  // ohne Timer entscheidet die kleinste Zeile (Plan 139 Regel b): 1.1 auf Zeile 1
  await expect(b).toContainText('Lösung wechseln 1.1: Absaugen');
  await zeileMitKnopf(b, ZEILE_23, 'Fortsetzen').click();
  await expect(page).toHaveURL(/#\/ansatz\/R-2\.3$/);
  await listeGeladen(page);
  await expect(page.locator('ol.hv-checklist li.hv-check-row[data-zustand="aktiv"] .hv-check-nr')).toHaveText(
    '12',
  );
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(abhaken(page, 12)).toBeEnabled();
});

test('WB-AK4 Regal-Masse 360 × 640', async ({ page }) => {
  await mitDaten(page, wechselblockTeile(), '/#/heute', um('18:50'));
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  const b = block(page);
  await expect(b).toBeVisible({ timeout: 15_000 });
  const { scrollY, hoehe, breite, fenster } = await page.evaluate(() => ({
    scrollY: window.scrollY,
    hoehe: window.innerHeight,
    breite: document.scrollingElement?.scrollWidth ?? document.body.scrollWidth,
    fenster: window.innerWidth,
  }));
  expect(scrollY).toBe(0);
  expect(breite, 'Seitenbreite').toBeLessThanOrEqual(fenster);
  const box = await b.boundingBox();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(hoehe);
  const knoepfe = b.locator('a, button');
  const zahl = await knoepfe.count();
  expect(zahl, 'Weiter, 2 × Wechseln, Fortsetzen').toBeGreaterThanOrEqual(4);
  for (let i = 0; i < zahl; i += 1) {
    const k = await knoepfe.nth(i).boundingBox();
    expect(k?.height ?? 0, `Knopf ${String(i)}`).toBeGreaterThanOrEqual(67.5);
  }
});

test('WB-AK5 Schritt je Gefäss abhaken und weiter im Block', async ({ page }) => {
  const m = await mitDaten(page, wechselblockTeile(), '/#/heute', um('18:50'));
  await zweiSchritte(page);
  // in 2.1 führt die Leiste zurück zu 1.1, Zeile 2
  await expect(knopfIn(page.locator('main'), /Weiter mit 1\.1: Frischwasser/)).toBeVisible();

  await hash(page, '#/heute');
  await heuteNachZweiSchritten(page);
  // vor dem Kopf (Zeile 4) sendet die App nichts
  expect(ansatzSchreiben(m)).toEqual([]);
});

test('WB-AK5 Stand je Gefäss getrennt nach Neuladen', async ({ page }) => {
  const m = await mitDaten(page, wechselblockTeile(), '/#/heute', um('18:50'));
  await zweiSchritte(page);

  for (const kennung of ['1.1', '2.1']) {
    const s = (await ablauf(page, `abhakliste:${platzId(kennung)}`)) as
      { platzId: string; code: string; zeilen: { nr: number; erledigtAm?: string }[] } | undefined;
    expect(s, kennung).toBeDefined();
    expect(s?.platzId).toBe(platzId(kennung));
    expect(s?.code).toBe(`R-${kennung}`);
    expect(s?.zeilen.filter((z) => z.erledigtAm !== undefined).map((z) => z.nr)).toEqual([1]);
  }
  // 2.3 läuft nur aus dem Bündel, ohne lokalen Stand
  expect(await ablauf(page, `abhakliste:${platzId('2.3')}`)).toBeUndefined();

  await hash(page, '#/heute');
  await heuteNachZweiSchritten(page);
  await page.reload();
  await heuteNachZweiSchritten(page);
  expect(ansatzSchreiben(m)).toEqual([]);
});
