// Symbole auf allen Tasten: Masse und Zugänglichkeit je Maske (Issue #408, Plan 408; SY-AK3, SY-AK4; Entscheid 0063).
// REST und Auth nachgebildet (tests/e2e/rest.ts), feste Uhr je Testdatensatz, 360 × 640. Je Maske: kein waagrechtes
// Scrollen, Symbol und Wort innerhalb der Taste, Regaltasten mindestens 68 dp, axe in Hell und Dunkel ohne Befund,
// Tasten auch bei 130 % Systemschrift lesbar (U-03). Welche Taste welches Symbol trägt, prüft
// tests/unit/tasten-symbol.test.ts. Keine Personendaten.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ansatzTeile, JETZT as ANSATZ_JETZT } from '../fixtures/ansatz.ts';
import { KEIM_BOX_NR, KEIM_JETZT, keimBoxTeile } from '../fixtures/keimung.ts';
import { messTeile, JETZT as MESS_JETZT } from '../fixtures/messen.ts';
import { buendelTeile, pflanzungVon, phasenNachrechnen, satzId } from '../fixtures/phasen.ts';
import { uid, type Teile } from '../fixtures/regal.ts';
import { rundgangTeile, JETZT as RUNDGANG_JETZT } from '../fixtures/rundgang.ts';
import { ansichtTeile, JETZT as SAATGUT_JETZT } from '../fixtures/saatgut-ansicht.ts';
import { saatTeile } from '../fixtures/saeen.ts';
import {
  sichtenNachrechnen,
  stornoAufnehmen,
  umsetzSichtenNachrechnen,
  zeileAufnehmen,
} from '../fixtures/sichten.ts';
import { SATZ, UMSETZ_JETZT, umsetzTeile, verschiebTeile } from '../fixtures/umsetzen.ts';
import { schriftImBrowser } from '../honor/regeln.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen } from './sortenwahl-hilfe.ts';

test.use({ viewport: { width: 360, height: 640 } });

const PHASEN_JETZT = new Date('2027-01-23T08:00:00Z');
type Daten = [() => Teile, Date];
const RUNDGANG: Daten = [() => rundgangTeile(), RUNDGANG_JETZT];
const MESSEN: Daten = [() => messTeile(), MESS_JETZT];
const ANSATZ: Daten = [() => ansatzTeile(), ANSATZ_JETZT];
const KEIMUNG: Daten = [() => sichtenNachrechnen(keimBoxTeile(3)), KEIM_JETZT];
const PFLANZE: Daten = [
  () => phasenNachrechnen(buendelTeile(PHASEN_JETZT, { ohneSpaete: true })),
  PHASEN_JETZT,
];
const UMSETZEN: Daten = [
  () => umsetzSichtenNachrechnen(sichtenNachrechnen(umsetzTeile({ bestand23: true }))),
  UMSETZ_JETZT,
];
const VERSCHIEBEN: Daten = [
  () => umsetzSichtenNachrechnen(sichtenNachrechnen(verschiebTeile())),
  UMSETZ_JETZT,
];
const SAEEN: Daten = [
  () => sichtenNachrechnen(saatTeile(SAATGUT_JETZT, { ohneSatzIn23: true })),
  SAATGUT_JETZT,
];
const SAATGUT: Daten = [() => ansichtTeile(), SAATGUT_JETZT];

interface Maske {
  name: string;
  pfad: string;
  daten: Daten;
  /** ohne Scrollen auf 360 × 640 */
  fest?: boolean;
  /** Schritte bis zur gemessenen Ansicht */
  bis?: (page: Page) => Promise<void>;
}

const tippen = (page: Page, name: string | RegExp) =>
  page
    .getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) })
    .first()
    .click();

