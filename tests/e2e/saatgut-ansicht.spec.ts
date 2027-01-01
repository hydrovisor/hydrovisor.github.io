// Saatgut: verdichtete Liste und Sortenansicht mit Steckbrief, Phasentabelle und Herkunft auf Tipp (Issue #353,
// Plan 353 Testliste E2E; SV-AK1, SV-AK2, SV-AK4 bis SV-AK7, SV-AK9, SV-AK10; Entscheid 0045). 360 × 640 aus der
// Konfiguration. REST, Storage und Edge Functions sind über page.route nachgebildet (rest.ts); Fixture
// tests/fixtures/saatgut-ansicht.ts. Keine Personendaten, die Quellen sind erfunden.
import type { Locator, Page, Route, TestInfo } from '@playwright/test';
import { ansichtTeile, JETZT, QUELLE, SORTE } from '../fixtures/saatgut-ansicht.ts';
import type { Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { expect, test } from './konto.ts';
import {
  erfassenKamera,
  FUNKTIONEN,
  knopf,
  NEUES_SAATGUT,
  NICHT_EINGERICHTET,
  SIGNIEREN,
  SIGNIERTER_LINK,
  testbild,
} from './lokal-db.ts';
import { restNachbilden } from './rest.ts';

interface Stand {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
}

async function appVorbereiten(page: Page, daten: Teile = ansichtTeile()): Promise<Stand> {
  // Tütenbild im Hochformat (84 × 112 im Kopf, 40 × 52 in der Liste)
  const jpeg = await testbild(page, '#2e7d32', 'Tüte');
  const s: Stand = { daten, geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        s.geschrieben.push([tabelle, z]);
        if (!tabelle.startsWith('rpc/')) zeileAufnehmen(daten, tabelle, z, JETZT);
      }
    },
    () => undefined,
  );
  await page.route(SIGNIEREN, async (route: Route) => {
    const anfrage = route.request();
    const pfad = decodeURIComponent(
      new URL(anfrage.url()).pathname.replace(/^.*\/object\/sign\/saattueten\//, ''),
    );
    if (anfrage.method() === 'POST')
      return route.fulfill({ json: { signedURL: `/object/sign/saattueten/${pfad}?token=e2e` } });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: jpeg });
  });
  await page.route(`${FUNKTIONEN}/ki-recherche`, (route) => route.fulfill({ json: NICHT_EINGERICHTET }));
  await page.clock.setFixedTime(JETZT);
  return s;
}

async function listeOeffnen(page: Page): Promise<void> {
  await page.goto('/#/sorten');
  await expect(page.getByRole('heading', { name: 'Saatgut', level: 1 })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('a.hv-sortenzeile').first()).toBeVisible({ timeout: 15_000 });
}

async function sorteOeffnen(page: Page, sorteId: string, name: string): Promise<void> {
  await page.goto(`/#/sorten/${sorteId}`);
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible({ timeout: 15_000 });
}

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

/** Bildschirmfoto in test-results/ und am Bericht (für Abnahme 1) */
async function bildschirm(page: Page, testInfo: TestInfo, name: string, ganz = true): Promise<void> {
  const pfad = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path: pfad, fullPage: ganz });
  await testInfo.attach(name, { path: pfad, contentType: 'image/png' });
}

async function kasten(ziel: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const k = await ziel.boundingBox();
  if (!k) throw new Error('Element ohne Fläche');
  return k;
}

/** Oberkante im Dokument (unabhängig vom Scrollstand) */
const obenImDokument = (ziel: Locator) =>
  ziel.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

const filterGruppe = (page: Page) => page.getByRole('group', { name: 'Filter' });
const filter = (page: Page, name: string | RegExp) => filterGruppe(page).getByRole('button', { name });
const karte = (page: Page, titel: string): Locator =>
  page
    .locator('section.hv-card')
    .filter({ has: page.locator('h3.hv-card-title', { hasText: new RegExp(`^${titel}`) }) });
const phasenzeile = (page: Page, phase: string) =>
  karte(page, 'Phasen').getByRole('button', { name: new RegExp(`^${phase} `) });
const blatt = (page: Page, titel: string | RegExp) => page.getByRole('dialog', { name: titel });

