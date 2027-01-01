// Lösungswechsel gekürzt (Issue #410, Plan 410 Testliste «E2E tests/e2e/wechsel-kurz.spec.ts»; LK-AK7, LK-AK8;
// Konzept v1.26 E61 R4.6, R2.2; Entscheid 0064). REST nachgebildet (tests/e2e/rest.ts), die lokale Datenbank wird
// nicht berührt. Feste Uhr mit page.clock, die während des ganzen Ablaufs steht: jede nächste Zeile muss ohne
// Vorstellen der Uhr abhakbar sein (keine Wartezeit, kein Timer). 360 × 640 und Europe/Zurich aus der Konfiguration.
// Keine Personendaten, keine Claude API.
//
// Fixtures:
// - LK-AK7: Anlage Atlas aus tests/unit/atlas-fixture.ts (atlasSaatTeile, atlasSollwerte, atlasSatz): AT-1.1 DWC 8 l,
//   9 × Basilikum «Genoveser» in Loch 1 bis 9, gesät 30.12.2026, alle in der Keimung; Uhr Sa 9.1.2027 09:00 Zürich.
// - LK-AK8: Regal R aus tests/fixtures/ansatz.ts (2.3 DWC 9 l, Micro 7.0, Grow 10.5, Bloom 3.5 ml, Teil-Dosis 100 %);
//   Uhr 12.1.2027 18:30 Zürich.
//
// Erwartete Oberfläche (Plan 410 «Schnittstellen», vom Testentwickler festgelegt, wo offen):
// - Atlas nur Keimlinge: Zeilen 1, 2, 4, 12, 17; Zeile 4 «Gerechnet für: 9 × Basilikum Keimung, ohne Dünger»; Karte
//   «Rechnung» mit «Nur Keimlinge: Frischwasser ohne Dünger»; Abschluss mit «Endmessung EC 0.50, ohne Dünger angesetzt».
// - Mit Dünger: Zeilen 1, 2, 4, 5, 7, 9, 12, 14, 15, 17; kein role="timer", kein «Umrühren», kein «warten», kein
//   «danach Messbecher spülen».
// - «Menge ändern» öffnet den Ziffernblock mit dem Sollwert als Start; die erste Ziffer ersetzt ihn, «Übernehmen»
//   übernimmt die Menge; die Zeile zeigt «Ist 0.0 ml».
// - Mess-Zeilen 14 und 17 führen über «Messen» in die Messmaske (#/messen/<Code>?zeile=n) und nach «Speichern» zurück.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ansatzTeile, LAUFEND, laufenderWechsel, um } from '../fixtures/ansatz.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import {
  atlasSaatTeile,
  atlasSatz,
  atlasSollwerte,
  PLATZ_AT,
  SORTE_GENOVESER,
} from '../unit/atlas-fixture.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

/** Sa 9.1.2027 09:00 Zürich (Plan 410 Testliste) */
const ATLAS_JETZT = new Date('2027-01-09T08:00:00.000Z');
const SPUELHINWEIS = 'danach Messbecher spülen';

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
}

async function oeffnen(page: Page, start: Teile, pfad: string, uhr: Date): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: structuredClone(start), geschrieben: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        // Default der Spalte status wie in der Datenbank
        const zeile = tabelle === 'naehrloesungsansatz' ? { status: 'laufend', ...z } : z;
        zeileAufnehmen(m.daten, tabelle, zeile, uhr);
      }
    },
    () => undefined,
    () => undefined,
  );
  await page.clock.setFixedTime(uhr);
  await page.goto(pfad);
  return m;
}

/** Atlas AT-1.1 mit 9 × Basilikum in der Keimung (Loch 1 bis 9) */
function atlasKeimlinge(): Teile {
  const t = atlasSollwerte(atlasSaatTeile(ATLAS_JETZT));
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-30',
    loecher: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    phase: 'keimung',
  });
  return t;
}

const taste = (ort: Page | Locator, name: string) => ort.getByRole('button', { name, exact: true });
const zeilen = (page: Page) => page.locator('ol.hv-checklist li.hv-check-row');
const zeile = (page: Page, nr: number) =>
  zeilen(page).filter({ has: page.locator('.hv-check-nr', { hasText: new RegExp(`^${String(nr)}$`) }) });
