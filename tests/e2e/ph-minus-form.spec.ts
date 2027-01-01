// pH-Minus als Pulver (mg) und flüssig (ml) an drei Stellen (Issue #370, Plan 370 Testliste «E2E
// tests/e2e/ph-minus-form.spec.ts», Abschnitte «Layout» und «Entscheide des Leads»; PM-AK4, PM-AK5; Konzept R4.6, R4.9,
// R4.13, R4.14, 8.1 Regel 2, 11.4, 17; Entscheide 0051 und 0052). REST nachgebildet (tests/e2e/rest.ts), die lokale
// Datenbank wird nicht berührt. Feste Uhr mit page.clock (Zürich), 360 × 640 und Europe/Zurich aus der Konfiguration.
// Keine Personendaten, keine Claude API.
//
// Fixtures:
// - Messmaske und Abhakliste: Regal R aus tests/fixtures/ansatz.ts (2.3 DWC 9 l, pH-Ziel 6.25, v_ph_wirkung ohne
//   Wert → Startwerte flüssig 0.1 ml, Pulver 10 mg je l je 0.1 pH; kein v_saeurebedarf). Abweichung vom Plan: die
//   pH-Korrektur läuft an R-2.3 (9 l) statt an R-2.1, damit die Zahlen von PM-AK1 gelten.
//   pH 6.90: flüssig «zuerst 2.9 ml, erwartet 6.58, …», Pulver «zuerst 290 mg, erwartet 6.58, nach 15 min nachmessen»
//   (zwei Nachkommastellen nach Entscheid 0052, nicht «6.6» wie im Plan).
// - Blatt «Nachfüllen» und Verlauf: Regal R aus tests/fixtures/rundgang.ts (2.1 DWC 30 l) mit Messung heute 08:00 wie
//   tests/e2e/nachfuellen-gefaess.spec.ts, dazu v_saeurebedarf der Anlage R mit ml_je_l 0.2 und ohne Spalte mg_je_l
//   (altes Bündel): bei 2.0 l «Vorschlag 0.4 ml», Pulver «Noch keine Erfahrung mit Pulver».
//
// Erwartete Oberfläche (Plan 370 «Layout» und «Entscheide des Leads», vom Testentwickler festgelegt, wo offen):
// - Formwahl als zwei Tasten mit den zugänglichen Namen «Flüssig (ml)» und «Pulver (mg)» (Baustein Choice, Zustand über
//   aria-pressed); eine Wahl für alle drei Stellen, gemerkt auf dem Gerät; ohne Wahl «Flüssig (ml)».
// - Messmaske: Formwahl und «pH-Minus gegeben» in der Ergebniszone ohne senkrechtes Scrollen, Tasten 68 dp.
// - Abhakliste Zeile 12 (aktiv): Formwahl und «Menge ändern»; Ziffernblock «Ist-Menge Zeile 12 in ml» bzw. «… in mg»
//   mit «Übernehmen»; Hinweis «Noch keine Erfahrung mit Pulver» ohne Säurebedarf; nach der Menge «Ist 540 mg».
// - Blatt «Nachfüllen»: Zeile pH-Minus mit Formwahl, «Vorschlag 0.4 ml» oder «Noch keine Erfahrung mit Pulver», Knopf
//   «Menge eintragen» (Ziffernblock im Blatt mit «Übernehmen», Start = Vorschlag oder leer), eingetragene Menge
//   «120 mg»; Liter ändern löscht die Menge (A7). «Nachgefüllt» nie wegen pH-Minus gesperrt, bleibt im Bild; der
//   Körper darf senkrecht scrollen, nichts waagrecht.
// - Verlauf der Gefässseite: «pH-Minus Pulver 290 mg» bzw. «pH-Minus 0.4 ml» am Ansatz.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ansatzTeile, laufenderWechsel, LAUFEND, um } from '../fixtures/ansatz.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangMessungDazu, rundgangTeile } from '../fixtures/rundgang.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
}

const FLUESSIG = 'Flüssig (ml)';
const PULVER = 'Pulver (mg)';
const P21 = platzId('2.1');