const MASKEN: Maske[] = [
  { name: 'Heute', pfad: '/#/heute', daten: RUNDGANG },
  { name: 'Gefäss', pfad: '/#/gefaess/R-2.3', daten: MESSEN },
  { name: 'Messen', pfad: '/#/messen/R-2.3', daten: MESSEN, fest: true },
  { name: 'Messen Kratky', pfad: '/#/messen/R-3.1', daten: MESSEN, fest: true },
  { name: 'Ansatz', pfad: '/#/ansatz/R-2.3', daten: ANSATZ },
  { name: 'Nachfüllen Kratky', pfad: '/#/nachfuellen/R-3.1', daten: RUNDGANG },
  { name: 'Kurzprüfung', pfad: '/#/kurzpruefung/R-1.1', daten: RUNDGANG },
  { name: 'Rundgang', pfad: '/#/rundgang/R', daten: RUNDGANG },
  { name: 'Stromausfall', pfad: '/#/stromausfall', daten: RUNDGANG },
  { name: 'Pflanze', pfad: `/#/pflanze/${pflanzungVon(61, 1)}`, daten: PFLANZE },
  { name: 'Umsetzen', pfad: `/#/umsetzen/${SATZ.lollo}`, daten: UMSETZEN },
  {
    name: 'Umsetzen bestätigen',
    pfad: `/#/umsetzen/${SATZ.lollo}`,
    daten: UMSETZEN,
    bis: async (page) => {
      await tippen(page, 'Wie geplant umsetzen');
      await expect(page.getByRole('button', { name: 'Umsetzen bestätigen', exact: true })).toBeVisible();
    },
  },
  { name: 'Station', pfad: '/#/gefaess/R-4.4', daten: UMSETZEN },
  { name: 'Keimung der Box', pfad: '/#/keimung/box/R-A1', daten: KEIMUNG },
  { name: 'Keimung', pfad: `/#/keimung/${uid('27', KEIM_BOX_NR)}`, daten: KEIMUNG },
  {
    // vor der Wahl zeigt die Maske nur Ziele und Löcher; die Tasten stehen nach dem Verschieben
    name: 'Verschieben',
    pfad: '/#/verschieben/R-2.3.1',
    daten: VERSCHIEBEN,
    bis: async (page) => {
      await tippen(page, /^Loch 4/);
      await expect(page.getByRole('link', { name: 'Zum Gefäss', exact: true })).toBeVisible();
    },
  },
  { name: 'Gefäss prüfen', pfad: '/#/pruefen/R-2.3', daten: MESSEN },
  {
    name: 'Säen Schritt 1',
    pfad: '/#/saeen',
    daten: SAEEN,
    bis: (page) => sorteWaehlen(page, 'Salat', 'Lollo Rossa'),
  },
  {
    name: 'Säen Schritt 2',
    pfad: '/#/saeen',
    daten: SAEEN,
    bis: async (page) => {
      await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
    },
  },
  {
    name: 'Nachfüllen Blatt',
    pfad: '/#/gefaess/R-2.3',
    daten: MESSEN,
    bis: async (page) => {
      await tippen(page, 'Nachfüllen');
      await expect(page.getByRole('button', { name: /^Nachgefüllt/ })).toBeVisible();
    },
  },
  {
    name: 'Meldezeile',
    pfad: '/#/heute',
    daten: RUNDGANG,
    bis: async (page) => {
      await tippen(page, /^Alles ok/);
      await expect(page.locator('.hv-meldezeile .hv-btn .hv-symbol')).toBeVisible();
    },
  },
  { name: 'Etikett ohne Gefäss', pfad: '/#/e/R-4.9', daten: RUNDGANG },
  { name: 'Erntekalender mit Auswahl', pfad: `/#/ernte/${satzId(61)}`, daten: PFLANZE },
  { name: 'Anlagen', pfad: '/#/anlagen', daten: RUNDGANG },
  { name: 'Anlage', pfad: '/#/anlage?a=R', daten: RUNDGANG },
  { name: 'Gefäss ändern', pfad: '/#/gefaess/R-2.3/aendern', daten: MESSEN },
  { name: 'Gefäss erfassen', pfad: '/#/gefaess-neu', daten: RUNDGANG },
  { name: 'Vorlagen', pfad: '/#/vorlagen', daten: RUNDGANG },
  { name: 'Etiketten', pfad: '/#/etiketten', daten: RUNDGANG },
  { name: 'Einstellungen', pfad: '/#/einstellungen', daten: RUNDGANG },
  { name: 'Push', pfad: '/#/push', daten: RUNDGANG },
  { name: 'Saatgut', pfad: '/#/saatgut', daten: SAATGUT },
];

/** Tasten der Maske, offener Blätter und der Meldezeile (steht im Rahmen ausserhalb von main) */
const TASTEN = 'main .hv-btn, [role="dialog"] .hv-btn, .hv-meldezeile .hv-btn';

