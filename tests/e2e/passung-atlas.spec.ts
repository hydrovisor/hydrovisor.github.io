// Passung im Atlas in Säen, Schritt 1 und 2 (Issue #363, Plan 363 AK-Tabelle PA-AK5 und PA-AK6, Testliste E2E;
// Konzept v1.15 R2.2, R3.1; Entscheid 0048). REST und Auth über page.route nachgebildet (tests/e2e/rest.ts, Vorbild
// tests/e2e/atlas.spec.ts); feste Uhr Sa 9.1.2027 09:00 Zürich; 360 × 640 aus der Konfiguration. Die Claude API wird
// nicht berührt. Keine Personendaten; «Pourpre» und «Rotblatt» sind Testsorten.
//
// Teile aus tests/unit/atlas-fixture.ts (geschützt, unverändert): Regal R und Anlage AT mit AT-1.1 (Deckel 6, 5, 6,
// 17 Töpfe 40 mm). Zusätzliche Testdaten nur hier (Plan 363 A4, A5, keine Fachwerte):
// - Tims Fall: fünf Genoveser, gesät 2.1.2027, in den Löchern 1, 2, 6, 7, 8, bestätigte Phase Keimung; Genoveser
//   Anzucht EC 0.4 bis 0.8 (W0-Werte aus dem Issue); «Pourpre» (Basilikum, Lichtkeimer) mit Packung, Anzucht
//   pH 5.8–6.5, EC 0.4–0.8, Wachstum pH 5.5–6.5, EC 1.0–1.6, 18–24 °C.
// - PA-AK6: statt der Genoveser stehen fünf «Rotblatt» (Basilikum, aufgebraucht, also nicht wählbar) seit 1.12.2026
//   in der Phase Wachstum mit EC 2.5 bis 3.0; jede vorrätige Sorte hat ein Wachstums-EC unter 2.0 und trifft P2.
//   Die stehenden sind schon in Wachstum, der Fall hängt also nicht an mindestensWachstum() (A5).
//
// Erwartete Oberfläche (Plan 363 «Vertrag», Saeen.tsx):
// - Zeile über der Liste im Atlas «Für 1.1 · gerechnet in der Phase Wachstum».
// - Sind alle Sorten «Nicht empfohlen»: kein Knopf «Nicht empfohlen (n) anzeigen», alle Kacheln offen, darüber ein
//   Notice (role=status) «Keine Sorte für 1.1 empfohlen» mit «Häufigster Grund: <GRUND_KURZ> (n von m). Säen geht
//   trotzdem.»; sonst bleibt «Nicht empfohlen» eingeklappt und kein Hinweis.
import { expect, test, type Page } from '@playwright/test';
import { uid, type Teile } from '../fixtures/regal.ts';
import { passungTeile, ZB_JETZT } from '../fixtures/passung.ts';
import { saatWissen, SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import {
  ART_BASILIKUM,
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  PLATZ_AT,
  SORTE_GENOVESER,
  topfAt,
} from '../unit/atlas-fixture.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { gemueseKachel, sorteOeffnen, sorteWaehlen } from './sortenwahl-hilfe.ts';

/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00Z');
const SORTE_POURPRE = uid('26', 8);
const PACKUNG_POURPRE = uid('29', 8);
const SORTE_ROTBLATT = uid('26', 9);
const LOECHER_BELEGT = [1, 2, 6, 7, 8];
const LOECHER_POURPRE = [12, 13, 14, 17];

type Zeile = Record<string, unknown>;
const o = { storniert_am: null };

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
}

async function oeffnen(page: Page, start: Teile, pfad: string, jetzt = JETZT): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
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

const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const anlagenwahl = (page: Page) => page.getByRole('group', { name: 'Anlage', exact: true });
const option = (page: Page, kuerzel: string) =>
  anlagenwahl(page).getByRole('button', { name: kuerzel, exact: true });
const loch = (page: Page, n: number) => page.getByRole('button', { name: new RegExp(`^Loch ${n},`) });
const knopf = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const anzeigenKnopf = (page: Page) => page.getByRole('button', { name: /anzeigen$/ });
const hinweis = (page: Page) => page.getByRole('status').filter({ hasText: /^Keine Sorte für/ });

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

/** Element liegt waagrecht ganz im Viewport (360 dp) */
async function ohneUeberlauf(page: Page, text: string | RegExp): Promise<void> {
  const box = await page.getByText(text).first().boundingBox();
  expect(box).not.toBeNull();
  expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(360);
}

// ---------------------------------------------------------------------------------------------------------------
// Testdaten
// ---------------------------------------------------------------------------------------------------------------

