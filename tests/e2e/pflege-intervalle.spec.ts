// Pflege-Intervalle je Anlage und Betriebsart (Issue #326, Plan 326 Testliste «E2E» und Abschnitt «Oberfläche»;
// PI-AK5, PI-AK6; Konzept 5.3 E45, R5.2, R5.2b; 05_masken 4; Stepper.md, Choice.md, Card.md, Notice.md). REST
// nachgebildet (tests/e2e/rest.ts, Plan 326 A3) mit einem Stand, der Geschriebenes übernimmt: POST fügt an, PATCH
// setzt storniert_am; v_gefaess_status und v_fuellzustand rechnet tests/fixtures/sichten.ts nach. Datenstand
// regalTeile() (tests/fixtures/regal.ts: 1.1 bis 2.3 DWC, 3.1 bis 3.3 Kratky belüftet, 4.1 bis 4.5 Konstantpegel mit
// fester Dosis). Feste Uhr Do 10.12.2026 10:00 Zürich, Europe/Zurich und 360 × 640 aus der Konfiguration. Keine
// Personendaten.
//
// Erwartete Oberfläche (Plan 326 «Oberfläche»; vom Testentwickler festgelegt, wo der Plan offen ist):
// - Maske Anlage `#/anlage?a=R`: ein Element `section` mit Überschrift h2 «Pflege-Intervalle» und dem Satz «Gilt für
//   neue Gefässe. Ohne Einstellung gelten die Startwerte.»; darin je Betriebsart eine Card (`.hv-card`, Titel h3
//   «DWC · 5 Gefässe», «Konstantpegel · 5 Gefässe», «Kratky belüftet · 3 Gefässe»; Zusatz «Startwerte» ohne Zeile).
// - Je Card Stepper (Baustein Stepper: role="group" mit aria-label = Beschriftung, Knöpfe «<Beschriftung> weniger»
//   und «<Beschriftung> mehr», Wert `.hv-stepper-wert` als «n Tage»): «Messen alle», «Nachfüllen alle»,
//   «Lösung wechseln alle»; bei Kratky belüftet nur «Messen alle». Hinweis «bisher n», solange geändert.
// - Choice (Mehrfachwahl, Knopf mit aria-pressed) «Auf bestehende Gefässe anwenden»; gewählt eine Liste (`ul`/`li`)
//   je Gefäss «1.1 · 2 / 2 / 14 → 4 / 4 / 25», «2.3 · 3 / 3 / 21 · eigener Wert · bleibt», und die zweite Wahl
//   «Eigene Werte überschreiben» (nur, wenn mindestens ein Gefäss einen eigenen Wert hat).
// - Knopf «Speichern» bzw. «Speichern und auf n Gefässe anwenden» (mindestens 48 px hoch); Rückmeldung «Gespeichert,
//   n Gefässe angepasst». Im Abschnitt kein Eingabefeld (keine Systemtastatur).
// - Gefäss ändern `#/gefaess/R-1.1/aendern`: Felder «Messen alle», «Nachfüllen alle», «Wechseln alle» (bestehend).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ANLAGE_R, gefaessId, platzId, regalTeile, type Teile } from '../fixtures/regal.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

/** Do 10.12.2026 10:00 Zürich */
const JETZT = new Date('2026-12-10T09:00:00.000Z');
const DWC = ['1.1', '1.2', '2.1', '2.2', '2.3'];
const ANDERE = ['3.1', '3.2', '3.3', '4.1', '4.2', '4.3', '4.4', '4.5'];

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
  stornos: [string, string][];
  /** Reihenfolge der Schreibzugriffe, z. B. «neu:anlage_intervall», «storno:gefaess» */
  folge: string[];
}

/** REST nachbilden, Uhr setzen, Seite öffnen; geschriebene Zeilen und Stornos landen im Datenstand */
async function oeffnen(page: Page, start: Teile, pfad: string): Promise<Mitschnitt> {
  const m: Mitschnitt = {
    daten: sichtenNachrechnen(structuredClone(start)),
    geschrieben: [],
    stornos: [],
    folge: [],
  };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        m.folge.push(`neu:${tabelle}`);
        const neu: Zeile = { ...z };
        if (tabelle === 'anlage_intervall') neu['erfasst_am'] ??= JETZT.toISOString();
        zeileAufnehmen(m.daten, tabelle, neu, JETZT);
      }
      sichtenNachrechnen(m.daten);
    },
    (tabelle, clientId) => {
      m.stornos.push([tabelle, clientId]);
      m.folge.push(`storno:${tabelle}`);
      stornoAufnehmen(m.daten, tabelle, clientId, JETZT);
      sichtenNachrechnen(m.daten);
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  await page.reload();
  return m;
}

const abschnitt = (page: Page) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Pflege-Intervalle', exact: true }) })
    .last();
const karte = (ort: Locator, titel: RegExp) =>
  ort.locator('.hv-card').filter({ has: ort.page().getByRole('heading', { level: 3, name: titel }) });