/** REST nachbilden (frühere Nachbildungen entfernt), Uhr setzen, Seite öffnen und neu laden */
async function oeffnen(
  page: Page,
  start: Teile,
  pfad: string,
  uhr: Date,
  status: 'laufend' | 'abgeschlossen',
): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        const zeile = tabelle === 'naehrloesungsansatz' ? { status, ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, uhr);
      }
      sichtenNachrechnen(m.daten);
    },
    (tabelle, clientId) => {
      stornoAufnehmen(m.daten, tabelle, clientId, uhr);
      sichtenNachrechnen(m.daten);
    },
    () => undefined,
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
  await page.reload();
  return m;
}

const taste = (ort: Page | Locator, name: string) => ort.getByRole('button', { name, exact: true });
const form = (ort: Page | Locator, name: string) => ort.getByRole('button', { name });
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);

/** sichtbar und nicht gesperrt (Sperre nach dem Erscheinen bzw. nach einer Aktion, U13) */
async function aktiv(ort: Locator): Promise<void> {
  await expect(ort).toBeVisible();
  await expect(ort).not.toHaveAttribute('aria-disabled', 'true');
  await expect(ort).toBeEnabled();
}

async function gewaehlt(ort: Page | Locator, name: string): Promise<void> {
  const andere = name === PULVER ? FLUESSIG : PULVER;
  await expect(form(ort, name)).toHaveAttribute('aria-pressed', 'true');
  await expect(form(ort, andere)).toHaveAttribute('aria-pressed', 'false');
}

/** Höhe in CSS-Pixeln = dp bei 360 × 640 */
async function regalTaste(ort: Locator, was: string): Promise<void> {
  const box = await ort.boundingBox();
  expect(box?.height ?? 0, `${was} 68 dp`).toBeGreaterThanOrEqual(67.5);
  expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= 360, `${was} in der Breite`).toBe(true);
}

/** Ziffern über den Ziffernblock (Prellfilter 80 ms), dann «Übernehmen» */
async function mengeTippen(page: Page, folge: string): Promise<void> {
  const block = page.getByRole('group', { name: 'Ziffernblock' });
  await expect(block).toBeVisible();
  await taste(block, 'leeren').click();
  for (const zeichen of folge) {
    await page.waitForTimeout(120);
    await taste(block, zeichen === '.' ? 'Punkt' : `Ziffer ${zeichen}`).click();
  }
  await page.waitForTimeout(120);
  await taste(page, 'Übernehmen').click();
}

async function ohneWaagrecht(page: Page): Promise<void> {
  const { breite, fenster } = await page.evaluate(() => ({
    breite: document.documentElement.scrollWidth,
    fenster: window.innerWidth,
  }));
  expect(fenster).toBe(360);
  expect(breite, 'kein waagrechtes Scrollen').toBeLessThanOrEqual(fenster);
}

// ---------------------------------------------------------------------------------------------------------------
// PM-AK4 pH-Korrektur in der Messmaske (R4.14)
// ---------------------------------------------------------------------------------------------------------------

const kachel = (page: Page, bezeichnung: 'pH' | 'EC' | '°C') =>
  page.getByRole('button', { name: new RegExp(`^${bezeichnung}`) });
const zone = (page: Page) => page.locator('.hv-ergebniszone');

async function dreiWerte(page: Page): Promise<void> {
  // pH 6.90 (drei Ziffern seit Entscheid 0052), EC 1.20, 20.0 °C
  await expect(kachel(page, 'EC')).toBeVisible({ timeout: 15_000 });
  for (const folge of ['690', '120', '200'])
    for (const zeichen of folge) {
      await taste(page, `Ziffer ${zeichen}`).click();
      await page.waitForTimeout(120);
    }
  await expect(zone(page)).toBeVisible();
}

