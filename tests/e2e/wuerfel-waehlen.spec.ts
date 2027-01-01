// Würfel im Raster wählen und säen (Issue #388, Plan 388 Testliste E2E, Entscheid 0058; WS-AK1 bis WS-AK4, WS-AK7).
// Fall des Auftrags: A3 mit Vilma F1 auf 1.1 und 1.2, Prairie Fire über beide Wege auf 1.3 und 1.4 (Vorschlag der App
// 2.1 und 2.2). REST und Auth über page.route nachgebildet (tests/e2e/rest.ts, wie wuerfelplatz.spec.ts und
// saeen-box-zuerst.spec.ts); feste Uhr WAHL_JETZT (Do 7.1.2027 09:00 Zürich); 360 × 640 aus der Konfiguration. Die
// Claude API wird nicht berührt. Keine Personendaten.
//
// Erwartete Oberfläche (Plan 388; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Box-Maske #/gefaess/R-A3: Raster role=group «Anzuchtbox A3» im Abschnitt «Zustand» (aria-label) direkt unter dem
//   Kopf; davor im <main> ausserhalb des <header> keine Taste und kein Link. Jeder Würfel ist ein <button> mit
//   aria-pressed: frei «Würfel 1.3, frei», gewählt «Würfel 1.3, frei, gewählt» (aria-pressed="true"), belegt «Würfel 1.1,
//   Vilma F1» (aria-pressed="true", solange markiert). Keine Liste «Pflanzen» (Legende) und kein Link «Säen» in der
//   Navigation «Weitere Handlungen».
// - Leiste unten: ein Element mit Klasse hv-wuerfelleiste (fester Fuss über der Tabbar «Hauptnavigation»). Ohne Wahl der
//   Link «Säen» → #/saeen?box=R-A3&von=gefaess; mit Wahl der Link «2 Würfel säen» bzw. «1 Würfel säen» →
//   #/saeen?box=R-A3&von=gefaess&wuerfel=3,4. Belegter Würfel: Titel «Würfel 1.1», je Pflanze ein Eintrag
//   (Klasse hv-wuerfelleiste-eintrag) mit «Vilma F1 · Keimung · Tag 3», Link «Keimung prüfen» → #/keimung/<satz> (nur
//   bei offener Keimprüfung) und Link «Pflanze öffnen» → #/pflanze/<pflanzung des Würfels>. Zweiter Tipp schliesst.
// - Sortenliste unter dem Raster: Listeneintrag «Ohne Würfelplatz: Cayenne 2» mit den Links «Pflanze öffnen» (erste
//   Pflanzung des Satzes) und «Keimung prüfen» (solange offen).
// - Säen Schritt 2: je Box zuerst das Raster «Anzuchtbox A3» (Würfel 56 dp), Vorschlag «Würfel 2.1, neu für Prairie
//   Fire», feste Wahl «Würfel 1.3, gewählt für Prairie Fire»; beide Tasten (button). Belegte Würfel role=img «Würfel 1.1,
//   Vilma F1», Würfel einer anderen Sorte ebenfalls keine Taste. Bei zwei Sätzen in der Box die Gruppe (Choice) «Sorte
//   für die Würfel» mit den Tasten «S1 Prairie Fire» und «S2 Cayenne». Satzkarte (region, Name = Sorte) mit fester Wahl
//   ohne Gruppen «Pflanzen» und «Schwämme», mit Gruppe «Samen je Schwamm», Zeilen «Würfel 1.3 bis 1.4» und «2 Würfel ·
//   Vorschlag 2 Schwämme». Bestätigung «Prairie Fire · A3 · 1.3 bis 1.4».
// - Sorte #/sorten/<sorte_id>: Taste oder Link «Säen» → #/saeen?sorte=<sorte_id>, Start in «Schritt 2 von 2».
// - Tipperzahl: aus der Box höchstens 7 ab dem ersten Würfel, aus der Sorte höchstens 4 ab «Säen» (eingeschlossen).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { a3MitVilma, PFLANZUNG_W, SATZ_W, SORTE_W, WAHL_JETZT } from '../fixtures/wuerfelwahl.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteOeffnen, sorteWaehlen } from './sortenwahl-hilfe.ts';

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  tipper: number;
}