const OHNE_DATEN =
  /werden geladen|wird geladen|nicht bekannt|Keine Daten|Noch keine Anlage|Keine Anlage erfasst|Zuerst eine Anlage|Keine Einstellungen/;

async function oeffnen(page: Page, { daten: [teile, jetzt], pfad, bis }: Maske): Promise<void> {
  const daten = teile();
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) zeileAufnehmen(daten, tabelle, z, jetzt);
    },
    (tabelle, clientId) => stornoAufnehmen(daten, tabelle, clientId, jetzt),
  );
  await page.clock.setFixedTime(jetzt);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 15_000 });
  // ohne gültige Sitzung stünde hier die Anmeldung, und die Maske bliebe ungeprüft
  await expect(page.getByRole('heading', { name: 'Anmeldung', level: 1 })).toHaveCount(0);
  expect(new URL(page.url()).hash, 'richtige Maske').toBe(pfad.slice(1));
  // geladen, nicht der Zwischenstand ohne Daten (dort steht oft nur «Zu Heute»)
  await page.waitForLoadState('networkidle');
  if (!pfad.startsWith('/#/e/'))
    await expect(page.locator('main')).not.toContainText(OHNE_DATEN, { timeout: 15_000 });
  await bis?.(page);
  await expect(page.locator(TASTEN).locator('.hv-symbol').first()).toBeVisible({ timeout: 15_000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** Mängel der sichtbaren Tasten und der Seite als lesbare Zeilen */
async function mangelDerTasten(page: Page): Promise<string[]> {
  return page.evaluate((auswahl) => {
    const befunde: string[] = [];
    const quer = document.documentElement.scrollWidth - window.innerWidth;
    if (quer > 0) befunde.push(`Seite ${String(quer)} px zu breit`);
    for (const taste of document.querySelectorAll<HTMLElement>(auswahl)) {
      const k = taste.getBoundingClientRect();
      if (k.width === 0 || k.height === 0) continue;
      const name = taste.textContent.trim();
      if (taste.scrollWidth > taste.clientWidth + 1) befunde.push(`«${name}» breiter als die Taste`);
      if (taste.scrollHeight > taste.clientHeight + 1) befunde.push(`«${name}» höher als die Taste`);
      if (k.left < -0.5 || k.right > window.innerWidth + 0.5) befunde.push(`«${name}» über dem Rand`);
      const symbol = taste.querySelector('.hv-symbol')?.getBoundingClientRect();
      if (symbol && symbol.width < 16) befunde.push(`«${name}» Symbol zusammengedrückt`);
      if (taste.closest('[data-density="regal"], .hv-meldezeile') && k.height < 67.5)
        befunde.push(`«${name}» nur ${k.height.toFixed(0)} dp hoch`);
    }
    return befunde;
  }, TASTEN);
}

const ohneScrollen = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight);

async function axeBefund(page: Page): Promise<string[]> {
  // Blätter und Meldezeile stehen ausserhalb von main und kommen dazu, sobald sie offen sind
  const axe = new AxeBuilder({ page }).include('main');
  for (const ort of ['[role="dialog"]', '.hv-meldezeile'])
    if ((await page.locator(ort).count()) > 0) axe.include(ort);
  const { violations } = await axe
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

for (const maske of MASKEN) {
  const { name, fest } = maske;
  test(`SY-AK3 SY-AK4 ${name}: Tasten mit Symbol passen auf 360 × 640, axe in Hell und Dunkel, lesbar bei 130 % Schrift`, async ({
    page,
  }) => {
    await oeffnen(page, maske);
    expect(await mangelDerTasten(page), 'Schrift 100 %').toEqual([]);
    if (fest) expect(await ohneScrollen(page), 'ohne Scrollen').toBe(true);
    for (const thema of ['light', 'dark']) {
      await page.evaluate((t) => {
        document.documentElement.dataset['theme'] = t;
      }, thema);
      await page.waitForTimeout(250);
      expect(await axeBefund(page), `axe ${thema}`).toEqual([]);
    }
    expect(await page.evaluate(schriftImBrowser, 1.3)).toBeGreaterThan(0);
    expect(await mangelDerTasten(page), 'Schrift 130 %').toEqual([]);
  });
}
