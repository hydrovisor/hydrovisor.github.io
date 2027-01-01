// Löcher in Gefässen und im Atlas wählen und säen (Issue #390, Plan 390 Testliste E2E, Entscheid 0058 Punkt 8;
// LS-AK1 bis LS-AK3). Fälle aus tests/fixtures/lochwahl.ts: AT-1.1 mit Genoveser in Loch 1 und 7, Regal R mit Kratky
// 3.1 (Rucola in 3.1.1), DWC 2.3 (Lollo Rossa in Loch 1 bis 3, Loch 6 reserviert) und Station 4.4 (Sämling in Loch 1).
// REST und Auth über page.route nachgebildet (tests/e2e/rest.ts, wie atlas.spec.ts und wuerfel-waehlen.spec.ts); feste
// Uhr LOCH_JETZT (Sa 9.1.2027 09:00 Zürich); 360 × 640 aus der Konfiguration. Die Claude API wird nicht berührt. Keine
// Personendaten.
//
// Erwartete Oberfläche (Plan 390; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Maske «Gefäss»: Deckel role=group «Deckel», je Loch ein <button> «Loch n, <lochName>». Bei Direktsaat ist ein
//   freies Loch mit Topf wählbar: «Loch 3, 1.1.3 · frei, gewählt» mit aria-pressed="true". Ein markiertes Loch
//   (belegt, reserviert, ohne Direktsaat) behält seinen Namen und trägt aria-pressed="true".
// - Leiste unten: <section class="hv-wuerfelleiste" aria-label="Auswahl"> (Region «Auswahl», wie die Box-Maske),
//   nur mit Auswahl (A7). Mit gewählten Löchern der Link «2 Löcher säen» bzw. «1 Loch säen» →
//   #/saeen?ziel=<code>&von=gefaess&loecher=3,9. Belegtes Loch: Text «Loch 1 · Topf 1.1.1», Sorte, «Keimung · Tag 4»,
//   Links «Keimung prüfen» → #/keimung/<satz> (nur bei offener Prüfung), «Umsetzen» → #/umsetzen/<satz> (Station),
//   «Verschieben» → #/verschieben/<Kürzel>-<Topf> (Topf mit Kennung, kein Zieltopf auf der Station) und «Pflanze
//   öffnen» → #/pflanze/<pflanzung>. Freies Loch ohne Direktsaat: «Loch 4 · Topf 2.3.4 · frei», «Keine Direktsaat in
//   2.3», Link «Verschieben»; kein Säen. Zweiter Tipp auf dasselbe Loch schliesst die Leiste.
// - Säen Schritt 2 mit loecher: die Löcher stehen als «Loch 3, gewählt für Genoveser» (Malmodus S1); belegte Löcher
//   «Loch 1, belegt» mit Text «bel.» und aria-disabled; Notice «Loch 1 in AT-1.1 ist inzwischen belegt und nicht mehr
//   gewählt». Bestätigung «Gespeichert: 1 Satz, 2 Schwämme».
// - Tipperzahl ab dem ersten Loch mit zwei Löchern höchstens 7 (05 3.6 «Löcher wählen»).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  atlasMitLoechern,
  LOCH_HEUTE,
  LOCH_JETZT,
  PFLANZUNG_AT,
  PFLANZUNG_R,
  regalMitLoechern,
  SATZ_AT,
  SATZ_R,
} from '../fixtures/lochwahl.ts';
import { netztopfId, platzId, type Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { PLATZ_AT, SORTE_GENOVESER, topfAt } from '../unit/atlas-fixture.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteOeffnen, sorteWaehlen, zielReservieren } from './sortenwahl-hilfe.ts';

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
        zeileAufnehmen(m.daten, tabelle, z, LOCH_JETZT);
      }
    },
    () => undefined,
  );
  await page.clock.setFixedTime(LOCH_JETZT);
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
const daten = (z: Record<string, unknown> | undefined) => (z?.['daten'] ?? {}) as Record<string, unknown>;

const knopf = (ort: Page | Locator, name: string) =>
  ort
    .getByRole('button', { name, exact: true })
    .or(ort.getByRole('link', { name, exact: true }))
    .first();
