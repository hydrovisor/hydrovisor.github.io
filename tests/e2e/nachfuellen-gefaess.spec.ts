// Nachfüllen am Gefäss (Issue #369, Plan 369 Testliste «E2E tests/e2e/nachfuellen-gefaess.spec.ts»; GR-AK1, GR-AK4;
// Konzept R4.9, R4.10, R4.11, 8.1 Regeln 2 und 3, 11.4, 17, U13; Entscheid 0051). REST nachgebildet
// (tests/e2e/rest.ts) mit beimSchreiben und beimStornieren, Sichten mit sichtenNachrechnen() nach jedem Schreiben; Regal
// R aus tests/fixtures/rundgang.ts (2.1 DWC 30 l, Zielbereich EC 1.0–1.4, ECWasser 0.50, k 0.300; 3.1 Kratky
// belüftet) mit einer Messung 2.1 EC 1.10 heute 08:00, damit an 2.1 keine Aufgabe fällig ist. Feste Uhr Di 12.1.2027
// 09:00 Zürich, Europe/Zurich und 360 × 640 aus der Konfiguration. Keine Personendaten, keine Claude API.
//
// Erwartete Oberfläche (vom Lead für den Testentwickler festgelegt):
// - #/gefaess/R-2.1: neben «Messen» der Knopf «Nachfüllen» (Tasten 68 dp). Kratky-Gefässe ohne diesen Knopf.
// - Blatt (role="dialog") mit Titel «Nachfüllen · <Code wie auf der Seite>»; Stepper (Baustein Stepper, Gruppe mit
//   Beschriftung «Liter», Knöpfe «… mehr» und «… weniger»), Start 2.0 l, Schritte 0.5 l; Ausgangswerte; Mengen Micro,
//   Grow, Bloom in ml mit Spritze; «EC danach etwa 1.30»; «Nachgefüllt».
// - Nach «Nachgefüllt»: Meldezeile mit «Rückgängig machen»; auf der Gefässseite die Zeile
//   «EC 1.30 gerechnet nach dem Nachfüllen am 12.1.»; im Verlauf «nachgefüllt».
import { expect, test, type Locator, type Page } from '@playwright/test';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangMessungDazu, rundgangTeile } from '../fixtures/rundgang.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { REST, restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
  storniert: [string, string, Zeile][];
}

const P21 = platzId('2.1');

/** 2.1 mit Messung heute 08:00 Zürich (EC 1.10, pH 6.2, 20.0 °C): «Messen und nachfüllen» erledigt */
function daten(): Teile {
  const t = rundgangTeile();
  rundgangMessungDazu(t, { kennung: '2.1', ec: 1.1, giltAb: '2027-01-12T07:00:00.000Z', nr: 91 });
  return sichtenNachrechnen(t);
}

/** Kratky 3.1 heute 08:30 Zürich «unter ⅓», EC 1.0: «Nachfüllen Kratky» R-3.1 fällig */
function kratkyFaellig(): Teile {
  const t = rundgangTeile();
  rundgangMessungDazu(t, {
    kennung: '3.1',
    ec: 1.0,
    fuellstand: 'unter_drittel',
    giltAb: '2027-01-12T07:30:00.000Z',
    nr: 92,
  });
  return sichtenNachrechnen(t);
}

/** REST nachbilden (frühere Nachbildungen dieser Seite entfernt), Uhr setzen, Gefässseite neu laden */
async function oeffnen(page: Page, start: Teile, code: string): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], storniert: [] };
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        const zeile = tabelle === 'naehrloesungsansatz' ? { status: 'abgeschlossen', ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, JETZT);
      }
      sichtenNachrechnen(m.daten);
    },
    (tabelle, clientId, felder) => {
      m.storniert.push([tabelle, clientId, felder]);
      stornoAufnehmen(m.daten, tabelle, clientId, JETZT);
      sichtenNachrechnen(m.daten);
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(`/#/gefaess/${code}`);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: new RegExp(code.slice(2).replace('.', '\\.')), level: 1 }),
  ).toBeVisible({ timeout: 15_000 });
  return m;
}