const soll = (sorte: string, phase: string, groesse: string, min: number, max: number): Zeile => ({
  sorte_id: sorte,
  phase,
  groesse,
  wert_min: min,
  wert_typ: null,
  wert_max: max,
  text_wert: null,
  herkunft_ebene: 'art',
  evidenzklasse: 'B',
  vermerk: 'keine',
  ec_basis_quelle: groesse === 'ec' ? 'gesamt' : null,
});

const keim = (sorte: string, groesse: string, w: Zeile): Zeile => ({
  sorte_id: sorte,
  phase: 'keimung',
  groesse,
  wert_min: null,
  wert_typ: null,
  wert_max: null,
  text_wert: null,
  herkunft_ebene: 'art',
  ...w,
});

/** Basilikum-Sorte mit Keimwerten; mit Packung vorrätig, sonst über «Kein Saatgut mehr» aufgebraucht */
function basilikumSorte(
  t: Teile,
  e: { sorte: string; name: string; nr: number; packung?: string; soll: Zeile[] },
) {
  (t['sorte'] ??= []).push({
    id: uid('25', e.nr),
    sorte_id: e.sorte,
    name: e.name,
    art_id: ART_BASILIKUM,
    kulturtyp: 'blatt',
    gueltig_bis: null,
    ...o,
  });
  (t['v_sollwert'] ??= []).push(
    keim(e.sorte, 'keimart', { text_wert: 'licht' }),
    keim(e.sorte, 'dauer', { wert_min: 5, wert_typ: 7, wert_max: 10 }),
    keim(e.sorte, 'keimtemp', { wert_min: 20, wert_typ: 24, wert_max: 28 }),
    ...e.soll,
  );
  if (e.packung) {
    (t['saatgut'] ??= []).push({
      id: e.packung,
      client_id: e.packung,
      sorte_id: e.sorte,
      kaufdatum: '2026-11-20',
      bestand_korn: 100,
      keimfaehigkeit_packung: 0.8,
      erfasst_am: '2026-11-20T10:00:00Z',
      ...o,
    });
    (t['v_keimrate'] ??= []).push({ saatgut_id: e.packung, gesaet: 0, gekeimt: 0, rate_geglaettet: 0.8 });
  } else {
    const id = uid('7e', e.nr);
    (t['vorrat_ereignis'] ??= []).push({
      id,
      client_id: id,
      sorte_id: e.sorte,
      saatgut_id: null,
      typ: 'aufgebraucht',
      gilt_ab: '2026-12-01T10:00:00.000Z',
      erfasst_am: '2026-12-01T10:00:00.000Z',
      ...o,
    });
  }
}

/** Ortsereignisse der Sätze im Teil «ereignis», den die nachgebildete REST-Schnittstelle für alle Ereignis-Teile liefert */
function ortsereignisseLiefern(t: Teile): void {
  t['ereignis'] = [...(t['ereignis'] ?? []), ...(t['ereignis_pflanzung'] ?? [])];
}

/** Regal R und Atlas AT mit Sollwerten und Pourpre (vorrätig) */
function grundstand(): Teile {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  for (const z of t['v_sollwert'] ?? [])
    if (z['sorte_id'] === SORTE_GENOVESER && z['phase'] === 'anzucht' && z['groesse'] === 'ec') {
      z['wert_min'] = 0.4;
      z['wert_max'] = 0.8;
    }
  basilikumSorte(t, {
    sorte: SORTE_POURPRE,
    name: 'Pourpre',
    nr: 8,
    packung: PACKUNG_POURPRE,
    soll: [
      soll(SORTE_POURPRE, 'anzucht', 'ph', 5.8, 6.5),
      soll(SORTE_POURPRE, 'anzucht', 'ec', 0.4, 0.8),
      soll(SORTE_POURPRE, 'wachstum', 'ph', 5.5, 6.5),
      soll(SORTE_POURPRE, 'wachstum', 'ec', 1.0, 1.6),
      soll(SORTE_POURPRE, 'wachstum', 'wassertemp', 18, 24),
    ],
  });
  return t;
}

/** Tims Fall: fünf Genoveser-Keimlinge in AT-1.1, gesät 2.1.2027 */
function timsAtlas(): Teile {
  const t = grundstand();
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2027-01-02',
    loecher: LOECHER_BELEGT,
    phase: 'keimung',
  });
  ortsereignisseLiefern(t);
  return t;
}