/** sichtbare Tippflächen (Links und Tasten) unter 48 dp in Höhe oder Breite */
async function zuKleineTippflaechen(page: Page, wurzel: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const zuKlein: string[] = [];
    for (const w of document.querySelectorAll(sel)) {
      for (const e of w.querySelectorAll<HTMLElement>('a[href], button, label.hv-btn')) {
        const r = e.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || e.closest('[aria-hidden="true"]')) continue;
        if (r.height < 48 || r.width < 48)
          zuKlein.push(
            `${(e.textContent || e.getAttribute('aria-label') || e.tagName).trim()} ${String(Math.round(r.width))}×${String(Math.round(r.height))}`,
          );
      }
    }
    return zuKlein;
  }, wurzel);
}

// ---------------------------------------------------------------------
// Liste «Saatgut»
// ---------------------------------------------------------------------

// #380 (Entscheid 0055 Punkt 1, ersetzt 0045 Punkt 5): Kopf ohne Taste; unter «Säen» steht «Neues Saatgut erfassen»
// (68 dp), die erste Sortenzeile rutscht eine Taste tiefer (höchstens 360 px); «Von Hand» steht in der Kamera
test('SV-AK1 Kopf ohne Taste, Säen und Neues Saatgut erfassen je 68 dp, erste Sortenzeile höchstens 360 px unter dem Rand, Von Hand in der Kamera', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await listeOeffnen(page);

  const titel = await kasten(page.getByRole('heading', { name: 'Saatgut', level: 1 }));
  await expect(knopf(page, 'Tüte erfassen')).toHaveCount(0);

  const saeen = await kasten(page.getByRole('link', { name: 'Säen', exact: true }));
  expect(saeen.height).toBeGreaterThanOrEqual(68);
  expect(saeen.y).toBeGreaterThanOrEqual(titel.y + titel.height);
  const erfassen = await kasten(knopf(page, NEUES_SAATGUT));
  expect(erfassen.height).toBeGreaterThanOrEqual(68);
  expect(erfassen.y).toBeGreaterThanOrEqual(saeen.y + saeen.height);

  await expect(filterGruppe(page)).toBeVisible();
  const ersteZeile = await kasten(page.locator('a.hv-sortenzeile').first());
  expect(ersteZeile.y).toBeLessThanOrEqual(360);
  await bildschirm(page, testInfo, 'saatgut-liste', false);

  // «Von Hand erfassen» steht nicht in der Liste; «Von Hand» steht in der Kamera von «Neues Saatgut erfassen»
  await expect(page.getByRole('link', { name: 'Von Hand erfassen', exact: true })).toHaveCount(0);
  await knopf(page, NEUES_SAATGUT).click();
  await expect(erfassenKamera(page)).toBeVisible();
  await expect(
    erfassenKamera(page).getByRole('list', { name: 'Seiten' }).locator('[aria-current="step"]'),
  ).toContainText('Vorderseite');
  const vonHand = erfassenKamera(page).getByRole('button', { name: 'Von Hand', exact: true });
  await expect(vonHand).toBeVisible();
  expect((await kasten(vonHand)).height).toBeGreaterThanOrEqual(48);
  await bildschirm(page, testInfo, 'neues-saatgut-kamera');
  await vonHand.click();
  await expect(page.getByRole('heading', { name: 'Angaben zur Tüte', level: 1 })).toBeVisible();
});

test('SV-AK2 Filter als eine Zeile mit aria-pressed und den Namen «Vorrätig · n», «Ohne Foto · n», «Aufgebraucht · n»; Fotos nachtragen nur im Filter Ohne Foto', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await listeOeffnen(page);

  const tasten = filterGruppe(page).getByRole('button');
  await expect(tasten).toHaveCount(3);
  await expect(filter(page, 'Vorrätig · 5')).toHaveAttribute('aria-pressed', 'true');
  await expect(filter(page, 'Ohne Foto · 1')).toHaveAttribute('aria-pressed', 'false');
  await expect(filter(page, 'Aufgebraucht · 1')).toHaveAttribute('aria-pressed', 'false');
  // eine Zeile: alle drei Segmente auf derselben Höhe
  const oben = await Promise.all((await tasten.all()).map(async (t) => (await kasten(t)).y));
  expect(new Set(oben.map((y) => Math.round(y))).size).toBe(1);
  await ohneWaagrechtesScrollen(page);

  // «Fotos nachtragen» nur im Filter «Ohne Foto»
  const nachtragen = page.getByRole('button', { name: /^Fotos nachtragen · \d+ ohne Foto$/ });
  await expect(nachtragen).toHaveCount(0);
  await filter(page, 'Ohne Foto · 1').click();
  await expect(filter(page, 'Ohne Foto · 1')).toHaveAttribute('aria-pressed', 'true');
  await expect(filter(page, 'Vorrätig · 5')).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByRole('button', { name: 'Fotos nachtragen · 1 ohne Foto', exact: true }),
  ).toBeVisible();
  await expect(page.locator('a.hv-sortenzeile')).toHaveCount(1);
  await expect(page.locator('a.hv-sortenzeile')).toHaveAccessibleName(/^Cayenne/);
  await ohneWaagrechtesScrollen(page);
  await bildschirm(page, testInfo, 'saatgut-filter-ohne-foto', false);

  await filter(page, 'Aufgebraucht · 1').click();
  await expect(nachtragen).toHaveCount(0);
  await expect(page.locator('a.hv-sortenzeile')).toHaveCount(1);
  await expect(page.locator('a.hv-sortenzeile')).toContainText('aufgebraucht');

  // der Start von «Fotos nachtragen» aus dem Filter
  await filter(page, 'Ohne Foto · 1').click();
  await page.getByRole('button', { name: 'Fotos nachtragen · 1 ohne Foto', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fotos nachtragen', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: '1 von 1: Cayenne', level: 2 })).toBeVisible();
});

