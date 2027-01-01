// Maske «Säen» (Plan 23 Testliste; UC5-AK1, R6.1, UC5). REST nachgebildet (Plan 18 A7): POST und PATCH aus
// schreiben() werden mitgeschnitten. Regal R aus tests/fixtures/saeen.ts ohne den Satz in 2.3 (alle sechs Töpfe
// frei), zwei Lichtkeimer-Sorten Lollo Rossa und Eichblatt mit Saatempfehlung, Packung, umsetzen_ab_d und
// Keimwerten in v_sollwert. Feste Uhr 2027-01-07T08:00:00Z; 360 × 640 aus der Konfiguration.
//
// Erwartete Oberfläche (vom Testentwickler festgelegt, wo Plan 23 offen ist):
// - main mit data-density="regal", h1 «Säen», Text «Schritt n von 2» (seit Plan 323, Entscheid 0042: zwei Schritte,
//   vorher drei); mit Box aus der Adresse «Anzuchtbox A1 · Lichtkeimer».
// - Schritt 1: Sorten als Buttons (Choice, aria-pressed), deren Name mit dem Sortennamen beginnt; «Weiter».
// - Schritt 2 «In die Box»: Satzkarten, «Gesät», Stationsvorschau; die Zielwahl hinter der Aufklappzeile «Ziel jetzt
//   reservieren» (zu; ein Tipp öffnet sie): Zielgefässe als Buttons, deren Name mit der Kennung beginnt («2.3 …»);
//   Sortenleiste mit Buttons, deren Name den Sortennamen enthält und nicht mit «Loch» beginnt; Deckel mit «Reihe n
//   wählen» und «Loch n, …». Ohne Zieltöpfe gilt «Ziel später» ohne eigenen Knopf. Die zuerst gewählte Sorte ist
//   aktiv; Reihe n gibt der aktiven Sorte die freien
//   Löcher der Reihe (D2 «3, 3» spaltenweise, #136: Reihe 1 = Loch 1, 3, 5, Reihe 2 = Loch 2, 4, 6;
//   UC5-AK1: Lollo Rossa mit Reihe 1, Eichblatt mit Loch 2, 4, 6 einzeln).
// - Schritt 2 (vorher Schritt 3): «Säen speichern» (Button im Fuss), Stationsvorschau «Station am TT.MM.: frei x von
//   32 (5 cm), y von 8 (8 cm)», Warnung «Zu wenig Platz auf der Station am …» ohne Sperre.
// - Nach dem Speichern: «Gespeichert: 2 Sätze, m Schwämme» bzw. «Gespeichert: 1 Satz, m Schwämme» und
//   «Rückgängig machen».
// - Kein Eingabefeld, das die Systemtastatur öffnet (input für Text oder Zahl, textarea, select, contenteditable).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { aufStation, saatTeile, SORTE, STATION_5CM } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen, zielTeilOeffnen } from './sortenwahl-hilfe.ts';

const JETZT = new Date('2027-01-07T08:00:00Z');

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  storniert: [string, string][];
  beruehrungen: number;
}

async function mitDaten(page: Page, start: Teile, pfad: string): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [], storniert: [], beruehrungen: 0 };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, JETZT);
      }
    },
    (tabelle, clientId) => {
      m.storniert.push([tabelle, clientId]);
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  await expect(page.getByRole('heading', { name: 'Säen', level: 1 })).toBeVisible();
  return m;
}

/** jede Berührung über diese Hilfe zählen */
async function tipp(m: Mitschnitt, ziel: Locator): Promise<void> {
  m.beruehrungen += 1;
  await ziel.click();
}

const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);

// Plan 388: über dem Würfelraster steht seither auch «Sorte für die Würfel» mit denselben Sorten; gemeint ist der Malmodus
const sortenleiste = (page: Page, name: string) =>
  page
    .getByRole('group', { name: 'Sorte zum Malen', exact: true })
    .getByRole('button', { name: new RegExp(name) });
const zielgefaess = (page: Page, kennung: string) =>
  page.getByRole('button', { name: new RegExp(`^${kennung.replace('.', '\\.')}(?![.\\d])`) }).first();