/** PA-AK6: fünf «Rotblatt» in Wachstum (EC 2.5–3.0), alle vorrätigen Sorten mit Wachstums-EC unter 2.0 (A5) */
function atlasOhneEmpfehlung(): Teile {
  const t = grundstand();
  basilikumSorte(t, {
    sorte: SORTE_ROTBLATT,
    name: 'Rotblatt',
    nr: 9,
    soll: ['anzucht', 'wachstum', 'bluete'].flatMap((phase) => [
      soll(SORTE_ROTBLATT, phase, 'ph', 5.5, 6.5),
      soll(SORTE_ROTBLATT, phase, 'ec', 2.5, 3.0),
    ]),
  });
  for (const sorte of [SORTE.lollo, SORTE.eichblatt, SORTE.ochsenherz, SORTE.cayenne, SORTE.rucola])
    (t['v_sollwert'] ??= []).push(
      soll(sorte, 'wachstum', 'ph', 5.8, 6.5),
      soll(sorte, 'wachstum', 'ec', 1.0, 1.6),
    );
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_ROTBLATT,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-01',
    loecher: LOECHER_BELEGT,
    phase: 'wachstum',
  });
  ortsereignisseLiefern(t);
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// PA-AK5 Tims Fall
// ---------------------------------------------------------------------------------------------------------------

