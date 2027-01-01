// Würfel in der Anzuchtbox verschieben (Issue #389, Plan 389 Testliste E2E, Entscheid 0058 Punkt 7; WV-AK1). Fall:
// A3 mit Vilma F1 auf 1.1 und 1.2 (tests/fixtures/wuerfelwahl.ts), Vilma von 1.1 auf 2.4. REST und Auth über page.route
// nachgebildet (tests/e2e/rest.ts) mit beimSchreiben und beimStornieren; ein Storno entfernt die Zeile aus dem
// Datenstand, wie das Bündel stornierte Ereignisse nicht lädt (ohneStorno). Feste Uhr VERSCHIEB_JETZT (Do 7.1.2027
// 09:00 Zürich); 360 × 640 aus der Konfiguration. Die Claude API wird nicht berührt. Keine Personendaten.
//
// Erwartete Oberfläche (Plan 389; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Box-Maske #/gefaess/R-A3 wie Plan 388 (Raster role=group «Anzuchtbox A3», Leiste .hv-wuerfelleiste mit Einträgen
//   .hv-wuerfelleiste-eintrag). Je Eintrag eines belegten Würfels zusätzlich der Button «Verschieben».
// - Verschiebe-Zustand: Die Leiste enthält «Vilma F1 von 1.1 verschieben» und «Freien Würfel antippen» und den Button
//   «Abbrechen». Im Raster sind nur freie Würfel Tasten («Würfel 2.4, frei»); belegte Würfel sind role=img («Würfel 1.2,
//   Vilma F1»); die Quelle heisst «Würfel 1.1, Vilma F1, wird verschoben», ist keine Taste und trägt eine Marke (Symbol
//   oder .hv-wuerfel-marke). Abweichung vom Plan: aria-pressed an der Quelle wird nicht verlangt, weil ein nicht
//   antippbarer Würfel role=img ist und aria-pressed dort gegen ARIA verstösst (axe aria-allowed-attr).
// - Nach dem Tipp auf einen freien Würfel: genau ein POST auf ereignis (typ wuerfel_verschieben), Raster «Würfel 2.4,
//   Vilma F1» und «Würfel 1.1, frei», Meldezeile .hv-meldezeile[role=status] «Vilma F1 auf 2.4 verschoben» mit
//   «Rückgängig machen» (400 ms gesperrt). Ohne Netz ein Hinweis mit «nicht gespeichert», der Zustand bleibt.
// - Pflanzen ohne Würfelplatz (Liste «Ohne Würfelplatz: Cayenne 2») haben kein «Verschieben» (Plan 389 A5).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { A3, a3MitVilma, PFLANZUNG_W } from '../fixtures/wuerfelwahl.ts';
import { VERSCHIEB_JETZT } from '../fixtures/wuerfelort.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { REST, restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
  storniert: [string, string, Zeile][];
  tipper: number;
}

async function boxOeffnen(page: Page, start: Teile = a3MitVilma()): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], storniert: [], tipper: 0 };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, VERSCHIEB_JETZT);
      }
    },
    (tabelle, clientId, felder) => {
      m.storniert.push([tabelle, clientId, felder]);
      // das Bündel lädt stornierte Ereignisse nicht (ohneStorno)
      m.daten[tabelle] = (m.daten[tabelle] ?? []).filter((z) => z['client_id'] !== clientId);
    },
  );
  await page.clock.setFixedTime(VERSCHIEB_JETZT);
  await page.goto('/#/gefaess/R-A3');
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A3', { timeout: 15_000 });
  await expect(raster(page)).toBeVisible();
  return m;
}

async function tipp(m: Mitschnitt, ziel: Locator): Promise<void> {
  m.tipper += 1;
  await ziel.click();
}

const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);

const knopf = (ort: Page | Locator, name: string) =>
  ort
    .getByRole('button', { name, exact: true })
    .or(ort.getByRole('link', { name, exact: true }))
    .first();
const raster = (page: Page) => page.getByRole('group', { name: 'Anzuchtbox A3', exact: true });
const wuerfelKnopf = (page: Page, name: string) => raster(page).getByRole('button', { name, exact: true });
const wuerfelBild = (page: Page, name: string) => raster(page).getByRole('img', { name, exact: true });
const wuerfelMitNamen = (page: Page, name: string) => raster(page).locator(`[aria-label="${name}"]`);
const leiste = (page: Page) => page.locator('.hv-wuerfelleiste');
const eintrag = (page: Page) => leiste(page).locator('.hv-wuerfelleiste-eintrag');
const meldezeile = (page: Page) => page.locator('.hv-meldezeile[role="status"]');
const rueckgaengig = (page: Page) =>
  meldezeile(page).getByRole('button', { name: 'Rückgängig machen', exact: true });