const stepper = (ort: Locator, name: string) => ort.getByRole('group', { name, exact: true });
const STEPPER = /^(Messen alle|Nachfüllen alle|Lösung wechseln alle)$/;
const taste = (ort: Locator, name: string | RegExp) =>
  ort.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);

async function mehr(ort: Locator, name: string, mal: number): Promise<void> {
  for (let i = 0; i < mal; i += 1) await taste(ort, `${name} mehr`).click();
}

async function mindestHoehe(ort: Locator, px: number, was: string): Promise<void> {
  expect((await ort.boundingBox())?.height ?? 0, was).toBeGreaterThanOrEqual(px);
}

/** DWC von 2 / 2 / 14 auf 4 / 4 / 25 und «Auf bestehende Gefässe anwenden» wählen */
async function dwcAuf42525(dwc: Locator): Promise<void> {
  await mehr(dwc, 'Messen alle', 2);
  await mehr(dwc, 'Nachfüllen alle', 2);
  await mehr(dwc, 'Lösung wechseln alle', 11);
  await expect(stepper(dwc, 'Messen alle').locator('.hv-stepper-wert')).toHaveText('4 Tage');
  await expect(stepper(dwc, 'Nachfüllen alle').locator('.hv-stepper-wert')).toHaveText('4 Tage');
  await expect(stepper(dwc, 'Lösung wechseln alle').locator('.hv-stepper-wert')).toHaveText('25 Tage');
  await expect(stepper(dwc, 'Lösung wechseln alle')).toContainText('bisher 14');
  const anwenden = taste(dwc, /^Auf bestehende Gefässe anwenden/);
  await expect(anwenden).toHaveAttribute('aria-pressed', 'false');
  await anwenden.click();
  await expect(anwenden).toHaveAttribute('aria-pressed', 'true');
}

const vorschauZeile = (dwc: Locator, kennung: string) =>
  dwc.getByRole('listitem').filter({ hasText: new RegExp(`^\\s*${kennung.replace('.', '\\.')}\\b`) });

/** Werte in «Gefäss ändern» */
async function aendernZeigt(page: Page, kennung: string, werte: [string, string, string]): Promise<void> {
  await page.goto(`/#/gefaess/R-${kennung}/aendern`);
  await expect(page.getByLabel(/^Messen alle/)).toHaveValue(werte[0], { timeout: 15_000 });
  await expect(page.getByLabel(/^Nachfüllen alle/)).toHaveValue(werte[1]);
  await expect(page.getByLabel(/^Wechseln alle/)).toHaveValue(werte[2]);
}