test('PM-AK4 pH-Korrektur: Form wählen, Einheit und Menge wechseln mit, Wahl bleibt nach dem Neuladen, «pH-Minus gegeben» schreibt Pulver in mg', async ({
  page,
}) => {
  const m = await oeffnen(page, ansatzTeile(), '/#/messen/R-2.3', um('18:00'), 'laufend');
  await dreiWerte(page);

  // ohne Wahl flüssig
  await expect(zone(page)).toContainText('zuerst 2.9 ml, erwartet 6.58, nach 15 min nachmessen');
  await gewaehlt(page, FLUESSIG);

  // Pulver: Einheit und Menge wechseln mit
  await aktiv(form(page, PULVER));
  await form(page, PULVER).click();
  await gewaehlt(page, PULVER);
  await expect(zone(page)).toContainText('zuerst 290 mg, erwartet 6.58, nach 15 min nachmessen');
  await expect(zone(page)).not.toContainText('2.9 ml');

  // Ergebniszone ohne senkrechtes Scrollen (Regal-Maske), Tasten 68 dp, nichts waagrecht
  const hoehe = await page.evaluate(() => ({
    seite: document.documentElement.scrollHeight,
    fenster: window.innerHeight,
  }));
  expect(hoehe.seite, 'Messmaske ohne senkrechtes Scrollen').toBeLessThanOrEqual(hoehe.fenster);
  await ohneWaagrecht(page);
  for (const [ort, was] of [
    [form(page, FLUESSIG), FLUESSIG],
    [form(page, PULVER), PULVER],
    [taste(page, 'pH-Minus gegeben'), 'pH-Minus gegeben'],
  ] as const) {
    await expect(ort).toBeInViewport();
    await regalTaste(ort, was);
    expect(
      await ort.evaluate((e) => e.scrollWidth - e.clientWidth),
      `${was} ganz im Knopf`,
    ).toBeLessThanOrEqual(0);
  }

  // zurück auf flüssig und wieder Pulver: der Text folgt
  await form(page, FLUESSIG).click();
  await expect(zone(page)).toContainText('zuerst 2.9 ml, erwartet 6.58');
  await aktiv(form(page, PULVER));
  await form(page, PULVER).click();
  await expect(zone(page)).toContainText('zuerst 290 mg, erwartet 6.58');

  // Neuladen: die Wahl bleibt
  await page.reload();
  await dreiWerte(page);
  await gewaehlt(page, PULVER);
  await expect(zone(page)).toContainText('zuerst 290 mg, erwartet 6.58, nach 15 min nachmessen');

  // «pH-Minus gegeben»: Kopf ph_korrektur, danach die Position Pulver in mg (nie in ml)
  await aktiv(taste(page, 'pH-Minus gegeben'));
  await taste(page, 'pH-Minus gegeben').click();
  await expect.poll(() => zeilenVon(m, 'ansatz_position').length).toBe(1);
  const kopf = zeilenVon(m, 'naehrloesungsansatz')[0] as Zeile;
  expect(kopf).toMatchObject({ typ: 'ph_korrektur' });
  expect(Number(kopf['ph_vorher'])).toBe(6.9);
  const position = zeilenVon(m, 'ansatz_position')[0] as Zeile;
  expect(position).toMatchObject({ ansatz_id: kopf['id'], produkt_id: 'ph_minus_pulver' });
  expect(Number(position['soll_mg'])).toBe(290);
  expect(Number(position['ist_mg'])).toBe(290);
  expect(Number(position['soll_ml'])).toBe(0);
  expect(position['ist_ml'] ?? null).toBeNull();
  const reihe = m.geschrieben.map(([t]) => t);
  expect(reihe.indexOf('naehrloesungsansatz')).toBeLessThan(reihe.indexOf('ansatz_position'));
});

// ---------------------------------------------------------------------------------------------------------------
// PM-AK4 Zeile 12 des Lösungswechsels (R4.6)
// ---------------------------------------------------------------------------------------------------------------

const liste = (page: Page) => page.locator('ol.hv-checklist');
const zeile = (page: Page, nr: number) =>
  liste(page)
    .locator('li.hv-check-row')
    .filter({ has: page.locator('.hv-check-nr', { hasText: new RegExp(`^${String(nr)}$`) }) });

async function zeile12Aktiv(page: Page): Promise<Locator> {
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  const z = zeile(page, 12);
  await expect(z).toHaveAttribute('data-zustand', 'aktiv', { timeout: 15_000 });
  return z;
}

