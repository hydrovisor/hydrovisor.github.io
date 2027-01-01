// Station in «Gefäss ändern» setzen und beim Säen melden (Issue #405, Plan 405 Testliste E2E; ST-AK7, ST-AK8, dazu
// die Sperre aus ST-AK6 in der Maske). REST und Auth nachgebildet (tests/e2e/rest.ts), keine Demo-Daten nötig; feste
// Uhr 2027-01-07T08:00:00Z (Do 7.1. 09:00 Zürich), 360 × 640, Thema Hell. Keine Personendaten.
//
// Erwartete Oberfläche (Plan 405 «Signaturen und Datenfluss», «Texte»):
// - #/gefaess/R-4.2/aendern (Schreibtisch): Checkbox «Feste Dosis (Station)» nur bei gewählter Betriebsart
//   Konstantpegel (Radio «DWC» blendet sie aus, «Konstantpegel» wieder ein); «Speichern» sendet Storno der Belegung,
//   geschlossene Kopie und neue Zeile mit feste_dosis true sowie den Storno der eigenen Töpfe (80 mm); Fehler der
//   Prüfung als Notice unter dem Schalter, dann wird nichts gesendet.
// - Säen Schritt 2: ohne Station Notice «Keine Station in dieser Anlage: …» statt «frei 0 von 0»; mit Station die Zeile
//   «Station am TT.MM.: … von 8 (8 cm)»; «Säen speichern» bleibt möglich.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { gefaessId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import { ANLAGE_R, aufStation, netztopfPlatz, saatTeile, SORTE } from '../fixtures/saeen.ts';
import { sichtenNachrechnen, stornoAufnehmen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';
import { sorteWaehlen } from './sortenwahl-hilfe.ts';

test.use({ viewport: { width: 360, height: 640 } });

const JETZT = new Date('2027-01-07T08:00:00Z');
const OHNE_STATION =
  'Keine Station in dieser Anlage: Keimlinge bleiben bis zum Umsetzen in der Box. Station einrichten: Gefäss ändern, «Feste Dosis (Station)».';
const ALLE_STATIONEN = ['4.1', '4.2', '4.3', '4.4', '4.5'];
/** eigene Töpfe 4.2.1 bis 4.2.4 (80 mm) des Zielgefässes 4.2 */
const TOEPFE_42 = [1, 2, 3, 4].map((n) => uid('31', 200 + n));

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  stornos: [string, string][];
}

async function mitDaten(page: Page, start: Teile, pfad: string): Promise<Mitschnitt> {
  const m: Mitschnitt = { daten: sichtenNachrechnen(structuredClone(start)), geschrieben: [], stornos: [] };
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
      sichtenNachrechnen(m.daten);
      m.daten['v_netztopf_platz'] = netztopfPlatz(m.daten);
    },
    (tabelle, clientId) => {
      m.stornos.push([tabelle, clientId]);
      stornoAufnehmen(m.daten, tabelle, clientId, JETZT);
      sichtenNachrechnen(m.daten);
      m.daten['v_netztopf_platz'] = netztopfPlatz(m.daten);
    },
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto(pfad);
  return m;
}

const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const knopf = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const schalter = (page: Page) => page.getByRole('checkbox', { name: 'Feste Dosis (Station)' });

/** Regal R zum Säen am 7.1. (ohne Satz in 2.3); 4.2 als Zielgefäss ohne feste Dosis mit eigenen Töpfen */
function mitZielgefaess42(): Teile {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  for (const g of t['gefaess'] ?? []) if (g['platz_id'] === platzId('4.2')) g['feste_dosis'] = false;
  TOEPFE_42.forEach((id, i) =>
    (t['netztopf'] ??= []).push({
      id,
      client_id: id,
      anlage_id: ANLAGE_R,
      kennung: `4.2.${i + 1}`,
      groesse_mm: 80,
      heim_platz_id: platzId('4.2'),
      heim_loch_nr: i + 1,
      aktiv: true,
      storniert_am: null,
    }),
  );
  t['v_netztopf_platz'] = netztopfPlatz(t);
  return t;
}

/** Regal R ohne jede Station (alle Gefässe ohne feste Dosis) */
function ohneStation(): Teile {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  const plaetze = new Set(ALLE_STATIONEN.map((k) => platzId(k)));
  for (const g of t['gefaess'] ?? []) if (plaetze.has(String(g['platz_id']))) g['feste_dosis'] = false;
  return t;
}

