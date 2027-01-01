// Würfelplätze der Anzuchtboxen (Issue #319, Plan 319 Testliste E2E; WP-AK5, WP-AK6, WP-AK7). REST und Auth über
// page.route nachgebildet (tests/e2e/rest.ts, wie usability-ux6.spec.ts und anlagen.spec.ts); feste Uhr je Test
// (Säen: ZB_JETZT, Mo 18.1.2027 09:00 Zürich; Box und Anlagen: 7.1.2027 09:00 Zürich); 360 × 640 aus der
// Konfiguration. Keine Personendaten.
//
// Erwartete Oberfläche (Plan 319 «Oberfläche»; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Gefäss erfassen, Rolle «Anzuchtbox»: Stepper (Baustein Stepper, role=group) «Reihen» und «Plätze je Reihe» mit
//   Vorgabe 5 und 5, Hinweise «von links nach rechts» und «von vorne nach hinten», darunter «25 Würfel» (aria-live).
//   Ob die Stepper in Schritt 1 oder in der Zusammenfassung stehen, lässt der Plan offen («unter Position»): der Test
//   tippt «Weiter», falls sie in Schritt 1 nicht stehen. Gespeichert wird mit «Speichern».
// - Maske der Box (#/gefaess/R-A1): Gruppe «Anzuchtbox A1» (role=group) mit 25 Würfeln, je ein Element mit
//   aria-label «Würfel <Reihe.Platz>, <Sorte>» bzw. «Würfel <Reihe.Platz>, frei»; Würfel 1.1 vorne links (unten
//   links im Bild), 1.2 dahinter (darüber), 2.1 rechts daneben. Darunter die Liste der Sorten «S1 Lollo Rossa ·
//   1.1 bis 1.4».
// - Anlagen: Boxzeile «A1, Anzucht hell · 5 × 5 · 4 von 25, Lollo Rossa 4» (Link a.hv-belegung).
// - Säen: Satzkarte in Schritt 2 (seit Plan 323 «In die Box», zwei Schritte) «Box A1 · Lichtkeimer» und «Würfel 1.1 bis
//   1.n»; Bestätigung unter «Gespeichert: 1 Satz, …» mit «Lollo Rossa · A1 · 1.1 bis 1.n». Tipperzahl ohne Ziel wie
//   BZ-AK1 (höchstens 5 ab «Säen», eingeschlossen, 6 ab der Leiste).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { platzId, regalTeile, type Teile } from '../fixtures/regal.ts';
import { passungTeile, SORTE as SORTE_P, ZB_JETZT } from '../fixtures/passung.ts';
import { inDerBox, saatTeile, saatWissen, SORTE } from '../fixtures/saeen.ts';
import { sichtenNachrechnen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen } from './sortenwahl-hilfe.ts';

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  tipper: number;
}

async function oeffnen(
  page: Page,
  start: Teile,
  pfad: string,
  jetzt: Date,
  { nachrechnen = false }: { nachrechnen?: boolean } = {},
): Promise<Mitschnitt> {
  const daten = structuredClone(start);
  const m: Mitschnitt = {
    daten: nachrechnen ? sichtenNachrechnen(daten) : daten,
    geschrieben: [],
    tipper: 0,
  };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, jetzt);
      }
      if (nachrechnen) sichtenNachrechnen(m.daten);
    },
    () => undefined,
  );
  await page.clock.setFixedTime(jetzt);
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

const knopf = (page: Page, name: string) =>
  page
    .getByRole('button', { name, exact: true })
    .or(page.getByRole('link', { name, exact: true }))
    .first();
const gruppe = (page: Page, name: string) => page.getByRole('group', { name, exact: true });

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