const QUELLE = 'Würfel 1.1, Tomate Vilma F1, wird verschoben';

/** Tipp auf Vilma 1.1 und «Verschieben»: der Verschiebe-Zustand steht */
async function verschiebenBeginnen(m: Mitschnitt, page: Page): Promise<void> {
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1'));
  await expect(eintrag(page)).toHaveCount(1);
  await tipp(m, knopf(eintrag(page), 'Verschieben'));
  await expect(leiste(page)).toContainText('Tomate Vilma F1 von 1.1 verschieben');
  await expect(leiste(page)).toContainText('Freien Würfel antippen');
}

async function rahmen(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('ohne Rahmen');
  return b;
}

// ---------------------------------------------------------------------
// WV-AK1 Verschieben und Rückgängig
// ---------------------------------------------------------------------

test('WV-AK1 Vilma auf 1.1: Tipp 1.1, «Verschieben», Tipp 2.4 – Pflanze auf 2.4, 1.1 frei, «Rückgängig machen» stellt 1.1 her; belegte Würfel sind keine Tasten', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await verschiebenBeginnen(m, page);
  await expect(knopf(leiste(page), 'Abbrechen')).toBeVisible();

  // belegte Würfel und die Quelle sind keine Tasten; nur die 23 freien Würfel sind wählbar
  await expect(wuerfelBild(page, 'Würfel 1.2, Tomate Vilma F1')).toHaveCount(1);
  await expect(wuerfelKnopf(page, 'Würfel 1.2, Tomate Vilma F1')).toHaveCount(0);
  await expect(wuerfelMitNamen(page, QUELLE)).toHaveCount(1);
  await expect(wuerfelKnopf(page, QUELLE)).toHaveCount(0);
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toHaveCount(0);
  await expect(raster(page).getByRole('button')).toHaveCount(23);
  await expect(wuerfelKnopf(page, 'Würfel 2.4, frei')).toBeVisible();
  // im Verschiebe-Zustand keine Würfelwahl zum Säen
  await expect(leiste(page).getByText(/\d+ Würfel säen/)).toHaveCount(0);

  await tipp(m, wuerfelKnopf(page, 'Würfel 2.4, frei'));
  await expect.poll(() => zeilenVon(m, 'ereignis').length, { timeout: 15_000 }).toBe(1);
  const [e] = zeilenVon(m, 'ereignis');
  expect(e).toMatchObject({
    typ: 'wuerfel_verschieben',
    pflanzung_id: PFLANZUNG_W.vilma11,
    daten: { box_platz_id: A3, von_wuerfel_nr: 1, nach_wuerfel_nr: 9 },
  });
  for (const k of ['satz_id', 'platz_id', 'netztopf_id']) expect(e?.[k] ?? null, k).toBeNull();
  // pflanzung.wuerfel_nr ist der Startplatz und wird nie geändert
  expect(zeilenVon(m, 'pflanzung')).toEqual([]);
  expect(m.geschrieben).toHaveLength(1);
  // Tipp 1.1, «Verschieben», Tipp 2.4 (05 3.3: höchstens 3)
  expect(m.tipper, 'vom belegten Würfel bis gespeichert').toBeLessThanOrEqual(3);

  await expect(wuerfelKnopf(page, 'Würfel 2.4, Tomate Vilma F1')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 1.1, frei')).toBeVisible();
  await expect(wuerfelMitNamen(page, QUELLE)).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Tomate Vilma F1 auf 2.4 verschoben');
  // nach dem Speichern ist die Auswahl leer (A14)
  await expect(knopf(leiste(page), 'Säen')).toBeVisible();

  await expect(rueckgaengig(page)).toBeEnabled();
  await rueckgaengig(page).click();
  await expect.poll(() => m.storniert.length, { timeout: 15_000 }).toBe(1);
  const [tabelle, clientId, felder] = m.storniert[0] ?? [];
  expect(tabelle).toBe('ereignis');
  expect(clientId).toBe(e?.['client_id']);
  expect(felder?.['storno_grund']).toBe('rueckgaengig');
  expect(felder?.['storniert_am']).toBeTruthy();
  await expect(meldezeile(page)).toContainText('Rückgängig gemacht');
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toBeVisible({ timeout: 15_000 });
  await expect(wuerfelKnopf(page, 'Würfel 2.4, frei')).toBeVisible();
  expect(m.geschrieben).toHaveLength(1);
});

