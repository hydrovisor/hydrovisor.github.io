// Säen beginnt in der Anzucht (Issue #323, Plan 323 Testliste E2E, Entscheid 0042; BZ-AK1 bis BZ-AK4). REST und Auth
// über page.route nachgebildet (tests/e2e/rest.ts, wie wuerfelplatz.spec.ts und usability-ux6.spec.ts); feste Uhr je
// Test: ZB_JETZT (Mo 18.1.2027 09:00 Zürich) mit dem Passungs-Regal, 7.1.2027 09:00 Zürich mit dem Säen-Regal
// (Keimarten), 18.2.2027 für das Duplikat; 360 × 640 aus der Konfiguration. Die Claude API wird nicht berührt.
// Keine Personendaten; «Abendsalat» ist ein erfundener Sortenname.
//
// Erwartete Oberfläche (Plan 323 «Ablauf in der Maske»; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Text «Schritt 1 von 2» und «Schritt 2 von 2»; Leiste nur in Schritt 1.
// - Schritt 1 mit Box aus der Adresse (#/saeen?box=R-A1): unter dem Kopf «Anzuchtbox A1 · Lichtkeimer». Kacheln der
//   Gemüse mit mindestens einer passenden Sorte zuerst (sonst nach Name). In der Sortenliste stehen passende Sorten
//   zuerst; der Zusatz jeder Sortenzeile (.hv-sortenzeile-zusatz) beginnt mit «Lichtkeimer», «Dunkelkeimer» oder
//   «Keimart beliebig»; eine unpassende Zeile nennt «gehört in A3 oder A4». Im Detail einer unpassenden Sorte steht im
//   Sortenkopf (.hv-saeen-sortekopf) ein Hinweis (Notice, role=status) «gehört in A3 oder A4» über «Wählen».
// - Schritt 2: h2 «In die Box»; je Sorte eine Satzkarte (section, Name = Sortenname) mit Titel «<Sorte> · <Kulturform>
//   · Ziel später» bzw. «… · n Zieltöpfe», Boxzeile «Box A1 · Lichtkeimer», Zeile «Würfel 1.1 bis 1.n», bei Box aus
//   dem Einstieg, die nicht passt, «Box A3 statt A1: Dunkelkeimer»; darunter das Würfelraster (role=group «Anzuchtbox
//   A1») mit «Würfel 1.1, neu für Lollo Rossa» (Klasse hv-wuerfel-neu, Marke «neu»); dann die Stepper «Pflanzen» (nur
//   ohne Zieltöpfe, Vorgabe 1), «Schwämme», «Samen je Schwamm». Unter den Karten der Stepper «Gesät», die
//   Stationsvorschau und Hinweise wie «A1: 27 von 25 Würfeln».
// - Aufklappzeile «Ziel jetzt reservieren» in einem h2 (aria-expanded false am Anfang; Name «… anzeigen» bzw.
//   «… einklappen»; mit Töpfen «Ziel jetzt reservieren · 1.1, 4 Zieltöpfe …»). Aufgeklappt: Gruppe «Zielgefäss»
//   (Choice), Ziele mit freiem Loch zuerst, Ziele ohne freies Loch danach und deaktiviert (disabled); Stufe als Wort
//   (.hv-badge); «Alle freien wählen» (auch bei einer Sorte, ohne Schrittwechsel); Deckel mit «Loch n, …».
// - Fuss mit «Zurück» und «Säen speichern»; Bestätigung «Gespeichert: 1 Satz, …» und «<Sorte> · A1 · 1.1 bis 1.n».
// - Tipperzahl (Zählweise Issue #323, wie UX6-AK3): der Tipp auf «Säen» in Saatgut zählt mit.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  dauerhaftBelegen,
  duplizierTeile,
  JETZT_W4,
  kulturformSetzen,
  pflanzungAnlegen,
  satzAnlegen,
  satzId,
  toepfeVon,
} from '../fixtures/duplizieren.ts';
import { passungTeile, SORTE as SORTE_P, ZB_JETZT } from '../fixtures/passung.ts';
import { netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { inDerBox, saatTeile, saatWissen, SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import {
  gemueseKachel,
  sorteOeffnen,
  sortenZeile,
  sorteWaehlen,
  zielReservieren,
  zielTeilOeffnen,
} from './sortenwahl-hilfe.ts';

const SAAT_JETZT = new Date('2027-01-07T08:00:00Z');

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  tipper: number;
}

async function oeffnen(page: Page, start: Teile, pfad: string, jetzt: Date): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], tipper: 0 };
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
    },
    () => undefined,
  );
  await page.clock.setFixedTime(jetzt);
  await page.goto(pfad);
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  return m;
}