const knopf = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const reihe = (page: Page, n: number) => page.getByRole('button', { name: `Reihe ${n} wählen` });
const loch = (page: Page, n: number) => page.getByRole('button', { name: new RegExp(`^Loch ${n},`) });

async function ohneTastatur(page: Page): Promise<void> {
  await expect(page.locator('main[data-density="regal"]')).toBeVisible();
  await expect(
    page
      .locator('main')
      .locator(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]), textarea, select, [contenteditable="true"]',
      ),
  ).toHaveCount(0);
}

const regal = () => saatTeile(JETZT, { ohneSatzIn23: true });

test('UC5-AK1 6 Zieltöpfe in 2.3 mit 2 Sorten, Anzucht in A1, in höchstens 14 Berührungen und 2 Schritten', async ({
  page,
}) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await expect(page.getByText('Anzuchtbox A1 · Lichtkeimer')).toBeVisible();

  // Schritt 1: zwei Sorten
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  // Plan 205 A6: «Wählen und weiter» bei der letzten Sorte spart den Tipp auf «Weiter»
  await sorteWaehlen(page, 'Salat', 'Eichblatt', (ziel) => tipp(m, ziel), { weiter: true });

  // Schritt 2: «Ziel jetzt reservieren» aufklappen (Plan 323, statt «Weiter» nach den Löchern), Malmodus in 2.3
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await expect(page.getByRole('button', { name: /^Loch \d+,/ })).toHaveCount(6);
  await tipp(m, sortenleiste(page, 'Lollo Rossa'));
  await tipp(m, reihe(page, 1));
  await tipp(m, sortenleiste(page, 'Eichblatt'));
  await tipp(m, loch(page, 2));
  await tipp(m, loch(page, 4));
  await tipp(m, loch(page, 6));
  // Zustand im Namen, nie nur Farbe
  await expect(page.getByRole('button', { name: /^Loch \d+, gewählt für / })).toHaveCount(6);

  // Speichern im selben Schritt, kein dritter Schritt
  await expect(page.getByText(/Schritt 3 von/)).toHaveCount(0);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 2 Sätze, \d+ Schwämme/)).toBeVisible();
  expect(m.beruehrungen).toBeLessThanOrEqual(14);

  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(6);
  const vorgaenge = zeilenVon(m, 'pflanzvorgang');
  expect(vorgaenge).toHaveLength(1);
  expect(vorgaenge[0]?.['einstieg']).toBe('scan');
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(2);
  for (const s of saetze) expect(s['anzuchtort_platz_id']).toBe(platzId('A1'));
  expect(new Set(saetze.map((s) => s['sorte_id']))).toEqual(new Set([SORTE.lollo, SORTE.eichblatt]));
  const pflanzungen = zeilenVon(m, 'pflanzung');
  expect(pflanzungen.length).toBe(vorgaenge[0]?.['anzahl_pflanzungen']);
  expect(pflanzungen.length).toBe(saetze.reduce((n, s) => n + Number(s['anzahl_schwaemme']), 0));

  // je Sorte drei Töpfe (D2 «3, 3», #136): Lollo Rossa 1, 3, 5 (Reihe 1); Eichblatt 2, 4, 6 (Einzellöcher)
  const satzVon = (pflanzungId: unknown) => pflanzungen.find((p) => p['id'] === pflanzungId)?.['satz_id'];
  const sorteVon = (satzId: unknown) => saetze.find((s) => s['id'] === satzId)?.['sorte_id'];
  const toepfeVon = (sorte: string) =>
    zeilenVon(m, 'reservierung')
      .filter((r) => sorteVon(satzVon(r['pflanzung_id'])) === sorte)
      .map((r) => r['netztopf_id'])
      .sort();
  expect(toepfeVon(SORTE.lollo)).toEqual(['2.3.1', '2.3.3', '2.3.5'].map((k) => netztopfId(k)).sort());
  expect(toepfeVon(SORTE.eichblatt)).toEqual(['2.3.2', '2.3.4', '2.3.6'].map((k) => netztopfId(k)).sort());
});

