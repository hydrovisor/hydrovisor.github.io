// Leeren Topf von der Station zurückstellen und Sperre beim Neuerfassen (Issue #414, Plan 414; ZS-AK5, ZS-AK6). REST
// und Auth nachgebildet, keine Demo-Daten nötig; verschiebTeile() mit beendetem Ochsenherz im Topf 2.1.2 auf 4.2 Loch 1,
// feste Uhr 19.1.2027, 360 × 640. Keine Personendaten.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { netztopfId, platzId, uid, type Teile } from '../fixtures/regal.ts';
import {
  sichtenNachrechnen,
  stornoAufnehmen,
  umsetzSichtenNachrechnen,
  zeileAufnehmen,
} from '../fixtures/sichten.ts';
import { TOMATE, UMSETZ_JETZT, verschiebTeile } from '../fixtures/umsetzen.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

test.use({ viewport: { width: 360, height: 640 } });

const nachrechnen = (t: Teile) => umsetzSichtenNachrechnen(sichtenNachrechnen(t));

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Record<string, unknown>][];
  storniert: [string, string][];
}

async function mitDaten(page: Page, pfad: string, dazu: Record<string, unknown>[]): Promise<Mitschnitt> {
  const daten = verschiebTeile();
  dazu.forEach((felder, i) => {
    const id = uid('5e', 900 + i);
    const giltAb = new Date(UMSETZ_JETZT.getTime() - 3_600_000).toISOString();
    zeileAufnehmen(daten, 'ereignis', { id, client_id: id, gilt_ab: giltAb, ...felder }, UMSETZ_JETZT);
  });
  const m: Mitschnitt = { daten: nachrechnen(daten), geschrieben: [], storniert: [] };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => m.daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        m.geschrieben.push([tabelle, z]);
        zeileAufnehmen(m.daten, tabelle, z, UMSETZ_JETZT);
      }
      nachrechnen(m.daten);
    },
    (tabelle, clientId) => {
      m.storniert.push([tabelle, clientId]);
      stornoAufnehmen(m.daten, tabelle, clientId, UMSETZ_JETZT);
      nachrechnen(m.daten);
    },
  );
  await page.clock.install({ time: UMSETZ_JETZT });
  await page.goto(pfad);
  return m;
}

const AUSFALL = { typ: 'abschluss', pflanzung_id: TOMATE, daten: { grund: 'ausfall' } };
const loch = (page: Page, n: number) => page.getByRole('button', { name: new RegExp(`^Loch ${n},`) });
const leiste = (page: Page) => page.getByRole('region', { name: 'Auswahl', exact: true });

test('ZS-AK5 Station 4.2: Loch antippen, «Zurückstellen» schreibt ein Ereignis, «Rückgängig» storniert es', async ({
  page,
}) => {
  const m = await mitDaten(page, '/#/gefaess/R-4.2', [AUSFALL]);
  await loch(page, 1).click();
  await expect(leiste(page).getByText('Leerer Topf: gehört in 2.1 Loch 2')).toBeInViewport({ ratio: 1 });
  const taste = leiste(page).getByRole('button', { name: 'Zurückstellen', exact: true });
  await expect(taste).toBeInViewport({ ratio: 1 });
  expect((await new AxeBuilder({ page }).include('.hv-wuerfelleiste').analyze()).violations).toEqual([]);
  await taste.click();

  await expect(page.getByText('Topf 2.1.2 zurück in 2.1 Loch 2')).toBeVisible();
  await expect(leiste(page)).toHaveCount(0);
  expect(m.geschrieben).toHaveLength(1);
  const [tabelle, zeile] = m.geschrieben[0] ?? [];
  expect(tabelle).toBe('ereignis');
  expect(zeile).toMatchObject({
    typ: 'verschieben',
    netztopf_id: netztopfId('2.1.2'),
    daten: { nach_platz_id: platzId('2.1'), nach_loch_nr: 2 },
  });
  await expect(loch(page, 1)).not.toHaveAccessibleName(/2\.1\.2/);

  await page.clock.runFor(500);
  await page.getByRole('button', { name: /^Rückgängig/ }).click();
  await expect.poll(() => m.storniert).toEqual([['ereignis', String(zeile?.['client_id'])]]);
  await expect(loch(page, 1)).toHaveAccessibleName(/2\.1\.2/);
});

test('ZS-AK5 auch vom Heimloch 2.1 aus', async ({ page }) => {
  await mitDaten(page, '/#/gefaess/R-2.1', [AUSFALL]);
  await loch(page, 2).click();
  await expect(leiste(page).getByRole('button', { name: 'Zurückstellen', exact: true })).toBeVisible();
});

test('ZS-AK5 mit Pflanze im Topf: keine Taste', async ({ page }) => {
  await mitDaten(page, '/#/gefaess/R-4.2', []);
  await loch(page, 1).click();
  await expect(leiste(page).getByText('Pflanze öffnen')).toBeVisible();
  await expect(leiste(page).getByText('Zurückstellen')).toHaveCount(0);
});

test('ZS-AK6 entferntes Gefäss 2.1 mit anderem Deckel neu erfassen: Grund sichtbar, nichts gesendet', async ({
  page,
}) => {
  const m = await mitDaten(page, '/#/gefaess-neu?a=R', [
    AUSFALL,
    // die Pflanze in 2.1 ist abgeerntet, das Gefäss entfernt
    ...(verschiebTeile()['v_pflanzung_zustand'] ?? [])
      .filter((z) => z['platz_id'] === platzId('2.1') && z['status'] === 'aktiv')
      .map((z) => ({ typ: 'ernte', pflanzung_id: z['pflanzung_id'], daten: { art: 'ab' } })),
    { typ: 'entfernt', platz_id: platzId('2.1'), daten: {} },
  ]);
  const gruppe = (name: string) => page.getByRole('group', { name, exact: true });
  const weiter = page.getByRole('button', { name: 'Weiter', exact: true });
  await gruppe('Bereich').getByRole('radio', { name: 'Ebene 2', exact: true }).check();
  await gruppe('Position').getByRole('radio', { name: '1', exact: true }).check();
  await weiter.click();
  await gruppe('Box')
    .getByRole('radio', { name: /^Rako 40 × 30 × 22/ })
    .check();
  await weiter.click();
  await gruppe('Deckel oder Platte').getByRole('radio', { name: 'D1', exact: true }).check();
  await weiter.click();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByText(/^Erfassen gesperrt: Topf 2\.1\.2 steht noch auf 4\.2\.1\./)).toBeInViewport({
    ratio: 1,
  });
  expect(m.geschrieben).toEqual([]);
});