async function oeffnen(page: Page, start: Teile, pfad: string): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], tipper: 0 };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, WAHL_JETZT);
      }
    },
    () => undefined,
  );
  await page.clock.setFixedTime(WAHL_JETZT);
  await page.goto(pfad);
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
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
const gruppe = (ort: Page | Locator, name: string) => ort.getByRole('group', { name, exact: true });
const karte = (page: Page, sorte: string) => page.getByRole('region', { name: sorte, exact: true });
const raster = (page: Page) => gruppe(page, 'Anzuchtbox A3');
const wuerfelKnopf = (page: Page, name: string) => raster(page).getByRole('button', { name, exact: true });
const wuerfelMitNamen = (page: Page, name: string) => raster(page).locator(`[aria-label="${name}"]`);
const leiste = (page: Page) => page.locator('.hv-wuerfelleiste');

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

async function rahmen(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('ohne Rahmen');
  return b;
}

/** Würfelnummern je Sorte aus den geschriebenen Zeilen */
function wuerfelJeSorte(m: Mitschnitt): Record<string, number[]> {
  const aus: Record<string, number[]> = {};
  for (const s of zeilenVon(m, 'satz'))
    aus[String(s['sorte_id'])] = zeilenVon(m, 'pflanzung')
      .filter((p) => p['satz_id'] === s['id'])
      .map((p) => Number(p['wuerfel_nr']))
      .sort((a, b) => a - b);
  return aus;
}