/** keine Systemtastatur: kein Eingabefeld hat den Fokus */
async function keinEingabefeldImFokus(page: Page): Promise<void> {
  const tag = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el ? `${el.tagName}:${el.getAttribute('inputmode') ?? ''}:${String(el.isContentEditable)}` : '';
  });
  expect(tag).not.toMatch(/^(INPUT|TEXTAREA):/);
  expect(tag).not.toMatch(/:true$/);
}

// ---------------------------------------------------------------------
// WP-AK5 Anzuchtbox erfassen
// ---------------------------------------------------------------------

const ERFASSEN_JETZT = new Date('2026-12-10T08:00:00Z');

/** Regal R ohne A4 */
function regalOhneA4(): Teile {
  const t = regalTeile(ERFASSEN_JETZT);
  t['platz'] = (t['platz'] ?? []).filter((p) => p['kennung'] !== 'A4');
  t['anzuchtort'] = (t['anzuchtort'] ?? []).filter((a) => a['platz_id'] !== platzId('A4'));
  t['etikett'] = (t['etikett'] ?? []).filter((e) => e['code'] !== 'R-A4');
  return t;
}

test('WP-AK5 Anzuchtbox erfassen bei 360 × 640: Stepper 5 und 5, «25 Würfel»; 6 und 4 «24 Würfel»; geschrieben reihen 6, plaetze_je_reihe 4, platzzahl 24', async ({
  page,
}) => {
  const m = await oeffnen(page, regalOhneA4(), '/#/gefaess-neu?a=R', ERFASSEN_JETZT, { nachrechnen: true });
  await expect(page.getByRole('heading', { name: 'Gefäss erfassen', level: 1 })).toBeVisible({
    timeout: 15_000,
  });
  await gruppe(page, 'Rolle').getByRole('radio', { name: 'Anzuchtbox' }).check();
  await expect(page.getByText('Kennung A4')).toBeVisible();

  const reihen = gruppe(page, 'Reihen');
  const plaetze = gruppe(page, 'Plätze je Reihe');
  // Plan offen, ob in Schritt 1 oder in der Zusammenfassung: sonst «Weiter»
  if ((await reihen.count()) === 0) await knopf(page, 'Weiter').click();
  await expect(reihen).toBeVisible();
  await expect(plaetze).toBeVisible();
  await expect(reihen.locator('.hv-stepper-wert')).toHaveText('5');
  await expect(plaetze.locator('.hv-stepper-wert')).toHaveText('5');
  await expect(reihen).toContainText('von links nach rechts');
  await expect(plaetze).toContainText('von vorne nach hinten');
  await expect(page.getByText('25 Würfel', { exact: true })).toBeVisible();
  await ohneWaagrechtesScrollen(page);

  await reihen.getByRole('button', { name: 'Reihen mehr', exact: true }).click();
  await plaetze.getByRole('button', { name: 'Plätze je Reihe weniger', exact: true }).click();
  await expect(reihen.locator('.hv-stepper-wert')).toHaveText('6');
  await expect(plaetze.locator('.hv-stepper-wert')).toHaveText('4');
  await expect(page.getByText('24 Würfel', { exact: true })).toBeVisible();
  await expect(page.getByText('25 Würfel', { exact: true })).toHaveCount(0);
  await keinEingabefeldImFokus(page);

  if (!(await knopf(page, 'Speichern').isVisible())) await knopf(page, 'Weiter').click();
  await knopf(page, 'Speichern').click();
  await expect(page).toHaveURL(/#\/gefaess\/R-A4$/, { timeout: 15_000 });

  const boxen = zeilenVon(m, 'anzuchtort');
  expect(boxen).toHaveLength(1);
  expect(boxen[0]).toMatchObject({ reihen: 6, plaetze_je_reihe: 4, platzzahl: 24 });
  await ohneWaagrechtesScrollen(page);
});

// ---------------------------------------------------------------------
// WP-AK6 Maske der Box und Anlagen
// ---------------------------------------------------------------------

const BOX_JETZT = new Date('2027-01-07T08:00:00Z');

/** Regal R mit Lollo Rossa in A1 auf den Würfeln 1.1 bis 1.4 */
function boxMitLollo(): Teile {
  const t = saatTeile(BOX_JETZT);
  const ids = inDerBox(t, { satzNr: 5, sorteId: SORTE.lollo, saatdatum: '2027-01-05', schwaemme: 4 });
  ids.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = i + 1;
  });
  return t;
}