/** jede Berührung über diese Hilfe zählen */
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
const gruppe = (ort: Page | Locator, name: string) => ort.getByRole('group', { name, exact: true });
const karte = (page: Page, sorte: string) => page.getByRole('region', { name: sorte, exact: true });
const raster = (page: Page, box: string) => gruppe(page, `Anzuchtbox ${box}`);
const neuFuer = (ort: Page | Locator, sorte: string) => ort.locator(`[aria-label$=", neu für ${sorte}"]`);
const zielGruppe = (page: Page) => gruppe(page, 'Zielgefäss');
const ziele = (page: Page) => zielGruppe(page).getByRole('button');
const zielgefaess = (page: Page, kennung: string) =>
  zielGruppe(page)
    .getByRole('button', { name: new RegExp(`^${kennung.replace('.', '\\.')}(?![.\\d])`) })
    .first();
const gewaehlteLoecher = (page: Page) => page.getByRole('button', { name: /^Loch \d+, gewählt für / });
const wert = (g: Locator) => g.locator('.hv-stepper-wert');
const STUFE = /^(Empfohlen|Möglich|Nicht empfohlen)$/;
const FREI = /(\d+ freie Löcher|1 freies Loch|kein freies Loch)/;
const LOLLO_ORDNUNG = ['1.1', '1.2', '2.1', '2.2', '3.1', '3.2', '3.3', '2.3'];

async function rahmen(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('ohne Rahmen');
  return b;
}

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

/** Kennungen der Ziel-Knöpfe in der angezeigten Reihenfolge */
async function kennungen(page: Page): Promise<string[]> {
  const texte = await ziele(page).allInnerTexts();
  return texte.map((t) => /^\s*(\d+\.\d+)/.exec(t)?.[1] ?? `? ${t}`);
}

/** Regal mit Passungs-Stammwerten und der Einstellung (wie usability-ux6.spec.ts); ohne Keimart: Box A1 */
function saatRegal(thema: 'hell' | 'dunkel' = 'hell'): Teile {
  const t = passungTeile();
  t['einstellung'] = (saatWissen()['einstellung'] ?? []).map((e) => ({ ...e, thema }));
  return t;
}

const ABENDSALAT = uid('26', 20);

/** Säen-Regal am 7.1. mit Keimarten (Salat licht, Chili und Petersilie dunkel, Rucola beliebig) und einem
 * erfundenen dunkel keimenden Salat «Abendsalat», damit die Sortenliste Salat beide Keimarten zeigt */
function keimRegal(): Teile {
  const t = saatTeile(SAAT_JETZT, { ohneSatzIn23: true });
  (t['sorte'] ??= []).push({
    id: uid('25', 20),
    sorte_id: ABENDSALAT,
    name: 'Abendsalat',
    art_id: 'lactuca_sativa',
    kulturtyp: 'blatt',
    gueltig_bis: null,
  });
  const sollwert = (groesse: string, w: Record<string, unknown>) => ({
    sorte_id: ABENDSALAT,
    phase: 'keimung',
    groesse,
    wert_min: null,
    wert_typ: null,
    wert_max: null,
    text_wert: null,
    herkunft_ebene: 'sorte',
    ...w,
  });
  (t['v_sollwert'] ??= []).push(
    sollwert('keimart', { text_wert: 'dunkel' }),
    sollwert('dauer', { wert_min: 2, wert_typ: 4, wert_max: 7 }),
    sollwert('keimtemp', { wert_min: 15, wert_typ: 18, wert_max: 20 }),
  );
  return t;
}

/** Namen der Gemüse-Kacheln in der angezeigten Reihenfolge */
async function kachelNamen(page: Page): Promise<string[]> {
  const knoepfe = page.getByRole('group', { name: 'Gemüse' }).getByRole('button');
  await expect(knoepfe.first()).toBeVisible();
  const namen: string[] = [];
  for (const k of await knoepfe.all()) {
    const name = (await k.getAttribute('aria-label')) ?? (await k.innerText());
    namen.push(name.split(',')[0]?.trim() ?? name);
  }
  return namen;
}

/** Leiste → Saatgut → «Säen»; liefert die Tipper bis und mit der Leiste */
async function ausSaatgut(page: Page, m: Mitschnitt): Promise<number> {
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
  return abLeiste;
}

/** Säen ohne Box und Ziel öffnen und Lollo Rossa mit «Wählen und weiter» wählen (Passungs-Regal) */
async function lolloInSchritt2(page: Page, start = saatRegal(), pfad = '/#/saeen'): Promise<Mitschnitt> {
  const m = await oeffnen(page, start, pfad, ZB_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });
  return m;
}

/** Würfeltext wie die Bestätigung von WP-AK7 */
function wuerfelBereich(n: number): string {
  return n <= 5 ? `1.1 bis 1.${n}` : `1.1 bis 1.5, 2.1${n > 6 ? ` bis 2.${n - 5}` : ''}`;
}

// ---------------------------------------------------------------------
// BZ-AK1 Zwei Schritte, Tipperzahl ohne Ziel
// ---------------------------------------------------------------------