test('R6.1 Stationsvorschau und Warnung ohne Sperre, Speichern bleibt möglich', async ({ page }) => {
  // 30 von 32 Plätzen 5 cm belegt (Rucola, gesät 30.12., bis 13.1. auf der Station); Lollo Rossa keimt am 11.1.
  const t = regal();
  aufStation(t, {
    satzNr: 50,
    sorteId: SORTE.rucola,
    saatdatum: '2026-12-30',
    loecher: STATION_5CM.slice(0, 30),
  });
  const m = await mitDaten(page, t, '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await tipp(m, reihe(page, 1));
  // Plan 323: die Stationsvorschau steht in Schritt 2
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(
    page.getByText(/Station am 11\.1\.: frei \d+ von 32 \(5 cm\), \d+ von 8 \(8 cm\)/),
  ).toBeVisible();
  await expect(page.getByText(/Zu wenig Platz auf der Station am 11\.1\./)).toBeVisible();
  await expect(knopf(page, 'Säen speichern')).toBeEnabled();
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3); // Reihe 1 von D2 «3, 3» (#136)
  expect(zeilenVon(m, 'pflanzvorgang')).toHaveLength(1);
});

test('UC5 Ziel später speichert ohne Reservierung', async ({ page }) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Eichblatt', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  // Plan 323: kein Knopf «Ziel später»; ohne Zieltöpfe gilt «Ziel später», direkt «Säen speichern»
  await expect(knopf(page, 'Ziel später')).toHaveCount(0);
  await expect(page.getByText('Salat Eichblatt · Kopf · Ziel später')).toBeVisible();
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'pflanzung').length).toBeGreaterThan(0);
  expect(zeilenVon(m, 'satz')).toHaveLength(1);
  expect(zeilenVon(m, 'satz')[0]?.['anzuchtort_platz_id']).toBe(platzId('A1'));
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
});

test('UC5 Rückgängig sendet Storno für alle Zeilen', async ({ page }) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await tipp(m, reihe(page, 1));
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3); // Reihe 1 von D2 «3, 3» (#136)
  const geschrieben = m.geschrieben.map(([t, z]) => `${t}:${String(z['client_id'])}`).sort();
  await tipp(m, knopf(page, 'Rückgängig machen'));
  await expect.poll(() => m.storniert.length).toBe(geschrieben.length);
  expect(m.storniert.map(([t, id]) => `${t}:${id}`).sort()).toEqual(geschrieben);
  // umgekehrte Reihenfolge: die Reservierungen zuerst, der Pflanzvorgang zuletzt
  expect(m.storniert[0]?.[0]).toBe('reservierung');
  expect(m.storniert.at(-1)?.[0]).toBe('pflanzvorgang');
});

test('UC5 Maske ohne Systemtastatur (kein input mit Tastatur)', async ({ page }) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible();
  await ohneTastatur(page);
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await ohneTastatur(page);
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await ohneTastatur(page);
  await tipp(m, reihe(page, 1));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await ohneTastatur(page);
  // «Säen speichern» ohne Scrollen im Bild (fest unten, A16)
  const speichern = await knopf(page, 'Säen speichern').boundingBox();
  expect(speichern).not.toBeNull();
  expect((speichern?.y ?? 0) + (speichern?.height ?? 0)).toBeLessThanOrEqual(640);
  expect(speichern?.height ?? 0).toBeGreaterThanOrEqual(68);
});

test('TO8 Säen ohne Netz: «nicht gespeichert», Schritt 2 von 2 mit Eingaben bleibt, erneut senden speichert genau einen Vorgang', async ({
  page,
  context,
}) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  // ohne Netz: das Gerät ist offline und jeder Schreibzugriff scheitert wie ohne Verbindung (auch an page.route)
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

  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await tipp(m, reihe(page, 1));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();

  ohneNetz = true;
  await context.setOffline(true);
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByRole('alert').filter({ hasText: /nicht gespeichert/ })).toBeVisible();
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Loch \d+, gewählt für / })).toHaveCount(3);
  await expect(page.getByText(/Salat Lollo Rossa/).first()).toBeVisible();
  await expect(knopf(page, 'Säen speichern')).toBeVisible();
  await expect(page.getByText(/Gespeichert: /)).toHaveCount(0);
  expect(m.geschrieben).toEqual([]);

  // Netz zurück: erneut speichern schickt dieselben client_id (TO2)
  await context.setOffline(false);
  ohneNetz = false;
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3); // Reihe 1 von D2 «3, 3» (#136)
  expect(zeilenVon(m, 'pflanzvorgang')).toHaveLength(1);
  expect(zeilenVon(m, 'satz')).toHaveLength(1);
  const ids = m.geschrieben.map(([t, z]) => `${t}:${String(z['client_id'])}`);
  expect(new Set(ids).size).toBe(ids.length);
  const geschrieben = new Set(m.geschrieben.map(([, z]) => String(z['client_id'])));
  for (const id of versucht) expect(geschrieben.has(id), id).toBe(true);
});

