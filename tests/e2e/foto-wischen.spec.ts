// Säen: Tütenfoto wischen, Steckbrief ohne Scrollen, «Weiter säen» und Tasten mit Symbol (Issue #401, Plan 401,
// Entscheid 0060; WT-AK1 bis WT-AK5). REST, Auth und Storage über page.route nachgebildet (wie saeen-fotos.spec.ts);
// Fixture A3 mit Vilma F1 auf 1.1 und 1.2, feste Uhr WAHL_JETZT (Do 7.1.2027 09:00 Zürich). Keine Personendaten.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { a3MitVilma, SORTE_W, WAHL_JETZT } from '../fixtures/wuerfelwahl.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { SIGNIEREN, testbild } from './lokal-db.ts';
import { restNachbilden } from './rest.ts';
import { sorteOeffnen } from './sortenwahl-hilfe.ts';

/** Höhe der installierten App am Honor: 780 dp ohne Statusleiste (Tims Bildschirmfotos vom 1.1.2027) */
const HONOR = { width: 360, height: 742 };
const BOX = '/#/saeen?box=R-A3&von=gefaess&wuerfel=3,4';

function fotoZeile(nr: number, sorteId: string, seite: 'vorne' | 'hinten') {
  const id = `00000000-0000-4000-8000-00000040100${String(nr)}`;
  return {
    id,
    client_id: id,
    sorte_id: sorteId,
    saatgut_id: null,
    seite,
    pfad: `e2e/${sorteId}-${seite}.jpg`,
    erfasst_am: '2027-01-02T08:00:00.000Z',
    storniert_am: null,
  };
}

/** Prairie Fire mit beiden Seiten, Cayenne nur mit der Vorderseite */
function regalMitFotos(): Teile {
  const t = a3MitVilma();
  t['tuetenfoto'] = [
    fotoZeile(1, SORTE_W.prairie, 'vorne'),
    fotoZeile(2, SORTE_W.prairie, 'hinten'),
    fotoZeile(3, SORTE.cayenne, 'vorne'),
  ];
  // Erntewerte und Umsetztag wie in der freigegebenen Wissensbasis, damit der Block seine echte Höhe hat
  (t['art_kulturform'] ??= []).push({
    art_id: 'capsicum_annuum',
    kulturform: 'dauerkultur_frucht',
    ernteart: 'mehrfach',
    ernte_ab_d: 102,
    gueltig_bis: null,
  });
  return t;
}

async function oeffnen(page: Page, pfad = BOX, teile = regalMitFotos()) {
  const daten = structuredClone(teile);
  const geschrieben: [string, Record<string, unknown>][] = [];
  const storniert: [string, unknown][] = [];
  const vorne = await testbild(page, '#c62828', 'Vorne');
  const hinten = await testbild(page, '#1565c0', 'Hinten');
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        geschrieben.push([tabelle, z]);
        zeileAufnehmen(daten, tabelle, z, WAHL_JETZT);
        // die Sicht der Datenbank: eine neue Pflanzung ist aktiv und steht in der Box
        if (tabelle === 'pflanzung')
          (daten['v_pflanzung_zustand'] ??= []).push({
            pflanzung_id: z['id'],
            satz_id: z['satz_id'],
            phase: 'keimung',
            phase_seit: null,
            status: 'aktiv',
            netztopf_id: null,
            platz_id: null,
            loch_nr: null,
          });
      }
    },
    (tabelle, clientId) => storniert.push([tabelle, clientId]),
  );
  await page.route(SIGNIEREN, async (route: Route) => {
    const pfadFoto = decodeURIComponent(
      new URL(route.request().url()).pathname.replace(/^.*\/object\/sign\/saattueten\//, ''),
    );
    if (route.request().method() === 'POST')
      return route.fulfill({ json: { signedURL: `/object/sign/saattueten/${pfadFoto}?token=e2e` } });
    return route.fulfill({
      status: 200,
      contentType: 'image/jpeg',
      body: pfadFoto.includes('hinten') ? hinten : vorne,
    });
  });
  await page.clock.setFixedTime(WAHL_JETZT);
  await page.goto(pfad);
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  return { geschrieben, storniert };
}

const foto = (ort: Page | Locator, seite: 'Vorderseite' | 'Rückseite') =>
  ort.getByRole('img', { name: `Tütenfoto ${seite}`, exact: true });
const wechsel = (ort: Page | Locator) =>
  ort.getByRole('group', { name: 'Seite der Tüte' }).getByRole('button');