test('BZ-AK1 zwei Schritte: Lollo Rossa ohne Ziel nach «Säen» in 4 Tippern gespeichert, Satz in A1 mit Würfeln 1.1 bis 1.n, keine Reservierung', async ({
  page,
}) => {
  const m = await oeffnen(page, saatRegal(), '/#/heute', ZB_JETZT);
  const abLeiste = await ausSaatgut(page, m);
  const abSaeen = m.tipper;
  await expect(page.getByText(/Schritt \d von 3/)).toHaveCount(0);
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  // Ziel ist optional: zu, kein Knopf «Ziel später», kein «Weiter»
  await expect(zielReservieren(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Ziel später', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Weiter', exact: true })).toHaveCount(0);
  await expect(karte(page, 'Salat Lollo Rossa')).toContainText('Salat Lollo Rossa · Kopf · Ziel später');
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });

  // Zählweise Issue #323: nach «Säen» höchstens 4, mit «Säen» höchstens 5 (heute 6), ab der Leiste 6
  expect(m.tipper - abSaeen, 'nach «Säen»').toBeLessThanOrEqual(4);
  expect(m.tipper - abLeiste, 'ab «Säen» in Saatgut, mitgezählt').toBeLessThanOrEqual(5);
  expect(m.tipper, 'ab der Leiste').toBeLessThanOrEqual(6);

  // geschrieben: ein Satz in A1 mit Würfeln 1 bis n, keine Reservierung, keine Einstufung
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBeGreaterThan(0);
  expect(zeilenVon(m, 'pflanzvorgang')).toHaveLength(1);
  expect(zeilenVon(m, 'pflanzvorgang')[0]?.['einstieg']).toBe('heute');
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_P.lollo, anzuchtort_platz_id: platzId('A1') });
  expect(saetze[0]?.['direktsaat_platz_id'] ?? null).toBeNull();
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  const pflanzungen = zeilenVon(m, 'pflanzung');
  const nummern = pflanzungen.map((p) => Number(p['wuerfel_nr'])).sort((a, b) => a - b);
  expect(nummern).toEqual(Array.from({ length: nummern.length }, (_, i) => i + 1));
  for (const p of pflanzungen) expect(p['einstufung'] ?? null).toBeNull();
  await expect(
    page.getByText(`Salat Lollo Rossa · A1 · ${wuerfelBereich(nummern.length)}`, { exact: false }),
  ).toBeVisible();
});

test('BZ-AK1 Gemüse mit einer Sorte: 3 Tipper nach «Säen»', async ({ page }) => {
  const m = await oeffnen(page, saatRegal(), '/#/heute', ZB_JETZT);
  const abLeiste = await ausSaatgut(page, m);
  const abSaeen = m.tipper;
  // Rucola hat eine Sorte: die Kachel öffnet direkt das Detail
  await sorteWaehlen(page, 'Rucola', 'Rucola', (ziel) => tipp(m, ziel), { weiter: true });
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  expect(m.tipper - abSaeen, 'nach «Säen»').toBeLessThanOrEqual(3);
  expect(m.tipper - abLeiste, 'ab «Säen» in Saatgut, mitgezählt').toBeLessThanOrEqual(4);

  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBeGreaterThan(0);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_P.rucola, anzuchtort_platz_id: platzId('A1') });
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  for (const p of zeilenVon(m, 'pflanzung')) expect(Number(p['wuerfel_nr'])).toBeGreaterThan(0);
});

test('BZ-AK1 TO2 TO8 «Säen speichern» ohne Netz in Schritt 2: Eingaben bleiben, erneut senden schickt dieselben client_id', async ({
  page,
  context,
}) => {
  const m = await oeffnen(page, keimRegal(), '/#/saeen?box=R-A1', SAAT_JETZT);
  let ohneNetz = false;
  const versucht: string[] = [];
  await page.route('http://127.0.0.1:54321/rest/v1/**', async (route) => {
    const anfrage = route.request();
    if (ohneNetz && anfrage.method() !== 'GET') {
      const roh = (anfrage.postDataJSON() ?? {}) as Record<string, unknown> | Record<string, unknown>[];
      for (const z of Array.isArray(roh) ? roh : [roh]) versucht.push(String(z['client_id']));
      return route.abort('internetdisconnected');
    }
    return route.fallback();
  });
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });

  ohneNetz = true;
  await context.setOffline(true);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByRole('alert').filter({ hasText: /nicht gespeichert/ })).toBeVisible();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(karte(page, 'Salat Lollo Rossa')).toBeVisible();
  await expect(page.getByText(/Gespeichert: /)).toHaveCount(0);
  expect(m.geschrieben).toEqual([]);

  await context.setOffline(false);
  ohneNetz = false;
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'pflanzung').length).toBeGreaterThan(0);
  expect(zeilenVon(m, 'pflanzvorgang')).toHaveLength(1);
  expect(zeilenVon(m, 'satz')).toHaveLength(1);
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  const ids = m.geschrieben.map(([t, z]) => `${t}:${String(z['client_id'])}`);
  expect(new Set(ids).size).toBe(ids.length);
  const geschrieben = new Set(m.geschrieben.map(([, z]) => String(z['client_id'])));
  expect(versucht.length).toBeGreaterThan(0);
  for (const id of versucht) expect(geschrieben.has(id), id).toBe(true);
});

// ---------------------------------------------------------------------
// BZ-AK2 Start aus der Box: Keimart je Sorte, Hinweis vor der Wahl
// ---------------------------------------------------------------------