const deckel = (page: Page) => page.getByRole('group', { name: 'Deckel', exact: true });
/** Loch n im Deckel; der Name ändert sich mit der Wahl, der Anfang «Loch n,» bleibt */
const lochKnopf = (page: Page, n: number) =>
  deckel(page).getByRole('button', { name: new RegExp(`^Loch ${String(n)},`) });
const leiste = (page: Page) => page.getByRole('region', { name: 'Auswahl', exact: true });
const saeenText = /\d+ L(och|öcher) säen/;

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

async function ueberlappt(a: Locator, b: Locator): Promise<boolean> {
  const x = await rahmen(a);
  const y = await rahmen(b);
  return x.y < y.y + y.height && x.y + x.height > y.y;
}

/** Maske «Gefäss» öffnen und warten, bis der Deckel steht */
async function gefaessOeffnen(page: Page, start: Teile, code: string): Promise<Mitschnitt> {
  const m = await oeffnen(page, start, `/#/gefaess/${code}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(code.split('-')[1] ?? code, {
    timeout: 15_000,
  });
  await expect(deckel(page)).toBeVisible();
  return m;
}

async function axeOhneBefund(page: Page, wann: string): Promise<void> {
  const ergebnis = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`),
    `axe ${wann}`,
  ).toEqual([]);
}