test('WV-AK1 «Abbrechen» schreibt nichts und zeigt wieder die Pflanze von 1.1; ein erzwungener Klick (force) auf 1.2 schreibt nichts', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await verschiebenBeginnen(m, page);

  await wuerfelMitNamen(page, 'Würfel 1.2, Tomate Vilma F1').click({ force: true });
  await wuerfelMitNamen(page, QUELLE).click({ force: true });
  await expect(leiste(page)).toContainText('Freien Würfel antippen');
  await expect(wuerfelMitNamen(page, QUELLE)).toHaveCount(1);

  await tipp(m, knopf(leiste(page), 'Abbrechen'));
  await expect(leiste(page)).not.toContainText('Freien Würfel antippen');
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toHaveAttribute('aria-pressed', 'true');
  await expect(leiste(page)).toContainText('Würfel 1.1');
  await expect(eintrag(page)).toHaveCount(1);
  await expect(eintrag(page)).toContainText('Tomate Vilma F1');
  await expect(knopf(eintrag(page), 'Verschieben')).toBeVisible();
  await expect(raster(page).getByRole('button')).toHaveCount(25);
  await expect(meldezeile(page)).toHaveCount(0);
  expect(m.geschrieben).toEqual([]);
  expect(m.storniert).toEqual([]);
});

test('WV-AK1 RF Pflanzen ohne Würfelplatz haben kein «Verschieben» (A5); doppelt belegter Würfel zeigt je Pflanze «Verschieben»', async ({
  page,
}) => {
  const m = await boxOeffnen(page, a3MitVilma({ ohneWuerfelplatz: true }));
  const ohne = page.getByRole('listitem').filter({ hasText: 'Ohne Würfelplatz: Chili Cayenne 2' });
  await expect(ohne).toHaveCount(1);
  await expect(knopf(ohne, 'Pflanze öffnen')).toBeVisible();
  await expect(knopf(ohne, 'Verschieben')).toHaveCount(0);
  // ohne Tipp nirgends «Verschieben»
  await expect(page.getByRole('button', { name: 'Verschieben', exact: true })).toHaveCount(0);

  await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1'));
  await expect(page.getByRole('button', { name: 'Verschieben', exact: true })).toHaveCount(1);
  await expect(knopf(ohne, 'Verschieben')).toHaveCount(0);
});

test('WV-AK1 TO2 ohne Netz: Schreiben scheitert mit Hinweis, Zustand bleibt; erneuter Tipp auf 2.4 sendet dieselbe client_id; Rückgängig ohne Netz zeigt «Nicht rückgängig gemacht: …», zweiter Versuch sendet denselben Storno', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  let ohneNetz = false;
  const posts: string[] = [];
  const patches: string[] = [];
  await page.route(`${REST}/**`, async (route) => {
    const anfrage = route.request();
    const url = new URL(anfrage.url());
    if (anfrage.method() === 'POST' && url.pathname.endsWith('/ereignis')) {
      const roh = (anfrage.postDataJSON() ?? {}) as Zeile | Zeile[];
      for (const z of Array.isArray(roh) ? roh : [roh]) posts.push(String(z['client_id']));
    }
    if (anfrage.method() === 'PATCH' && url.pathname.endsWith('/ereignis'))
      patches.push((url.searchParams.get('client_id') ?? '').replace(/^eq\./, ''));
    if (ohneNetz && anfrage.method() !== 'GET') return route.abort('internetdisconnected');
    return route.fallback();
  });

  await verschiebenBeginnen(m, page);
  ohneNetz = true;
  await tipp(m, wuerfelKnopf(page, 'Würfel 2.4, frei'));
  await expect(page.getByText(/nicht gespeichert/)).toBeVisible({ timeout: 15_000 });
  expect(m.geschrieben).toEqual([]);
  expect(posts.length).toBeGreaterThan(0);
  const clientId = posts[0];
  expect(new Set(posts)).toEqual(new Set([clientId]));
  // der Zustand bleibt: Leiste und Quelle wie vorher, 2.4 frei
  await expect(leiste(page)).toContainText('Freien Würfel antippen');
  await expect(wuerfelMitNamen(page, QUELLE)).toHaveCount(1);
  await expect(page.getByText('Tomate Vilma F1 auf 2.4 verschoben')).toHaveCount(0);

  ohneNetz = false;
  await tipp(m, wuerfelKnopf(page, 'Würfel 2.4, frei'));
  await expect.poll(() => zeilenVon(m, 'ereignis').length, { timeout: 15_000 }).toBe(1);
  expect(zeilenVon(m, 'ereignis')[0]?.['client_id']).toBe(clientId);
  expect(new Set(posts)).toEqual(new Set([clientId]));
  await expect(meldezeile(page)).toContainText('Tomate Vilma F1 auf 2.4 verschoben');
  await expect(wuerfelKnopf(page, 'Würfel 2.4, Tomate Vilma F1')).toBeVisible();

  // Rückgängig ohne Netz
  await expect(rueckgaengig(page)).toBeEnabled();
  ohneNetz = true;
  await rueckgaengig(page).click();
  await expect(meldezeile(page)).toContainText('Nicht rückgängig gemacht: ', { timeout: 15_000 });
  expect(m.storniert).toEqual([]);
  expect(patches.length).toBeGreaterThan(0);
  expect(new Set(patches)).toEqual(new Set([clientId]));

  ohneNetz = false;
  await expect(rueckgaengig(page)).toBeEnabled();
  await rueckgaengig(page).click();
  await expect.poll(() => m.storniert.length, { timeout: 15_000 }).toBe(1);
  expect(m.storniert[0]?.[1]).toBe(clientId);
  expect(m.storniert[0]?.[2]['storno_grund']).toBe('rueckgaengig');
  await expect(meldezeile(page)).toContainText('Rückgängig gemacht');
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toBeVisible({ timeout: 15_000 });
});