test('PI-AK5 Pflege-Intervalle bei 360 × 640: je Betriebsart Stepper, DWC auf 4 / 4 / 25, Speichern mit anwenden, Gefäss ändern von 1.1 zeigt 4 / 4 / 25', async ({
  page,
}) => {
  const m = await oeffnen(page, regalTeile(JETZT), '/#/anlage?a=R');
  await expect(page.getByRole('heading', { level: 2, name: 'Pflege-Intervalle', exact: true })).toBeVisible({
    timeout: 15_000,
  });
  const teil = abschnitt(page);
  await expect(
    teil.getByText('Gilt für neue Gefässe. Ohne Einstellung gelten die Startwerte.'),
  ).toBeVisible();

  // je Betriebsart der Anlage eine Card; Kratky (ohne Belüftung) kommt in R nicht vor
  const dwc = karte(teil, /^DWC\b/);
  const konstant = karte(teil, /^Konstantpegel\b/);
  const kratky = karte(teil, /^Kratky belüftet\b/);
  await expect(dwc).toHaveCount(1);
  await expect(konstant).toHaveCount(1);
  await expect(kratky).toHaveCount(1);
  await expect(karte(teil, /^Kratky(?! belüftet)/)).toHaveCount(0);
  await expect(dwc.getByRole('heading', { level: 3 })).toHaveText('DWC · 5 Gefässe');
  await expect(dwc).toContainText('Startwerte');

  // DWC und Konstantpegel je drei Stepper, Kratky belüftet nur «Messen alle»
  await expect(dwc.getByRole('group', { name: STEPPER })).toHaveCount(3);
  await expect(konstant.getByRole('group', { name: STEPPER })).toHaveCount(3);
  await expect(kratky.getByRole('group', { name: STEPPER })).toHaveCount(1);
  await expect(stepper(kratky, 'Messen alle')).toHaveCount(1);
  await expect(stepper(kratky, 'Messen alle').locator('.hv-stepper-wert')).toHaveText('7 Tage');
  await expect(stepper(dwc, 'Messen alle').locator('.hv-stepper-wert')).toHaveText('2 Tage');
  await expect(stepper(dwc, 'Nachfüllen alle').locator('.hv-stepper-wert')).toHaveText('2 Tage');
  await expect(stepper(dwc, 'Lösung wechseln alle').locator('.hv-stepper-wert')).toHaveText('14 Tage');
  await mindestHoehe(taste(dwc, 'Messen alle mehr'), 48, 'Stepper-Knopf');

  await dwcAuf42525(dwc);

  // Vorschau: alle fünf DWC-Gefässe auf dem Startwert, keine Wahl «Eigene Werte überschreiben»
  await expect(dwc.getByRole('listitem')).toHaveCount(5);
  for (const k of DWC) {
    await expect(vorschauZeile(dwc, k)).toContainText('2 / 2 / 14');
    await expect(vorschauZeile(dwc, k)).toContainText('4 / 4 / 25');
    await expect(vorschauZeile(dwc, k)).not.toContainText('eigener Wert');
  }
  await expect(taste(dwc, /^Eigene Werte überschreiben/)).toHaveCount(0);

  // keine Systemtastatur: kein Eingabefeld im Abschnitt, keines hat Fokus
  await expect(teil.locator('input, textarea, [contenteditable="true"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.tagName ?? '')).not.toMatch(/^(INPUT|TEXTAREA)$/);

  const speichern = taste(dwc, /^Speichern/);
  await expect(speichern).toHaveText('Speichern und auf 5 Gefässe anwenden');
  await mindestHoehe(speichern, 48, 'Speichern');
  expect(m.geschrieben).toHaveLength(0);
  await speichern.click();

  // geschrieben: zuerst die Zeile anlage_intervall, dann je DWC-Gefäss Storno plus neue Zeile gefaess
  await expect.poll(() => zeilenVon(m, 'gefaess').length).toBe(5);
  await expect(page.getByText('Gespeichert, 5 Gefässe angepasst')).toBeVisible();
  const standard = zeilenVon(m, 'anlage_intervall');
  expect(standard).toHaveLength(1);
  expect(standard[0]).toMatchObject({
    anlage_id: ANLAGE_R,
    betriebsart: 'dwc',
    intervall_messen_d: 4,
    intervall_nachfuellen_d: 4,
    intervall_wechseln_d: 25,
  });
  expect(m.folge[0]).toBe('neu:anlage_intervall');
  expect(m.stornos.filter(([t]) => t === 'anlage_intervall')).toEqual([]);
  expect(
    m.stornos
      .filter(([t]) => t === 'gefaess')
      .map(([, id]) => id)
      .sort(),
  ).toEqual(DWC.map(gefaessId).sort());
  const neu = zeilenVon(m, 'gefaess');
  expect(neu.map((z) => z['platz_id']).sort()).toEqual(DWC.map((k) => platzId(k)).sort());
  for (const z of neu)
    expect(z).toMatchObject({ intervall_messen_d: 4, intervall_nachfuellen_d: 4, intervall_wechseln_d: 25 });
  for (const k of ANDERE)
    expect(
      m.stornos.some(([, id]) => id === gefaessId(k)),
      `Gefäss ${k}`,
    ).toBe(false);
  expect(zeilenVon(m, 'ereignis')).toEqual([]);

  await aendernZeigt(page, '1.1', ['4', '4', '25']);
});

test('PI-AK6 Gefäss mit eigenem Wert trägt in der Vorschau «eigener Wert» und bleibt ohne Zusatzwahl unverändert', async ({
  page,
}) => {
  const start = regalTeile(JETZT);
  for (const g of start['gefaess'] ?? [])
    if (g['id'] === gefaessId('2.3'))
      Object.assign(g, { intervall_messen_d: 3, intervall_nachfuellen_d: 3, intervall_wechseln_d: 21 });
  const m = await oeffnen(page, start, '/#/anlage?a=R');
  await expect(page.getByRole('heading', { level: 2, name: 'Pflege-Intervalle', exact: true })).toBeVisible({
    timeout: 15_000,
  });
  const dwc = karte(abschnitt(page), /^DWC\b/);
  await dwcAuf42525(dwc);

  // Vorschau: 2.3 mit eigenem Wert, die übrigen auf dem Startwert
  await expect(vorschauZeile(dwc, '2.3')).toContainText('3 / 3 / 21');
  await expect(vorschauZeile(dwc, '2.3')).toContainText('eigener Wert');
  for (const k of ['1.1', '1.2', '2.1', '2.2'])
    await expect(vorschauZeile(dwc, k)).not.toContainText('eigener Wert');
  const ueberschreiben = taste(dwc, /^Eigene Werte überschreiben/);
  await expect(ueberschreiben).toBeVisible();
  await expect(ueberschreiben).toHaveAttribute('aria-pressed', 'false');

  const speichern = taste(dwc, /^Speichern/);
  await expect(speichern).toHaveText('Speichern und auf 4 Gefässe anwenden');
  await speichern.click();

  await expect.poll(() => zeilenVon(m, 'gefaess').length).toBe(4);
  await expect(page.getByText('Gespeichert, 4 Gefässe angepasst')).toBeVisible();
  expect(zeilenVon(m, 'anlage_intervall')).toHaveLength(1);
  expect(zeilenVon(m, 'gefaess').some((z) => z['platz_id'] === platzId('2.3'))).toBe(false);
  expect(m.stornos.some(([t, id]) => t === 'gefaess' && id === gefaessId('2.3'))).toBe(false);

  await aendernZeigt(page, '2.3', ['3', '3', '21']);
});