const knopf = (ort: Page | Locator, name: string) =>
  ort
    .getByRole('button', { name, exact: true })
    .or(ort.getByRole('link', { name, exact: true }))
    .first();

async function rahmen(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('ohne Rahmen');
  return b;
}

/** Wischgeste mit dem Finger (Chrome-Protokoll), von rechts nach links (1) oder zurück (−1) */
async function wischen(page: Page, ziel: Locator, richtung: 1 | -1, hoehe = 0.5) {
  const b = await rahmen(ziel);
  const y = b.y + b.height * hoehe;
  const start = b.x + b.width * (richtung === 1 ? 0.9 : 0.1);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] });
  for (let i = 1; i <= 8; i += 1) {
    const x = start - (richtung * b.width * 0.75 * i) / 8;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

async function gesaet(page: Page) {
  await sorteOeffnen(page, 'Chili', 'Prairie Fire');
  await knopf(page, 'Diese säen').click();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await sperreBeobachten(page);
  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText('Gespeichert: 1 Satz, 2 Schwämme')).toBeVisible({ timeout: 15_000 });
}

/** hält fest, welche Tasten der Bestätigung beim Einfügen ins Dokument ohne Wirkung sind (U13) */
async function sperreBeobachten(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __sperre: Record<string, boolean> };
    w.__sperre = {};
    new MutationObserver((liste) => {
      for (const n of liste.flatMap((e) => [...e.addedNodes]))
        if (n instanceof Element)
          for (const t of [n, ...n.querySelectorAll('.hv-btn')]) {
            const text = (t.textContent ?? '').trim();
            if (text === 'Weiter säen' || text === 'Rückgängig')
              w.__sperre[text] ??=
                t.getAttribute('aria-disabled') === 'true' || (t instanceof HTMLButtonElement && t.disabled);
          }
    }).observe(document.body, { childList: true, subtree: true });
  });
}