test('WV-AK1 Säen nach dem Verschieben: «Würfel 1.1, frei» ist in der Box wählbar, «1 Würfel säen» führt zu #/saeen?…&wuerfel=1', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await verschiebenBeginnen(m, page);
  await tipp(m, wuerfelKnopf(page, 'Würfel 2.4, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 2.4, Tomate Vilma F1')).toBeVisible({ timeout: 15_000 });

  await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.1, frei, gewählt')).toHaveAttribute('aria-pressed', 'true');
  const saeen = knopf(leiste(page), '1 Würfel säen');
  await expect(saeen).toHaveAttribute('href', '#/saeen?box=R-A3&von=gefaess&wuerfel=1');
  await tipp(m, saeen);
  await expect(page).toHaveURL(/#\/saeen\?box=R-A3&von=gefaess&wuerfel=1$/);
  expect(zeilenVon(m, 'ereignis')).toHaveLength(1);
});

// Lead, Prüfer Runde 1 Befund 1 (U13): der zweite Tipp eines Doppeltippers trifft nach dem Speichern nichts
test('WV-AK1 Doppeltipp auf 2.4: der zweite Tipp kurz nach dem Speichern markiert nichts und schreibt nichts', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await verschiebenBeginnen(m, page);
  // locator.click() hat die Seite gerollt: für den Klick nach Koordinaten muss 2.4 im Bild sein
  await wuerfelKnopf(page, 'Würfel 2.4, frei').evaluate((x) => x.scrollIntoView({ block: 'center' }));
  const r = await rahmen(wuerfelKnopf(page, 'Würfel 2.4, frei'));
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  await page.mouse.click(x, y);
  await page.waitForSelector('[aria-label="Würfel 2.4, Tomate Vilma F1"]');
  await page.mouse.click(x, y);
  // nach der Sperre ist 2.4 wieder eine Taste und nicht markiert
  await expect(wuerfelKnopf(page, 'Würfel 2.4, Tomate Vilma F1')).toHaveAttribute('aria-pressed', 'false');
  await expect(eintrag(page)).toHaveCount(0);
  await expect(knopf(leiste(page), 'Säen')).toBeVisible();
  expect(m.geschrieben).toHaveLength(1);
});

// Lead, Prüfer Runde 1 Befund 2 (Plan 389 A8)
test('WV-AK1 RF Pflanze nach dem Nachladen auf der Station: «Pflanze ist nicht mehr in A3», der nächste Tipp verwirft den Zustand', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await verschiebenBeginnen(m, page);
  const z = (m.daten['v_pflanzung_zustand'] ?? []).find((p) => p['pflanzung_id'] === PFLANZUNG_W.vilma11);
  Object.assign(z ?? {}, { platz_id: platzId('4.2'), loch_nr: 1 });
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(leiste(page)).toContainText('Pflanze ist nicht mehr in A3', { timeout: 15_000 });
  await expect(leiste(page)).not.toContainText('Freien Würfel antippen');
  await tipp(m, wuerfelKnopf(page, 'Würfel 2.4, frei'));
  await expect(leiste(page)).not.toContainText('Pflanze ist nicht mehr in A3');
  await expect(knopf(leiste(page), '1 Würfel säen')).toBeVisible();
  expect(m.geschrieben).toEqual([]);
});