test('ST-AK7 Schalter nur bei Konstantpegel, einschalten, speichern, Säen zeigt 8 cm mit 8 Plätzen', async ({
  page,
}) => {
  const m = await mitDaten(page, mitZielgefaess42(), '/#/gefaess/R-4.2/aendern');
  await expect(schalter(page)).toBeVisible({ timeout: 15_000 });
  await expect(schalter(page)).not.toBeChecked();

  // Schalter nur bei Konstantpegel
  await page.getByRole('radio', { name: 'DWC', exact: true }).check();
  await expect(schalter(page)).toHaveCount(0);
  await page.getByRole('radio', { name: 'Konstantpegel', exact: true }).check();
  await expect(schalter(page)).toBeVisible();

  await schalter(page).check();
  await knopf(page, 'Speichern').click();

  // Storno der Belegung und der vier eigenen Töpfe; neue Belegung mit fester Dosis ab jetzt
  await expect.poll(() => m.stornos.filter(([t]) => t === 'netztopf').length).toBe(4);
  expect(m.stornos.filter(([t]) => t === 'gefaess').map(([, id]) => id)).toEqual([gefaessId('4.2')]);
  expect(
    m.stornos
      .filter(([t]) => t === 'netztopf')
      .map(([, id]) => id)
      .sort(),
  ).toEqual([...TOEPFE_42].sort());
  const belegung = zeilenVon(m, 'gefaess').find((g) => g['gueltig_bis'] === null);
  expect(belegung).toMatchObject({
    platz_id: platzId('4.2'),
    betriebsart: 'konstantpegel',
    feste_dosis: true,
  });
  expect(zeilenVon(m, 'netztopf')).toEqual([]);
  expect(zeilenVon(m, 'ereignis').filter((e) => e['typ'] === 'box_deckel_tausch')).toEqual([]);

  // Säen mit Chili (8 cm) aus A3: die Station zählt jetzt 8 Plätze 8 cm
  await page.goto('/#/saeen?box=R-A3');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Chili', 'Cayenne', (ziel) => ziel.click(), { weiter: true });
  await expect(page.getByText(/Station am \d+\.\d+\.: frei .*\d+ von 8 \(8 cm\)/)).toBeVisible();
  await expect(page.getByText(/Keine Station/)).toHaveCount(0);
});

test('ST-AK8 Säen ohne Station bei 360 × 640: Meldung, kein «von 0», kein waagrechtes Scrollen, «Säen speichern» sendet', async ({
  page,
}) => {
  const m = await mitDaten(page, ohneStation(), '/#/saeen?box=R-A1');
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', (ziel) => ziel.click(), { weiter: true });

  const meldung = page.locator('main').getByText(OHNE_STATION);
  await expect(meldung).toHaveCount(1);
  await expect(meldung).toBeVisible();
  await expect(page.getByText(/von 0/)).toHaveCount(0);
  await expect(page.getByText(/Station am /)).toHaveCount(0);
  await expect(page.getByText(/Zu wenig Platz/)).toHaveCount(0);
  await expect(page.getByText(/kein Saatdatum|Genug Platz bei Saat/)).toHaveCount(0);

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
  const axe = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(' ')).join(', ')}`)).toEqual(
    [],
  );

  await expect(knopf(page, 'Säen speichern')).toBeEnabled();
  await knopf(page, 'Säen speichern').click();
  await expect(page.getByText(/Gespeichert: 1 Satz/)).toBeVisible();
  await expect.poll(() => zeilenVon(m, 'pflanzvorgang').length).toBe(1);
  expect(zeilenVon(m, 'satz').map((s) => s['anzuchtort_platz_id'])).toEqual([platzId('A1')]);
});

test('ST-AK6 Pflanze auf der Station: Maske nennt Grund und nächsten Schritt, nichts wird gesendet', async ({
  page,
}) => {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  aufStation(t, {
    satzNr: 50,
    sorteId: SORTE.lollo,
    saatdatum: '2027-01-02',
    loecher: [
      ['4.4', 1],
      ['4.4', 2],
    ],
  });
  const m = await mitDaten(page, t, '/#/gefaess/R-4.4/aendern');
  await expect(schalter(page)).toBeChecked({ timeout: 15_000 });
  await schalter(page).uncheck();
  await knopf(page, 'Speichern').click();
  await expect(
    page.getByText('Station umschalten gesperrt: zuerst umsetzen oder beenden (Salat Lollo Rossa im Gefäss)'),
  ).toBeVisible();
  expect(m.stornos).toEqual([]);
  expect(m.geschrieben).toEqual([]);
});