const abhaken = (page: Page, nr: number) => taste(page, `Zeile ${nr} abhaken`);
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const schrittNr = (m: Mitschnitt) => zeilenVon(m, 'ansatz_schritt').map((z) => Number(z['nr']));

async function listeMit(page: Page, nummern: number[]): Promise<void> {
  await expect(page.locator('main[data-density="regal"]')).toBeVisible({ timeout: 15_000 });
  await expect(zeilen(page).first()).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(async () =>
      (await zeilen(page).locator('.hv-check-nr').allInnerTexts()).map((x) => Number(x.trim())),
    )
    .toEqual(nummern);
}

/** keine Wartezeit: kein Timer, nichts von Umrühren, Warten oder Spülen */
async function ohneWartezeit(page: Page): Promise<void> {
  await expect(page.getByRole('timer')).toHaveCount(0);
  const main = page.locator('main');
  await expect(main).not.toContainText(/umrühren/i);
  await expect(main).not.toContainText(/min warten|Wartezeit/i);
  await expect(main).not.toContainText(SPUELHINWEIS);
}

/** Haken der aktiven Zeile sofort (Uhr steht), danach ist die Zeile erledigt */
async function haken(page: Page, nr: number): Promise<void> {
  await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'aktiv', { timeout: 15_000 });
  await expect(abhaken(page, nr)).toBeEnabled();
  await abhaken(page, nr).click();
  await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'erledigt');
}

/** Haken der Zeile 17: danach ersetzt die Karte «Wechsel abgeschlossen» die Liste */
async function abschliessen(page: Page): Promise<void> {
  await expect(abhaken(page, 17)).toBeEnabled();
  await abhaken(page, 17).click();
  await expect(page.getByRole('heading', { name: 'Wechsel abgeschlossen' })).toBeVisible({ timeout: 15_000 });
}

/** Mess-Zeile: «Messen», pH, EC und °C tippen, «Speichern» (bei Sprung «Ja, speichern»), zurück zur Abhakliste */
async function messen(page: Page, nr: number, code: string, folgen: [string, string, string]): Promise<void> {
  await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'aktiv', { timeout: 15_000 });
  const link = zeile(page, nr)
    .getByRole('link', { name: 'Messen', exact: true })
    .or(zeile(page, nr).getByRole('button', { name: 'Messen', exact: true }))
    .first();
  await link.click();
  await expect(page).toHaveURL(
    new RegExp(`#/messen/${code.replace(/[.-]/g, '\\$&')}\\?zeile=${String(nr)}$`),
  );
  await expect(page.getByRole('button', { name: /^EC( |$)/ })).toBeVisible({ timeout: 15_000 });
  for (const folge of folgen)
    for (const zeichen of folge) {
      await taste(page, `Ziffer ${zeichen}`).click();
      await page.waitForTimeout(120);
    }
  await taste(page, 'Speichern').click();
  const ja = taste(page, 'Ja, speichern');
  const zurueck = page.locator('ol.hv-checklist');
  await expect(ja.or(zurueck).first()).toBeVisible({ timeout: 15_000 });
  if (await ja.isVisible()) await ja.click();
  await expect(page).toHaveURL(new RegExp(`#/ansatz/${code.replace(/[.-]/g, '\\$&')}$`), { timeout: 15_000 });
  await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'aktiv', { timeout: 15_000 });
}