test('BZ-AK2 Start aus A1: Keimart als Wort je Sorte, Dunkelkeimer nach den passenden mit «gehört in A3 oder A4» vor der Wahl', async ({
  page,
}) => {
  await oeffnen(page, keimRegal(), '/#/saeen?box=R-A1', SAAT_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Anzuchtbox A1 · Lichtkeimer')).toBeVisible();

  // Kacheln: Gemüse mit passender Sorte zuerst (Rucola beliebig, Salat gemischt, Tomate licht), dann Chili und
  // Petersilie (dunkel); die Kachel selbst bleibt ohne Keimart (A4)
  expect(await kachelNamen(page)).toEqual(['Rucola', 'Salat', 'Tomate', 'Chili', 'Petersilie']);

  // Sortenliste Salat: Lichtkeimer zuerst, der Dunkelkeimer danach, obwohl er nach Name vorne stünde
  await gemueseKachel(page, 'Salat').click();
  await expect(page.locator('.hv-saeen-gemuesekopf h2')).toHaveText('Salat');
  await expect(page.locator('.hv-saeen-liste .hv-sortenzeile-titel')).toHaveText([
    'Eichblatt',
    'Lollo Rossa',
    'Abendsalat',
  ]);
  for (const name of ['Eichblatt', 'Lollo Rossa']) {
    const zusatz = sortenZeile(page, name).locator('.hv-sortenzeile-zusatz');
    await expect(zusatz, name).toHaveText(/^Lichtkeimer/);
    await expect(sortenZeile(page, name), name).not.toContainText('gehört in');
  }
  const dunkel = sortenZeile(page, 'Abendsalat');
  await expect(dunkel.locator('.hv-sortenzeile-zusatz')).toHaveText(/^Dunkelkeimer/);
  await expect(dunkel).toContainText('gehört in A3 oder A4');
  const text = (await dunkel.innerText()).replace(/\s+/g, ' ');
  expect(text.indexOf('Dunkelkeimer')).toBeLessThan(text.indexOf('gehört in A3 oder A4'));
  // noch nichts gewählt: der Hinweis steht vor der Wahl
  await expect(page.getByLabel('Gewählte Sorten')).toHaveCount(0);
  await expect(dunkel).not.toContainText('gewählt');
  await ohneWaagrechtesScrollen(page);
});

test('BZ-AK2 Detail eines Dunkelkeimers zeigt den Hinweis vor «Wählen»; Schritt 2 nimmt A3 und nennt «Box A3 statt A1»', async ({
  page,
}) => {
  const m = await oeffnen(page, keimRegal(), '/#/saeen?box=R-A1', SAAT_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  // Chili hat nur Cayenne: die Kachel öffnet das Detail
  await sorteOeffnen(page, 'Chili', 'Cayenne', (ziel) => tipp(m, ziel));
  const hinweis = page
    .locator('.hv-saeen-sortekopf')
    .getByRole('status')
    .filter({ hasText: 'gehört in A3 oder A4' });
  await expect(hinweis).toBeVisible();
  const waehlen = page.getByRole('button', { name: 'Wählen', exact: true });
  expect((await rahmen(hinweis)).y).toBeLessThan((await rahmen(waehlen)).y);

  await tipp(m, page.getByRole('button', { name: 'Wählen und weiter', exact: true }));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  const k = karte(page, 'Chili Cayenne');
  await expect(k.getByText('Box A3 · Dunkelkeimer', { exact: true })).toBeVisible();
  await expect(k.getByText('Box A3 statt A1: Dunkelkeimer')).toBeVisible();
  await expect(raster(page, 'A3')).toBeVisible();
  await expect(raster(page, 'A1')).toHaveCount(0);
  expect(await neuFuer(raster(page, 'A3'), 'Chili Cayenne').count()).toBeGreaterThan(0);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'satz').length).toBe(1);
  expect(zeilenVon(m, 'satz')[0]).toMatchObject({
    sorte_id: SORTE.cayenne,
    anzuchtort_platz_id: platzId('A3'),
  });
  expect(zeilenVon(m, 'pflanzvorgang')[0]?.['einstieg']).toBe('scan');
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
});

test('BZ-AK2 ohne Box: Keimart je Sorte, keine Umordnung, kein Hinweis «gehört in»', async ({ page }) => {
  await oeffnen(page, keimRegal(), '/#/saeen', SAAT_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/^Anzuchtbox A\d/)).toHaveCount(0);
  expect(await kachelNamen(page)).toEqual(['Chili', 'Petersilie', 'Rucola', 'Salat', 'Tomate']);
  await gemueseKachel(page, 'Salat').click();
  await expect(page.locator('.hv-saeen-liste .hv-sortenzeile-titel')).toHaveText([
    'Abendsalat',
    'Eichblatt',
    'Lollo Rossa',
  ]);
  await expect(sortenZeile(page, 'Abendsalat').locator('.hv-sortenzeile-zusatz')).toHaveText(/^Dunkelkeimer/);
  await expect(sortenZeile(page, 'Lollo Rossa').locator('.hv-sortenzeile-zusatz')).toHaveText(/^Lichtkeimer/);
  await expect(page.getByText(/gehört in/)).toHaveCount(0);
  await sorteOeffnen(page, 'Rucola', 'Rucola');
  await expect(page.getByText(/gehört in/)).toHaveCount(0);
});