test('SV-AK2 ein Filter mit 0 Treffern fehlt, solange er nicht gewählt ist', async ({ page }) => {
  await appVorbereiten(page, ansichtTeile({ ohneAufgebraucht: true }));
  await listeOeffnen(page);
  await expect(filterGruppe(page).getByRole('button')).toHaveCount(2);
  await expect(filter(page, 'Vorrätig · 6')).toHaveAttribute('aria-pressed', 'true');
  await expect(filter(page, 'Ohne Foto · 1')).toBeVisible();
  await expect(filter(page, /^Aufgebraucht/)).toHaveCount(0);
});

test('SV-AK2 nur Vorrätig übrig: «n Sorten vorrätig» statt der Gruppe', async ({ page }, testInfo) => {
  await appVorbereiten(page, ansichtTeile({ nurVorraetig: true }));
  await listeOeffnen(page);
  await expect(filterGruppe(page)).toHaveCount(0);
  await expect(page.getByText('6 Sorten vorrätig', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Fotos nachtragen/ })).toHaveCount(0);
  await expect(page.locator('a.hv-sortenzeile')).toHaveCount(6);
  await ohneWaagrechtesScrollen(page);
  await bildschirm(page, testInfo, 'saatgut-nur-vorraetig', false);
});

test('SV-AK4 je Gemüse eine Karte mit Zeilen, Tütenbild im Hochformat oder Platzhalter, abweichender Status als Wort', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await listeOeffnen(page);

  // Salat: eine Karte mit zwei Zeilen und Trennlinie, Zusatzzeile mit Keimart und Keimdauer
  const salat = page.getByRole('region', { name: 'Salat', exact: true });
  await expect(salat.getByRole('heading', { name: 'Salat', level: 2 })).toBeVisible();
  await expect(salat.locator('ul.hv-sortengruppe')).toHaveCount(1);
  await expect(salat.locator('ul.hv-sortengruppe > li')).toHaveCount(2);
  const lollo = salat.getByRole('link', { name: /^Lollo Rossa/ });
  await expect(lollo).toHaveCount(1);
  await expect(lollo).toHaveAttribute('href', new RegExp(`#/sorten/${SORTE.lollo}$`));
  await expect(lollo).toContainText('Lichtkeimer · keimt in 2–7 Tagen');
  await expect(lollo).not.toContainText(/vollständig|Recherche offen|ohne Foto/);
  const bild = lollo.locator('.hv-sortenzeile-bild img');
  await expect(bild).toHaveAttribute('src', SIGNIERTER_LINK, { timeout: 15_000 });
  const rahmen = await kasten(lollo.locator('.hv-sortenzeile-bild'));
  expect(rahmen.height).toBeGreaterThan(rahmen.width);
  expect((await kasten(lollo)).height).toBeGreaterThanOrEqual(48);

  // Tomate: «Recherche offen» als Wort; Chili: Platzhalter und «ohne Foto»
  const ochsenherz = page
    .getByRole('region', { name: 'Tomate', exact: true })
    .getByRole('link', { name: /^Ochsenherz/ });
  await expect(ochsenherz.locator('.hv-badge')).toHaveText(['Recherche offen']);
  const cayenne = page
    .getByRole('region', { name: 'Chili', exact: true })
    .getByRole('link', { name: /^Cayenne/ });
  await expect(cayenne.locator('.hv-sortenzeile-bild svg')).toHaveCount(1);
  await expect(cayenne.locator('.hv-sortenzeile-bild img')).toHaveCount(0);
  await expect(cayenne.locator('.hv-badge')).toHaveText(['ohne Foto']);
  const platzhalter = await kasten(cayenne.locator('.hv-sortenzeile-bild'));
  expect(platzhalter.height).toBeGreaterThan(platzhalter.width);

  // die aufgebrauchte Sorte steht nur im Filter «Aufgebraucht», dort mit dem Wort
  await expect(page.getByRole('link', { name: /^Mooskrause/ })).toHaveCount(0);
  await filter(page, 'Aufgebraucht · 1').click();
  await expect(page.getByRole('link', { name: /^Mooskrause/ }).locator('.hv-badge')).toHaveText([
    'aufgebraucht',
  ]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await bildschirm(page, testInfo, 'saatgut-filter-aufgebraucht', false);
  await filter(page, 'Vorrätig · 5').click();
  await bildschirm(page, testInfo, 'saatgut-liste-ganz');
});