test('PM-AK4 Zeile 12: Form wählen, Ziffernblock in ml oder mg, Wahl bleibt nach dem Neuladen, Haken schreibt ph_minus_mg', async ({
  page,
}) => {
  // Schritte bis 11 erledigt (seit Entscheid 0064 ohne Umrühren und Timer 10, 11: Bloom ist die letzte), Zeile 12 aktiv
  const m = await oeffnen(
    page,
    laufenderWechsel(ansatzTeile(), 11),
    '/#/ansatz/R-2.3',
    um('19:03'),
    'laufend',
  );
  let z = await zeile12Aktiv(page);
  await gewaehlt(z, FLUESSIG);

  // flüssig: Ziffernblock in ml
  await aktiv(taste(z, 'Menge ändern'));
  await taste(z, 'Menge ändern').click();
  await expect(page.getByText('Ist-Menge Zeile 12 in ml', { exact: true })).toBeVisible();
  await taste(page, 'Abbrechen').click();

  // Pulver wählen: ohne Säurebedarf der Hinweis «Noch keine Erfahrung mit Pulver»
  z = await zeile12Aktiv(page);
  await aktiv(form(z, PULVER));
  await form(z, PULVER).click();
  await gewaehlt(z, PULVER);
  await expect(z).toContainText('Noch keine Erfahrung mit Pulver');

  // Neuladen: die Wahl bleibt
  await page.reload();
  z = await zeile12Aktiv(page);
  await gewaehlt(z, PULVER);

  // Ziffernblock in mg, 540 eintragen
  await aktiv(taste(z, 'Menge ändern'));
  await taste(z, 'Menge ändern').click();
  await expect(page.getByText('Ist-Menge Zeile 12 in mg', { exact: true })).toBeVisible();
  await mengeTippen(page, '540');
  z = await zeile12Aktiv(page);
  await expect(z).toContainText('Ist 540 mg');

  // Haken: Schritt mit ph_minus_mg, Position Pulver in mg
  const vorher = m.geschrieben.length;
  await aktiv(taste(page, 'Zeile 12 abhaken'));
  await taste(page, 'Zeile 12 abhaken').click();
  await expect(zeile(page, 12)).toHaveAttribute('data-zustand', 'erledigt');
  await expect.poll(() => m.geschrieben.slice(vorher).filter(([t]) => t === 'ansatz_schritt').length).toBe(1);
  const neu = m.geschrieben.slice(vorher);
  const schritt = neu.find(([t]) => t === 'ansatz_schritt')?.[1] as Zeile;
  expect(schritt).toMatchObject({ ansatz_id: LAUFEND, nr: 12, schritt: 'ph_einstellen' });
  expect(Number(schritt['ph_minus_mg'])).toBe(540);
  expect(schritt['ph_minus_ml'] ?? null).toBeNull();
  const positionen = neu.filter(([t]) => t === 'ansatz_position').map(([, p]) => p);
  expect(positionen).toHaveLength(1);
  expect(positionen[0]).toMatchObject({ ansatz_id: LAUFEND, produkt_id: 'ph_minus_pulver' });
  expect(Number(positionen[0]?.['ist_mg'])).toBe(540);
  expect(Number(positionen[0]?.['soll_ml'])).toBe(0);
  expect(positionen[0]?.['ist_ml'] ?? null).toBeNull();
  await expect(zeile(page, 12)).toContainText('Ist 540 mg');
});

// ---------------------------------------------------------------------------------------------------------------
// PM-AK4 Blatt «Nachfüllen» (R4.9, R4.13) und PM-AK5 Verlauf
// ---------------------------------------------------------------------------------------------------------------

/** 2.1 mit Messung heute 08:00 (EC 1.10); Säurebedarf der Anlage R nur flüssig, ohne Spalte mg_je_l (altes Bündel) */
function nachfuellDaten(korrektur?: 'pulver'): Teile {
  const t = rundgangTeile();
  rundgangMessungDazu(t, { kennung: '2.1', ec: 1.1, giltAb: '2027-01-12T07:00:00.000Z', nr: 91 });
  const anlage = (t['anlage'] ?? [])[0] as Zeile;
  t['v_saeurebedarf'] = [{ anlage_id: anlage['id'], ml_je_l: 0.2 }];
  if (korrektur) {
    // pH-Korrektur am 11.1. 11:00 Zürich mit 290 mg Pulver, abgeschlossen
    const id = uid('7c', 1);
    (t['naehrloesungsansatz'] ??= []).push({
      id,
      client_id: id,
      platz_id: P21,
      typ: 'ph_korrektur',
      status: 'abgeschlossen',
      begonnen_am: '2027-01-11T10:00:00.000Z',
      gilt_ab: '2027-01-11T10:00:00.000Z',
      timer_ende: '2027-01-11T10:15:00.000Z',
      abgeschlossen_am: '2027-01-11T10:16:00.000Z',
      volumen_l: 30,
      ph_vorher: 6.9,
      ph_nachher: null,
      ist_ersteinstellung: false,
      schnappschuss: {},
      kontrollmessung_id: null,
      endmessung_id: null,
      storniert_am: null,
    });
    const pos = uid('7c', 2);
    (t['ansatz_position'] ??= []).push({
      id: pos,
      client_id: pos,
      ansatz_id: id,
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_ml: null,
      soll_mg: 290,
      ist_mg: 290,
      bezugsvolumen_l: 30,
      storniert_am: null,
    });
  }
  return sichtenNachrechnen(t);
}