// ---------------------------------------------------------------------
// BZ-AK3 Schritt 2: Box, Würfelraster mit neuen Würfeln, Stepper
// ---------------------------------------------------------------------

test('BZ-AK3 Schritt 2 zeigt «Box A1 · Lichtkeimer», Würfel «Würfel 1.1, neu für Lollo Rossa», Stepper Pflanzen, Schwämme, Samen je Schwamm, Gesät', async ({
  page,
}) => {
  await lolloInSchritt2(page);
  await expect(page.getByRole('heading', { name: 'In die Box', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Wohin\?/ })).toHaveCount(0);
  const k = karte(page, 'Salat Lollo Rossa');
  await expect(k.getByText('Box A1 · Lichtkeimer', { exact: true })).toBeVisible();
  await expect(k.getByText(/^Würfel 1\.1 bis 1\.\d$/)).toBeVisible();

  // Raster der Box mit den neuen Würfeln (Status als Text: Marke «neu» und Name)
  const box = raster(page, 'A1');
  await expect(box).toBeVisible();
  await expect(box.locator('[aria-label^="Würfel "]')).toHaveCount(25);
  const erster = box.locator('[aria-label="Würfel 1.1, neu für Salat Lollo Rossa"]');
  await expect(erster).toHaveCount(1);
  await expect(erster).toHaveClass(/(^|\s)hv-wuerfel-neu(\s|$)/);
  await expect(erster).toContainText('neu');
  const schwaemme = gruppe(k, 'Schwämme');
  const n = Number(await wert(schwaemme).innerText());
  expect(n).toBeGreaterThan(0);
  await expect(neuFuer(box, 'Salat Lollo Rossa')).toHaveCount(n);
  await expect(box.locator('[aria-label$=", frei"]')).toHaveCount(25 - n);
  await expect(k.getByText(`Würfel ${wuerfelBereich(n)}`, { exact: true })).toBeVisible();

  // Stepper in der Karte: Pflanzen (ohne Ziel, Vorgabe 1), Schwämme, Samen je Schwamm; darunter «Gesät»
  const pflanzen = gruppe(k, 'Pflanzen');
  const samen = gruppe(k, 'Samen je Schwamm');
  await expect(pflanzen).toBeVisible();
  await expect(wert(pflanzen)).toHaveText('1');
  await expect(samen).toBeVisible();
  const gesaet = gruppe(page, 'Gesät');
  await expect(gesaet).toHaveCount(1);
  await expect(k.getByRole('group', { name: 'Gesät', exact: true })).toHaveCount(0);
  const y = async (l: Locator) => (await rahmen(l)).y;
  expect(await y(box)).toBeLessThan(await y(pflanzen));
  expect(await y(pflanzen)).toBeLessThan(await y(schwaemme));
  expect(await y(schwaemme)).toBeLessThan(await y(samen));
  const kRahmen = await rahmen(k);
  expect(await y(gesaet)).toBeGreaterThanOrEqual(kRahmen.y + kRahmen.height - 1);
  // «Säen speichern» bleibt im Bild (Fuss sticky)
  await expect(knopf(page, 'Säen speichern')).toBeInViewport();
});

test('BZ-AK3 Schwämme + markiert einen Würfel mehr ohne Neuladen', async ({ page }) => {
  await lolloInSchritt2(page);
  await page.evaluate(() => {
    (window as unknown as { bzMarke?: number }).bzMarke = 323;
  });
  const k = karte(page, 'Salat Lollo Rossa');
  const box = raster(page, 'A1');
  const schwaemme = gruppe(k, 'Schwämme');
  const n = Number(await wert(schwaemme).innerText());
  await expect(neuFuer(box, 'Salat Lollo Rossa')).toHaveCount(n);
  await schwaemme.getByRole('button', { name: 'Schwämme mehr', exact: true }).click();
  await expect(wert(schwaemme)).toHaveText(String(n + 1));
  await expect(neuFuer(box, 'Salat Lollo Rossa')).toHaveCount(n + 1);
  await expect(k.getByText(`Würfel ${wuerfelBereich(n + 1)}`, { exact: true })).toBeVisible();
  await schwaemme.getByRole('button', { name: 'Schwämme weniger', exact: true }).click();
  await expect(wert(schwaemme)).toHaveText(String(n));
  await expect(neuFuer(box, 'Salat Lollo Rossa')).toHaveCount(n);
  // dieselbe Seite: kein Neuladen
  expect(await page.evaluate(() => (window as unknown as { bzMarke?: number }).bzMarke)).toBe(323);
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
});