// Seit Entscheid 0026 (Plan 232) liegt «Säen» als oberste Taste in Saatgut statt in der Leiste: Weg Heute → «Saatgut»
// → «Säen»
test('UC5 Saatgut auf 360 × 640 zeigt den Link «Säen» im Bild, ohne waagrechtes Scrollen (Weg ab Heute über «Saatgut»)', async ({
  page,
}) => {
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(page, () => regal());
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Hauptnavigation' })
    .getByRole('link', { name: 'Saatgut', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/saatgut$/);
  await expect(page.getByRole('heading', { name: 'Saatgut', level: 1 })).toBeVisible();
  const saeen = page.locator('main').getByRole('link', { name: 'Säen', exact: true });
  await expect(saeen).toBeVisible();
  await expect(saeen).toBeInViewport({ ratio: 1 });
  const box = await saeen.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await saeen.click();
  await expect(page).toHaveURL(/#\/saeen$/);
  await expect(page.getByRole('heading', { name: 'Säen', level: 1 })).toBeVisible();
});

// Issue #278, Plan 278: der Stepper «Umsetzen am» (Baustein Stepper, Gruppe «Umsetzen am», Knöpfe «Umsetzen am
// weniger» und «Umsetzen am mehr»), Wert «T.M.», Hinweis «Vorschlag T.M. · spätestens T.M.» (A5). Seit Plan 323 (A8,
// Abweichung 4) steht er nur einmal, im offenen Teil «Ziel jetzt reservieren» für die aktive Sorte; die Satzkarte
// nennt den Tag als Text. Lollo Rossa (Fixture Salat ab 21, bis 28), Saat heute 7.1.: Vorschlag 28.1., letzter Tag 10.2.
test('UC5-AK21 Umsetzen am mit −/+ 68 dp, Vorschlag, Grenzen deaktiviert, Speichern sendet das Ereignis', async ({
  page,
}) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await tipp(m, reihe(page, 1));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();

  const gruppe = page.getByRole('group', { name: 'Umsetzen am', exact: true });
  await expect(gruppe).toHaveCount(1);
  const weniger = knopf(page, 'Umsetzen am weniger');
  const mehr = knopf(page, 'Umsetzen am mehr');
  await expect(gruppe.getByText('28.1.', { exact: true })).toBeVisible();
  await expect(gruppe.getByText('Vorschlag 28.1. · spätestens 10.2.', { exact: true })).toBeVisible();
  // am Vorschlag ist − deaktiviert, + aktiv; beide Knöpfe 68 dp (Regal)
  await expect(weniger).toBeDisabled();
  await expect(mehr).toBeEnabled();
  for (const k of [weniger, mehr]) {
    const box = await k.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(68);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(68);
  }
  await ohneTastatur(page);

  // + verschiebt um einen Tag
  await mehr.click();
  await expect(gruppe.getByText('29.1.', { exact: true })).toBeVisible();
  await expect(weniger).toBeEnabled();
  // bis zum letzten wählbaren Tag 10.2. (13 Tage nach dem Vorschlag): + deaktiviert
  for (let i = 0; i < 12; i += 1) await mehr.click();
  await expect(gruppe.getByText('10.2.', { exact: true })).toBeVisible();
  await expect(mehr).toBeDisabled();
  // zurück auf 29.1.
  for (let i = 0; i < 12; i += 1) await weniger.click();
  await expect(gruppe.getByText('29.1.', { exact: true })).toBeVisible();
  // die Satzkarte nennt den gewählten Tag als Text (A8)
  await expect(page.getByRole('region', { name: 'Salat Lollo Rossa', exact: true })).toContainText(
    'Umsetzen am 29.1.',
  );
  await expect(page.getByRole('button', { name: /^Loch \d+, gewählt für / })).toHaveCount(3);

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3);
  const [satz] = zeilenVon(m, 'satz');
  const ereignisse = zeilenVon(m, 'ereignis');
  expect(ereignisse).toHaveLength(1);
  const [ereignis] = ereignisse;
  expect(ereignis?.['typ']).toBe('umsetzdatum_geaendert');
  expect(ereignis?.['satz_id']).toBe(satz?.['id']);
  expect(ereignis?.['pflanzung_id'] ?? null).toBeNull();
  expect(ereignis?.['daten']).toEqual({ von: '2027-01-28', nach: '2027-01-29', grund: 'saeen' });
  // das Ereignis geht vor den Reservierungen hinaus (Plan 278 Risiko 1)
  const reihenfolge = m.geschrieben.map(([t]) => t);
  expect(reihenfolge.indexOf('ereignis')).toBeGreaterThan(reihenfolge.indexOf('satz'));
  expect(reihenfolge.indexOf('ereignis')).toBeLessThan(reihenfolge.indexOf('reservierung'));
  for (const r of zeilenVon(m, 'reservierung'))
    expect(r).toMatchObject({ umsetzen_vorgabe_am: '2027-01-28', umsetzen_geplant_am: '2027-01-29' });
});