test('LK-AK7 Atlas nur Keimlinge: Zeile 1 bis Abschluss ohne Dünger und ohne Wartezeit', async ({ page }) => {
  const m = await oeffnen(page, atlasKeimlinge(), '/#/ansatz/AT-1.1', ATLAS_JETZT);
  await listeMit(page, [1, 2, 4, 12, 17]);
  await expect(page.locator('main')).toContainText('Nur Keimlinge: Frischwasser ohne Dünger');
  await expect(zeile(page, 4)).toContainText('Gerechnet für: 9 × Basilikum Keimung, ohne Dünger');
  for (const name of ['Micro', 'Grow', 'Bloom', 'Kontrollmessung', 'Restdosis'])
    await expect(page.locator('ol.hv-checklist'), name).not.toContainText(name);
  await ohneWartezeit(page);

  // Zeilen 1, 2, 4 und 12 ohne Vorstellen der Uhr
  for (const nr of [1, 2, 4]) await haken(page, nr);
  await expect(zeile(page, 12)).toHaveAttribute('data-zustand', 'aktiv');
  await haken(page, 12);
  await ohneWartezeit(page);

  // Zeile 17 sofort: Endmessung pH 6.00, EC 0.50, 20.0 °C
  await messen(page, 17, 'AT-1.1', ['600', '050', '200']);
  await abschliessen(page);
  // Plan 410 «Schnittstellen»: «Endmessung EC 0.50, ohne Dünger angesetzt» (die Einheit wie bisher erlaubt)
  await expect(page.locator('main')).toContainText(/Endmessung EC 0\.50( mS\/cm)?, ohne Dünger angesetzt/, {
    timeout: 15_000,
  });

  // gesendet: Kopf mit Dosis 0, keine Düngerposition, nur Schritte der fünf Zeilen
  await expect.poll(() => zeilenVon(m, 'naehrloesungsansatz').length).toBeGreaterThanOrEqual(1);
  const kopf = zeilenVon(m, 'naehrloesungsansatz').find((z) => z['typ'] === 'neuansatz') as Zeile;
  expect(kopf, 'Kopf des Neuansatzes').toBeDefined();
  expect(Number(kopf['dosis_verwendet_ml_l'])).toBe(0);
  expect(Number(kopf['ec_erwartet_teildosis'])).toBe(0.5);
  const produkte = zeilenVon(m, 'ansatz_position').map((p) => String(p['produkt_id']));
  expect(
    produkte.filter((p) => !p.startsWith('ph_minus')),
    'keine Düngerposition',
  ).toEqual([]);
  await expect.poll(() => schrittNr(m)).toEqual(expect.arrayContaining([12]));
  for (const nr of [5, 7, 9, 10, 11, 13, 14, 15, 16]) expect(schrittNr(m), `Schritt ${nr}`).not.toContain(nr);
});

