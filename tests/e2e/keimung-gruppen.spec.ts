// Keimung je Box: Sätze nach Sorte gruppiert, Stationshinweis einmal (Issue #336, Plan 336; UK-AK1 bis UK-AK3).
// - UK-AK3 gegen die lokale Datenbank mit dem Testkonto (konto.ts) und den Demo-Daten: Z-A1 aus S9 mit
//   14 Sätzen à 1 Schwamm (5 Lollo Rossa Loka, 5 Genoveser, 4 Petersilie; je Sorte ein Saatdatum). Die Daten stehen relativ
//   zum Ladezeitpunkt, deshalb ohne injizierte Uhr; nur lesend. 360 × 780 (Honor-Viewport, Konzept 17). Seit Plan 344
//   zeigt Z-A1 das Würfelraster (alle Sätze mit Würfelplatz); UK-AK3 tippt einen Würfel statt eine Gruppe aufzuklappen.
// - UK-AK1 und UK-AK2 mit nachgebildetem REST wie tests/e2e/keimung-box.spec.ts: keimBoxTeile(14) (5 Lollo Rossa vom
//   7.1., 5 Rucola vom 8.1., 4 Eichblatt vom 7.1., je 1 Schwamm à 2 Samen, ohne Würfelplatz → Liste wie #336), feste Uhr
//   2027-01-11T08:00:00Z. UK-AK1 lief bis Plan 344 auf Z-A1; die Höhe von Z-A1 prüft seither VK-AK1
//   (tests/e2e/keimung-raster.spec.ts).
//
// Erwartete Oberfläche (Plan 336): je Gruppe eine Section (role region) mit aria-label «Sorte × n», darin «Alle
// gekeimt» (vorgewählt) und «Abweichung»; «Abweichung» zeigt die Sätze der Gruppe als Regionen «Sorte 1» … «Sorte n»
// mit «Alle gekeimt» und «Abweichung» wie bisher. «Station voll: n Schwämme bleiben bis … in der Box» einmal.
// Plan 405 (Befund 4): Die Anlage Z aus S9 hat kein Gefäss mit fester Dosis; UK-AK3 erwartet dort seither einmal
// «Keine Station mit 5 und 8 cm in dieser Anlage: n Schwämme bleiben bis zum Umsetzen in der Box.» und kein «Station voll».
import { expect as erwarte, test as basis, type Page } from '@playwright/test';
import { KEIM_BOX_NR, KEIM_JETZT, keimBoxTeile, pflanzungId } from '../fixtures/keimung.ts';
import type { Teile } from '../fixtures/regal.ts';
import { pflanzSichtenNachrechnen, sichtenNachrechnen, zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { expect, test } from './konto.ts';
import { restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

const gruppen = (page: Page) => page.locator('main').getByRole('region', { name: / × \d+$/ });
const region = (page: Page, name: string) => page.locator('main').getByRole('region', { name, exact: true });
const hoehe = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

test.describe('Z-A1 der Demo-Daten bei 360 × 780', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('UK-AK3 ST-AK4 Z-A1 ohne Station: «Keine Station mit 5 und 8 cm» steht höchstens einmal, mit der Summe der Schwämme', async ({
    page,
    konto,
  }) => {
    await konto.anmelden(page);
    await page.goto('/#/keimung/box/Z-A1');
    await expect(page.getByText('Z-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });
    // Anlage Z ohne Gefäss mit fester Dosis (Plan 405, Befund 4): kein «Station voll»
    const hinweis = page.getByText(/Keine Station mit/);
    await expect(hinweis).toHaveCount(1);
    await expect(hinweis).toHaveText(
      /^Keine Station mit 5 und 8 cm in dieser Anlage: \d+ Schwämme bleiben bis zum Umsetzen in der Box\.$/,
    );
    await expect(page.getByText(/Station voll/)).toHaveCount(0);
    // auch nach einem Tipp auf einen Würfel bleibt es bei einem Hinweis (Rasterzweig, Plan 344 A8)
    await page
      .locator('main')
      .getByRole('button', { name: 'Würfel 2.3, Basilikum Genoveser, gekeimt', exact: true })
      .click();
    await expect(
      page
        .locator('main')
        .getByRole('button', { name: 'Würfel 2.3, Basilikum Genoveser, nicht gekeimt', exact: true }),
    ).toBeVisible();
    await expect(hinweis).toHaveCount(1);
    await expect(page.getByText(/Station voll/)).toHaveCount(0);
  });
});

basis.describe('Box ohne Würfelplatz bei 360 × 780', () => {
  basis.use({ viewport: { width: 360, height: 780 } });

  basis(
    'UK-AK1 Box ohne Würfelplatz zeigt je Sorte und Saatdatum eine Zeile mit «× n»; höchstens 1 600 px bei 360 × 780',
    async ({ page }) => {
      const nachrechnen = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));
      const daten = nachrechnen(structuredClone(keimBoxTeile(14)));
      await sitzungSpeichern(page);
      await authNachbilden(page);
      await restNachbilden(page, () => daten);
      await page.clock.setFixedTime(KEIM_JETZT);
      await page.goto('/#/keimung/box/R-A1');
      await page.reload();
      await erwarte(page.getByRole('heading', { name: 'Keimung prüfen', level: 1 })).toBeVisible();
      await erwarte(page.getByText('R-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });
      // kein Würfelraster ohne Würfelplatz (Plan 344 A7)
      await erwarte(page.getByRole('group', { name: 'Anzuchtbox R-A1', exact: true })).toHaveCount(0);
      // 14 Sätze in 3 Zeilen: je Sorte (mit ihrem Saatdatum) eine
      await erwarte(gruppen(page)).toHaveCount(3);
      await erwarte(region(page, 'Rucola × 5')).toContainText(/Rucola × 5 · \S.* · gesät 8\.1\./);
      await erwarte(region(page, 'Rucola × 5')).toContainText('5 Schwämme');
      await erwarte(region(page, 'Salat Lollo Rossa × 5')).toHaveCount(1);
      await erwarte(region(page, 'Salat Eichblatt × 4')).toHaveCount(1);
      const anzahl = await gruppen(page).evaluateAll((e) =>
        e.map((x) => Number(/ × (\d+)$/.exec(x.getAttribute('aria-label') ?? '')?.[1])),
      );
      erwarte(anzahl.reduce((a, n) => a + n, 0)).toBe(14);
      // kein Satz einzeln, solange keine Gruppe aufgeklappt ist
      await erwarte(region(page, 'Rucola 1')).toHaveCount(0);
      await erwarte(
        page.locator('main').getByRole('button', { name: 'Alle gekeimt', exact: true }),
      ).toHaveCount(3);
      erwarte(await hoehe(page)).toBeLessThanOrEqual(1600);
      erwarte(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    },
  );
});

basis(
  'UK-AK2 «Abweichung» einer Gruppe zeigt die Sätze einzeln; «Keimung speichern» schreibt je Satz eine Zeile',
  async ({ page }) => {
    const nachrechnen = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));
    const daten = nachrechnen(structuredClone(keimBoxTeile(14)));
    const geschrieben: [string, Zeile][] = [];
    await sitzungSpeichern(page);
    await authNachbilden(page);
    await restNachbilden(
      page,
      () => daten,
      (tabelle, zeilen) => {
        for (const z of zeilen) {
          geschrieben.push([tabelle, z]);
          zeileAufnehmen(daten, tabelle, z, KEIM_JETZT);
        }
        nachrechnen(daten);
      },
    );
    await page.clock.setFixedTime(KEIM_JETZT);
    await page.goto('/#/keimung/box/R-A1');
    await page.reload();
    await erwarte(page.getByText('R-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });

    // 14 Sätze in 3 Gruppen
    await erwarte(gruppen(page)).toHaveCount(3);
    for (const name of ['Salat Lollo Rossa × 5', 'Rucola × 5', 'Salat Eichblatt × 4'])
      await erwarte(
        region(page, name).getByRole('button', { name: 'Alle gekeimt', exact: true }),
        name,
      ).toHaveAttribute('aria-pressed', 'true');
    await erwarte(region(page, 'Salat Lollo Rossa 1')).toHaveCount(0);

    // «Abweichung» der Gruppe: die 5 Sätze einzeln, jeder «Alle gekeimt»; die anderen Gruppen bleiben zu
    const lollo = region(page, 'Salat Lollo Rossa × 5');
    await lollo.getByRole('button', { name: 'Abweichung', exact: true }).click();
    for (let i = 1; i <= 5; i += 1) {
      const einzeln = region(page, `Salat Lollo Rossa ${i}`);
      await erwarte(einzeln).toBeVisible();
      await erwarte(einzeln.getByRole('button', { name: 'Alle gekeimt', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }
    await erwarte(region(page, 'Rucola 1')).toHaveCount(0);
    await erwarte(gruppen(page)).toHaveCount(3);

    // Satz 3 der Gruppe (Nr. 96): der Schwamm keimt nicht
    const drei = region(page, 'Salat Lollo Rossa 3');
    await drei.getByRole('button', { name: 'Abweichung', exact: true }).click();
    const weniger = drei.getByRole('button', { name: /^Schwamm 1(?!\d).* weniger$/ });
    await weniger.click();
    await weniger.click();
    await erwarte(page.getByText('14 Sätze · 26 von 28 Samen (93 %)')).toBeVisible();

    await page.getByRole('button', { name: 'Ja', exact: true }).click();
    await page.getByRole('button', { name: 'Keimung speichern', exact: true }).click();
    await erwarte(page.getByText(/Gespeichert: 14 Sätze · 26 von 28 Samen/)).toBeVisible();

    // je Satz eine Zeile keimung wie bisher: 14 Zeilen, jede Pflanzung genau einmal
    const keimung = geschrieben
      .filter(([t, z]) => t === 'ereignis' && z['typ'] === 'keimung')
      .map(([, z]) => z);
    erwarte(keimung).toHaveLength(14);
    erwarte(keimung.map((z) => String(z['pflanzung_id'])).sort()).toEqual(
      Array.from({ length: 14 }, (_, i) => pflanzungId(KEIM_BOX_NR + i, 1)).sort(),
    );
    const gekeimt = (nr: number) =>
      (keimung.find((z) => z['pflanzung_id'] === pflanzungId(nr, 1))?.['daten'] as Zeile | undefined)?.[
        'samen_gekeimt'
      ];
    for (let i = 0; i < 14; i += 1) erwarte(gekeimt(KEIM_BOX_NR + i), `Satz ${i}`).toBe(i === 6 ? 0 : 2);
    const ids = geschrieben.map(([, z]) => String(z['client_id']));
    erwarte(new Set(ids).size).toBe(ids.length);
  },
);

basis(
  'UK-AK2 zurück auf «Alle gekeimt» der Gruppe klappt zu und verwirft die Abweichungen ihrer Sätze',
  async ({ page }) => {
    const nachrechnen = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));
    const daten = nachrechnen(structuredClone(keimBoxTeile(14)));
    await sitzungSpeichern(page);
    await authNachbilden(page);
    await restNachbilden(page, () => daten);
    await page.clock.setFixedTime(KEIM_JETZT);
    await page.goto('/#/keimung/box/R-A1');
    await page.reload();
    await erwarte(page.getByText('R-A1 · 14 Sätze')).toBeVisible({ timeout: 15_000 });

    const lollo = region(page, 'Salat Lollo Rossa × 5');
    await lollo.getByRole('button', { name: 'Abweichung', exact: true }).click();
    const drei = region(page, 'Salat Lollo Rossa 3');
    await drei.getByRole('button', { name: 'Abweichung', exact: true }).click();
    await drei.getByRole('button', { name: /^Schwamm 1(?!\d).* weniger$/ }).click();
    await erwarte(page.getByText('14 Sätze · 27 von 28 Samen (96 %)')).toBeVisible();

    await lollo.getByRole('button', { name: 'Alle gekeimt', exact: true }).first().click();
    await erwarte(region(page, 'Salat Lollo Rossa 3')).toHaveCount(0);
    await erwarte(page.getByText('14 Sätze · 28 von 28 Samen (100 %)')).toBeVisible();
    // erneut aufgeklappt: wieder alle Samen vorbelegt
    await lollo.getByRole('button', { name: 'Abweichung', exact: true }).click();
    await erwarte(
      region(page, 'Salat Lollo Rossa 3').getByRole('button', { name: 'Alle gekeimt', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  },
);