test('PA-AK5 fünf gesäte Genoveser in AT-1.1: Basilikum ohne Aufklappen sichtbar, Pourpre in die Löcher 12, 13, 14, 17 gesät und gespeichert; Zeile nennt die Phase Wachstum', async ({
  page,
}) => {
  const m = await oeffnen(page, timsAtlas(), '/#/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await option(page, 'AT').click();
  await expect(option(page, 'AT')).toHaveAttribute('aria-pressed', 'true');

  // Schritt 1: Basilikum ohne Aufklappen sichtbar und empfohlen, nichts eingeklappt
  await expect(gemueseKachel(page, 'Basilikum')).toBeVisible();
  await expect(gemueseKachel(page, 'Basilikum')).toContainText('Empfohlen');
  await expect(gemueseKachel(page, 'Basilikum')).not.toContainText('Nicht empfohlen');
  await expect(anzeigenKnopf(page)).toHaveCount(0);
  await expect(page.getByText('Für 1.1 · gerechnet in der Phase Wachstum', { exact: true })).toBeVisible();
  await expect(page.getByText(/gerechnet am Umsetztag der Sorte/)).toHaveCount(0);
  await expect(hinweis(page)).toHaveCount(0);
  await ohneUeberlauf(page, 'Für 1.1 · gerechnet in der Phase Wachstum');
  await ohneWaagrechtesScrollen(page);

  // Basilikum › Pourpre: im Detail empfohlen, «Wählen und weiter»
  await sorteOeffnen(page, 'Basilikum', 'Pourpre');
  await expect(page.locator('.hv-saeen-sortekopf')).toContainText('Empfohlen');
  await expect(page.locator('.hv-saeen-sortekopf')).not.toContainText('Nicht empfohlen');
  await knopf(page, 'Wählen und weiter').click();

  // Schritt 2 «Ins Loch»: belegte Löcher nicht wählbar, Pourpre in 12, 13, 14, 17
  await expect(page.getByRole('heading', { level: 2, name: /Ins Loch/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Loch \d+,/ })).toHaveCount(17);
  for (const n of LOECHER_BELEGT) await expect(loch(page, n)).toHaveAttribute('aria-disabled', 'true');
  for (const n of LOECHER_POURPRE) {
    await loch(page, n).click();
    await expect(
      page.getByRole('button', { name: new RegExp(`^Loch ${n}, gewählt für Basilikum Pourpre`) }),
    ).toBeVisible();
  }
  await ohneWaagrechtesScrollen(page);
  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible({ timeout: 15_000 });

  // geschrieben: ein Satz Pourpre mit Direktsaat in AT-1.1, vier Pflanzungen «empfohlen», vier Ortsereignisse
  await expect.poll(() => zeilenVon(m, 'pflanzung').length, { timeout: 15_000 }).toBe(4);
  const saetze = zeilenVon(m, 'satz');
  expect(saetze).toHaveLength(1);
  expect(saetze[0]).toMatchObject({ sorte_id: SORTE_POURPRE, direktsaat_platz_id: PLATZ_AT });
  expect(saetze[0]?.['anzuchtort_platz_id'] ?? null).toBeNull();
  expect(zeilenVon(m, 'reservierung')).toEqual([]);
  const pflanzungen = zeilenVon(m, 'pflanzung');
  for (const p of pflanzungen) {
    expect(p['satz_id']).toBe(saetze[0]?.['id']);
    expect(p['einstufung']).toBe('empfohlen');
    expect(p['gruende'] ?? []).not.toContain('P2');
  }
  const orte = zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'verschieben');
  expect(orte).toHaveLength(4);
  const nachLoch = orte.map((e) => (e['daten'] as Zeile)['nach_loch_nr'] as number).sort((a, b) => a - b);
  expect(nachLoch).toEqual(LOECHER_POURPRE);
  for (const e of orte) {
    const n = (e['daten'] as Zeile)['nach_loch_nr'] as number;
    expect(e).toMatchObject({ netztopf_id: topfAt(n), daten: { nach_platz_id: PLATZ_AT, nach_loch_nr: n } });
    expect(pflanzungen.map((p) => p['id'])).toContain(e['pflanzung_id']);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// PA-AK6 Liste offen ohne Empfehlung
// ---------------------------------------------------------------------------------------------------------------

test('PA-AK6 alle Sorten Nicht empfohlen: Liste offen, kein Knopf «anzeigen», Hinweis mit häufigstem Grund und «Säen geht trotzdem.»', async ({
  page,
}) => {
  await oeffnen(page, atlasOhneEmpfehlung(), '/#/saeen');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await option(page, 'AT').click();
  await expect(option(page, 'AT')).toHaveAttribute('aria-pressed', 'true');
  // Ziel AT-1.1 gesetzt, die Passung ist gerechnet (Wortlaut der Zeile prüft PA-AK5)
  await expect(page.getByText(/^Für 1\.1 · gerechnet /)).toBeVisible();

  // alle Gemüse-Kacheln offen, jede «Nicht empfohlen» als Wort; kein Aufklappknopf
  for (const name of ['Basilikum', 'Chili', 'Petersilie', 'Rucola', 'Salat', 'Tomate']) {
    await expect(gemueseKachel(page, name)).toBeVisible();
    await expect(gemueseKachel(page, name)).toContainText('Nicht empfohlen');
  }
  await expect(anzeigenKnopf(page)).toHaveCount(0);
  // die aufgebrauchte Sorte der stehenden Pflanzen ist nicht wählbar
  await gemueseKachel(page, 'Basilikum').click();
  await expect(page.locator('.hv-sortenzeile-titel', { hasText: 'Rotblatt' })).toHaveCount(0);
  await knopf(page, 'Alle Gemüse').click();

  // Hinweis über der Liste: Kennung, häufigster Grund mit Anzahl, «Säen geht trotzdem.»
  const h = hinweis(page);
  await expect(h).toHaveCount(1);
  await expect(h).toContainText('Keine Sorte für 1.1 empfohlen');
  await expect(h).toContainText(
    'Häufigster Grund: pH oder EC passt nicht zu den stehenden Pflanzen (8 von 8). Säen geht trotzdem.',
  );
  await expect(h).not.toContainText('!');
  const hinweisBox = await h.boundingBox();
  const kachelBox = await gemueseKachel(page, 'Basilikum').boundingBox();
  expect(hinweisBox?.y ?? Infinity).toBeLessThan(kachelBox?.y ?? -Infinity);
  expect(hinweisBox?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((hinweisBox?.x ?? 0) + (hinweisBox?.width ?? 999)).toBeLessThanOrEqual(360);
  await ohneWaagrechtesScrollen(page);

  // Sortenwahl ohne Dialog: Salat › Lollo Rossa › «Wählen und weiter»
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('PA-AK6 eine Sorte empfohlen: übrige eingeklappt hinter «Nicht empfohlen (n) anzeigen»', async ({
  page,
}) => {
  // Gegenprobe im Regal wie saeen-passung.spec.ts: 3.3 leer, Kratky belüftet, nur Ochsenherz «Nicht empfohlen»
  const t = passungTeile();
  t['einstellung'] = saatWissen()['einstellung'] ?? [];
  await oeffnen(page, t, '/#/saeen?ziel=R-3.3&von=gefaess', ZB_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await expect(gemueseKachel(page, 'Salat')).toContainText('Empfohlen');
  await expect(knopf(page, 'Nicht empfohlen (1) anzeigen')).toBeVisible();
  await expect(gemueseKachel(page, 'Tomate')).toHaveCount(0);
  await expect(hinweis(page)).toHaveCount(0);
  await expect(page.getByText(/Säen geht trotzdem/)).toHaveCount(0);
  // im Regal bleibt die Zeile «am Umsetztag der Sorte» (Kratky-Direktsaat unverändert)
  await expect(page.getByText(/gerechnet in der Phase Wachstum/)).toHaveCount(0);
  await ohneWaagrechtesScrollen(page);
});