const blatt = (page: Page) => page.getByRole('dialog', { name: /^Nachfüllen · (R-)?2\.1/ });
const nachgefuellt = (b: Locator) => b.getByRole('button', { name: /^Nachgefüllt/ });
const mehr = (b: Locator) => b.getByRole('group', { name: /Liter/ }).getByRole('button', { name: /mehr$/ });
const weniger = (b: Locator) =>
  b.getByRole('group', { name: /Liter/ }).getByRole('button', { name: /weniger$/ });
const verlauf = (page: Page) => page.locator('section[aria-labelledby="verlauf-titel"]');
const koepfe = (m: Mitschnitt) =>
  zeilenVon(m, 'naehrloesungsansatz').filter((z) => z['typ'] === 'nachfuellen');

async function gefaessSeite(page: Page, start: Teile): Promise<Mitschnitt> {
  const m = await oeffnen(page, start, '/#/gefaess/R-2.1', JETZT, 'abgeschlossen');
  await expect(page.getByRole('heading', { name: /2\.1/, level: 1 })).toBeVisible({ timeout: 15_000 });
  return m;
}

async function blattOeffnen(page: Page): Promise<Locator> {
  const knopf = page
    .locator('main')
    .getByRole('button', { name: 'Nachfüllen', exact: true })
    .or(page.locator('main').getByRole('link', { name: 'Nachfüllen', exact: true }));
  await aktiv(knopf);
  await knopf.click();
  const b = blatt(page);
  await expect(b).toBeVisible({ timeout: 5_000 });
  return b;
}