// ---------------------------------------------------------------------
// Sortenansicht
// ---------------------------------------------------------------------

test('SV-AK5 Reihenfolge Kopf, Steckbrief, Phasen, Saatmenge, Quellen, Vorrat, Tütenfotos; höchstens 1700 px lang, Phasen höchstens 420 px unter dem Rand', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');

  // Kopf: Rücklink, Art, Name, Vorrat und Vollständigkeit als Wort
  await expect(page.getByRole('link', { name: 'Saatgut', exact: true })).toHaveAttribute(
    'href',
    /#\/saatgut$/,
  );
  const kopf = page.locator('header.hv-sorte-kopf');
  await expect(kopf).toContainText('Salat');
  await expect(kopf.locator('.hv-badge')).toHaveText(['Vorrätig', 'vollständig']);
  await expect(kopf).toContainText('1 Prüfauftrag');
  await expect(kopf.getByRole('img', { name: 'Tütenfoto Vorderseite', exact: true })).toHaveAttribute(
    'src',
    SIGNIERTER_LINK,
    { timeout: 15_000 },
  );

  // Steckbrief mit vier Kennzahlen
  const steckbrief = page.getByRole('region', { name: 'Steckbrief' });
  await expect(steckbrief.locator('.hv-kennzahl')).toHaveCount(4);
  await expect(steckbrief.locator('.hv-kennzahl').nth(0)).toContainText(
    /Keimart\s*Lichtkeimer\s*braucht Licht/,
  );
  await expect(steckbrief.locator('.hv-kennzahl').nth(1)).toContainText(/Keimtemperatur\s*15–20\s*°C/);
  await expect(steckbrief.locator('.hv-kennzahl').nth(2)).toContainText(/Keimt in\s*2–7\s*Tagen/);
  await expect(steckbrief.locator('.hv-kennzahl').nth(3)).toContainText(
    /Saatmenge\s*1–3\s*Samen\s*je Schwamm/,
  );

  const quellen = page.getByRole('button', { name: 'Quellen · 7 anzeigen', exact: true });
  const fotos = page.getByRole('button', { name: 'Tütenfotos · 2 Seiten anzeigen', exact: true });
  await expect(quellen).toHaveAttribute('aria-expanded', 'false');
  await expect(fotos).toHaveAttribute('aria-expanded', 'false');

  const folge = [
    kopf,
    steckbrief,
    karte(page, 'Phasen'),
    karte(page, 'Saatmenge'),
    quellen,
    karte(page, 'Vorrat'),
    fotos,
  ];
  const oben: number[] = [];
  for (const teil of folge) oben.push(await obenImDokument(teil));
  expect(oben).toEqual([...oben].sort((a, b) => a - b));
  expect(new Set(oben).size).toBe(folge.length);

  // Plan 353 A4: «Phasentabelle beginnt» misst die Oberkante der Karte «Phasen»
  expect(oben[2]).toBeLessThanOrEqual(420);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(1700);
  await ohneWaagrechtesScrollen(page);
  await bildschirm(page, testInfo, 'sorte-ganz');
});

