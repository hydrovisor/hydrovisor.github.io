// Deckeltausch in «Gefäss ändern» mit einem eigenen Topf auf einem anderen Gefäss (Issue #407, Plan 407; DT-AK3).
// Mit D1 (4 Löcher) fiele der Topf 2.1.5 weg. REST und Auth nachgebildet, keine Demo-Daten nötig; feste Uhr 2027-01-07T08:00:00Z, 360 × 640. Keine Personendaten.
import { expect, test } from '@playwright/test';
import { netztopfId, platzId } from '../fixtures/regal.ts';
import { saatTeile } from '../fixtures/saeen.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { restNachbilden } from './rest.ts';

test.use({ viewport: { width: 360, height: 640 } });

const JETZT = new Date('2027-01-07T08:00:00Z');

test('DT-AK3 Topf 2.1.5 steht leer auf der Station: Maske nennt Topf und Ort, nichts wird gesendet', async ({
  page,
}) => {
  const t = saatTeile(JETZT, { ohneSatzIn23: true });
  for (const n of t['v_netztopf_platz'] ?? [])
    if (n['netztopf_id'] === netztopfId('2.1.5'))
      Object.assign(n, { platz_id: platzId('4.2'), loch_nr: 1, ausser_heim: true });
  const gesendet: string[] = [];
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => t,
    (tabelle) => void gesendet.push(tabelle),
    (tabelle) => void gesendet.push(`storno ${tabelle}`),
  );
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/gefaess/R-2.1/aendern');

  const deckel = page.getByRole('group', { name: 'Deckel oder Platte' });
  await expect(deckel.getByRole('radio', { name: 'D2', exact: true })).toBeChecked({ timeout: 15_000 });
  await deckel.getByRole('radio', { name: 'D1', exact: true }).check();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();

  // «Speichern» steht oben, die Meldung beim Deckel weit unten: sie muss ohne Scrollen zu sehen sein
  await expect(page.getByText('Deckeltausch gesperrt: Topf 2.1.5 steht noch auf 4.2.1')).toBeInViewport({
    ratio: 1,
  });
  await expect(page).toHaveURL(/#\/gefaess\/R-2\.1\/aendern$/);
  expect(gesendet).toEqual([]);
});