const knopf = (ort: Page | Locator, name: string | RegExp) =>
  typeof name === 'string'
    ? ort.getByRole('link', { name, exact: true }).or(ort.getByRole('button', { name, exact: true }))
    : ort.getByRole('link', { name }).or(ort.getByRole('button', { name }));
const nachfuellenKnopf = (page: Page) => knopf(page.locator('main'), 'Nachfüllen');
const messenKnopf = (page: Page) => knopf(page.locator('main'), /^(Jetzt: )?Messen$/);
const blatt = (page: Page) => page.getByRole('dialog', { name: /^Nachfüllen · (R-)?2\.1/ });
const stepper = (b: Locator) => b.getByRole('group', { name: /Liter/ });
const mehr = (b: Locator) => stepper(b).getByRole('button', { name: /mehr$/ });
const weniger = (b: Locator) => stepper(b).getByRole('button', { name: /weniger$/ });
const nachgefuellt = (b: Locator) => b.getByRole('button', { name: /^Nachgefüllt/ });
const offen = (page: Page) => page.getByRole('region', { name: 'Offene Aufgaben', exact: true });
const meldezeile = (page: Page) => page.locator('.hv-meldezeile[role="status"]');
const rueckgaengig = (page: Page) =>
  meldezeile(page).getByRole('button', { name: 'Rückgängig machen', exact: true });
const hash = (page: Page) => page.evaluate(() => window.location.hash);
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const koepfe = (m: Mitschnitt) =>
  zeilenVon(m, 'naehrloesungsansatz').filter((z) => z['typ'] === 'nachfuellen');
const verschieden = (l: Zeile[]) => new Set(l.map((z) => String(z['client_id'] ?? z['id']))).size;

/** sichtbar und nicht gesperrt (Sperre 400 ms nach dem Erscheinen bzw. nach einer Aktion, U13) */
async function aktiv(ort: Locator): Promise<void> {
  await expect(ort).toBeVisible();
  await expect(ort).not.toHaveAttribute('aria-disabled', 'true');
  await expect(ort).toBeEnabled();
}

/** Höhe in CSS-Pixeln = dp bei 360 × 640 */
async function hoehe(ort: Locator): Promise<number> {
  return (await ort.boundingBox())?.height ?? 0;
}

/** Zeile einer Flasche im Blatt mit Menge in ml */
const menge = (b: Locator, flasche: 'Micro' | 'Grow' | 'Bloom') =>
  b.getByText(new RegExp(`${flasche}.*\\d+\\.\\d\\s*ml`)).first();

async function blattOeffnen(page: Page): Promise<Locator> {
  await aktiv(nachfuellenKnopf(page));
  await nachfuellenKnopf(page).click();
  const b = blatt(page);
  await expect(b).toBeVisible({ timeout: 5_000 });
  return b;
}