test('UC5-AK21 ohne Tipp auf «Umsetzen am» kein Ereignis, Reservierung am Vorschlag', async ({ page }) => {
  const m = await mitDaten(page, regal(), '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));
  await tipp(m, reihe(page, 1));
  await expect(page.getByRole('group', { name: 'Umsetzen am', exact: true })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Salat Lollo Rossa', exact: true })).toContainText(
    'Umsetzen am 28.1.',
  );
  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(3);
  expect(zeilenVon(m, 'ereignis')).toEqual([]);
  for (const r of zeilenVon(m, 'reservierung'))
    expect(r).toMatchObject({ umsetzen_vorgabe_am: '2027-01-28', umsetzen_geplant_am: '2027-01-28' });
});

// Plan 278 A10: «Umsetzen am» im Teil der Zielwahl für die aktive Sorte; der Deckel rechnet am gewählten Tag. Lokal im
// Test: Vorgänger Eichblatt kopf (Satz 60, gesät 8.12.2026) steht auf 2.3 Loch 1; art_kulturform Salat kopf einmalig,
// Ernte ab 33 Tagen nach dem Umsetzen (8.12. + 21 = 29.12., + 33 = 31.1.). Lollo Rossa, Saat 7.1.: am Vorschlag 28.1.
// und bis 31.1. ist Loch 1 belegt, ab 1.2. frei als Nachfolge (einmalig: Ende vor dem Umsetztag, R11.2).
function mitVorgaengerIn23(): Teile {
  const t = regal();
  const satz = uid('27', 60);
  const pflanzung = uid('28', 6001);
  const gilt = '2026-12-08T11:00:00.000Z';
  (t['satz'] ??= []).push({
    id: satz,
    client_id: satz,
    sorte_id: SORTE.eichblatt,
    saatgut_id: null,
    kulturform: 'kopf',
    anzuchtort_platz_id: platzId('A1'),
    direktsaat_platz_id: null,
    anzahl_schwaemme: 1,
    samen_je_schwamm: 1,
    saatdatum: '2026-12-08',
    gilt_ab: gilt,
    storniert_am: null,
  });
  (t['pflanzung'] ??= []).push({
    id: pflanzung,
    client_id: pflanzung,
    satz_id: satz,
    gilt_ab: gilt,
    storniert_am: null,
  });
  (t['v_pflanzung_zustand'] ??= []).push({
    pflanzung_id: pflanzung,
    satz_id: satz,
    phase: 'wachstum',
    phase_seit: '2026-12-29T11:00:00.000Z',
    status: 'aktiv',
    netztopf_id: null,
    platz_id: platzId('2.3'),
    loch_nr: 1,
  });
  t['art_kulturform'] = [
    {
      id: uid('37', 1),
      art_id: 'lactuca_sativa',
      kulturform: 'kopf',
      ernteart: 'einmalig',
      ernte_ab_d: 33,
      kulturdauer_max_d: null,
      kulturdauer_typisch_d: null,
      gueltig_bis: null,
    },
  ];
  return t;
}

test('UC5-AK21 Schritt 2: Umsetzen am macht einen Nachfolge-Topf wählbar, die Satzkarte zeigt den Tag, Speichern sendet Ereignis und Reservierung', async ({
  page,
}) => {
  const m = await mitDaten(page, mitVorgaengerIn23(), '/#/saeen?box=R-A1');
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => tipp(m, ziel));
  await tipp(m, knopf(page, 'Weiter'));
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await zielTeilOeffnen(page, (ziel) => tipp(m, ziel));
  await tipp(m, zielgefaess(page, '2.3'));

  // Schritt 2: Stepper der aktiven Sorte am Vorschlag, Loch 1 belegt und nicht wählbar
  const gruppe = page.getByRole('group', { name: 'Umsetzen am', exact: true });
  await expect(gruppe).toHaveCount(1);
  await expect(gruppe.getByText('28.1.', { exact: true })).toBeVisible();
  await expect(gruppe.getByText('Vorschlag 28.1. · spätestens 10.2.', { exact: true })).toBeVisible();
  const loch1 = loch(page, 1);
  await expect(loch1).toHaveAttribute('aria-label', 'Loch 1, belegt');
  await expect(loch1).toHaveText('bel.');
  await expect(loch1).toHaveAttribute('aria-disabled', 'true');

  // bis zum Ende des Vorgängers (31.1.) bleibt Loch 1 belegt
  const mehr = knopf(page, 'Umsetzen am mehr');
  for (let i = 0; i < 3; i += 1) await tipp(m, mehr);
  await expect(gruppe.getByText('31.1.', { exact: true })).toBeVisible();
  await expect(loch1).toHaveAttribute('aria-label', 'Loch 1, belegt');
  // ab dem Tag danach (1.2.) frei als Nachfolge und wählbar
  await tipp(m, mehr);
  await expect(gruppe.getByText('1.2.', { exact: true })).toBeVisible();
  await expect(loch1).toHaveAttribute('aria-label', 'Loch 1, frei als Nachfolge, belegt bis 31.1.');
  await expect(loch1).toHaveText('bis 31.1.');
  await expect(loch1).not.toHaveAttribute('aria-disabled', 'true');
  await tipp(m, loch1);
  await expect(
    page.getByRole('button', { name: 'Loch 1, gewählt für Salat Lollo Rossa', exact: true }),
  ).toHaveCount(1);

  // Plan 323 (A8): kein dritter Schritt; der Stepper steht einmal, die Satzkarte nennt denselben Tag als Text
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  const gruppe3 = page.getByRole('group', { name: 'Umsetzen am', exact: true });
  await expect(gruppe3).toHaveCount(1);
  await expect(gruppe3.getByText('1.2.', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Salat Lollo Rossa', exact: true })).toContainText(
    'Umsetzen am 1.2.',
  );

  await tipp(m, knopf(page, 'Säen speichern'));
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'reservierung').length).toBe(1);
  const [satz] = zeilenVon(m, 'satz');
  const ereignisse = zeilenVon(m, 'ereignis');
  expect(ereignisse).toHaveLength(1);
  expect(ereignisse[0]?.['typ']).toBe('umsetzdatum_geaendert');
  expect(ereignisse[0]?.['satz_id']).toBe(satz?.['id']);
  expect(ereignisse[0]?.['daten']).toEqual({ von: '2027-01-28', nach: '2027-02-01', grund: 'saeen' });
  const reihenfolge = m.geschrieben.map(([t]) => t);
  expect(reihenfolge.indexOf('ereignis')).toBeLessThan(reihenfolge.indexOf('reservierung'));
  expect(zeilenVon(m, 'reservierung')[0]).toMatchObject({
    netztopf_id: netztopfId('2.3.1'),
    umsetzen_vorgabe_am: '2027-01-28',
    umsetzen_geplant_am: '2027-02-01',
  });
});