test('PM-AK4 Blatt Nachfüllen: Vorschlag flüssig, Pulver ohne Erfahrung, Menge in mg eintragen, vier Positionen; ohne Menge drei; Wahl bleibt nach dem Neuladen', async ({
  page,
}) => {
  const m = await gefaessSeite(page, nachfuellDaten());
  const b = await blattOeffnen(page);

  // ohne Wahl flüssig, Vorschlag s × Liter = 0.2 × 2.0 = 0.4 ml
  await expect(b).toContainText('pH-Minus');
  await gewaehlt(b, FLUESSIG);
  await expect(b).toContainText('Vorschlag 0.4 ml');

  // Pulver: ohne Wert dieser Form kein Vorschlag
  await aktiv(form(b, PULVER));
  await form(b, PULVER).click();
  await gewaehlt(b, PULVER);
  await expect(b).toContainText('Noch keine Erfahrung mit Pulver');
  await expect(b).not.toContainText('Vorschlag 0.4 ml');
  await expect(b).not.toContainText(/Vorschlag \d+ mg/);

  // Tasten 68 dp in der Breite, «Nachgefüllt» im Bild, nichts waagrecht
  for (const [ort, was] of [
    [form(b, FLUESSIG), FLUESSIG],
    [form(b, PULVER), PULVER],
    [taste(b, 'Menge eintragen'), 'Menge eintragen'],
    [nachgefuellt(b), 'Nachgefüllt'],
  ] as const)
    await regalTaste(ort, was);
  await expect(nachgefuellt(b)).toBeInViewport();
  await ohneWaagrecht(page);
  expect(
    await b.evaluate((e) => e.scrollWidth - e.clientWidth),
    'Blatt ohne waagrechtes Scrollen',
  ).toBeLessThanOrEqual(0);

  // Menge 120 mg eintragen
  await aktiv(taste(b, 'Menge eintragen'));
  await taste(b, 'Menge eintragen').click();
  await mengeTippen(page, '120');
  await expect(b).toContainText('120 mg');
  await expect(b.getByText('120 mg', { exact: true })).toBeInViewport();
  await expect(nachgefuellt(b)).toBeInViewport();

  // Liter ändern löscht die Menge (A7); zurück und neu eintragen
  await aktiv(mehr(b));
  await mehr(b).click();
  await expect(b).not.toContainText('120 mg');
  await aktiv(weniger(b));
  await weniger(b).click();
  await aktiv(taste(b, 'Menge eintragen'));
  await taste(b, 'Menge eintragen').click();
  await mengeTippen(page, '120');
  await expect(b).toContainText('120 mg');

  // «Nachgefüllt»: Kopf und vier Positionen, die vierte Pulver in mg
  await aktiv(nachgefuellt(b));
  await nachgefuellt(b).click();
  await expect.poll(() => koepfe(m).length).toBe(1);
  const kopf = koepfe(m)[0] as Zeile;
  expect(kopf).toMatchObject({ platz_id: P21, typ: 'nachfuellen', nachgefuellt_l: 2 });
  await expect.poll(() => zeilenVon(m, 'ansatz_position').length).toBe(4);
  const positionen = zeilenVon(m, 'ansatz_position');
  expect(positionen.map((p) => p['produkt_id']).sort()).toEqual([
    'bloom',
    'grow',
    'micro_hard_water',
    'ph_minus_pulver',
  ]);
  const saeure = positionen.find((p) => p['produkt_id'] === 'ph_minus_pulver') as Zeile;
  expect(saeure['ansatz_id']).toBe(kopf['id'] ?? kopf['client_id']);
  expect(Number(saeure['ist_mg'])).toBe(120);
  expect(Number(saeure['soll_mg'])).toBe(0);
  expect(Number(saeure['soll_ml'])).toBe(0);
  expect(saeure['ist_ml'] ?? null).toBeNull();
  expect(Number(saeure['bezugsvolumen_l'])).toBe(2);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Neuladen mit frischen Daten: Pulver bleibt gewählt; ohne Menge drei Positionen, «Nachgefüllt» nicht gesperrt
  const m2 = await gefaessSeite(page, nachfuellDaten());
  const b2 = await blattOeffnen(page);
  await gewaehlt(b2, PULVER);
  await expect(b2).toContainText('Noch keine Erfahrung mit Pulver');
  await aktiv(nachgefuellt(b2));
  await nachgefuellt(b2).click();
  await expect.poll(() => koepfe(m2).length).toBe(1);
  await expect.poll(() => zeilenVon(m2, 'ansatz_position').length).toBe(3);
  await page.waitForTimeout(500);
  expect(
    zeilenVon(m2, 'ansatz_position')
      .map((p) => p['produkt_id'])
      .sort(),
  ).toEqual(['bloom', 'grow', 'micro_hard_water']);
});

test('PM-AK5 Verlauf: Gefässseite zeigt Pulver in mg nach der pH-Korrektur und flüssig in ml nach dem Nachfüllen', async ({
  page,
}) => {
  const m = await gefaessSeite(page, nachfuellDaten('pulver'));
  await expect(verlauf(page)).toContainText('pH-Korrektur', { timeout: 15_000 });
  await expect(verlauf(page)).toContainText('pH-Minus Pulver 290 mg');
  await expect(verlauf(page)).not.toContainText('290 ml');

  // Nachfüllen flüssig mit dem Vorschlag 0.4 ml als Menge
  const b = await blattOeffnen(page);
  await gewaehlt(b, FLUESSIG);
  await expect(b).toContainText('Vorschlag 0.4 ml');
  await aktiv(taste(b, 'Menge eintragen'));
  await taste(b, 'Menge eintragen').click();
  await aktiv(taste(b, 'Übernehmen'));
  await taste(b, 'Übernehmen').click();
  await expect(b).toContainText('0.4 ml');
  await aktiv(nachgefuellt(b));
  await nachgefuellt(b).click();
  await expect.poll(() => zeilenVon(m, 'ansatz_position').length).toBe(4);
  const saeure = zeilenVon(m, 'ansatz_position').find((p) => p['produkt_id'] === 'ph_minus') as Zeile;
  expect(Number(saeure['ist_ml'])).toBe(0.4);
  expect(Number(saeure['soll_ml'])).toBe(0.4);
  expect('soll_mg' in saeure).toBe(false);
  expect('ist_mg' in saeure).toBe(false);

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(verlauf(page)).toContainText('nachgefüllt', { timeout: 15_000 });
  await expect(verlauf(page)).toContainText('pH-Minus 0.4 ml');
  await expect(verlauf(page)).not.toContainText('0.4 mg');
});