/** Leiste im Bild, über der Tabbar und ohne die gewählten Löcher zu verdecken, auch am Seitenende */
async function leisteLiegtRichtig(page: Page, link: Locator, loecher: number[], wann: string): Promise<void> {
  await expect(link).toBeInViewport();
  for (const n of loecher)
    expect(
      await ueberlappt(lochKnopf(page, n), leiste(page)),
      `${wann}: Loch ${String(n)} unter der Leiste`,
    ).toBe(false);
  const tabbar = page.getByRole('navigation', { name: 'Hauptnavigation' });
  if ((await tabbar.count()) > 0 && (await tabbar.isVisible())) {
    const l = await rahmen(leiste(page));
    const t = await rahmen(tabbar);
    expect(l.y + l.height, `${wann}: Leiste über der Tabbar`).toBeLessThanOrEqual(t.y + 1);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(link).toBeInViewport();
  for (const n of loecher)
    expect(
      await ueberlappt(lochKnopf(page, n), leiste(page)),
      `${wann}, Seitenende: Loch ${String(n)} unter der Leiste`,
    ).toBe(false);
}

// ---------------------------------------------------------------------
// LS-AK1 Atlas
// ---------------------------------------------------------------------

test('LS-AK1 Atlas: Loch 3 und 9 antippen, «2 Löcher säen», Genoveser, speichern ergibt zwei Pflanzungen mit verschieben in Loch 3 und 9', async ({
  page,
}) => {
  const m = await gefaessOeffnen(page, atlasMitLoechern(), 'AT-1.1');
  // ohne Auswahl keine Leiste (A7)
  await expect(leiste(page)).toHaveCount(0);
  await expect(lochKnopf(page, 3)).toHaveAccessibleName('Loch 3, 1.1.3 · frei');

  await tipp(m, lochKnopf(page, 3));
  await expect(lochKnopf(page, 3)).toHaveAccessibleName('Loch 3, 1.1.3 · frei, gewählt');
  await expect(lochKnopf(page, 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(knopf(leiste(page), '1 Loch säen')).toBeVisible();
  await tipp(m, lochKnopf(page, 9));
  await expect(lochKnopf(page, 9)).toHaveAccessibleName('Loch 9, 1.1.9 · frei, gewählt');
  await expect(lochKnopf(page, 9)).toHaveAttribute('aria-pressed', 'true');
  await expect(lochKnopf(page, 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(lochKnopf(page, 5)).not.toHaveAttribute('aria-pressed', 'true');
  // weiterhin in der Maske «Gefäss», nichts geschrieben
  await expect(page).toHaveURL(/#\/gefaess\/AT-1\.1$/);
  expect(m.geschrieben).toEqual([]);

  const saeen = knopf(leiste(page), '2 Löcher säen');
  await expect(saeen).toHaveAttribute('href', '#/saeen?ziel=AT-1.1&von=gefaess&loecher=3,9');
  await saeen.scrollIntoViewIfNeeded();
  const stelle = await rahmen(saeen);
  await tipp(m, saeen);
  // Doppeltipp (Randfall): ein zweiter Klick an derselben Stelle nach 100 ms ändert Schritt 1 nicht
  await page.waitForTimeout(100);
  await page.mouse.click(stelle.x + stelle.width / 2, stelle.y + stelle.height / 2);
  await expect(page).toHaveURL(/#\/saeen\?ziel=AT-1\.1&von=gefaess&loecher=3,9$/);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.hv-saeen-sortetitel')).toHaveCount(0);
  await expect(page.locator('.hv-saeen-gemuesekopf')).toHaveCount(0);

  // Schritt 1: der Ort bestimmt die Anlage AT; Basilikum → Genoveser → «Wählen und weiter»
  await sorteOeffnen(page, 'Basilikum', 'Genoveser', (ziel) => tipp(m, ziel));
  await tipp(m, page.getByRole('button', { name: 'Wählen und weiter', exact: true }));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();

  // Schritt 2 «Ins Loch · AT-1.1»: die Löcher aus der Adresse gehören der ersten Sorte
  await expect(page.getByRole('heading', { level: 2, name: 'Ins Loch · AT-1.1' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Loch 3, gewählt für .*Genoveser$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Loch 9, gewählt für .*Genoveser$/ })).toBeVisible();
  await expect(deckel(page).locator('[aria-label*="gewählt für"]')).toHaveCount(2);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz, 2 Schwämme/)).toBeVisible({ timeout: 15_000 });

  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBe(2);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({
    sorte_id: SORTE_GENOVESER,
    direktsaat_platz_id: PLATZ_AT,
    anzahl_schwaemme: 2,
  });
  expect(saetze[0]?.['anzuchtort_platz_id'] ?? null).toBeNull();
  const pflanzungen = zeilenVon(m, 'pflanzung');
  const orte = zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben');
  expect(orte).toHaveLength(2);
  const jeTopf = Object.fromEntries(orte.map((e) => [String(e['netztopf_id']), daten(e)['nach_loch_nr']]));
  expect(jeTopf).toEqual({ [topfAt(3)]: 3, [topfAt(9)]: 9 });
  for (const e of orte) {
    expect(daten(e)['nach_platz_id']).toBe(PLATZ_AT);
    expect(pflanzungen.map((p) => p['id'])).toContain(e['pflanzung_id']);
  }
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  expect(zeilenVon(m, 'pflanzvorgang')[0]?.['einstieg']).toBe('gefaess');
  // Loch 3, Loch 9, «2 Löcher säen», Basilikum, «Wählen und weiter», «Säen speichern»
  expect(m.tipper, 'ab dem ersten Loch').toBeLessThanOrEqual(7);
});

for (const thema of ['hell', 'dunkel'] as const) {
  test(`LS-AK1 Atlas 360 × 640 ${thema}: Löcher ≥ 48 dp, kein waagrechtes Scrollen, Leiste ohne Überlappung, axe ohne Befund`, async ({
    page,
  }) => {
    const start = atlasMitLoechern();
    for (const e of start['einstellung'] ?? []) e['thema'] = thema;
    const m = await gefaessOeffnen(page, start, 'AT-1.1');
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'hell' ? 'light' : 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const alle = deckel(page).getByRole('button', { name: /^Loch \d+,/ });
    await expect(alle).toHaveCount(17);
    for (const l of await alle.all()) {
      const b = await rahmen(l);
      expect(b.width, 'Breite').toBeGreaterThanOrEqual(47.5);
      expect(b.height, 'Höhe').toBeGreaterThanOrEqual(47.5);
    }
    await ohneWaagrechtesScrollen(page);
    expect(
      await page.locator('.hv-deckel-rahmen').evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(0);

    await tipp(m, lochKnopf(page, 3));
    await tipp(m, lochKnopf(page, 9));
    const saeen = knopf(leiste(page), '2 Löcher säen');
    await expect(saeen).toBeVisible();
    await ohneWaagrechtesScrollen(page);
    await axeOhneBefund(page, `Atlas ${thema}`);
    await leisteLiegtRichtig(page, saeen, [9], `Atlas ${thema}`);
  });
}

// ---------------------------------------------------------------------
// LS-AK2 Regal: Kratky mit Direktsaat, DWC ohne
// ---------------------------------------------------------------------

test('LS-AK2 Kratky 3.1: zwei freie Löcher, «2 Löcher säen», speichern ergibt Direktsaat mit Reservierung am Saattag in genau diesen Töpfen', async ({
  page,
}) => {
  const m = await gefaessOeffnen(page, regalMitLoechern(), 'R-3.1');
  await expect(lochKnopf(page, 1)).toHaveAccessibleName('Loch 1, 3.1.1 · Rucola · belegt');
  await tipp(m, lochKnopf(page, 2));
  await tipp(m, lochKnopf(page, 3));
  await expect(lochKnopf(page, 2)).toHaveAccessibleName('Loch 2, 3.1.2 · frei, gewählt');
  await expect(lochKnopf(page, 3)).toHaveAccessibleName('Loch 3, 3.1.3 · frei, gewählt');
  const saeen = knopf(leiste(page), '2 Löcher säen');
  await expect(saeen).toHaveAttribute('href', '#/saeen?ziel=R-3.1&von=gefaess&loecher=2,3');
  await tipp(m, saeen);
  await expect(page).toHaveURL(/#\/saeen\?ziel=R-3\.1&von=gefaess&loecher=2,3$/);

  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });
  await expect(
    page.getByRole('button', { name: 'Loch 2, gewählt für Salat Lollo Rossa', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Loch 3, gewählt für Salat Lollo Rossa', exact: true }),
  ).toBeVisible();
  await expect(page.locator('[aria-label*="gewählt für"]')).toHaveCount(2);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz, 2 Schwämme/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'reservierung').length, { timeout: 15_000 }).toBe(2);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ direktsaat_platz_id: platzId('3.1'), anzahl_schwaemme: 2 });
  expect(saetze[0]?.['anzuchtort_platz_id'] ?? null).toBeNull();
  const res = zeilenVon(m, 'reservierung');
  expect(res.map((r) => r['netztopf_id']).sort()).toEqual([netztopfId('3.1.2'), netztopfId('3.1.3')].sort());
  for (const r of res) expect(r['umsetzen_geplant_am']).toBe(LOCH_HEUTE);
  for (const p of zeilenVon(m, 'pflanzung')) expect(p['wuerfel_nr'] ?? null).toBeNull();
  expect(zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben')).toEqual([]);
});

test('LS-AK2 DWC 2.3: freies Loch zeigt Topf und «Keine Direktsaat», kein Säen; loecher in der Adresse ohne Wirkung', async ({
  page,
}) => {
  const m = await gefaessOeffnen(page, regalMitLoechern(), 'R-2.3');
  await expect(leiste(page)).toHaveCount(0);
  await tipp(m, lochKnopf(page, 4));
  await expect(lochKnopf(page, 4)).toHaveAccessibleName('Loch 4, 2.3.4 · frei');
  await expect(lochKnopf(page, 4)).toHaveAttribute('aria-pressed', 'true');
  const l = leiste(page);
  await expect(l).toContainText('Loch 4 · Topf 2.3.4 · frei');
  await expect(l).toContainText('Keine Direktsaat in 2.3');
  await expect(knopf(l, 'Verschieben')).toHaveAttribute('href', '#/verschieben/R-2.3.4');
  await expect(page.locator('a[href*="loecher="]')).toHaveCount(0);
  await expect(page.getByText(saeenText)).toHaveCount(0);

  // ein anderes freies Loch ersetzt die Markierung (nie zwei)
  await tipp(m, lochKnopf(page, 5));
  await expect(l).toContainText('Loch 5 · Topf 2.3.5 · frei');
  await expect(knopf(l, 'Verschieben')).toHaveAttribute('href', '#/verschieben/R-2.3.5');
  await expect(lochKnopf(page, 4)).not.toHaveAttribute('aria-pressed', 'true');
  await expect(deckel(page).locator('[aria-pressed="true"]')).toHaveCount(1);
  // zweiter Tipp schliesst
  await tipp(m, lochKnopf(page, 5));
  await expect(leiste(page)).toHaveCount(0);

  // loecher zu einem Gefäss ohne Direktsaat: Säen wie ?ziel= (A11)
  await page.goto('/#/saeen?ziel=R-2.3&loecher=4');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
  await expect(zielReservieren(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(deckel(page)).toBeVisible();
  await expect(page.locator('[aria-label*="gewählt für"]')).toHaveCount(0);
  expect(m.geschrieben).toEqual([]);
});

for (const thema of ['hell', 'dunkel'] as const) {
  test(`LS-AK2 Regal 360 × 640 ${thema}: Löcher in R-3.1 ≥ 68 dp, kein waagrechtes Scrollen, Leiste im Bild ohne Überlappung, axe ohne Befund`, async ({
    page,
  }) => {
    const start = regalMitLoechern();
    for (const e of start['einstellung'] ?? []) e['thema'] = thema;
    const m = await gefaessOeffnen(page, start, 'R-3.1');
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'hell' ? 'light' : 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const alle = deckel(page).getByRole('button', { name: /^Loch \d+,/ });
    await expect(alle).toHaveCount(8);
    for (const l of await alle.all()) {
      const b = await rahmen(l);
      expect(b.width, 'Breite').toBeGreaterThanOrEqual(67.5);
      expect(b.height, 'Höhe').toBeGreaterThanOrEqual(67.5);
    }
    await ohneWaagrechtesScrollen(page);

    await tipp(m, lochKnopf(page, 7));
    await tipp(m, lochKnopf(page, 8));
    const saeen = knopf(leiste(page), '2 Löcher säen');
    await expect(saeen).toBeVisible();
    await ohneWaagrechtesScrollen(page);
    await axeOhneBefund(page, `Regal ${thema}`);
    await leisteLiegtRichtig(page, saeen, [7, 8], `Regal ${thema}`);
  });
}

// ---------------------------------------------------------------------
// LS-AK3 belegte Löcher
// ---------------------------------------------------------------------

test('LS-AK3 belegtes Loch zeigt Sorte, Phase und Tag mit «Keimung prüfen», «Verschieben» und «Pflanze öffnen»; zweiter Tipp schliesst', async ({
  page,
}) => {
  await gefaessOeffnen(page, atlasMitLoechern(), 'AT-1.1');
  const l1 = lochKnopf(page, 1);
  await expect(l1).toHaveAccessibleName('Loch 1, 1.1.1 · Basilikum Genoveser · belegt');
  await l1.click();
  // die Pflanze öffnet sich nicht mehr direkt (Entscheid 0058 Punkt 8)
  await expect(page).toHaveURL(/#\/gefaess\/AT-1\.1$/);
  await expect(l1).toHaveAttribute('aria-pressed', 'true');
  const l = leiste(page);
  await expect(l).toContainText('Loch 1 · Topf 1.1.1');
  await expect(l).toContainText('Basilikum Genoveser');
  await expect(l).toContainText('Keimung · Tag 4');
  await expect(knopf(l, 'Keimung prüfen')).toHaveAttribute('href', `#/keimung/${SATZ_AT}`);
  await expect(knopf(l, 'Verschieben')).toHaveAttribute('href', '#/verschieben/AT-1.1.1');
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_AT.loch1}`);
  await expect(l.getByText(saeenText)).toHaveCount(0);
  await expect(knopf(l, 'Umsetzen')).toHaveCount(0);
  // die Legende bleibt mit «Keimung prüfen» und «Phase»
  const legende = page.getByRole('list', { name: 'Pflanzen', exact: true });
  await expect(knopf(legende, 'Keimung prüfen')).toBeVisible();
  await expect(knopf(legende, 'Phase')).toBeVisible();

  // Loch 7 zeigt seine eigene Pflanzung
  await lochKnopf(page, 7).click();
  await expect(l1).not.toHaveAttribute('aria-pressed', 'true');
  await expect(l).toContainText('Loch 7 · Topf 1.1.7');
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_AT.loch7}`);
  // zweiter Tipp schliesst
  await lochKnopf(page, 7).click();
  await expect(leiste(page)).toHaveCount(0);

  // «Pflanze öffnen» führt in die Pflanze
  await l1.click();
  await knopf(leiste(page), 'Pflanze öffnen').click();
  await expect(page).toHaveURL(new RegExp(`#/pflanze/${PFLANZUNG_AT.loch1}$`));
});

test('LS-AK3 belegte Löcher sind im Gefäss nicht wählbar und in Säen «bel.»; inzwischen belegtes Loch aus der Adresse fällt mit Hinweis weg', async ({
  page,
}) => {
  const m = await gefaessOeffnen(page, atlasMitLoechern(), 'AT-1.1');
  await lochKnopf(page, 3).click();
  await expect(knopf(leiste(page), '1 Loch säen')).toBeVisible();
  // Tipp auf ein belegtes Loch: die Wahl ist leer, die Leiste zeigt Loch 1
  await lochKnopf(page, 1).click();
  await expect(lochKnopf(page, 3)).toHaveAccessibleName('Loch 3, 1.1.3 · frei');
  await expect(lochKnopf(page, 3)).not.toHaveAttribute('aria-pressed', 'true');
  await expect(leiste(page)).toContainText('Loch 1 · Topf 1.1.1');
  await expect(leiste(page).getByText(saeenText)).toHaveCount(0);

  // Adresse mit einem belegten Loch
  await page.goto('/#/saeen?ziel=AT-1.1&von=gefaess&loecher=1,3');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteOeffnen(page, 'Basilikum', 'Genoveser');
  await page.getByRole('button', { name: 'Wählen und weiter', exact: true }).click();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  const belegt = deckel(page).locator('[aria-label="Loch 1, belegt"]');
  await expect(belegt).toHaveCount(1);
  await expect(belegt).toHaveAttribute('aria-disabled', 'true');
  await expect(belegt).toHaveText('bel.');
  await expect(page.getByRole('button', { name: /^Loch 3, gewählt für .*Genoveser$/ })).toBeVisible();
  await expect(deckel(page).locator('[aria-label*="gewählt für"]')).toHaveCount(1);
  await expect(page.getByText('Loch 1 in AT-1.1 ist inzwischen belegt und nicht mehr gewählt')).toBeVisible();

  // ein erzwungener Klick auf das belegte Loch ändert nichts
  await belegt.click({ force: true });
  await expect(deckel(page).locator('[aria-label="Loch 1, belegt"]')).toHaveCount(1);
  await expect(deckel(page).locator('[aria-label*="gewählt für"]')).toHaveCount(1);

  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBe(1);
  const orte = zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben');
  expect(orte).toHaveLength(1);
  expect(orte[0]).toMatchObject({
    netztopf_id: topfAt(3),
    daten: { nach_platz_id: PLATZ_AT, nach_loch_nr: 3 },
  });
});

test('LS-AK3 Station: belegtes Loch zeigt «Umsetzen»', async ({ page }) => {
  await gefaessOeffnen(page, regalMitLoechern(), 'R-4.4');
  const l1 = lochKnopf(page, 1);
  await expect(l1).toHaveAccessibleName('Loch 1, Salat Lollo Rossa · belegt');
  await l1.click();
  await expect(page).toHaveURL(/#\/gefaess\/R-4\.4$/);
  const l = leiste(page);
  await expect(l).toContainText('Loch 1');
  await expect(l).toContainText('Salat Lollo Rossa');
  await expect(l).toContainText('Anzucht · Tag 28');
  await expect(knopf(l, 'Umsetzen')).toHaveAttribute('href', `#/umsetzen/${SATZ_R.station44}`);
  await expect(knopf(l, 'Pflanze öffnen')).toHaveAttribute('href', `#/pflanze/${PFLANZUNG_R.station44}`);
  // Stationsplatz ohne eigenen Topf: kein Verschieben, keine offene Keimprüfung
  await expect(knopf(l, 'Verschieben')).toHaveCount(0);
  await expect(knopf(l, 'Keimung prüfen')).toHaveCount(0);
  await expect(l.getByText(saeenText)).toHaveCount(0);

  // freies Loch auf der Station: kein Säen
  await lochKnopf(page, 2).click();
  await expect(l).toContainText('Loch 2');
  await expect(l.getByText(saeenText)).toHaveCount(0);
  await expect(page.locator('a[href*="loecher="]')).toHaveCount(0);
});
