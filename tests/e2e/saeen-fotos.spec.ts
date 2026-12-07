// Säen: Tütenbild in der Sortenliste, Anzucht zuoberst in «Anlagen», Boxzeile mit Würfeln in eigener Zeile
// (Issue #321, Plan 321; SL-AK1 bis SL-AK3). REST, Auth und Storage über page.route nachgebildet (wie
// usability-ux6.spec.ts und wuerfelplatz.spec.ts); feste Uhr ZB_JETZT (Mo 18.1.2027 09:00 Zürich); 360 × 640 aus der
// Konfiguration. Keine Personendaten.
import { expect, test, type Page, type Route } from '@playwright/test';
import { regalTeile, type Teile } from '../fixtures/regal.ts';
import { passungTeile, SORTE, ZB_JETZT } from '../fixtures/passung.ts';
import { saatWissen } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { SIGNIEREN, testbild } from './lokal-db.ts';
import { restNachbilden } from './rest.ts';
import { gemueseKachel, sortenZeile, sorteWaehlen } from './sortenwahl-hilfe.ts';

const LOLLO_PFAD = 'e2e/lollo-vorne.jpg';

/** Regal mit Passungs-Stammwerten, Einstellung und einem Tütenfoto (Vorderseite) für Lollo Rossa */
function saatRegal(): Teile {
  const t = passungTeile();
  t['einstellung'] = saatWissen()['einstellung'] ?? [];
  t['tuetenfoto'] = [
    {
      id: '00000000-0000-4000-8000-0000000f0001',
      client_id: '00000000-0000-4000-8000-0000000f0001',
      sorte_id: SORTE.lollo,
      saatgut_id: null,
      seite: 'vorne',
      pfad: LOLLO_PFAD,
      erfasst_am: '2027-01-10T08:00:00.000Z',
      storniert_am: null,
    },
  ];
  return t;
}

async function oeffnen(page: Page, start: Teile, pfad: string, jetzt: Date): Promise<string[]> {
  const daten = structuredClone(start);
  const signiert: string[] = [];
  const jpeg = await testbild(page, '#c62828', 'Lollo');
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) zeileAufnehmen(daten, tabelle, z, jetzt);
    },
    () => undefined,
  );
  await page.route(SIGNIEREN, async (route: Route) => {
    const anfrage = route.request();
    const p = decodeURIComponent(
      new URL(anfrage.url()).pathname.replace(/^.*\/object\/sign\/saattueten\//, ''),
    );
    if (anfrage.method() === 'POST') {
      signiert.push(p);
      return route.fulfill({ json: { signedURL: `/object/sign/saattueten/${p}?token=e2e` } });
    }
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: jpeg });
  });
  await page.clock.setFixedTime(jetzt);
  await page.goto(pfad);
  await expect(page.locator('main')).toBeVisible({ timeout: 15_000 });
  return signiert;
}

test('SL-AK1 Säen Schritt 1: Sortenliste zeigt das Tütenbild der Sorte mit Foto, ohne Foto das Kamerasymbol', async ({
  page,
}) => {
  const signiert = await oeffnen(page, saatRegal(), '/#/saeen', ZB_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await gemueseKachel(page, 'Salat').click();
  await expect(page.locator('.hv-saeen-gemuesekopf h2')).toHaveText('Salat');

  const lollo = sortenZeile(page, 'Lollo Rossa').first();
  const bild = lollo.locator('.hv-sortenzeile-bild img');
  await expect(bild).toHaveAttribute('src', /\/object\/sign\/saattueten\/e2e\/lollo-vorne\.jpg\?token=e2e/, {
    timeout: 15_000,
  });
  await expect
    .poll(() =>
      bild.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(signiert).toContain(LOLLO_PFAD);

  const eichblatt = sortenZeile(page, 'Eichblatt').first();
  await expect(eichblatt.locator('.hv-sortenzeile-bild svg')).toHaveCount(1);
  await expect(eichblatt.locator('.hv-sortenzeile-bild img')).toHaveCount(0);
});

test('SL-AK2 Anlagen zeigt die Anzuchtboxen vor den Ebenen', async ({ page }) => {
  await oeffnen(page, regalTeile(ZB_JETZT), '/#/anlagen', ZB_JETZT);
  await expect(page.getByRole('heading', { name: 'Anlagen', level: 1 })).toBeVisible({ timeout: 15_000 });
  // seit #345 steht die Liste eingeklappt unter dem Regalbild
  await page.getByRole('button', { name: 'Belegung als Liste anzeigen', exact: true }).click();
  await expect(page.getByRole('heading', { level: 4 })).toHaveText([
    'Anzuchtboxen',
    'Ebene 4',
    'Ebene 3',
    'Ebene 2',
    'Ebene 1',
    'Messstelle',
  ]);
});

// Plan 323: Box und Würfel stehen seit den zwei Schritten in Schritt 2 (vorher Schritt 3)
test('SL-AK3 Säen Schritt 2: Box und Würfelplätze in eigenen Zeilen, nichts überlappt «Box wechseln»', async ({
  page,
}) => {
  await oeffnen(page, saatRegal(), '/#/saeen', ZB_JETZT);
  await expect(page.getByText('Schritt 1 von 2')).toBeVisible({ timeout: 15_000 });
  await sorteWaehlen(page, 'Salat', 'Lollo Rossa', undefined, { weiter: true });
  await expect(page.getByText('Schritt 2 von 2')).toBeVisible();

  const box = page.locator('.hv-saeen-box');
  const boxZeile = box.getByText('Box A1 · Lichtkeimer', { exact: true });
  const wuerfel = box.getByText(/^Würfel 1\.1 bis 1\.\d$/);
  await expect(boxZeile).toBeVisible();
  await expect(wuerfel).toBeVisible();
  const z = await boxZeile.boundingBox();
  const w = await wuerfel.boundingBox();
  if (!z || !w) throw new Error('Zeilen ohne Rahmen');
  // Boxzeile einzeilig, Würfel darunter
  expect(z.height).toBeLessThan(60);
  expect(w.y).toBeGreaterThanOrEqual(z.y + z.height - 1);

  const wechseln = page.getByRole('button', { name: 'Box wechseln', exact: true });
  if ((await wechseln.count()) > 0) {
    const k = await wechseln.boundingBox();
    if (!k) throw new Error('Knopf ohne Rahmen');
    for (const r of [z, w]) {
      const ueberlappt =
        r.x < k.x + k.width && r.x + r.width > k.x && r.y < k.y + k.height && r.y + r.height > k.y;
      expect(ueberlappt).toBe(false);
    }
  }
});