test.describe('mit Berührung', () => {
  test.use({ viewport: HONOR, hasTouch: true });

  test('WT-AK1 Wischen im Tütenfoto wechselt zwischen Vorder- und Rückseite, auch auf der Anzeige der Seite', async ({
    page,
  }) => {
    await oeffnen(page);
    await sorteOeffnen(page, 'Chili', 'Prairie Fire');
    const band = page.locator('.hv-tuetenfoto-band');
    await expect(foto(page, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
    await expect(wechsel(page)).toHaveText('Vorderseite');

    await wischen(page, band, 1);
    await expect(wechsel(page)).toHaveText('Rückseite');
    await expect(foto(page, 'Rückseite')).toBeInViewport({ ratio: 0.9 });
    await expect(foto(page, 'Vorderseite')).toHaveCount(0);

    // zurück, die Geste beginnt auf der Anzeige unten im Foto
    await wischen(page, band, -1, 0.92);
    await expect(wechsel(page)).toHaveText('Vorderseite');
    await expect(foto(page, 'Vorderseite')).toBeInViewport({ ratio: 0.9 });
    // Wischen öffnet weder die grosse Ansicht noch verschiebt es die Seite
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });

  test('WT-AK3 Tipp aufs Foto öffnet es gross mit derselben Seite, dort wechselt Wischen die Seite', async ({
    page,
  }) => {
    await oeffnen(page);
    await sorteOeffnen(page, 'Chili', 'Prairie Fire');
    await expect(foto(page, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
    const klein = await rahmen(page.locator('.hv-tuetenfoto'));
    await wechsel(page).tap();
    await expect(foto(page, 'Rückseite')).toBeInViewport({ ratio: 0.9 });

    await page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true }).tap();
    const gross = page.getByRole('dialog', { name: 'Chili Prairie Fire' });
    await expect(foto(gross, 'Rückseite')).toBeInViewport({ ratio: 0.9, timeout: 15_000 });
    await expect(wechsel(gross)).toHaveText('Rückseite');
    const b = await rahmen(gross.locator('.hv-tuetenfoto'));
    expect(b.width).toBeGreaterThan(2 * klein.width);
    expect(b.height).toBeGreaterThan(1.8 * klein.height);

    await wischen(page, gross.locator('.hv-tuetenfoto-band'), -1);
    await expect(wechsel(gross)).toHaveText('Vorderseite');
    await expect(foto(gross, 'Vorderseite')).toBeInViewport({ ratio: 0.9 });
    await gross.getByRole('button', { name: 'Schliessen', exact: true }).tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test('WT-AK1 ohne Wischen: ein Tipp auf die Anzeige und die Pfeiltasten wechseln; nur eine Seite hat keine Anzeige', async ({
  page,
}) => {
  await oeffnen(page);
  await sorteOeffnen(page, 'Chili', 'Prairie Fire');
  await expect(foto(page, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Vorderseite', exact: true })).toHaveCount(0);
  await expect(wechsel(page)).toHaveAccessibleName('Vorderseite, Rückseite zeigen');
  expect((await rahmen(wechsel(page))).height).toBeGreaterThanOrEqual(68);
  await wechsel(page).click();
  await expect(wechsel(page)).toHaveText('Rückseite');
  await expect(foto(page, 'Rückseite')).toBeInViewport({ ratio: 0.9 });
  await wechsel(page).click();
  await expect(foto(page, 'Vorderseite')).toBeInViewport({ ratio: 0.9 });

  // Pfeiltaste auf dem Foto: der Fokus geht mit auf die gezeigte Seite
  await page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(wechsel(page)).toHaveText('Rückseite');
  await expect(page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true })).toBeFocused();
  await wechsel(page).click();
  await expect(foto(page, 'Vorderseite')).toBeInViewport({ ratio: 0.9 });

  // grosse Ansicht mit der Tastatur: das Band nimmt den Fokus
  await page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true }).click();
  const gross = page.getByRole('dialog', { name: 'Chili Prairie Fire' });
  await expect(foto(gross, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
  await gross.getByRole('group', { name: 'Fotos der Tüte' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(wechsel(gross)).toHaveText('Rückseite');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await knopf(page, 'Zurück zu Chili').click();
  await sorteOeffnen(page, 'Chili', 'Cayenne');
  await expect(foto(page, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('group', { name: 'Seite der Tüte' })).toHaveCount(0);
});

test.describe('am Honor', () => {
  test.use({ viewport: HONOR });

  for (const thema of ['light', 'dark'] as const)
    test(`WT-AK2 Foto, vier Werte und Kulturform ohne Scrollen über den Tasten (${thema})`, async ({
      page,
    }) => {
      await oeffnen(page);
      await sorteOeffnen(page, 'Chili', 'Prairie Fire');
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), thema);
      await expect(foto(page, 'Vorderseite')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText('A3 · Würfel 1.3 bis 1.4 · Schritt 1 von 2')).toBeVisible();
      const werte = page.getByRole('list', { name: 'Steckbrief Prairie Fire' }).getByRole('listitem');
      await expect(werte).toHaveText([
        'Dunkelkeimer keimt ohne Licht',
        /^22\u2060–\u206030\s°C Keimtemperatur$/,
        /^7\u2060–\u206014\sTage Keimdauer$/,
        /^\d+ Samen je Schwamm$/,
      ]);
      const fuss = await rahmen(page.locator('.hv-saeen-fuss'));
      for (const l of [page.locator('.hv-tuetenfoto'), werte.last(), page.locator('.hv-kulturform')]) {
        const b = await rahmen(l);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.y + b.height).toBeLessThanOrEqual(fuss.y);
      }
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      // übrige Angaben erst auf Tipp
      await expect(page.getByRole('term')).toHaveCount(0);
      await page.getByRole('button', { name: 'Alle Angaben anzeigen', exact: true }).click();
      await expect(page.getByRole('term').filter({ hasText: 'Umsetzen' })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
});

test('WT-AK2 fehlende Werte heissen «offen»', async ({ page }) => {
  const t = regalMitFotos();
  t['v_sollwert'] = (t['v_sollwert'] ?? []).filter((z) => z['sorte_id'] !== SORTE_W.prairie);
  await oeffnen(page, '/#/saeen', t);
  await sorteOeffnen(page, 'Chili', 'Prairie Fire');
  const werte = page.getByRole('list', { name: 'Steckbrief Prairie Fire' }).getByRole('listitem');
  await expect(werte.nth(0)).toHaveText('offen Keimart');
  await expect(werte.nth(1)).toHaveText('offen Keimtemperatur');
  await expect(werte.nth(2)).toHaveText('offen Keimdauer');
});

test('WT-AK4 «Weiter säen» ist die Hauptaktion und führt zu den Anzuchtboxen; von dort die nächste Sorte', async ({
  page,
}) => {
  await oeffnen(page);
  await gesaet(page);
  const main = page.locator('main');
  await expect(main.getByText('Chili Prairie Fire gesät', { exact: true })).toBeVisible();
  await expect(main.getByText('Chili Prairie Fire · A3 · 1.3 bis 1.4', { exact: true })).toBeVisible();
  // Saat 7.1. plus typisch 10 Tage
  await expect(main.getByText('Keimt etwa am 17.1.', { exact: true })).toBeVisible();

  const weiter = knopf(main, 'Weiter säen');
  // beim Erscheinen 400 ms ohne Wirkung, damit ein Doppeltipper auf «Säen speichern» nichts auslöst
  expect(
    await page.evaluate(() => (window as unknown as { __sperre: Record<string, boolean> }).__sperre),
  ).toEqual({ 'Weiter säen': true, Rückgängig: true });
  await expect(main.locator('.hv-btn-primary')).toHaveCount(1);
  await expect(weiter).toHaveClass(/hv-btn-primary/);
  const reihe = [
    weiter,
    main.getByRole('link', { name: /^Nächste Aufgabe:/ }),
    knopf(main, 'Zu Heute'),
    knopf(main, 'Rückgängig machen'),
  ];
  const oben = [];
  for (const l of reihe) oben.push((await rahmen(l)).y);
  expect(oben).toEqual([...oben].sort((a, b) => a - b));

  await expect(weiter).not.toHaveAttribute('aria-disabled', 'true');
  await weiter.click();
  await expect(page).toHaveURL(/#\/anlagen\?anzucht=R$/);
  const a1 = page.getByRole('list', { name: 'Anzucht', exact: true }).getByRole('link').first();
  await expect(a1).toBeInViewport({ ratio: 1 });
  await page.getByRole('list', { name: 'Anzucht', exact: true }).getByRole('link', { name: /A3/ }).click();
  await expect(page).toHaveURL(/#\/gefaess\/R-A3$/);
  await expect(
    page.getByRole('button', { name: 'Würfel 1.3, Chili Prairie Fire', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Würfel 1.5, frei', exact: true })).toBeVisible();
});

test('WT-AK4 «Rückgängig» storniert den Vorgang; danach bleiben «Weiter säen» und «Zu Heute»', async ({
  page,
}) => {
  const m = await oeffnen(page);
  await gesaet(page);
  const main = page.locator('main');
  const rueck = knopf(main, 'Rückgängig machen');
  await expect(rueck).toHaveText('Rückgängig');
  await expect(rueck).toBeEnabled();
  await rueck.click();
  await expect(main.getByText('Rückgängig gemacht')).toBeVisible();
  await expect(rueck).toHaveCount(0);
  await expect(knopf(main, 'Weiter säen')).toBeVisible();
  await expect(knopf(main, 'Zu Heute')).toBeVisible();
  await expect(main.getByRole('link', { name: /^Nächste Aufgabe:/ })).toHaveCount(0);
  const satz = m.geschrieben.filter(([t]) => t === 'satz').map(([, z]) => z);
  expect(satz[0]).toMatchObject({ sorte_id: SORTE_W.prairie, anzuchtort_platz_id: platzId('A3') });
  // alle Zeilen des Vorgangs, in umgekehrter Reihenfolge
  expect(m.storniert).toEqual(m.geschrieben.map(([t, z]) => [t, z['client_id']]).reverse());
});

test('WT-AK5 Tasten beim Säen und danach tragen Symbol und Wort, sind 68 dp hoch und passen auf 360 dp', async ({
  page,
}) => {
  await oeffnen(page);
  const pruefen = async (tasten: Locator, woerter: string[]) => {
    await expect(tasten).toHaveText(woerter);
    for (const t of await tasten.all()) {
      await expect(t.locator('svg.hv-symbol')).toHaveCount(1);
      const b = await rahmen(t);
      expect(b.height).toBeGreaterThanOrEqual(68);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
      expect(await t.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
  };
  const fuss = page.locator('.hv-saeen-fuss .hv-btn');
  await expect(fuss).toHaveCount(1);
  await pruefen(fuss, ['Weiter']);
  await sorteOeffnen(page, 'Chili', 'Prairie Fire');
  await pruefen(fuss, ['Weitere', 'Diese säen']);
  await knopf(page, 'Diese säen').click();
  await pruefen(fuss, ['Zurück', 'Säen speichern']);
  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText('Gespeichert: 1 Satz, 2 Schwämme')).toBeVisible({ timeout: 15_000 });
  await pruefen(page.locator('main .hv-btn'), [
    'Weiter säen',
    'Nächste Aufgabe: Gefäss prüfen R-3.3',
    'Zu Heute',
    'Rückgängig',
  ]);
});