test('SV-AK6 Phasentabelle: je Phase Dauer, pH und EC mit Klasse, BBCH beim Namen, «Prüfauftrag» als Wort, Wechselmerkmale', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');
  const phasen = karte(page, 'Phasen');
  const zeilen = phasen.locator('button.hv-phasentabelle-zeile');
  await expect(zeilen).toHaveCount(3);

  const zelle = (zeile: Locator, n: number) => zeile.locator('.hv-phasentabelle-zelle').nth(n);
  const keimung = zeilen.nth(0);
  await expect(keimung.locator('.hv-phasentabelle-phase')).toContainText(/Keimung\s*BBCH 0–9/);
  await expect(zelle(keimung, 0)).toContainText(/Dauer\s*2–7\s*Klasse C/);
  await expect(zelle(keimung, 1)).toContainText(/pH\s*entfällt/);
  await expect(zelle(keimung, 2)).toContainText(/EC\s*entfällt/);
  await expect(keimung).not.toContainText('Prüfauftrag');

  const anzucht = zeilen.nth(1);
  await expect(anzucht.locator('.hv-phasentabelle-phase')).toContainText(/Anzucht\s*BBCH 10–12/);
  await expect(zelle(anzucht, 0)).toContainText(/7–23\s*Klasse A/);
  await expect(zelle(anzucht, 1)).toContainText(/5\.5–6\.5\s*Klasse C/);
  await expect(zelle(anzucht, 1)).not.toContainText('Prüfauftrag');
  // EC der Anzucht kommt aus der Kulturgruppe: Klasse D und das Wort «Prüfauftrag»
  await expect(zelle(anzucht, 2)).toContainText(/0\.4–0\.8\s*Klasse D\s*Prüfauftrag/);

  const wachstum = zeilen.nth(2);
  await expect(wachstum.locator('.hv-phasentabelle-phase')).toContainText(/Wachstum\s*BBCH 13–49/);
  await expect(zelle(wachstum, 0)).toContainText(/18–50\s*Klasse A/);
  await expect(zelle(wachstum, 1)).toContainText(/5\.5–6\s*Klasse B1/);
  await expect(zelle(wachstum, 2)).toContainText(/1–1\.6\s*Klasse B1/);
  await expect(wachstum).toHaveAccessibleName(
    /^Wachstum BBCH 13–49 Dauer 18–50 Klasse A pH 5\.5–6 Klasse B1 EC 1–1\.6 Klasse B1 ?, Herkunft anzeigen$/,
  );

  // Streifen K, A, W im Verhältnis der typischen Dauer (4 : 14 : 30)
  const streifen = phasen.locator('.hv-phasenstreifen > span');
  await expect(streifen).toHaveText(['K', 'A', 'W']);
  const breiten = await Promise.all((await streifen.all()).map(async (s) => (await kasten(s)).width));
  expect(breiten[0]).toBeLessThan(breiten[1] ?? 0);
  expect(breiten[1]).toBeLessThan(breiten[2] ?? 0);

  await expect(phasen.getByRole('heading', { name: 'Wechsel zur nächsten Phase' })).toBeVisible();
  const wechsel = phasen.locator('.hv-phasenwechsel');
  await expect(wechsel).toHaveText([
    /K → A\s*Sind die Keimblätter vollständig entfaltet\?/,
    /A → W\s*Hat der Sämling 3 bis 5 echte Blätter/,
  ]);
  // der Phasenname endet vor der Spalte «Dauer»
  for (const z of await zeilen.all()) {
    const name = await kasten(z.locator('.hv-phasentabelle-name'));
    const breite = await z
      .locator('.hv-phasentabelle-name > span')
      .nth(1)
      .evaluate((e) => e.getBoundingClientRect().right);
    expect(breite).toBeLessThanOrEqual((await kasten(zelle(z, 0))).x);
    expect(name.x).toBeGreaterThanOrEqual(0);
  }
  // kein Text läuft aus seiner Zelle
  expect(
    await phasen.evaluate((k) =>
      [...k.querySelectorAll<HTMLElement>('.hv-phasentabelle-zelle, .hv-phasentabelle-phase')]
        .filter((z) => z.scrollWidth > z.clientWidth + 1)
        .map((z) => z.textContent),
    ),
  ).toEqual([]);
  await phasen.scrollIntoViewIfNeeded();
  await bildschirm(page, testInfo, 'sorte-phasen', false);
});