const wuerfel = (box: Locator, text: string) => box.locator(`[aria-label^="Würfel ${text},"]`);

async function rahmen(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('Würfel ohne Rahmen');
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

test('WP-AK6 Box zeigt 25 Würfelplätze, 1.1 vorne links bis 5.5 hinten rechts, belegte mit Sorte als Text', async ({
  page,
}) => {
  await oeffnen(page, boxMitLollo(), '/#/gefaess/R-A1', BOX_JETZT);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A1', { timeout: 15_000 });
  const box = page.getByRole('group', { name: 'Anzuchtbox A1', exact: true });
  await expect(box).toBeVisible();

  const alle = box.locator('[aria-label^="Würfel "]');
  await expect(alle).toHaveCount(25);
  // belegte Würfel nennen die Sorte, freie «frei» (Status nicht nur über Farbe)
  for (const t of ['1.1', '1.2', '1.3', '1.4'])
    await expect(box.locator(`[aria-label="Würfel ${t}, Salat Lollo Rossa"]`)).toHaveCount(1);
  await expect(box.locator('[aria-label="Würfel 1.5, frei"]')).toHaveCount(1);
  await expect(box.locator('[aria-label="Würfel 5.5, frei"]')).toHaveCount(1);
  await expect(box.locator('[aria-label$=", frei"]')).toHaveCount(21);
  await expect(box.locator('[aria-label="Würfel 1.1, Salat Lollo Rossa"]')).toBeVisible();
  // sichtbarer Text: Nummer und Marke im Würfel
  await expect(wuerfel(box, '1.1')).toContainText('1.1');
  await expect(wuerfel(box, '1.1')).toContainText('S1');
  await expect(wuerfel(box, '2.1')).toContainText('2.1');
  await expect(wuerfel(box, '2.1')).not.toContainText('S1');

  // Lage: 1.1 vorne links (unten links), 1.2 dahinter, 2.1 rechts daneben, 5.5 hinten rechts
  const lage = new Map<string, { x: number; y: number }>();
  for (let r = 1; r <= 5; r += 1)
    for (let p = 1; p <= 5; p += 1) lage.set(`${r}.${p}`, await rahmen(wuerfel(box, `${r}.${p}`)));
  const xs = [...lage.values()].map((w) => w.x);
  const ys = [...lage.values()].map((w) => w.y);
  const w11 = lage.get('1.1') as { x: number; y: number };
  const w12 = lage.get('1.2') as { x: number; y: number };
  const w21 = lage.get('2.1') as { x: number; y: number };
  const w55 = lage.get('5.5') as { x: number; y: number };
  expect(w11.x).toBeCloseTo(Math.min(...xs), 0);
  expect(w11.y).toBeCloseTo(Math.max(...ys), 0);
  expect(w12.x).toBeCloseTo(w11.x, 0);
  expect(w12.y).toBeLessThan(w11.y);
  expect(w21.y).toBeCloseTo(w11.y, 0);
  expect(w21.x).toBeGreaterThan(w11.x);
  expect(w55.x).toBeCloseTo(Math.max(...xs), 0);
  expect(w55.y).toBeCloseTo(Math.min(...ys), 0);

  // Liste der Sorten unter dem Raster
  await expect(page.getByText(/S1 Salat Lollo Rossa · 1\.1 bis 1\.4/)).toBeVisible();
  // 5 × 5 passt ohne waagrechtes Scrollen
  await ohneWaagrechtesScrollen(page);
  const breiter = await box.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(breiter).toBe(false);
});

test('WP-AK6 Anlagen nennt 5 × 5', async ({ page }) => {
  await oeffnen(page, boxMitLollo(), '/#/anlagen', BOX_JETZT);
  await expect(page.getByRole('heading', { name: 'Anlagen', level: 1 })).toBeVisible({ timeout: 15_000 });
  // seit #345 steht die Liste eingeklappt unter dem Regalbild
  await page.getByRole('button', { name: 'Belegung als Liste anzeigen', exact: true }).click();
  const zeile = (name: string) => page.getByRole('link', { name, exact: true });
  await expect(zeile('A1, Anzucht hell · 5 × 5 · 4 von 25, Salat Lollo Rossa 4')).toBeVisible();
  await expect(zeile('A2, Anzucht hell · 5 × 5 · leer')).toBeVisible();
  await expect(zeile('A3, Anzucht dunkel · 5 × 5 · leer')).toBeVisible();
  await expect(zeile('A1, Anzucht hell · 5 × 5 · 4 von 25, Salat Lollo Rossa 4')).toContainText('5 × 5');
  await ohneWaagrechtesScrollen(page);
});

// ---------------------------------------------------------------------
// WP-AK7 Säen nennt die Würfelplätze
// ---------------------------------------------------------------------

/** Regal mit Passungs-Stammwerten und der Einstellung (wie usability-ux6.spec.ts) */
function saatRegal(): Teile {
  const t = passungTeile();
  t['einstellung'] = saatWissen()['einstellung'] ?? [];
  return t;
}

test('WP-AK7 Säen mit einer Sorte in eine Box: Bestätigung nennt 1.1 bis 1.n, Tipperzahl ohne Ziel wie BZ-AK1', async ({
  page,
}) => {
  const m = await oeffnen(page, saatRegal(), '/#/heute', ZB_JETZT);
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  await tipp(
    m,
    page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Saatgut', exact: true }),
  );
  await expect(page.getByRole('heading', { name: 'Saatgut', level: 1 })).toBeVisible();
  const abLeiste = m.tipper;
  await tipp(m, page.locator('main').getByRole('link', { name: 'Säen', exact: true }));
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });
  // Plan 323: nach «Wählen und weiter» direkt Schritt 2 mit Box und Würfeln, ohne Zielwahl
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  // Satzkarte: Würfeltext in der vorhandenen Boxzeile, ohne eigenen Tipp
  // seit #321 stehen die Würfel in einer eigenen Zeile unter der Box
  await expect(page.getByText('Box A1 · Lichtkeimer', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Würfel 1\.1 bis 1\.\d$/)).toBeVisible();
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Salat Lollo Rossa · A1 · 1\.1 bis 1\.\d/)).toBeVisible();

  // Tipper ohne Ziel wie BZ-AK1 (vorher mit Ziel wie UX6-AK3: 6 und 7)
  expect(m.tipper - abLeiste, 'ab «Säen» in Saatgut').toBeLessThanOrEqual(5);
  expect(m.tipper, 'ab der Leiste').toBeLessThanOrEqual(6);

  // geschrieben: Würfel 1 bis n in A1
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBeGreaterThan(0);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_P.lollo, anzuchtort_platz_id: platzId('A1') });
  // ohne Ziel: keine Reservierung (Plan 323)
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  const nummern = zeilenVon(m, 'pflanzung')
    .map((p) => Number(p['wuerfel_nr']))
    .sort((a, b) => a - b);
  expect(nummern).toEqual(Array.from({ length: nummern.length }, (_, i) => i + 1));
  const n = nummern.length;
  const erwartet = n <= 5 ? `1.1 bis 1.${n}` : `1.1 bis 1.5, 2.1${n > 6 ? ` bis 2.${n - 5}` : ''}`;
  await expect(page.getByText(`Salat Lollo Rossa · A1 · ${erwartet}`, { exact: false })).toBeVisible();
});