test('BZ-AK3 volle Box (Randfall): «A1: 30 von 25 Würfeln» ohne Sperre, das Raster zeigt nur die freien Würfel als neu', async ({
  page,
}) => {
  const t = saatRegal();
  // A1 mit 23 belegten Würfeln (1.1 bis 5.3)
  const ids = inDerBox(t, { satzNr: 95, sorteId: SORTE_P.eichblatt, saatdatum: '2027-01-15', schwaemme: 23 });
  ids.forEach((id, i) => {
    const p = (t['pflanzung'] ?? []).find((z) => z['id'] === id);
    if (p) p['wuerfel_nr'] = i + 1;
  });
  await lolloInSchritt2(page, t);
  const k = karte(page, 'Salat Lollo Rossa');
  const schwaemme = gruppe(k, 'Schwämme');
  // Schwämme auf 4: 23 + 4 = 27 Würfel; die Fixture hat in A1 schon 3 Pflanzungen ohne Würfelplatz, die
  // Kapazität zählt sie mit (Plan 319 A6): 30 von 25
  for (let i = 0; i < 30 && Number(await wert(schwaemme).innerText()) < 4; i += 1)
    await schwaemme.getByRole('button', { name: 'Schwämme mehr', exact: true }).click();
  for (let i = 0; i < 30 && Number(await wert(schwaemme).innerText()) > 4; i += 1)
    await schwaemme.getByRole('button', { name: 'Schwämme weniger', exact: true }).click();
  await expect(wert(schwaemme)).toHaveText('4');
  await expect(page.getByText('A1: 30 von 25 Würfeln')).toBeVisible();
  const box = raster(page, 'A1');
  await expect(neuFuer(box, 'Salat Lollo Rossa')).toHaveCount(2);
  await expect(box.locator('[aria-label="Würfel 5.4, neu für Salat Lollo Rossa"]')).toHaveCount(1);
  await expect(box.locator('[aria-label="Würfel 5.5, neu für Salat Lollo Rossa"]')).toHaveCount(1);
  await expect(box.locator('[aria-label="Würfel 1.1, Salat Eichblatt"]')).toHaveCount(1);
  await expect(box.locator('[aria-label$=", frei"]')).toHaveCount(0);
  await expect(knopf(page, 'Säen speichern')).toBeEnabled();
});