test('SV-AK7 Tipp auf eine Phasenzeile öffnet das Blatt «Herkunft» mit Wert, Klasse, Ebene, Verlässlichkeit, Quellentitel und «Quelle öffnen»; Schliessen und Escape geben den Fokus zurück', async ({
  page,
}, testInfo) => {
  await appVorbereiten(page);
  await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');

  // ohne Tipp steht kein Quellenlink in der Phasentabelle (und nirgends auf der Seite)
  await expect(karte(page, 'Phasen').getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Quelle öffnen/ })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const zeile = phasenzeile(page, 'Wachstum');
  await zeile.click();
  const herkunft = blatt(page, 'Wachstum · Herkunft');
  await expect(herkunft).toBeVisible();
  const eintraege = herkunft.locator('.hv-quellenzeile');
  await expect(eintraege).toHaveCount(3);
  // Werte derselben Quelle stehen in einem Eintrag
  const phEc = eintraege.nth(1);
  await expect(phEc).toContainText('pH 5.5–6 · EC 1–1.6 mS/cm');
  await expect(phEc).toContainText('Klasse B1 · Fachstelle · Wert der Art · belegt');
  await expect(phEc).toContainText(
    'Leitfähigkeit und pH in der Hydrokultur, Merkblatt einer Beratungsstelle',
  );
  await expect(phEc).toContainText('Quelle öffnen');
  await expect(eintraege.nth(0)).toContainText('Dauer 18–50 Tage');
  await expect(eintraege.nth(0)).toContainText('Klasse A · Studie · Wert der Art · belegt');
  const link = herkunft.getByRole('link', { name: /Quelle öffnen/ }).nth(1);
  await expect(link).toHaveAttribute('href', `https://example.org/${QUELLE.fachstelle}`);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(herkunft).toContainText(
    'Klassen: A Studie · B1 Fachstelle · B2 Hersteller · C Praxis, Tüte, Katalog · D nicht belegt',
  );
  // der Fokus liegt im Blatt
  expect(await herkunft.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await ohneWaagrechtesScrollen(page);
  await bildschirm(page, testInfo, 'sorte-herkunft-wachstum', false);

  // Escape schliesst, der Fokus kehrt auf die Zeile zurück
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(zeile).toBeFocused();

  // «Schliessen» schliesst, der Fokus kehrt auf die Zeile zurück
  const anzucht = phasenzeile(page, 'Anzucht');
  await anzucht.click();
  const blattAnzucht = blatt(page, 'Anzucht · Herkunft');
  await expect(blattAnzucht).toBeVisible();
  // Prüfauftrag ohne Quelle: Wort statt Link
  const pruef = blattAnzucht.locator('.hv-quellenzeile').filter({ hasText: 'EC 0.4–0.8 mS/cm' });
  await expect(pruef).toContainText('Klasse D · nicht belegt · Wert der Kulturgruppe · Prüfauftrag');
  await expect(pruef).toContainText('Keine Quelle hinterlegt');
  await expect(pruef.getByRole('link')).toHaveCount(0);
  await blattAnzucht.getByRole('button', { name: 'Schliessen', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(anzucht).toBeFocused();

  // eine Kennzahl des Steckbriefs öffnet «Keimung · Herkunft»
  const keimart = page.getByRole('region', { name: 'Steckbrief' }).getByRole('button', { name: /^Keimart/ });
  await keimart.click();
  const blattKeimung = blatt(page, 'Keimung · Herkunft');
  await expect(
    blattKeimung.locator('.hv-quellenzeile').filter({ hasText: 'Keimart Lichtkeimer' }),
  ).toContainText('Klasse C · Tüte · Wert der Sorte · belegt');
  await page.keyboard.press('Escape');
  await expect(keimart).toBeFocused();
});

test('SV-AK9 Quellen und Tütenfotos klappen auf; Vorrat mit Packungen, Verlauf und Kein Saatgut mehr wie bisher', async ({
  page,
}, testInfo) => {
  const stand = await appVorbereiten(page);
  await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');

  // Quellen: zu, nach dem Tipp jede Quelle einmal, beste Klasse zuerst
  const quellen = page.getByRole('button', { name: 'Quellen · 7 anzeigen', exact: true });
  await expect(page.locator('.hv-quellenliste')).toHaveCount(0);
  await quellen.click();
  await expect(page.getByRole('button', { name: 'Quellen · 7 einklappen', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  const eintraege = page.locator('.hv-quellenliste .hv-quellenzeile');
  await expect(eintraege).toHaveCount(7);
  await expect(eintraege.nth(0)).toContainText('Klasse A · Dauer Anzucht');
  await expect(eintraege.nth(2)).toContainText('Klasse B1 · BBCH aller Phasen, Wechsel K → A');
  await expect(eintraege.nth(6)).toContainText('Klasse C · Dauer Keimung, pH Anzucht, Wechsel A → W');
  await expect(eintraege.nth(0)).toHaveAttribute('target', '_blank');
  await ohneWaagrechtesScrollen(page);
  await bildschirm(page, testInfo, 'sorte-quellen-offen');
  await page.getByRole('button', { name: 'Quellen · 7 einklappen', exact: true }).click();
  await expect(page.locator('.hv-quellenliste')).toHaveCount(0);

  // Tütenfotos: mit Fotos zu; aufgeklappt Kamera und die Fotofelder je Seite
  const fotofelder = page.locator('.hv-photo');
  await expect(fotofelder).toHaveCount(0);
  await expect(knopf(page, 'Vorder- und Rückseite aufnehmen')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tütenfotos · 2 Seiten anzeigen', exact: true }).click();
  await expect(knopf(page, 'Vorder- und Rückseite aufnehmen')).toBeVisible();
  await expect(fotofelder).toHaveCount(2);
  await expect(fotofelder.nth(0)).toContainText('Foto ersetzen');
  await bildschirm(page, testInfo, 'sorte-tuetenfotos-offen');

  // Vorrat: Status im Kopf der Karte, Packungen, «Packung erfassen», «Kein Saatgut mehr» schreibt ein Ereignis
  const vorrat = karte(page, 'Vorrat');
  await expect(vorrat.locator('.hv-badge')).toHaveText('Vorrätig');
  await expect(vorrat.locator('ul.hv-packungen > li')).toHaveCount(2);
  await expect(vorrat.getByText('2 Packungen', { exact: true })).toBeVisible();
  await expect(vorrat.locator('ul.hv-packungen > li').first()).toContainText(
    /gekauft \d{1,2}\.\d{1,2}\.\d{4}/,
  );
  await expect(vorrat.getByRole('link', { name: 'Packung erfassen', exact: true })).toHaveAttribute(
    'href',
    /#\/sorten\/neu$/,
  );
  await expect(vorrat.locator('ul.hv-sorte-werte > li')).toHaveCount(0);
  await knopf(page, 'Kein Saatgut mehr').click();
  await expect(knopf(page, 'Wieder vorrätig')).toBeVisible({ timeout: 15_000 });
  await expect(vorrat.locator('.hv-badge')).toHaveText('Aufgebraucht');
  await expect(vorrat).toContainText(
    'Säen zeigt diese Sorte nicht. Eine neue Packung macht sie wieder vorrätig.',
  );
  await expect(vorrat.locator('ul.hv-sorte-werte > li')).toHaveText(['07.01.2027 · Kein Saatgut mehr']);
  await expect(page.locator('header.hv-sorte-kopf .hv-badge').first()).toHaveText('Aufgebraucht');
  const ereignisse = stand.geschrieben.filter(([t]) => t === 'vorrat_ereignis').map(([, z]) => z);
  expect(ereignisse).toHaveLength(1);
  expect(ereignisse[0]).toMatchObject({ sorte_id: SORTE.lollo, typ: 'aufgebraucht' });
  // die Recherche gibt es nur, solange die Sorte unvollständig ist
  await expect(knopf(page, 'Recherche starten')).toHaveCount(0);
});

test('SV-AK9 ohne Foto steht Tütenfotos offen; Saatempfehlung bestätigen und Recherche starten wie bisher', async ({
  page,
}, testInfo) => {
  const stand = await appVorbereiten(page);

  // Cayenne ohne Foto: Abschnitt offen, Platzhalter im Kopf
  await sorteOeffnen(page, SORTE.cayenne, 'Cayenne');
  await expect(page.getByRole('img', { name: 'Noch kein Tütenfoto' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Tütenfotos · noch kein Foto einklappen', exact: true }),
  ).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.hv-photo')).toHaveCount(2);
  await expect(page.locator('.hv-photo').first()).toContainText('Tütenfoto ergänzen');
  await expect(knopf(page, 'Vorder- und Rückseite aufnehmen')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tütenfoto vergrössern' })).toHaveCount(0);
  await bildschirm(page, testInfo, 'sorte-ohne-foto');

  // Ochsenherz unvollständig: «Recherche starten», unbestätigte Saatempfehlung
  await sorteOeffnen(page, SORTE.ochsenherz, 'Ochsenherz');
  await expect(page.locator('header.hv-sorte-kopf .hv-badge')).toHaveText(['Vorrätig', 'unvollständig']);
  await expect(page.locator('header.hv-sorte-kopf')).toContainText('2 Prüfaufträge');
  const saatmenge = karte(page, 'Saatmenge');
  await expect(saatmenge).toContainText('Dauerkultur Frucht');
  await expect(saatmenge).toContainText('Klasse C · noch nicht bestätigt');
  await expect(saatmenge.locator('.hv-saatmenge-zahl')).toHaveText(/^1\s*Samen$/);
  await knopf(page, 'Saatempfehlung bestätigen').click();
  await expect.poll(() => stand.geschrieben.filter(([t]) => t === 'rpc/wissen_app_schreiben').length).toBe(1);
  await knopf(page, 'Recherche starten').click();
  await expect(page.getByText(/noch nicht eingerichtet/)).toBeVisible({ timeout: 15_000 });

  // bestätigte Saatempfehlung: Datum statt Taste
  await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');
  const lollo = karte(page, 'Saatmenge');
  await expect(lollo.locator('ul.hv-saatmenge > li')).toHaveCount(3);
  await expect(lollo.locator('ul.hv-saatmenge > li').first()).toContainText(
    'Klasse C · bestätigt am 12.11.2026',
  );
  await expect(knopf(page, 'Saatempfehlung bestätigen')).toHaveCount(0);
});

for (const thema of ['hell', 'dunkel'] as const) {
  test(`SV-AK10 Thema ${thema}: Liste, Sortenansicht und Blatt ohne waagrechtes Scrollen, Tippflächen mindestens 48 dp, Tütenbild öffnet die grosse Ansicht mit Vorder- und Rückseite`, async ({
    page,
  }, testInfo) => {
    await appVorbereiten(page, ansichtTeile({ thema }));
    await listeOeffnen(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'dunkel' ? 'dark' : 'light');
    await ohneWaagrechtesScrollen(page);
    expect(await zuKleineTippflaechen(page, 'main')).toEqual([]);
    await bildschirm(page, testInfo, `liste-${thema}`, false);

    await sorteOeffnen(page, SORTE.lollo, 'Lollo Rossa');
    await page.getByRole('button', { name: 'Quellen · 7 anzeigen', exact: true }).click();
    await page.getByRole('button', { name: 'Tütenfotos · 2 Seiten anzeigen', exact: true }).click();
    await expect(page.locator('.hv-photo')).toHaveCount(2);
    await ohneWaagrechtesScrollen(page);
    expect(await zuKleineTippflaechen(page, 'main')).toEqual([]);
    await bildschirm(page, testInfo, `sorte-${thema}`);

    // Blatt «Herkunft»
    await page.evaluate(() => window.scrollTo(0, 0));
    await phasenzeile(page, 'Wachstum').click();
    await expect(blatt(page, 'Wachstum · Herkunft')).toBeVisible();
    await ohneWaagrechtesScrollen(page);
    expect(await zuKleineTippflaechen(page, 'dialog')).toEqual([]);
    const unten = await blatt(page, 'Wachstum · Herkunft').evaluate((d) => d.getBoundingClientRect().bottom);
    expect(Math.round(unten)).toBe(640);
    await bildschirm(page, testInfo, `herkunft-${thema}`, false);
    await page.keyboard.press('Escape');

    // Tipp auf das Tütenbild im Kopf: grosse Ansicht mit der Wahl Vorder- und Rückseite
    await page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true }).click();
    const gross = blatt(page, 'Tütenfoto');
    await expect(gross).toBeVisible();
    await expect(gross.getByRole('img', { name: 'Tütenfoto Vorderseite', exact: true })).toHaveAttribute(
      'src',
      SIGNIERTER_LINK,
      { timeout: 15_000 },
    );
    const seiten = gross.getByRole('group', { name: 'Seite der Tüte' });
    await expect(seiten).toBeVisible();
    // Plan 401: eine Taste mit der gezeigten Seite statt der Choice
    await seiten.getByRole('button', { name: 'Vorderseite, Rückseite zeigen', exact: true }).click();
    await expect(gross.getByRole('img', { name: 'Tütenfoto Rückseite', exact: true })).toBeVisible();
    await ohneWaagrechtesScrollen(page);
    expect(await zuKleineTippflaechen(page, 'dialog')).toEqual([]);
    await bildschirm(page, testInfo, `tuetenfoto-gross-${thema}`, false);
    await gross.getByRole('button', { name: 'Schliessen', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Tütenfoto vergrössern', exact: true })).toBeFocused();
  });
}