// Lead, Sichtprüfung vom 31.12.2026: echter Mausklick an der Stelle der Taste, ohne das Rollen von locator.click()
test('WV-AK1 «Verschieben» lässt das Raster stehen: alle freien Würfel bleiben im Bild; der Text der drei Tasten bleibt in seinem Rand', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1'));
  const taste = knopf(eintrag(page), 'Verschieben');
  await expect(taste).toBeInViewport();
  const tasten = eintrag(page).locator('.hv-btn');
  await expect(tasten).toHaveCount(3);
  for (const b of await tasten.all())
    expect(
      await b.evaluate((x) => {
        const text = document.createRange();
        text.selectNodeContents(x);
        const t = text.getBoundingClientRect();
        const r = x.getBoundingClientRect();
        return t.left >= r.left && t.right <= r.right && t.top >= r.top && t.bottom <= r.bottom;
      }),
      `${(await b.textContent()) ?? ''} im Rand`,
    ).toBe(true);

  const vorher = await page.evaluate(() => window.scrollY);
  const r = await rahmen(taste);
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect(leiste(page)).toContainText('Freien Würfel antippen');
  const oben = (await rahmen(leiste(page))).y;
  expect(await page.evaluate(() => window.scrollY), 'Seite rollt nicht').toBe(vorher);
  for (const name of ['Würfel 1.5, frei', 'Würfel 5.5, frei', 'Würfel 5.1, frei']) {
    const w = await rahmen(wuerfelKnopf(page, name));
    expect(w.y >= 0 && w.y + w.height <= oben, `${name} im Bild`).toBe(true);
  }
});

// ---------------------------------------------------------------------
// WV-AK1 360 × 640 hell und dunkel
// ---------------------------------------------------------------------

for (const thema of ['hell', 'dunkel'] as const) {
  test(`WV-AK1 360 × 640 ${thema}: Verschiebe-Zustand ohne waagrechtes Scrollen, Leiste mit «Abbrechen» im Bild ohne Würfel zu verdecken, Quelle mit Marke und Wort im Namen (nie nur Farbe), axe ohne Befund`, async ({
    page,
  }) => {
    const start = a3MitVilma();
    for (const e of start['einstellung'] ?? []) e['thema'] = thema;
    const m = await boxOeffnen(page, start);
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'hell' ? 'light' : 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    // Leiste eines belegten Würfels mit drei Tasten
    await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1'));
    await expect(knopf(eintrag(page), 'Verschieben')).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      'Leiste mit drei Tasten',
    ).toBe(true);

    await tipp(m, knopf(eintrag(page), 'Verschieben'));
    await expect(leiste(page)).toContainText('Freien Würfel antippen');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      'Verschiebe-Zustand',
    ).toBe(true);
    const abbrechen = knopf(leiste(page), 'Abbrechen');
    await expect(abbrechen).toBeInViewport();
    expect((await rahmen(abbrechen)).height, 'Abbrechen im Regal 68 dp').toBeGreaterThanOrEqual(67.5);

    // Quelle: Wort im Namen und eine sichtbare Marke, nicht nur Farbe
    const quelle = wuerfelMitNamen(page, QUELLE);
    await expect(quelle).toHaveCount(1);
    await expect(quelle).toContainText('1.1');
    expect(await quelle.locator('svg, .hv-wuerfel-marke').count(), 'Marke an der Quelle').toBeGreaterThan(0);

    // am Seitenende verdeckt die Leiste keinen Würfel
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(abbrechen).toBeInViewport();
    const l = await rahmen(leiste(page));
    for (const name of [QUELLE, 'Würfel 1.5, frei', 'Würfel 5.1, frei']) {
      const w = await rahmen(wuerfelMitNamen(page, name));
      expect(w.y < l.y + l.height && w.y + w.height > l.y, `${name} unter der Leiste`).toBe(false);
    }

    const ergebnis = await new AxeBuilder({ page })
      .include('main')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`),
      `axe (${thema})`,
    ).toEqual([]);
  });
}