test('GR-AK1 DWC ohne fällige Aufgabe: Nachfüllen öffnet das Blatt, Liter, drei Mengen und Nachgefüllt ohne waagrechtes Scrollen, Tasten ab 68 dp', async ({
  page,
}) => {
  await oeffnen(page, daten(), 'R-2.1');
  // keine fällige Aufgabe «Messen und nachfüllen» an 2.1
  await expect(offen(page).getByText('Messen und nachfüllen')).toHaveCount(0);
  await expect(messenKnopf(page)).toBeVisible();
  await expect(nachfuellenKnopf(page)).toHaveCount(1);
  await expect(nachfuellenKnopf(page)).toBeVisible();
  // neben «Messen»: gleiche Zeile, beide Tasten 68 dp
  const boxMessen = await messenKnopf(page).boundingBox();
  const boxNachfuellen = await nachfuellenKnopf(page).boundingBox();
  expect(Math.abs((boxMessen?.y ?? 0) - (boxNachfuellen?.y ?? 999)), 'gleiche Zeile').toBeLessThan(8);
  expect(boxNachfuellen?.height ?? 0).toBeGreaterThanOrEqual(67.5);
  expect(boxMessen?.height ?? 0).toBeGreaterThanOrEqual(67.5);

  const b = await blattOeffnen(page);
  // Liter mit Stepper, Start 2.0 l
  await expect(stepper(b)).toBeVisible();
  await expect(stepper(b)).toContainText('2.0');
  // Ausgangswerte: die Messung von heute (EC 1.10)
  await expect(b).toContainText('1.10');
  // drei Mengen mit ml und Spritze
  for (const flasche of ['Micro', 'Grow', 'Bloom'] as const) await expect(menge(b, flasche)).toBeVisible();
  await expect(b).toContainText(/Spritze/);
  await expect(b.getByText(/EC danach etwa \d\.\d\d/)).toBeVisible();
  await expect(nachgefuellt(b)).toBeVisible();

  // ohne waagrechtes Scrollen, Tasten 68 dp
  const { breite, fenster } = await page.evaluate(() => ({
    breite: document.documentElement.scrollWidth,
    fenster: window.innerWidth,
  }));
  expect(breite, 'Seitenbreite').toBeLessThanOrEqual(fenster);
  expect(fenster).toBe(360);
  const ueberstand = await b.evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(ueberstand, 'Blatt ohne waagrechtes Scrollen').toBeLessThanOrEqual(0);
  const flaschen = b.getByRole('list', { name: 'Mengen' }).getByRole('button');
  await expect(flaschen).toHaveCount(3);
  for (const taste of [mehr(b), weniger(b), nachgefuellt(b), ...(await flaschen.all())]) {
    expect(await hoehe(taste)).toBeGreaterThanOrEqual(67.5);
    const box = await taste.boundingBox();
    expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= 360, 'Taste in der Breite').toBe(true);
  }
  await expect(nachgefuellt(b)).toBeInViewport();

  // «+» ändert die Liter um 0.5 und die Mengen
  const growVorher = await menge(b, 'Grow').innerText();
  await aktiv(mehr(b));
  await mehr(b).click();
  await expect(stepper(b)).toContainText('2.5');
  await expect.poll(() => menge(b, 'Grow').innerText()).not.toBe(growVorher);
  await aktiv(weniger(b));
  await weniger(b).click();
  await expect(stepper(b)).toContainText('2.0');
  await expect.poll(() => menge(b, 'Grow').innerText()).toBe(growVorher);
});