for (const thema of ['hell', 'dunkel'] as const) {
  test(`BZ-AK3 360 × 640 ${thema}: kein waagrechtes Scrollen, axe ohne Befund`, async ({ page }) => {
    await lolloInSchritt2(page, saatRegal(thema));
    await expect(page.locator('html')).toHaveAttribute('data-theme', thema === 'hell' ? 'light' : 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const pruefen = async (wann: string) => {
      await ohneWaagrechtesScrollen(page);
      const box = raster(page, 'A1');
      expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth), `${wann}: Raster`).toBe(false);
      const ergebnis = await new AxeBuilder({ page })
        .include('main')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`),
        `${wann}: axe (${thema})`,
      ).toEqual([]);
    };
    await expect(raster(page, 'A1')).toBeVisible();
    await pruefen('zu');
    await zielTeilOeffnen(page);
    await expect(ziele(page).first()).toBeVisible();
    await pruefen('aufgeklappt');
  });
}

// ---------------------------------------------------------------------
// BZ-AK4 «Ziel jetzt reservieren»
// ---------------------------------------------------------------------

test('BZ-AK4 «Ziel jetzt reservieren» ist zu (aria-expanded false); aufgeklappt Ziele mit Stufe als Wort', async ({
  page,
}) => {
  await lolloInSchritt2(page);
  const zeile = zielReservieren(page);
  await expect(zeile).toHaveAttribute('aria-expanded', 'false');
  await expect(zeile).toHaveAccessibleName('Ziel jetzt reservieren anzeigen');
  // die Zeile steht in einer Überschrift h2 (Baustein Aufklappzeile)
  await expect(page.getByRole('heading', { level: 2 }).filter({ has: zeile })).toHaveCount(1);
  // eingeklappt ist die Zielwahl nicht im Dokument
  await expect(zielGruppe(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Loch \d+,/ })).toHaveCount(0);

  await zeile.click();
  await expect(zeile).toHaveAttribute('aria-expanded', 'true');
  await expect(zeile).toHaveAccessibleName(/ einklappen$/);
  await expect(ziele(page)).toHaveCount(LOLLO_ORDNUNG.length);
  const badges = zielGruppe(page).locator('.hv-badge');
  await expect(badges).toHaveCount(LOLLO_ORDNUNG.length);
  for (const b of await badges.all()) expect((await b.innerText()).trim()).toMatch(STUFE);
  for (const z of await ziele(page).all()) await expect(z).toContainText(FREI);
  await expect(zielgefaess(page, '1.1')).toContainText('Empfohlen');
  await expect(zielgefaess(page, '1.1')).toContainText('4 freie Löcher');
  await expect(zielgefaess(page, '2.3')).toContainText('Nicht empfohlen');
  // die Vorwahl gilt beim ersten Aufklappen (Plan 323 A14)
  await expect(zielgefaess(page, '1.1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: /^Wohin\?/ })).toHaveCount(0);
  await ohneWaagrechtesScrollen(page);

  // Einklappen nimmt die Zielwahl wieder aus dem Dokument
  await zeile.click();
  await expect(zeile).toHaveAttribute('aria-expanded', 'false');
  await expect(zielGruppe(page)).toHaveCount(0);
});

test('BZ-AK4 Ziel ohne freies Loch steht unten und ist nicht wählbar', async ({ page }) => {
  // 1.1 (Empfohlen) mit vier dauerhaft belegten 8-cm-Töpfen (Plan 323 A15)
  const t = saatRegal();
  dauerhaftBelegen(t, 96, SORTE_P.ochsenherz, toepfeVon('1.1', 4));
  await lolloInSchritt2(page, t);
  await zielTeilOeffnen(page);
  await expect(ziele(page)).toHaveCount(LOLLO_ORDNUNG.length);
  await expect(zielgefaess(page, '1.1')).toContainText('kein freies Loch');
  await expect(zielgefaess(page, '1.1')).toBeDisabled();
  await expect(zielgefaess(page, '2.3')).toContainText('kein freies Loch');
  await expect(zielgefaess(page, '2.3')).toBeDisabled();

  // alle Ziele mit freiem Loch zuerst und wählbar, danach die ohne, je in der Ordnung nach Urteil
  const reihe = await kennungen(page);
  const texte = await ziele(page).allInnerTexts();
  const ohne = texte.map((x) => x.includes('kein freies Loch'));
  const erste = ohne.indexOf(true);
  expect(erste).toBeGreaterThan(0);
  expect(ohne.slice(erste).every(Boolean), reihe.join(' ')).toBe(true);
  for (const [i, z] of (await ziele(page).all()).entries())
    if (ohne[i]) await expect(z, reihe[i]).toBeDisabled();
    else await expect(z, reihe[i]).toBeEnabled();
  expect(reihe.slice(erste)).toEqual(expect.arrayContaining(['1.1', '2.3']));
  expect([...reihe].sort()).toEqual([...LOLLO_ORDNUNG].sort());
  // vorgewählt ist kein Ziel ohne freies Loch
  await expect(zielgefaess(page, '1.1')).toHaveAttribute('aria-pressed', 'false');
});

test('BZ-AK4 mit gewählten Zieltöpfen schreibt «Säen speichern» die Reservierungen wie bisher', async ({
  page,
}) => {
  const m = await lolloInSchritt2(page);
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await expect(zielgefaess(page, '1.1')).toHaveAttribute('aria-pressed', 'true');
  // auch bei einer Sorte heisst die Taste «Alle freien wählen» und bleibt in Schritt 2
  await expect(knopf(page, 'Alle freien wählen und weiter')).toHaveCount(0);
  await tipp(m, knopf(page, 'Alle freien wählen'));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(gewaehlteLoecher(page)).toHaveCount(4);
  // der Titel nennt den Stand, die Karte die Zieltöpfe; ohne «Ziel später» kein Stepper «Pflanzen»
  await expect(zielReservieren(page)).toHaveAccessibleName(/^Ziel jetzt reservieren · 1\.1, 4 Zieltöpfe/);
  const k = karte(page, 'Salat Lollo Rossa');
  await expect(k).toContainText('Salat Lollo Rossa · Kopf · 4 Zieltöpfe');
  await expect(gruppe(k, 'Pflanzen')).toHaveCount(0);
  await expect(page.getByText(/^Salat Lollo Rossa: Empfohlen/)).toBeVisible();
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  // Säen (Lollo: Kachel, Sorte, «Wählen und weiter»), Aufklappen, Alle freien, Speichern
  expect(m.tipper).toBeLessThanOrEqual(6);

  await expect.poll(() => zeilenVon(m, 'reservierung').length, { timeout: 15_000 }).toBe(4);
  expect(
    zeilenVon(m, 'reservierung')
      .map((r) => r['netztopf_id'])
      .sort(),
  ).toEqual(['1.1.1', '1.1.2', '1.1.3', '1.1.4'].map((x) => netztopfId(x)).sort());
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_P.lollo, anzuchtort_platz_id: platzId('A1') });
  for (const p of zeilenVon(m, 'pflanzung')) expect(p['einstufung']).toBe('empfohlen');
});

test('BZ-AK4 ein angetipptes Ziel ohne Töpfe speichert «Ziel später» ohne Reservierung', async ({ page }) => {
  const m = await lolloInSchritt2(page);
  await zielTeilOeffnen(page);
  await tipp(m, zielgefaess(page, '3.1'));
  await expect(zielgefaess(page, '3.1')).toHaveAttribute('aria-pressed', 'true');
  await expect(gewaehlteLoecher(page)).toHaveCount(0);
  await expect(zielReservieren(page)).toHaveAccessibleName('Ziel jetzt reservieren einklappen');
  await expect(karte(page, 'Salat Lollo Rossa')).toContainText('Ziel später');
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'pflanzung').length).toBeGreaterThan(0);
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  for (const p of zeilenVon(m, 'pflanzung')) expect(p['einstufung'] ?? null).toBeNull();
  // keine Direktsaat, der Satz steht in der Box (Plan 323 A12)
  expect(zeilenVon(m, 'satz')[0]).toMatchObject({ anzuchtort_platz_id: platzId('A1') });
  expect(zeilenVon(m, 'satz')[0]?.['direktsaat_platz_id'] ?? null).toBeNull();
});

test('BZ-AK4 Einstieg ?ziel=R-2.3 öffnet den Teil mit 2.3 gewählt', async ({ page }) => {
  const m = await oeffnen(
    page,
    saatTeile(SAAT_JETZT, { ohneSatzIn23: true }),
    '/#/saeen?ziel=R-2.3',
    SAAT_JETZT,
  );
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel), { weiter: true });
  await expect(zielReservieren(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(zielgefaess(page, '2.3')).toHaveAttribute('aria-pressed', 'true');
  await expect(zielGruppe(page).locator('button[aria-pressed="true"]')).toHaveCount(1);
  // Töpfe noch nicht gewählt
  await expect(page.getByRole('button', { name: /^Loch \d+,/ })).toHaveCount(6);
  await expect(gewaehlteLoecher(page)).toHaveCount(0);
  await tipp(m, page.getByRole('button', { name: 'Reihe 1 wählen' }));
  await expect(gewaehlteLoecher(page)).toHaveCount(3);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3);
  expect(
    zeilenVon(m, 'reservierung')
      .map((r) => r['netztopf_id'])
      .sort(),
  ).toEqual(['2.3.1', '2.3.3', '2.3.5'].map((x) => netztopfId(x)).sort());
});

test('BZ-AK4 Duplikat mit Töpfen öffnet den Teil mit Ziel und Töpfen, 2 Berührungen bis gespeichert', async ({
  page,
}) => {
  // wie saeen-duplizieren.spec.ts regal(56): Lollo Rossa Schnitt vom 7.1. in A1 mit 2.3.1 und 2.3.2
  const t = duplizierTeile(JETZT_W4);
  kulturformSetzen(t, 'lactuca_sativa', 'schnitt', { kulturdauer_max_d: 56 });
  satzAnlegen(t, {
    nr: 70,
    sorteId: SORTE.lollo,
    kulturform: 'schnitt',
    saatdatum: '2027-01-07',
    box: 'A1',
    samen: 3,
    schwaemme: 4,
  });
  pflanzungAnlegen(t, 70, 1, { topf: '2.3.1' });
  pflanzungAnlegen(t, 70, 2, { topf: '2.3.2' });
  for (const k of [3, 4]) pflanzungAnlegen(t, 70, k, { status: 'ueberzaehlig' });
  const m = await oeffnen(page, t, '/#/saeen', JETZT_W4);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await tipp(m, knopf(page, 'Salat Lollo Rossa vom 7.1. duplizieren'));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(zielReservieren(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(zielReservieren(page)).toHaveAccessibleName(/^Ziel jetzt reservieren · 2\.3, 2 Zieltöpfe/);
  await expect(zielgefaess(page, '2.3')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Loch [12], .*für Salat Lollo Rossa$/ })).toHaveCount(2);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText('Gespeichert: 1 Satz, 4 Schwämme')).toBeVisible({ timeout: 15_000 });
  expect(m.tipper).toBe(2);
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(2);
  expect(zeilenVon(m, 'satz')[0]).toMatchObject({
    kopiert_von: satzId(70),
    anzuchtort_platz_id: platzId('A1'),
  });
  expect(zeilenVon(m, 'pflanzvorgang')[0]?.['einstieg']).toBe('duplizieren');
});

test('BZ-AK4 TZ8 «Gesät» zurückdatiert in Schritt 2 lässt Ziel und Töpfe im offenen Teil stehen', async ({
  page,
}) => {
  const m = await lolloInSchritt2(page);
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await expect(zielgefaess(page, '1.1')).toHaveAttribute('aria-pressed', 'true');
  await tipp(m, knopf(page, 'Alle freien wählen'));
  await expect(gewaehlteLoecher(page)).toHaveCount(4);
  const gesaet = gruppe(page, 'Gesät');
  await tipp(m, gesaet.getByRole('button', { name: 'Gesät weniger', exact: true }));
  await tipp(m, gesaet.getByRole('button', { name: 'Gesät weniger', exact: true }));
  await expect(wert(gesaet)).toHaveText('16.1.');
  // Vorwahl ist ein Zustand (Plan 228 R1): Ziel und Löcher bleiben
  await expect(zielReservieren(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(zielgefaess(page, '1.1')).toHaveAttribute('aria-pressed', 'true');
  await expect(zielGruppe(page).locator('button[aria-pressed="true"]')).toHaveCount(1);
  await expect(gewaehlteLoecher(page)).toHaveCount(4);
  // Einklappen behält die Wahl (A11)
  await tipp(m, zielReservieren(page));
  await expect(zielReservieren(page)).toHaveAccessibleName(/^Ziel jetzt reservieren · 1\.1, 4 Zieltöpfe/);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => zeilenVon(m, 'reservierung').length, { timeout: 15_000 }).toBe(4);
  expect(zeilenVon(m, 'satz')[0]?.['saatdatum']).toBe('2027-01-16');
});