/** gespeicherter Endstand des Auftrags: ein Satz Prairie Fire in A3 mit zwei Pflanzungen auf 1.3 und 1.4 */
async function endstandPruefen(m: Mitschnitt): Promise<void> {
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBe(2);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({
    sorte_id: SORTE_W.prairie,
    anzuchtort_platz_id: platzId('A3'),
    anzahl_schwaemme: 2,
  });
  expect(saetze[0]?.['direktsaat_platz_id'] ?? null).toBeNull();
  expect(wuerfelJeSorte(m)).toEqual({ [SORTE_W.prairie]: [3, 4] });
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  // pflanzung.wuerfel_nr ist der Startplatz; kein Ereignis «verschieben» beim Säen in die Box
  expect(zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben')).toEqual([]);
}

/** Box-Maske A3 öffnen und warten, bis das Raster steht */
async function boxOeffnen(page: Page, start: Teile = a3MitVilma()): Promise<Mitschnitt> {
  const m = await oeffnen(page, start, '/#/gefaess/R-A3');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A3', { timeout: 15_000 });
  await expect(raster(page)).toBeVisible();
  return m;
}

// ---------------------------------------------------------------------
// WS-AK1 Weg 1: aus der Box
// ---------------------------------------------------------------------

test('WS-AK1 A3 mit Vilma auf 1.1 und 1.2: 1.3 und 1.4 antippen, «2 Würfel säen», Prairie Fire, speichern ergibt zwei Pflanzungen auf 1.3 und 1.4 in A3', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  await expect(leiste(page)).toBeVisible();
  await expect(knopf(leiste(page), 'Säen')).toHaveAttribute('href', '#/saeen?box=R-A3&von=gefaess');

  await tipp(m, wuerfelKnopf(page, 'Würfel 1.3, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.3, frei, gewählt')).toHaveAttribute('aria-pressed', 'true');
  await expect(knopf(leiste(page), '1 Würfel säen')).toBeVisible();
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.4, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.4, frei, gewählt')).toHaveAttribute('aria-pressed', 'true');
  await expect(wuerfelKnopf(page, 'Würfel 1.3, frei, gewählt')).toHaveAttribute('aria-pressed', 'true');
  await expect(wuerfelKnopf(page, 'Würfel 1.5, frei')).toHaveAttribute('aria-pressed', 'false');

  const saeen = knopf(leiste(page), '2 Würfel säen');
  await expect(saeen).toBeVisible();
  await tipp(m, saeen);
  await expect(page).toHaveURL(/#\/saeen\?box=R-A3&von=gefaess&wuerfel=3,4$/);

  // Schritt 1 mit Box wie Plan 323: Chili → Prairie Fire → «Wählen und weiter»
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Chili', 'Prairie Fire', (ziel) => tipp(m, ziel), { weiter: true });

  // Schritt 2: die gewählten Würfel stehen fest, keine Stepper für Pflanzen und Schwämme
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 1.4, gewählt für Chili Prairie Fire')).toBeVisible();
  await expect(raster(page).locator('[aria-label$=", neu für Chili Prairie Fire"]')).toHaveCount(0);
  await expect(wuerfelMitNamen(page, 'Würfel 2.1, frei')).toHaveCount(1);
  const k = karte(page, 'Chili Prairie Fire');
  await expect(gruppe(k, 'Pflanzen')).toHaveCount(0);
  await expect(gruppe(k, 'Schwämme')).toHaveCount(0);
  await expect(gruppe(k, 'Samen je Schwamm')).toBeVisible();
  await expect(k.getByText('Würfel 1.3 bis 1.4', { exact: true })).toBeVisible();
  await expect(k.getByText('2 Würfel · Vorschlag 2 Schwämme', { exact: true })).toBeVisible();
  // das Raster steht über der Satzkarte (Plan 388 A3)
  expect((await rahmen(raster(page))).y).toBeLessThan((await rahmen(k)).y);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz, 2 Schwämme/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Chili Prairie Fire · A3 · 1.3 bis 1.4', { exact: false })).toBeVisible();

  await endstandPruefen(m);
  expect(zeilenVon(m, 'pflanzvorgang')[0]?.['einstieg']).toBe('gefaess');
  // zwei Würfel, «2 Würfel säen», Chili, Prairie Fire, «Wählen und weiter», «Säen speichern»
  expect(m.tipper, 'ab dem ersten Würfel').toBeLessThanOrEqual(7);
});

// Lead, Plan 390 (U13): «2 Würfel säen» steht dort, wo in Säen die Hauptnavigation erscheint
test('WS-AK1 Doppeltipp auf «1 Würfel säen» bleibt in Säen Schritt 1; danach führt die Hauptnavigation wieder weiter', async ({
  page,
}) => {
  await boxOeffnen(page);
  await wuerfelKnopf(page, 'Würfel 1.3, frei').click();
  const saeen = knopf(leiste(page), '1 Würfel säen');
  await saeen.scrollIntoViewIfNeeded();
  const b = await saeen.boundingBox();
  if (!b) throw new Error('ohne Rahmen');
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(100);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#\/saeen\?box=R-A3&von=gefaess&wuerfel=3$/);
  await page
    .getByRole('navigation', { name: 'Hauptnavigation' })
    .getByRole('link', { name: 'Ernte', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/ernte$/);
});

// ---------------------------------------------------------------------
// WS-AK2 Weg 2: aus dem Saatgut
// ---------------------------------------------------------------------

test('WS-AK2 Prairie Fire über Saatgut: «Säen» startet in Schritt 2, Vorschlag 2.1 und 2.2, zwei Tipps auf 1.3 und 1.4, speichern ergibt denselben Endstand wie WS-AK1', async ({
  page,
}) => {
  const m = await oeffnen(page, a3MitVilma(), `/#/sorten/${SORTE_W.prairie}`);
  await expect(page.getByRole('heading', { name: 'Prairie Fire', level: 1 })).toBeVisible({
    timeout: 15_000,
  });
  const saeen = knopf(page.locator('main'), 'Säen');
  await expect(saeen).toBeVisible();
  await tipp(m, saeen);
  await expect(page).toHaveURL(new RegExp(`#/saeen\\?sorte=${SORTE_W.prairie}$`));

  await expect(page.getByText('Schritt 2 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Schritt 1 von 2')).toHaveCount(0);
  await expect(raster(page)).toBeVisible();
  // Vorschlag der App nach R6.4: die ganz freie Reihe 2
  await expect(wuerfelKnopf(page, 'Würfel 2.1, neu für Chili Prairie Fire')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 2.2, neu für Chili Prairie Fire')).toBeVisible();
  await expect(raster(page).locator('[aria-label$=", neu für Chili Prairie Fire"]')).toHaveCount(2);
  const k = karte(page, 'Chili Prairie Fire');
  await expect(k.getByText('Würfel 2.1 bis 2.2', { exact: true })).toBeVisible();

  // erster Tipp ersetzt den Vorschlag (Plan 388 A1)
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.3, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 2.1, frei')).toBeVisible();
  await expect(wuerfelKnopf(page, 'Würfel 2.2, frei')).toBeVisible();
  await expect(raster(page).locator('[aria-label$=", neu für Chili Prairie Fire"]')).toHaveCount(0);
  await expect(k.getByText('1 Würfel · Vorschlag 2 Schwämme', { exact: true })).toBeVisible();
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.4, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.4, gewählt für Chili Prairie Fire')).toBeVisible();
  await expect(k.getByText('Würfel 1.3 bis 1.4', { exact: true })).toBeVisible();
  await expect(k.getByText('2 Würfel · Vorschlag 2 Schwämme', { exact: true })).toBeVisible();
  await expect(gruppe(k, 'Schwämme')).toHaveCount(0);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz, 2 Schwämme/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Chili Prairie Fire · A3 · 1.3 bis 1.4', { exact: false })).toBeVisible();
  await endstandPruefen(m);
  // «Säen», 1.3, 1.4, «Säen speichern» (BZ-AK1: höchstens 5)
  expect(m.tipper, 'ab «Säen» in der Sorte').toBeLessThanOrEqual(4);
});

// ---------------------------------------------------------------------
// WS-AK3 belegter Würfel in der Box
// ---------------------------------------------------------------------

test('WS-AK3 belegter Würfel zeigt unten Sorte, Phase, «Keimung prüfen» und «Pflanze öffnen»; über dem Raster keine Tasten', async ({
  page,
}) => {
  await boxOeffnen(page);
  // über dem Raster keine Taste und kein Link ausser im Kopf
  const vorher = await page.evaluate(() => {
    const r = document.querySelector('[role="group"][aria-label="Anzuchtbox A3"]');
    if (!r) return ['kein Raster'];
    return [...document.querySelectorAll('main a, main button')]
      .filter((el) => !el.closest('header') && !r.contains(el))
      .filter((el) => (el.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
      .map((el) => (el.textContent ?? '').trim());
  });
  expect(vorher).toEqual([]);
  await expect(page.getByRole('list', { name: 'Pflanzen', exact: true })).toHaveCount(0);
  await expect(
    page
      .getByRole('navigation', { name: 'Weitere Handlungen' })
      .getByRole('link', { name: 'Säen', exact: true }),
  ).toHaveCount(0);
  await expect(raster(page).getByRole('button')).toHaveCount(25);
  // ohne Tipp kein «Keimung prüfen» (Vilma steht auf Würfeln, nicht unter «Ohne Würfelplatz»)
  await expect(page.getByRole('link', { name: 'Keimung prüfen' })).toHaveCount(0);

  const w11 = wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1');
  await expect(w11).toHaveAttribute('aria-pressed', 'false');
  await w11.click();
  await expect(w11).toHaveAttribute('aria-pressed', 'true');
  const l = leiste(page);
  await expect(l).toContainText('Würfel 1.1');
  const eintrag = l.locator('.hv-wuerfelleiste-eintrag');
  await expect(eintrag).toHaveCount(1);
  await expect(eintrag).toContainText('Tomate Vilma F1');
  await expect(eintrag).toContainText('Keimung · Tag 3');
  await expect(knopf(l, 'Keimung prüfen')).toHaveAttribute('href', `#/keimung/${SATZ_W.vilma}`);
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_W.vilma11}`);
  await expect(knopf(l, 'Säen')).toHaveCount(0);
  // «Keimung prüfen» steht nie zweimal im Bild (keimung.spec.ts)
  await expect(page.getByRole('link', { name: 'Keimung prüfen' })).toHaveCount(1);

  // 1.2 zeigt seine eigene Pflanzung
  await wuerfelKnopf(page, 'Würfel 1.2, Tomate Vilma F1').click();
  await expect(w11).toHaveAttribute('aria-pressed', 'false');
  await expect(l).toContainText('Würfel 1.2');
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_W.vilma12}`);

  // zweiter Tipp schliesst
  await wuerfelKnopf(page, 'Würfel 1.2, Tomate Vilma F1').click();
  await expect(wuerfelKnopf(page, 'Würfel 1.2, Tomate Vilma F1')).toHaveAttribute('aria-pressed', 'false');
  await expect(l.locator('.hv-wuerfelleiste-eintrag')).toHaveCount(0);
  await expect(knopf(l, 'Säen')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Keimung prüfen' })).toHaveCount(0);

  // «Pflanze öffnen» führt in die Pflanze
  await w11.click();
  await knopf(l, 'Pflanze öffnen').click();
  await expect(page).toHaveURL(new RegExp(`#/pflanze/${PFLANZUNG_W.vilma11}$`));
});

test('WS-AK3 ohne offene Keimprüfung kein «Keimung prüfen»; Pflanzen ohne Würfelplatz behalten ihre Handlungen', async ({
  page,
}) => {
  await boxOeffnen(page, a3MitVilma({ nichtFaellig: true, ohneWuerfelplatz: true }));
  const ohne = page.getByRole('listitem').filter({ hasText: 'Ohne Würfelplatz: Chili Cayenne 2' });
  await expect(ohne).toHaveCount(1);
  await expect(knopf(ohne, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_W.cayenne1}`);
  await expect(knopf(ohne, 'Keimung prüfen')).toHaveAttribute('href', `#/keimung/${SATZ_W.cayenne}`);
  // die Liste steht unter dem Raster
  expect((await rahmen(ohne)).y).toBeGreaterThan((await rahmen(raster(page))).y);

  await wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1').click();
  const l = leiste(page);
  await expect(l).toContainText('Würfel 1.1');
  await expect(l.locator('.hv-wuerfelleiste-eintrag')).toContainText('Tomate Vilma F1');
  await expect(l.locator('.hv-wuerfelleiste-eintrag')).toContainText('Anzucht · Tag 3');
  await expect(knopf(l, 'Keimung prüfen')).toHaveCount(0);
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_W.vilma11}`);
  // nur Cayenne hat eine offene Keimprüfung
  await expect(page.getByRole('link', { name: 'Keimung prüfen' })).toHaveCount(1);
});

// ---------------------------------------------------------------------
// WS-AK4 belegte und fremde Würfel sind beim Säen nicht wählbar
// ---------------------------------------------------------------------

test('WS-AK4 belegte Würfel sind beim Säen keine Tasten, auch mit zwei Sorten; vorgemerkte Würfel der anderen Sorte sind nicht wählbar; Zustand im Namen', async ({
  page,
}) => {
  const m = await boxOeffnen(page);
  // Box-Maske: ein belegter Würfel kommt nie in die Wahl (Plan 388 A7)
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.3, frei'));
  await expect(knopf(leiste(page), '1 Würfel säen')).toBeVisible();
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1'));
  await expect(leiste(page)).toContainText('Würfel 1.1');
  await expect(leiste(page).getByText(/\d+ Würfel säen/)).toHaveCount(0);
  await expect(wuerfelKnopf(page, 'Würfel 1.3, frei')).toHaveAttribute('aria-pressed', 'false');
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.3, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toHaveAttribute('aria-pressed', 'false');
  await expect(knopf(leiste(page), '1 Würfel säen')).toBeVisible();
  await tipp(m, wuerfelKnopf(page, 'Würfel 1.4, frei'));
  await tipp(m, knopf(leiste(page), '2 Würfel säen'));
  await expect(page).toHaveURL(/#\/saeen\?box=R-A3&von=gefaess&wuerfel=3,4$/);

  // Schritt 1: Prairie Fire, dann Cayenne
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Chili', 'Prairie Fire', (ziel) => tipp(m, ziel));
  await sorteOeffnen(page, 'Chili', 'Cayenne', (ziel) => tipp(m, ziel));
  await tipp(m, page.getByRole('button', { name: 'Wählen und weiter', exact: true }));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();

  // belegt: keine Taste, Name mit Sorte
  await expect(
    raster(page).getByRole('img', { name: 'Würfel 1.1, Tomate Vilma F1', exact: true }),
  ).toHaveCount(1);
  await expect(wuerfelKnopf(page, 'Würfel 1.1, Tomate Vilma F1')).toHaveCount(0);
  await expect(wuerfelKnopf(page, 'Würfel 1.2, Tomate Vilma F1')).toHaveCount(0);
  // die Würfel aus der Box gehören der ersten Sorte (Plan 388 A2)
  await expect(wuerfelKnopf(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toBeVisible();

  const wahl = gruppe(page, 'Sorte für die Würfel');
  await expect(wahl).toBeVisible();
  await expect(knopf(wahl, 'S1 Chili Prairie Fire')).toHaveAttribute('aria-pressed', 'true');
  await tipp(m, knopf(wahl, 'S2 Chili Cayenne'));
  await expect(knopf(wahl, 'S2 Chili Cayenne')).toHaveAttribute('aria-pressed', 'true');

  // für Prairie Fire vorgemerkt: nicht wählbar, Zustand im Namen
  await expect(wuerfelMitNamen(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toHaveCount(1);
  await expect(wuerfelKnopf(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toHaveCount(0);
  await expect(wuerfelKnopf(page, 'Würfel 1.4, gewählt für Chili Prairie Fire')).toHaveCount(0);
  // Vorschlag für Cayenne weicht 1.1 bis 1.4 aus
  const cayenneNeu = raster(page).locator('[aria-label$=", neu für Chili Cayenne"]');
  expect(await cayenneNeu.count()).toBeGreaterThan(0);
  for (const name of await cayenneNeu.evaluateAll((els) =>
    els.map((e) => e.getAttribute('aria-label') ?? ''),
  ))
    expect(name).not.toMatch(/^Würfel 1\.[1-4],/);

  // Tipp auf 3.1 setzt Cayenne fest auf 3.1
  await tipp(m, wuerfelKnopf(page, 'Würfel 3.1, frei'));
  await expect(wuerfelKnopf(page, 'Würfel 3.1, gewählt für Chili Cayenne')).toBeVisible();
  await expect(cayenneNeu).toHaveCount(0);
  // erzwungener Klick auf den belegten Würfel ändert nichts
  await raster(page).locator('[aria-label="Würfel 1.1, Tomate Vilma F1"]').click({ force: true });
  await expect(raster(page).locator('[aria-label="Würfel 1.1, Tomate Vilma F1"]')).toHaveCount(1);
  await expect(raster(page).locator('[aria-label$=", gewählt für Chili Cayenne"]')).toHaveCount(1);
  await expect(raster(page).locator('[aria-label$=", gewählt für Chili Prairie Fire"]')).toHaveCount(2);
  await expect(karte(page, 'Chili Cayenne').getByText('Würfel 3.1', { exact: true })).toBeVisible();

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 2 Sätze, 3 Schwämme/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBe(3);
  expect(wuerfelJeSorte(m)).toEqual({ [SORTE_W.prairie]: [3, 4], [SORTE.cayenne]: [11] });
  for (const s of zeilenVon(m, 'satz')) expect(s['anzuchtort_platz_id']).toBe(platzId('A3'));
  const alle = zeilenVon(m, 'pflanzung').map((p) => Number(p['wuerfel_nr']));
  expect(new Set(alle).size).toBe(alle.length);
  for (const n of alle) expect([1, 2]).not.toContain(n);
});

// Prüfer Runde 1 Befund 1: nur die Würfel aus der Box gehen beim Abwählen an die nächste Sorte (Plan 388 A2)
test('WS-AK4 Abwählen: selbst getippte Würfel gehen nicht an eine andere Sorte, die aus der Box gewählten schon', async ({
  page,
}) => {
  await boxOeffnen(page);
  await wuerfelKnopf(page, 'Würfel 1.3, frei').click();
  await wuerfelKnopf(page, 'Würfel 1.4, frei').click();
  await knopf(leiste(page), '2 Würfel säen').click();
  await sorteWaehlen(page, 'Chili', 'Prairie Fire');
  await sorteWaehlen(page, 'Chili', 'Cayenne', undefined, { weiter: true });
  await knopf(gruppe(page, 'Sorte für die Würfel'), 'S2 Chili Cayenne').click();
  await wuerfelKnopf(page, 'Würfel 3.1, frei').click();
  await expect(wuerfelKnopf(page, 'Würfel 3.1, gewählt für Chili Cayenne')).toBeVisible();

  const abwaehlen = async (sorte: string) => {
    await knopf(page, 'Zurück').click();
    await sorteOeffnen(page, 'Chili', sorte);
    await knopf(page, 'Abwählen').click();
    await knopf(page, 'Zurück zu Chili').click();
  };
  await abwaehlen('Cayenne');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
  await expect(page.locator('[aria-label$=", gewählt für Salat Lollo Rossa"]')).toHaveCount(0);
  await expect(wuerfelMitNamen(page, 'Würfel 3.1, frei')).toHaveCount(1);
  await expect(raster(page).locator('[aria-label$=", gewählt für Chili Prairie Fire"]')).toHaveCount(2);

  // die Würfel aus der Box gehen an die nächste Sorte
  await abwaehlen('Prairie Fire');
  await sorteWaehlen(page, 'Chili', 'Cayenne', undefined, { weiter: true });
  await expect(raster(page).locator('[aria-label$=", gewählt für Salat Lollo Rossa"]')).toHaveCount(2);
  await expect(wuerfelMitNamen(page, 'Würfel 1.3, gewählt für Salat Lollo Rossa')).toHaveCount(1);
});

// ---------------------------------------------------------------------
// WS-AK7 360 × 640 hell und dunkel
// ---------------------------------------------------------------------

for (const thema of ['hell', 'dunkel'] as const) {
  test(`WS-AK7 Box-Maske und Säen Schritt 2 bei 360 × 640 ${thema}: kein waagrechtes Scrollen, Würfel ≥ 56 dp, Leiste «2 Würfel säen» im Bild ohne Würfel zu verdecken, axe ohne Befund`, async ({
    page,
  }) => {
    const start = a3MitVilma();
    for (const e of start['einstellung'] ?? []) e['thema'] = thema;
    const m = await boxOeffnen(page, start);
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'hell' ? 'light' : 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pruefen = async (wann: string) => {
      await ohneWaagrechtesScrollen(page);
      expect(await raster(page).evaluate((el) => el.scrollWidth > el.clientWidth), `${wann}: Raster`).toBe(
        false,
      );
      const alle = raster(page).locator('[aria-label^="Würfel "]');
      await expect(alle).toHaveCount(25);
      for (const w of await alle.all()) {
        const b = await rahmen(w);
        expect(b.width, `${wann}: Breite`).toBeGreaterThanOrEqual(55.5);
        expect(b.height, `${wann}: Höhe`).toBeGreaterThanOrEqual(55.5);
      }
      const ergebnis = await new AxeBuilder({ page })
        .include('main')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`),
        `${wann}: axe (${thema})`,
      ).toEqual([]);
    };

    // Box-Maske mit zwei gewählten Würfeln
    await tipp(m, wuerfelKnopf(page, 'Würfel 1.3, frei'));
    await tipp(m, wuerfelKnopf(page, 'Würfel 1.4, frei'));
    const saeen = knopf(leiste(page), '2 Würfel säen');
    await expect(saeen).toBeInViewport();
    await pruefen('Box');
    // die Leiste steht über der Tabbar
    const tabbar = page.getByRole('navigation', { name: 'Hauptnavigation' });
    if ((await tabbar.count()) > 0) {
      const l = await rahmen(leiste(page));
      const t = await rahmen(tabbar);
      expect(l.y + l.height, 'Leiste über der Tabbar').toBeLessThanOrEqual(t.y + 1);
    }
    // am Seitenende verdeckt die Leiste keinen Würfel
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(saeen).toBeInViewport();
    const l = await rahmen(leiste(page));
    for (const name of ['Würfel 1.1, Tomate Vilma F1', 'Würfel 1.5, frei', 'Würfel 5.1, frei']) {
      const w = await rahmen(wuerfelMitNamen(page, name));
      const ueberlappt = w.y < l.y + l.height && w.y + w.height > l.y;
      expect(ueberlappt, `${name} unter der Leiste`).toBe(false);
    }

    // Säen Schritt 2 (Weg 2)
    await page.goto(`/#/sorten/${SORTE_W.prairie}`);
    await expect(page.getByRole('heading', { name: 'Prairie Fire', level: 1 })).toBeVisible({
      timeout: 15_000,
    });
    await knopf(page.locator('main'), 'Säen').click();
    await expect(page.getByText('Schritt 2 von 2')).toBeVisible({ timeout: 15_000 });
    await expect(wuerfelKnopf(page, 'Würfel 2.1, neu für Chili Prairie Fire')).toBeVisible();
    await pruefen('Säen');
    await wuerfelKnopf(page, 'Würfel 1.3, frei').click();
    await expect(wuerfelKnopf(page, 'Würfel 1.3, gewählt für Chili Prairie Fire')).toBeVisible();
    await pruefen('Säen mit Wahl');
    await expect(knopf(page, 'Säen speichern')).toBeInViewport();
  });
}