test('LK-AK8 Regal 2.3 mit Dünger ohne Wartezeit bis Abschluss; Menge ändern, 0, Übernehmen ergibt Ist 0.0 ml', async ({
  page,
}) => {
  const m = await oeffnen(page, ansatzTeile(), '/#/ansatz/R-2.3', um('18:30'));
  await listeMit(page, [1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
  await ohneWartezeit(page);
  for (const nr of [1, 2, 4]) await haken(page, nr);

  // Micro: «Menge ändern», Ziffer 0 ersetzt den Startwert 7.0, ohne «leeren»
  await expect(zeile(page, 5)).toHaveAttribute('data-zustand', 'aktiv');
  await expect(zeile(page, 5)).toContainText('7.0 ml');
  await taste(zeile(page, 5), 'Menge ändern').click();
  const block = page.getByRole('group', { name: 'Ziffernblock' });
  await expect(block).toBeVisible();
  await page.waitForTimeout(120);
  await taste(block, 'Ziffer 0').click();
  await page.waitForTimeout(120);
  await taste(page, 'Übernehmen').click();
  await expect(zeile(page, 5)).toContainText('Ist 0.0 ml');
  await haken(page, 5);
  await expect.poll(() => zeilenVon(m, 'ansatz_schritt').filter((z) => Number(z['nr']) === 5).length).toBe(1);
  const micro = zeilenVon(m, 'ansatz_schritt').find((z) => Number(z['nr']) === 5) as Zeile;
  expect(Number(micro['ist_ml'])).toBe(0);

  // Grow, Bloom, dann pH sofort (keine Zeilen 10, 11)
  for (const nr of [7, 9]) await haken(page, nr);
  await expect(zeile(page, 12)).toHaveAttribute('data-zustand', 'aktiv');
  await ohneWartezeit(page);
  await haken(page, 12);

  // Kontrollmessung sofort (keine Zeile 13), Restdosis, Endmessung sofort (keine Zeile 16)
  await messen(page, 14, 'R-2.3', ['620', '120', '200']);
  await haken(page, 14);
  await expect(zeile(page, 15)).toHaveAttribute('data-zustand', 'aktiv');
  for (let i = 0; i < 4; i += 1) {
    if ((await zeile(page, 15).getAttribute('data-zustand')) === 'erledigt') break;
    await expect(abhaken(page, 15)).toBeEnabled();
    await abhaken(page, 15).click();
  }
  await expect(zeile(page, 15)).toHaveAttribute('data-zustand', 'erledigt');
  await ohneWartezeit(page);
  await messen(page, 17, 'R-2.3', ['620', '120', '200']);
  await abschliessen(page);
  await expect(page.locator('main')).toContainText('Endmessung EC 1.20', { timeout: 15_000 });

  await expect.poll(() => schrittNr(m)).toEqual(expect.arrayContaining([5, 7, 9, 12, 14, 15]));
  for (const nr of [10, 11, 13, 16]) expect(schrittNr(m), `Schritt ${nr}`).not.toContain(nr);
  expect(
    zeilenVon(m, 'ansatz_schritt').filter((z) => ['umruehren', 'timer'].includes(String(z['schritt']))),
  ).toEqual([]);
});

// ---------------------------------------------------------------------------------------------------------------
// LK-AK5 Wechsel, die vor dem Update begonnen wurden (Runde 1, Prüferbefund «Maskenweg alter Stand»)
// ---------------------------------------------------------------------------------------------------------------

/** Neuansatz AT-1.1 vor dem Update: Kopf mit Dosis 6.0 ml/l (Anzucht 1 : 1 : 1), Zeilen 1 bis 10, Ist 0 in 5, 7, 9 */
const ALT_ANSATZ = uid('41', 410);
const altZeit = (nr: number) => new Date(ATLAS_JETZT.getTime() - (40 - nr) * 60_000).toISOString();
const ALT_SCHRITT: Readonly<Record<number, string>> = {
  1: 'absaugen',
  2: 'frischwasser',
  4: 'gerechnet_fuer',
  5: 'micro',
  7: 'grow',
  9: 'bloom',
  10: 'umruehren',
};
const altSchrittId = (nr: number) => uid('4b', 400 + nr);

function atlasMitAltemWechsel(): Teile {
  const t = atlasKeimlinge();
  (t['naehrloesungsansatz'] ??= []).push({
    id: ALT_ANSATZ,
    client_id: ALT_ANSATZ,
    platz_id: PLATZ_AT,
    typ: 'neuansatz',
    status: 'laufend',
    begonnen_am: altZeit(1),
    gilt_ab: altZeit(1),
    abgeschlossen_am: null,
    timer_ende: null,
    volumen_l: 8,
    dosis_hersteller_ml_l: 3,
    dosis_verwendet_ml_l: 6.0,
    teil_dosis: 1,
    ec_wasser: 0.5,
    ziel_ec_vorschlag: 0.9,
    ziel_ec_gewaehlt: 0.9,
    ec_erwartet_teildosis: 0.9,
    kontrollmessung_id: null,
    endmessung_id: null,
    gerechnet_fuer: [],
    schnappschuss: {},
    stadium_vorschlag: 'echte_blaetter',
    stadium_gewaehlt: 'echte_blaetter',
    storniert_am: null,
  });
  for (const nr of [1, 2, 4, 5, 7, 9, 10]) {
    const zugabe = [5, 7, 9].includes(nr);
    (t['ansatz_schritt'] ??= []).push({
      id: altSchrittId(nr),
      client_id: altSchrittId(nr),
      ansatz_id: ALT_ANSATZ,
      nr,
      schritt: ALT_SCHRITT[nr],
      erledigt_am: altZeit(nr),
      soll_ml: zugabe ? 16 : null,
      // PostgREST liefert numeric als Text
      ist_ml: zugabe ? '0' : null,
      storniert_am: null,
    });
  }
  return t;
}

/**
 * Lokaler Stand aus der App vor dem Update (ohne Merker ohneDuenger): alle 14 Zeilen 1 bis 17 mit den Timerzeilen
 * 11, 13, 16 (timerMin 15), Zeilen bis `bisNr` erledigt, Zugaben mit `ist` ml (sonst Soll), Kopf geschrieben.
 */
function alterStand(e: {
  platz: string;
  code: string;
  ansatzId: string;
  bisNr: number;
  volumen: number;
  soll: [number, number, number];
  ist?: number;
  dosis: number;
}): Zeile {
  const [micro, grow, bloom] = e.soll;
  const defs: [number, string, Zeile?][] = [
    [1, 'absaugen'],
    [2, 'frischwasser'],
    [4, 'gerechnet_fuer'],
    [5, 'micro', { sollMl: micro, zugabe: 'Micro' }],
    [7, 'grow', { sollMl: grow, zugabe: 'Grow' }],
    [9, 'bloom', { sollMl: bloom, zugabe: 'Bloom' }],
    [10, 'umruehren'],
    [11, 'timer', { timerMin: 15 }],
    [12, 'ph_einstellen'],
    [13, 'timer', { timerMin: 15 }],
    [14, 'kontrollmessung'],
    [15, 'restdosis', { sollMl: 0, teilschritte: [] }],
    [16, 'timer', { timerMin: 15 }],
    [17, 'endmessung'],
  ];
  const zeilen = defs.map(([nr, schritt, extra]) => {
    const z: Zeile = { nr, schritt, aufzuege: 1, aufzuegeErledigt: 0, begonnen: false, ...(extra ?? {}) };
    if (nr <= e.bisNr) {
      z['erledigtAm'] = altZeit(nr);
      z['aufzuegeErledigt'] = 1;
      if (z['zugabe']) {
        z['istMl'] = e.ist ?? z['sollMl'];
        z['begonnen'] = true;
      }
      if (nr >= 4) z['schrittClientId'] = altSchrittId(nr);
    }
    return z;
  });
  const d = e.dosis;
  return {
    version: 1,
    id: `abhakliste:${e.platz}`,
    art: 'abhakliste',
    platzId: e.platz,
    code: e.code,
    ansatzId: e.ansatzId,
    begonnenAm: altZeit(1),
    zeilen,
    letzteAktionAm: altZeit(e.bisNr),
    kopfGeschrieben: true,
    volumen: e.volumen,
    ausstehend: [],
    rechnung: {
      art: 'ergebnis',
      stadium: 'echte_blaetter',
      dosisHersteller: { grow: 100, micro_hard_water: 100, bloom: 100 },
      dosisVerwendet: { grow: d, micro_hard_water: d, bloom: d },
      ecSoll: 120,
      ecZiel: 120,
      skaliert: false,
      gekappt: false,
      kontrolleFolgetag: false,
      teilDosis: 100,
      mengen: { grow: grow * 10, micro_hard_water: micro * 10, bloom: bloom * 10 },
      mengenTeil: { grow: grow * 10, micro_hard_water: micro * 10, bloom: bloom * 10 },
      messmittel: {},
      ecErwartetTeil: 120,
      rundungsabweichungEc: 0,
      hinweise: [],
    },
    messungen: {},
  };
}

/** Stand in IndexedDB «hydrovisor», Speicher «ablaeufe» legen (App vorher einmal geöffnet), dann Pfad öffnen */
async function lokalLegen(page: Page, stand: Zeile, pfad: string): Promise<void> {
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  await page.evaluate(async (eintrag) => {
    await new Promise<void>((ok, nein) => {
      const a = indexedDB.open('hydrovisor', 2);
      a.onupgradeneeded = () => {
        const db = a.result;
        if (!db.objectStoreNames.contains('ablaeufe')) db.createObjectStore('ablaeufe', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('buendel')) db.createObjectStore('buendel', { keyPath: 'id' });
      };
      a.onsuccess = () => {
        const tx = a.result.transaction('ablaeufe', 'readwrite');
        tx.objectStore('ablaeufe').put(eintrag);
        tx.oncomplete = () => {
          a.result.close();
          ok();
        };
        tx.onerror = () => nein(tx.error);
      };
      a.onerror = () => nein(a.error);
    });
  }, stand);
  await page.goto(pfad);
  await page.reload();
}

/** Atlas: 12 sofort, Messmaske 17, Abschluss; gesendet nur Schritte 12 und 17 im alten Ansatz, keine Position */
async function atlasAltBisAbschluss(page: Page, m: Mitschnitt): Promise<void> {
  await listeMit(page, [1, 2, 4, 12, 17]);
  await expect(zeile(page, 12)).toHaveAttribute('data-zustand', 'aktiv');
  for (const nr of [1, 2, 4]) await expect(zeile(page, nr)).toHaveAttribute('data-zustand', 'erledigt');
  await expect(page.locator('ol.hv-checklist')).not.toContainText('Restdosis');
  await ohneWartezeit(page);
  const vorher = m.geschrieben.length;
  await haken(page, 12);
  await messen(page, 17, 'AT-1.1', ['600', '050', '200']);
  await abschliessen(page);
  await expect(page.locator('main')).toContainText('ohne Dünger angesetzt');

  const neu = () => m.geschrieben.slice(vorher);
  const schritte = () =>
    neu()
      .filter(([t]) => t === 'ansatz_schritt')
      .map(([, z]) => z);
  await expect
    .poll(() =>
      schritte()
        .map((z) => Number(z['nr']))
        .sort((a, b) => a - b),
    )
    .toEqual([12, 17]);
  expect(
    schritte().every((z) => z['ansatz_id'] === ALT_ANSATZ),
    'gleicher Ansatz',
  ).toBe(true);
  expect(neu().filter(([t]) => t === 'ansatz_position')).toEqual([]);
  // kein zweiter Kopf: ein allfällig geschriebener Kopf ist der alte Ansatz
  expect(
    neu()
      .filter(([t]) => t === 'naehrloesungsansatz')
      .every(([, z]) => (z['id'] ?? z['client_id']) === ALT_ANSATZ),
  ).toBe(true);
}

test('LK-AK5 alter lokaler Stand AT-1.1 (1 bis 10, Ist 0 in 5, 7, 9, Timer offen, Kopf-Dosis > 0): Liste 1, 2, 4, 12, 17, über 12 und Messmaske 17 bis Abschluss', async ({
  page,
}) => {
  const m = await oeffnen(page, atlasMitAltemWechsel(), '/#/info', ATLAS_JETZT);
  const stand = alterStand({
    platz: PLATZ_AT,
    code: 'AT-1.1',
    ansatzId: ALT_ANSATZ,
    bisNr: 10,
    volumen: 800,
    soll: [16, 16, 16],
    ist: 0,
    dosis: 200,
  });
  await lokalLegen(page, stand, '/#/ansatz/AT-1.1');
  await atlasAltBisAbschluss(page, m);
});

test('LK-AK5 gleicher alter Wechsel AT-1.1 nur aus dem Bündel (anderes Gerät): Liste 1, 2, 4, 12, 17 bis Abschluss', async ({
  page,
}) => {
  const m = await oeffnen(page, atlasMitAltemWechsel(), '/#/heute', ATLAS_JETZT);
  await expect(
    page.getByText(/AT-1\.1 Wechsel läuft · Zeile 12|1\.1 Wechsel läuft · Zeile 12/).first(),
  ).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('main')).not.toContainText('weiter ab');
  await page.goto('/#/ansatz/AT-1.1');
  await atlasAltBisAbschluss(page, m);
});

test('LK-AK5 alter lokaler Stand Regal 2.3 offen auf 13 (mit Dünger): 14 aktiv, Messmaske ordnet zu, 14 abhakbar, danach 15', async ({
  page,
}) => {
  // Bündel: Kopf und Schritte bis 12 aus tests/fixtures/ansatz.ts; lokal der alte Stand mit offener Timerzeile 13
  const m = await oeffnen(page, laufenderWechsel(ansatzTeile(), 12), '/#/info', um('19:30'));
  const stand = alterStand({
    platz: platzId('2.3'),
    code: 'R-2.3',
    ansatzId: LAUFEND,
    bisNr: 12,
    volumen: 900,
    soll: [7, 10.5, 3.5],
    dosis: 233,
  });
  await lokalLegen(page, stand, '/#/ansatz/R-2.3');
  await listeMit(page, [1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
  await expect(zeile(page, 14)).toHaveAttribute('data-zustand', 'aktiv');
  await ohneWartezeit(page);
  const vorher = m.geschrieben.length;
  await messen(page, 14, 'R-2.3', ['620', '120', '200']);
  await haken(page, 14);
  await expect(zeile(page, 15)).toHaveAttribute('data-zustand', 'aktiv');
  // die Kontrollmessung hängt am laufenden Ansatz, Schritt 14 ebenso
  await expect
    .poll(
      () =>
        m.geschrieben.slice(vorher).filter(([t, z]) => t === 'ansatz_schritt' && Number(z['nr']) === 14)
          .length,
    )
    .toBe(1);
  const neu = m.geschrieben.slice(vorher);
  const kontrolle = neu.find(([t, z]) => t === 'messung' && z['messart'] === 'kontrolle_ansatz')?.[1];
  expect(kontrolle?.['ansatz_id']).toBe(LAUFEND);
  expect(neu.find(([t, z]) => t === 'ansatz_schritt' && Number(z['nr']) === 14)?.[1]?.['ansatz_id']).toBe(
    LAUFEND,
  );
  for (const nr of [10, 11, 13])
    expect(neu.filter(([t, z]) => t === 'ansatz_schritt' && Number(z['nr']) === nr)).toEqual([]);
});