test('GR-AK1 Kratky-Gefäss ohne Knopf Nachfüllen, die fällige Aufgabe führt weiter in die Maske Nachfüllen', async ({
  page,
}) => {
  // ohne fällige Aufgabe: kein «Nachfüllen» auf der Seite, «Messen» bleibt
  await oeffnen(page, rundgangTeile(), 'R-3.1');
  // der Hauptknopf; die Aufgabenzeile «Messen» darunter hat denselben Namen
  await expect(messenKnopf(page).first()).toBeVisible();
  await expect(knopf(page, 'Nachfüllen')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // mit fälliger «Nachfüllen Kratky»: der einzige Knopf «Nachfüllen» steht in der Aufgabenzeile und führt in die Maske
  await oeffnen(page, kratkyFaellig(), 'R-3.1');
  await expect(offen(page)).toBeVisible({ timeout: 15_000 });
  await expect(knopf(page, 'Nachfüllen')).toHaveCount(1);
  const inZeile = knopf(
    offen(page).getByRole('listitem').filter({ hasText: 'Nachfüllen Kratky' }),
    'Nachfüllen',
  );
  await expect(inZeile).toHaveCount(1);
  await inZeile.click();
  await expect.poll(() => hash(page)).toBe('#/nachfuellen/R-3.1?von=gefaess');
  await expect(page.getByRole('heading', { name: 'R-3.1 Nachfüllen Kratky', level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('GR-AK4 Nachgefüllt schreibt einen Ansatz nachfuellen mit drei Positionen, Verlauf zeigt ihn, Rückgängig storniert ihn', async ({
  page,
}) => {
  const m = await oeffnen(page, daten(), 'R-2.1');
  const b = await blattOeffnen(page);
  await aktiv(nachgefuellt(b));
  await nachgefuellt(b).click();

  await expect.poll(() => koepfe(m).length).toBe(1);
  const kopf = koepfe(m)[0] as Zeile;
  expect(kopf).toMatchObject({ platz_id: P21, typ: 'nachfuellen', nachgefuellt_l: 2 });
  expect(typeof kopf['ec_erwartet_final'], 'ec_erwartet_final gesetzt').toBe('number');
  expect(Number(kopf['ec_wasser'])).toBe(0.5);
  expect(kopf['aufgabe_schluessel'] ?? null).toBeNull();
  expect(kopf['war_faellig_am'] ?? null).toBeNull();
  const kopfId = kopf['id'] ?? kopf['client_id'];
  await expect.poll(() => zeilenVon(m, 'ansatz_position').length).toBe(3);
  const positionen = zeilenVon(m, 'ansatz_position');
  expect(positionen.map((p) => p['produkt_id']).sort()).toEqual(['bloom', 'grow', 'micro_hard_water']);
  for (const p of positionen) {
    expect(p['ansatz_id']).toBe(kopfId);
    expect(p['bezugsvolumen_l']).toBe(2);
    expect(Number(p['soll_ml'])).toBeGreaterThan(0);
  }

  // Blatt zu, Meldung mit «Rückgängig machen», gerechnete EC und Verlauf auf der Gefässseite
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(rueckgaengig(page)).toBeVisible();
  const ecText = Number(kopf['ec_erwartet_final']).toFixed(2);
  await expect(
    page.getByText(new RegExp(`EC ${ecText.replace('.', '\\.')} gerechnet nach dem Nachfüllen am 12\\.1\\.`)),
  ).toBeVisible({
    timeout: 15_000,
  });
  const verlauf = page.locator('section[aria-labelledby="verlauf-titel"]');
  await expect(verlauf).toContainText('nachgefüllt', { timeout: 15_000 });

  // Rückgängig: Kopf und drei Positionen storniert
  await rueckgaengig(page).click();
  const ids = [
    ['naehrloesungsansatz', String(kopf['client_id'])],
    ...positionen.map((p) => ['ansatz_position', String(p['client_id'])]),
  ];
  for (const [tabelle, id] of ids)
    await expect
      .poll(() => m.storniert.some(([t, c, f]) => t === tabelle && c === id && Boolean(f['storniert_am'])))
      .toBe(true);
  await expect(page.getByText(/gerechnet nach dem Nachfüllen/)).toHaveCount(0, { timeout: 15_000 });
});

test('GR-AK4 TO2 Doppeltipp auf Nachgefüllt schreibt nichts Zweites; Wiederholung nach Netzfehler mit derselben client_id', async ({
  page,
}) => {
  const m = await oeffnen(page, daten(), 'R-2.1');
  const b = await blattOeffnen(page);
  await aktiv(nachgefuellt(b));
  await nachgefuellt(b).dblclick();
  await expect.poll(() => koepfe(m).length).toBeGreaterThanOrEqual(1);
  // Zeit für einen zweiten Versand lassen
  await page.waitForTimeout(800);
  expect(verschieden(koepfe(m)), 'genau ein Kopf').toBe(1);
  expect(verschieden(zeilenVon(m, 'ansatz_position')), 'genau drei Positionen').toBe(3);

  // zweiter Lauf: der erste Versand des Kopfs scheitert (kein Netz), die Wiederholung sendet dieselbe client_id
  const m2 = await oeffnen(page, daten(), 'R-2.1');
  const abgebrochen: Zeile[] = [];
  await page.route(`${REST}/naehrloesungsansatz**`, async (route) => {
    if (route.request().method() === 'POST' && abgebrochen.length === 0) {
      const roh = route.request().postDataJSON() as Zeile | Zeile[];
      abgebrochen.push(...(Array.isArray(roh) ? roh : [roh]));
      return route.abort('internetdisconnected');
    }
    return route.fallback();
  });
  const b2 = await blattOeffnen(page);
  await aktiv(nachgefuellt(b2));
  await nachgefuellt(b2).click();
  await expect.poll(() => abgebrochen.length).toBeGreaterThan(0);
  // das Blatt bleibt offen
  await expect(b2).toBeVisible();
  expect(koepfe(m2)).toHaveLength(0);
  await aktiv(nachgefuellt(b2));
  await nachgefuellt(b2).click();
  await expect.poll(() => koepfe(m2).length).toBeGreaterThanOrEqual(1);
  const erste = abgebrochen.find((z) => z['typ'] === 'nachfuellen') ?? abgebrochen[0];
  expect(new Set(koepfe(m2).map((z) => z['client_id']))).toEqual(new Set([erste?.['client_id']]));
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
