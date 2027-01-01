// Neues Saatgut erfassen: Kamera zuerst, «Stimmt das?», neue Art als Vorschlag (Issue #380, Plan 380 Testliste E2E;
// NS1-AK1 bis NS1-AK4, NS1-AK6, NS1-AK7; Entscheid 0055). 360 × 640 aus der Konfiguration. Chromium mit nachgebildeter
// Kamera (--use-fake-device-for-media-stream) und Freigabe ohne Rückfrage wie kamera.spec.ts. REST, Storage und Edge
// Functions sind über page.route nachgebildet (rest.ts), keine echte Datenbank; die RPC wissen_app_schreiben wird
// mitgeschnitten, die Claude API nie aufgerufen (ki-tuete antwortet aus der Nachbildung, mit zuordnung). Feste Uhr
// 7.1.2027 09:00 Zürich. Erfundene Sortennamen, keine Personendaten; die Umsetzung legt kein Saatgut in dev an.
//
// Erwartete Oberfläche (Plan 380, Abschnitt «Oberfläche»; verbindlicher Vertrag):
// - Saatgut: Link «Säen» (hv-btn-primary hv-btn-block, Symbol), direkt darunter Knopf «Neues Saatgut erfassen»
//   (hv-btn-secondary hv-btn-block, Symbol), je mindestens 68 dp; kein Knopf «Tüte erfassen».
// - Kamera: dialog «Kamera: Neues Saatgut»; Liste «Seiten» mit «Vorderseite» und «Rückseite» (aria-current="step");
//   Auslöser «Foto aufnehmen»; Dateifeld «Vorderseite» bzw. «Rückseite» (Galerie); vorne «Von Hand», hinten «Ohne
//   Rückseite»; «Schliessen». Tipp auf «Vorderseite» in der Rückseite nimmt die Vorderseite neu auf.
// - Ohne Freigabe: alert «nicht freigegeben»; «Foto aufnehmen» als Dateifeld mit capture="environment".
// - Lesen: h1 «Tüte wird gelesen», beide Fotos, role="status". Ergebnis: h1 «Stimmt das?» (von Hand «Angaben zur
//   Tüte»); Knöpfe «<Begriff>: <Wert>, ändern»; «nicht auf der Tüte», Pflichtwerte «fehlt»; neue Art mit «neue Art» und
//   «botanischer Name · Kulturgruppe»; «Speichern» ohne Scrollen sichtbar.
// - Blatt: dialog mit dem Begriff als Titel; «Übernehmen». Vorhandene Sorte: h1 «<Name> hast du schon» mit «Packung
//   hinzufügen», «Ist eine andere Sorte». Nicht lesbar, Kein Netz, «Lesen gerade nicht möglich». Fertig: h1 «<Name>
//   gespeichert» bzw. «Packung hinzugefügt», Link «Jetzt säen» (#/saeen), «Nächste Tüte», «Zum Saatgut».
// - Teilerfolg (Plan 380 Annahme Fortsetzen): steht die Sorte schon, setzt ein erneutes «Speichern» mit derselben
//   client_id fort, ohne zweites art_neu.
import type { Locator, Page, Route } from '@playwright/test';
import { PACKUNG, saatTeile, SORTE } from '../fixtures/saeen.ts';
import { zeileAufnehmen } from '../fixtures/sichten.ts';
import type { Teile } from '../fixtures/regal.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { expect, test } from './konto.ts';
import {
  erfassenKamera,
  FUNKTIONEN,
  galerieWaehlen,
  kameraSeite,
  kiOk,
  knopf,
  NEUES_SAATGUT,
  NICHT_EINGERICHTET,
  SIGNIEREN,
  testbild,
  wertKnopf,
  type KiZuordnung,
} from './lokal-db.ts';
import { REST, restNachbilden } from './rest.ts';

test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  permissions: ['camera'],
});

const JETZT = new Date('2027-01-07T08:00:00Z');
const HOCHLADEN = /\/storage\/v1\/object\/saattueten\//;
const MINZE: KiZuordnung = {
  name_de: 'Minze',
  name_wiss: 'Mentha spicata',
  kulturgruppe: 'kraut_ausdauernd',
};

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------

type Antwort = object | (() => object);

interface Stand {
  daten: Teile;
  /** alles Geschriebene in der Reihenfolge: Tabelle bzw. «wissen:<aktion>» */
  ablauf: [string, Record<string, unknown>][];
  wissen: { aktion: string; daten: Record<string, unknown> }[];
  tuete: Record<string, unknown>[];
  recherche: Record<string, unknown>[];
  hochgeladen: string[];
  tipper: number;
  /** solange true, scheitert das Hochladen der Fotos (kein Netz) */
  ohneNetz: boolean;
  /** hält die Antwort von ki-tuete zurück, bis `kiFreigeben()` läuft */
  kiHalten: boolean;
  kiFreigeben: () => void;
}

/** Bündel aus saatTeile mit botanischem Namen und Kulturgruppe je Art und den Kulturgruppen des Regals */
function teile(): Teile {
  const t: Teile = structuredClone(saatTeile(JETZT, { ohneSatzIn23: true }));
  t['tuetenfoto'] = [];
  const wiss: Record<string, [string, string]> = {
    lactuca_sativa: ['Lactuca sativa L.', 'blattsalat'],
    solanum_lycopersicum: ['Solanum lycopersicum L.', 'fruchtgemuese'],
    capsicum_annuum: ['Capsicum annuum L.', 'fruchtgemuese'],
    petroselinum_crispum: ['Petroselinum crispum', 'kraut_ausdauernd'],
    eruca_vesicaria: ['Eruca vesicaria', 'kohl'],
  };
  t['art'] = (t['art'] ?? []).map((a) => {
    const id = String(a['art_id']);
    const [name_wiss, kulturgruppe_id] = wiss[id] ?? ['', 'blattsalat'];
    return { ...a, name_wiss, kulturgruppe_id };
  });
  // Leitkultur «kohl» im Regal (A): Rucola statt Pak Choi, der in saatTeile fehlt
  t['kulturgruppe'] = [
    { kulturgruppe_id: 'fruchtgemuese', name: 'Fruchtgemüse', leitkultur_art_id: 'solanum_lycopersicum' },
    { kulturgruppe_id: 'blattsalat', name: 'Blattsalate', leitkultur_art_id: 'lactuca_sativa' },
    { kulturgruppe_id: 'kohl', name: 'Kohlgewächse', leitkultur_art_id: 'eruca_vesicaria' },
    {
      kulturgruppe_id: 'kraut_ausdauernd',
      name: 'Ausdauernde Kräuter',
      leitkultur_art_id: 'petroselinum_crispum',
    },
  ];
  return t;
}

async function appVorbereiten(page: Page, antwort: Antwort): Promise<Stand> {
  const jpeg = await testbild(page, '#2e7d32', 'Tüte');
  const daten = teile();
  let loslassen: () => void = () => undefined;
  let gehalten = new Promise<void>((r) => (loslassen = r));
  const s: Stand = {
    daten,
    ablauf: [],
    wissen: [],
    tuete: [],
    recherche: [],
    hochgeladen: [],
    tipper: 0,
    ohneNetz: false,
    kiHalten: false,
    kiFreigeben: () => {
      loslassen();
      gehalten = new Promise<void>((r) => (loslassen = r));
    },
  };
  await sitzungSpeichern(page);
  await authNachbilden(page);
  await restNachbilden(
    page,
    () => daten,
    (tabelle, zeilen) => {
      for (const z of zeilen) {
        s.ablauf.push([tabelle, z]);
        zeileAufnehmen(daten, tabelle, z, JETZT);
      }
    },
    () => undefined,
  );
  // RPC wissen_app_schreiben: Art und Sorte ins nachgebildete Bündel, Antwort mit der id (wie sorten.spec.ts)
  await page.route(`${REST}/rpc/wissen_app_schreiben`, async (route: Route) => {
    const body = route.request().postDataJSON() as { aktion: string; daten: Record<string, unknown> };
    s.wissen.push(body);
    s.ablauf.push([`wissen:${body.aktion}`, body.daten]);
    let id = `38000000-0000-4000-8000-${String(s.wissen.length).padStart(12, '0')}`;
    if (body.aktion === 'art_neu') {
      id = String(body.daten['art_id']);
      (daten['art'] ??= []).push({
        ...body.daten,
        kulturformen_erlaubt: ['dauerkultur_blatt'],
        gueltig_bis: null,
      });
    }
    if (body.aktion === 'sorte_neu') {
      id = String(body.daten['sorte_id']);
      (daten['sorte'] ??= []).push({ ...body.daten, id: body.daten['sorte_id'], gueltig_bis: null });
    }
    return route.fulfill({ json: id });
  });
  await page.route(HOCHLADEN, async (route: Route) => {
    if (s.ohneNetz) return route.abort('internetdisconnected');
    const pfad = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^.*\/saattueten\//, ''));
    s.hochgeladen.push(pfad);
    return route.fulfill({ json: { Id: pfad, Key: `saattueten/${pfad}` } });
  });
  await page.route(SIGNIEREN, async (route: Route) => {
    const anfrage = route.request();
    const pfad = decodeURIComponent(
      new URL(anfrage.url()).pathname.replace(/^.*\/object\/sign\/saattueten\//, ''),
    );
    if (anfrage.method() === 'POST')
      return route.fulfill({ json: { signedURL: `/object/sign/saattueten/${pfad}?token=e2e` } });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: jpeg });
  });
  await page.route(`${FUNKTIONEN}/ki-tuete`, async (route) => {
    s.tuete.push((route.request().postDataJSON() ?? {}) as Record<string, unknown>);
    if (s.kiHalten) await gehalten;
    return route.fulfill({ json: typeof antwort === 'function' ? antwort() : antwort });
  });
  await page.route(`${FUNKTIONEN}/ki-recherche`, async (route) => {
    s.recherche.push((route.request().postDataJSON() ?? {}) as Record<string, unknown>);
    return route.fulfill({ json: NICHT_EINGERICHTET });
  });
  await page.clock.setFixedTime(JETZT);
  await page.goto('/#/saatgut');
  await expect(page.getByRole('heading', { name: 'Saatgut', level: 1 })).toBeVisible({ timeout: 15_000 });
  return s;
}

/** jede Berührung über diese Hilfe zählen */
async function tipp(s: Stand, ziel: Locator): Promise<void> {
  s.tipper += 1;
  await ziel.click();
}

const ausloeser = (page: Page) =>
  erfassenKamera(page).getByRole('button', { name: 'Foto aufnehmen', exact: true });

/** Auslöser drücken, sobald die Kamera läuft (ein Tipper) */
async function ausloesen(s: Stand, page: Page): Promise<void> {
  await expect(ausloeser(page)).toBeEnabled({ timeout: 15_000 });
  await tipp(s, ausloeser(page));
}

const titel = (page: Page, name: string) => page.getByRole('heading', { name, level: 1, exact: true });
const stimmtDas = (page: Page) => titel(page, 'Stimmt das?');
const blatt = (page: Page, begriff: string) => page.getByRole('dialog', { name: begriff, exact: true });

/** alles, was die App geschrieben hat (Tabellen und Wissen), ohne Lesezugriffe */
const geschrieben = (s: Stand) => s.ablauf.map(([t]) => t);
const zeilen = (s: Stand, tabelle: string) => s.ablauf.filter(([t]) => t === tabelle).map(([, z]) => z);
const aktionen = (s: Stand) => s.wissen.map((w) => w.aktion);
const fotopfadeAus = (s: Stand, i = 0) => (s.tuete[i]?.['fotopfade'] ?? []) as string[];

function nichtsGeschrieben(s: Stand): void {
  expect(s.wissen, 'kein Wissen vor «Speichern»').toEqual([]);
  expect(geschrieben(s), 'kein Vorgang vor «Speichern»').toEqual([]);
}

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
}

async function kasten(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('kein Kasten');
  return b;
}

/** Vorder- und Rückseite mit dem Auslöser; danach liest die App von selbst */
async function beideSeiten(s: Stand, page: Page): Promise<void> {
  await expect(erfassenKamera(page)).toBeVisible({ timeout: 15_000 });
  await ausloesen(s, page);
  await expect(kameraSeite(page, 'Rückseite')).toHaveAttribute('aria-current', 'step');
  await ausloesen(s, page);
}

/** Werte von Hand: Sorte im Blatt «Sorte», Art im Blatt «Gemüse» */
async function vonHandAusfuellen(page: Page, name: string, artId: string): Promise<void> {
  await wertKnopf(page, 'Sorte').click();
  await blatt(page, 'Sorte').getByLabel('Name der Sorte').fill(name);
  await blatt(page, 'Sorte').getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await wertKnopf(page, 'Gemüse').click();
  await blatt(page, 'Gemüse').getByLabel('Art', { exact: true }).selectOption(artId);
  await blatt(page, 'Gemüse').getByRole('button', { name: 'Übernehmen', exact: true }).click();
}

// ---------------------------------------------------------------------
// NS1-AK1 Tasten in «Saatgut»
// ---------------------------------------------------------------------

test('NS1-AK1 Saatgut: «Säen» und direkt darunter «Neues Saatgut erfassen», je volle Breite, 68 dp, mit Symbol; kein «Tüte erfassen»', async ({
  page,
}) => {
  await appVorbereiten(page, kiOk('Probe', 'Salat'));
  const main = page.locator('main');
  const saeen = main.getByRole('link', { name: 'Säen', exact: true });
  const neu = main.getByRole('button', { name: NEUES_SAATGUT, exact: true });
  await expect(saeen).toBeInViewport({ ratio: 1 });
  await expect(neu).toBeInViewport({ ratio: 1 });
  await expect(saeen).toHaveClass(/(^|\s)hv-btn-primary(\s|$)/);
  await expect(saeen).toHaveClass(/(^|\s)hv-btn-block(\s|$)/);
  await expect(neu).toHaveClass(/(^|\s)hv-btn-secondary(\s|$)/);
  await expect(neu).toHaveClass(/(^|\s)hv-btn-block(\s|$)/);
  await expect(saeen.locator('svg').first()).toBeVisible();
  await expect(neu.locator('svg').first()).toBeVisible();

  const a = await kasten(saeen);
  const b = await kasten(neu);
  expect(a.height).toBeGreaterThanOrEqual(68);
  expect(b.height).toBeGreaterThanOrEqual(68);
  expect(b.y, '«Neues Saatgut erfassen» unter «Säen»').toBeGreaterThanOrEqual(a.y + a.height);
  expect(b.y - (a.y + a.height), 'direkt darunter').toBeLessThanOrEqual(24);
  expect(Math.abs(a.width - b.width), 'gleiche volle Breite').toBeLessThanOrEqual(1);
  // die beiden Tasten folgen sich direkt; im Kopf steht keine Taste mehr
  const tasten = main.locator('a.hv-btn-block, button.hv-btn-block');
  await expect(tasten.nth(0)).toHaveAccessibleName('Säen');
  await expect(tasten.nth(1)).toHaveAccessibleName(NEUES_SAATGUT);
  await expect(main.locator('a, button').first()).toHaveAccessibleName('Säen');
  await expect(knopf(page, 'Tüte erfassen')).toHaveCount(0);
  await ohneWaagrechtesScrollen(page);
});

// ---------------------------------------------------------------------
// NS1-AK2 Kamera sofort, Lesen von selbst, vier Tipps
// ---------------------------------------------------------------------

test('NS1-AK2 «Neues Saatgut erfassen» öffnet sofort die Kamera; nach vorne und hinten liest die App von selbst; vier Tipps bis gespeichert', async ({
  page,
}) => {
  const name = 'Probesalat Vier Tipps';
  const s = await appVorbereiten(page, kiOk(name, 'Salat', null));
  s.kiHalten = true;

  await tipp(s, knopf(page, NEUES_SAATGUT));
  // ohne Zwischenseite: die Kamera ist offen, vorne aktiv
  const kamera = erfassenKamera(page);
  await expect(kamera).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tüte erfassen' })).toHaveCount(0);
  await expect(kameraSeite(page, 'Vorderseite')).toHaveAttribute('aria-current', 'step');
  await expect(kameraSeite(page, 'Rückseite')).not.toHaveAttribute('aria-current', 'step');
  await expect(kamera.locator('input[type=file][aria-label="Vorderseite"]')).toHaveCount(1);
  await expect(knopf(page, 'Von Hand')).toBeVisible();
  await expect(knopf(page, 'Schliessen')).toBeVisible();

  await ausloesen(s, page);
  await expect(kameraSeite(page, 'Rückseite')).toHaveAttribute('aria-current', 'step');
  await expect(kamera.locator('input[type=file][aria-label="Rückseite"]')).toHaveCount(1);
  await expect(knopf(page, 'Ohne Rückseite')).toBeVisible();
  expect(s.tuete).toHaveLength(0);

  await ausloesen(s, page);
  // Lesen ohne weiteren Tipp: Titel, beide Fotos, Status
  await expect(titel(page, 'Tüte wird gelesen')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('status').first()).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(2);
  await expect.poll(() => s.tuete.length, { timeout: 15_000 }).toBe(1);
  const fotopfade = fotopfadeAus(s);
  expect(fotopfade).toHaveLength(2);
  expect(s.hochgeladen).toEqual(fotopfade);
  s.kiFreigeben();

  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await expect(knopf(page, 'Speichern')).toBeInViewport({ ratio: 1 });
  nichtsGeschrieben(s);

  await tipp(s, knopf(page, 'Speichern'));
  await expect(titel(page, `Salat ${name} gespeichert`)).toBeVisible({ timeout: 15_000 });
  expect(s.tipper).toBe(4);
  expect(s.tuete).toHaveLength(1);

  // Sorte der bekannten Art, Packung, zwei Fotos, Feldprotokoll
  expect(aktionen(s)).not.toContain('art_neu');
  const sorte = s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten ?? {};
  expect(sorte).toMatchObject({ name, art_id: 'lactuca_sativa', kulturtyp: 'blatt' });
  const sorteId = String(sorte['sorte_id']);
  const packungen = zeilen(s, 'saatgut');
  expect(packungen).toHaveLength(1);
  expect(packungen[0]).toMatchObject({ sorte_id: sorteId });
  const fotos = zeilen(s, 'tuetenfoto');
  expect(fotos.map((f) => [f['seite'], f['pfad'], f['sorte_id'], f['saatgut_id']])).toEqual([
    ['vorne', fotopfade[0], sorteId, packungen[0]?.['id']],
    ['hinten', fotopfade[1], sorteId, packungen[0]?.['id']],
  ]);
  for (const p of fotopfade) expect(p.startsWith(`${sorteId}/`)).toBe(true);
  expect(zeilen(s, 'ki_feldprotokoll')).toHaveLength(8);

  // Fertig: Jetzt säen, Nächste Tüte, Zum Saatgut, Hinweis der Recherche
  await expect(page.getByRole('link', { name: 'Jetzt säen', exact: true })).toHaveAttribute(
    'href',
    /#\/saeen$/,
  );
  await expect(knopf(page, 'Zum Saatgut')).toBeVisible();
  await expect(page.getByText(/noch nicht eingerichtet/)).toBeVisible({ timeout: 15_000 });
  expect(s.recherche).toHaveLength(1);
  expect(s.recherche[0]?.['sorte_id']).toBe(sorteId);
  await knopf(page, 'Nächste Tüte').click();
  await expect(erfassenKamera(page)).toBeVisible();
  await expect(kameraSeite(page, 'Vorderseite')).toHaveAttribute('aria-current', 'step');
});

test('NS1-AK2 «Ohne Rückseite» liest mit einem Foto', async ({ page }) => {
  const name = 'Probesalat Nur Vorne';
  const s = await appVorbereiten(page, kiOk(name, 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await ausloesen(s, page);
  await tipp(s, knopf(page, 'Ohne Rückseite'));
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  expect(s.tuete).toHaveLength(1);
  expect(fotopfadeAus(s)).toHaveLength(1);
  nichtsGeschrieben(s);
  await tipp(s, knopf(page, 'Speichern'));
  await expect(titel(page, `Salat ${name} gespeichert`)).toBeVisible({ timeout: 15_000 });
  expect(zeilen(s, 'tuetenfoto').map((f) => f['seite'])).toEqual(['vorne']);
  expect(s.tipper).toBe(4);
});

test('NS1-AK2 Tipp auf «Vorderseite» in der Rückseite nimmt die Vorderseite neu auf und kehrt zur Rückseite zurück, ohne zu lesen', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Neu Vorne', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await ausloesen(s, page);
  await expect(kameraSeite(page, 'Rückseite')).toHaveAttribute('aria-current', 'step');

  await tipp(s, kameraSeite(page, 'Vorderseite'));
  await expect(kameraSeite(page, 'Vorderseite')).toHaveAttribute('aria-current', 'step');
  await ausloesen(s, page);
  await expect(kameraSeite(page, 'Rückseite')).toHaveAttribute('aria-current', 'step');
  await page.waitForTimeout(300);
  expect(s.tuete).toHaveLength(0);
  expect(s.hochgeladen).toHaveLength(0);

  await ausloesen(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  expect(s.tuete).toHaveLength(1);
  expect(fotopfadeAus(s)).toHaveLength(2);
  expect(s.hochgeladen).toHaveLength(2);
});

// ---------------------------------------------------------------------
// NS1-AK3 «Stimmt das?» zeigt und korrigiert
// ---------------------------------------------------------------------

test('NS1-AK3 «Stimmt das?» zeigt die gelesenen Werte; Korrektur von Sorte und Keimart wird gespeichert', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Gelesen', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });

  await expect(wertKnopf(page, 'Sorte', 'Probesalat Gelesen')).toBeVisible();
  await expect(wertKnopf(page, 'Gemüse', 'Salat')).toBeVisible();
  await expect(wertKnopf(page, 'Keimart', 'Lichtkeimer')).toBeVisible();
  await expect(wertKnopf(page, 'Keimtemperatur', /.*15.*20.*/)).toBeVisible();
  await expect(wertKnopf(page, 'Keimdauer', /.*7.*14.*/)).toBeVisible();
  await expect(wertKnopf(page, 'Aussaat', /.*März.*Aug.*/)).toBeVisible();
  await expect(knopf(page, 'Speichern')).toBeInViewport({ ratio: 1 });
  await ohneWaagrechtesScrollen(page);

  // Keimart: ein Tipp übernimmt
  await wertKnopf(page, 'Keimart').click();
  const keimart = blatt(page, 'Keimart');
  await expect(keimart).toBeVisible();
  await expect(keimart.getByRole('button', { name: 'Lichtkeimer', exact: true })).toBeVisible();
  await expect(keimart.getByRole('button', { name: 'Keine Angabe', exact: true })).toBeVisible();
  await keimart.getByRole('button', { name: 'Dunkelkeimer', exact: true }).click();
  await expect(keimart).toHaveCount(0);
  await expect(wertKnopf(page, 'Keimart', 'Dunkelkeimer')).toBeVisible();

  // Sorte: Feld «Name der Sorte», «Übernehmen»
  await wertKnopf(page, 'Sorte').click();
  const sorteBlatt = blatt(page, 'Sorte');
  await expect(sorteBlatt.getByLabel('Name der Sorte')).toHaveValue('Probesalat Gelesen');
  await sorteBlatt.getByLabel('Name der Sorte').fill('Probesalat Korrigiert');
  await sorteBlatt.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await expect(sorteBlatt).toHaveCount(0);
  await expect(wertKnopf(page, 'Sorte', 'Probesalat Korrigiert')).toBeVisible();
  nichtsGeschrieben(s);

  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Korrigiert gespeichert')).toBeVisible({ timeout: 15_000 });
  const sorte = s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten ?? {};
  expect(sorte['name']).toBe('Probesalat Korrigiert');
  const keimwert = s.wissen.find((w) => w.aktion === 'tuetenwert' && w.daten['groesse'] === 'keimart');
  expect(keimwert?.daten['text_wert']).toBe('dunkel');
  const protokoll = zeilen(s, 'ki_feldprotokoll');
  expect(protokoll.find((z) => z['feld'] === 'keimart')).toMatchObject({
    wert_ki: 'licht',
    wert_final: 'dunkel',
    status: 'geaendert',
  });
  expect(protokoll.find((z) => z['feld'] === 'name')).toMatchObject({
    wert_ki: 'Probesalat Gelesen',
    wert_final: 'Probesalat Korrigiert',
    status: 'geaendert',
  });
  expect(protokoll.find((z) => z['feld'] === 'art')).toMatchObject({ status: 'uebernommen' });
});

test('NS1-AK3 Blätter Keimtemperatur und Aussaat: Felder «von», «bis» und Monatsnamen; Korrektur wird gespeichert', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Spanne', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });

  await wertKnopf(page, 'Keimtemperatur').click();
  const temp = blatt(page, 'Keimtemperatur');
  await temp.getByLabel('von', { exact: true }).fill('16');
  await temp.getByLabel('bis', { exact: true }).fill('21');
  await temp.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await expect(wertKnopf(page, 'Keimtemperatur', /.*16.*21.*/)).toBeVisible();

  await wertKnopf(page, 'Aussaat').click();
  const aussaat = blatt(page, 'Aussaat');
  await expect(
    aussaat.getByLabel('von', { exact: true }).locator('option', { hasText: 'Januar' }),
  ).toHaveCount(1);
  await aussaat.getByLabel('bis', { exact: true }).selectOption({ label: 'September' });
  await aussaat.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await expect(wertKnopf(page, 'Aussaat', /.*März.*Sep.*/)).toBeVisible();

  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Spanne gespeichert')).toBeVisible({ timeout: 15_000 });
  const keimtemp = s.wissen.find((w) => w.aktion === 'tuetenwert' && w.daten['groesse'] === 'keimtemp');
  expect(keimtemp?.daten).toMatchObject({ wert_min: 16, wert_max: 21 });
  const protokoll = zeilen(s, 'ki_feldprotokoll');
  expect(protokoll.find((z) => z['feld'] === 'keimtemperatur')).toMatchObject({
    wert_ki: '15-20',
    wert_final: '16-21',
    status: 'geaendert',
  });
  expect(protokoll.find((z) => z['feld'] === 'aussaatfenster')).toMatchObject({
    wert_ki: '3-8',
    wert_final: '3-9',
    status: 'geaendert',
  });
});

test('NS1-AK3 fehlender Wert «nicht auf der Tüte», Pflichtwert «fehlt»: «Speichern» schreibt nichts und öffnet das Blatt mit der Meldung', async ({
  page,
}) => {
  const ohneName = kiOk(null, 'Salat', null);
  const felder = ohneName.felder as Record<string, unknown>;
  felder['keimdauer_min_d'] = null;
  felder['keimdauer_max_d'] = null;
  const s = await appVorbereiten(page, ohneName);
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await expect(wertKnopf(page, 'Sorte', 'fehlt')).toBeVisible();
  await expect(wertKnopf(page, 'Keimdauer', 'nicht auf der Tüte')).toBeVisible();

  await knopf(page, 'Speichern').click();
  const sorteBlatt = blatt(page, 'Sorte');
  await expect(sorteBlatt).toBeVisible();
  await expect(sorteBlatt).toContainText('Gib den Namen der Sorte ein');
  nichtsGeschrieben(s);

  await sorteBlatt.getByLabel('Name der Sorte').fill('Probesalat Nachgetragen');
  await sorteBlatt.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Nachgetragen gespeichert')).toBeVisible({ timeout: 15_000 });
  expect(zeilen(s, 'saatgut')).toHaveLength(1);
  expect(zeilen(s, 'ki_feldprotokoll').find((z) => z['feld'] === 'keimdauer')).toMatchObject({
    wert_ki: null,
    status: 'leer',
  });
});

// ---------------------------------------------------------------------
// NS1-AK4 Unbekannte Art: Vorschlag «neue Art», angelegt erst mit «Speichern»
// ---------------------------------------------------------------------

test('NS1-AK4 Minze unbekannt: Vorschlag «neue Art», vorher nichts geschrieben; «Speichern» legt Art, Sorte, Tütenwert, Packung, zwei Fotos und Feldprotokoll in dieser Reihenfolge an', async ({
  page,
}) => {
  const name = 'Probeminze Hell';
  const s = await appVorbereiten(page, kiOk(name, 'Minze', MINZE));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });

  await expect(wertKnopf(page, 'Gemüse', 'Minze')).toBeVisible();
  const main = page.locator('main');
  await expect(main.getByText('neue Art', { exact: true })).toBeVisible();
  await expect(main).toContainText(/Mentha spicata · (Ausdauernde Kräuter|kraut_ausdauernd)/);
  await expect(knopf(page, 'Speichern')).toBeInViewport({ ratio: 1 });
  await ohneWaagrechtesScrollen(page);
  nichtsGeschrieben(s);
  expect((s.daten['art'] ?? []).some((a) => a['art_id'] === 'mentha_spicata')).toBe(false);

  await tipp(s, knopf(page, 'Speichern'));
  await expect(titel(page, `Minze ${name} gespeichert`)).toBeVisible({ timeout: 15_000 });
  expect(s.tipper).toBe(4);

  const art = s.wissen.find((w) => w.aktion === 'art_neu')?.daten;
  expect(art).toMatchObject({
    art_id: 'mentha_spicata',
    name_de: 'Minze',
    name_wiss: 'Mentha spicata',
    kulturgruppe_id: 'kraut_ausdauernd',
  });
  const sorte = s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten ?? {};
  expect(sorte).toMatchObject({ name, art_id: 'mentha_spicata', kulturtyp: 'blatt' });
  const sorteId = String(sorte['sorte_id']);

  // Reihenfolge: art_neu, sorte_neu, tuetenwert, dann Packung, zwei Fotos, Feldprotokoll
  const folge = geschrieben(s).filter((t, i, alle) => i === 0 || t !== alle[i - 1]);
  expect(folge).toEqual([
    'wissen:art_neu',
    'wissen:sorte_neu',
    'wissen:tuetenwert',
    'saatgut',
    'tuetenfoto',
    'ki_feldprotokoll',
  ]);
  expect(zeilen(s, 'tuetenfoto').map((f) => [f['seite'], f['sorte_id']])).toEqual([
    ['vorne', sorteId],
    ['hinten', sorteId],
  ]);
  const protokoll = zeilen(s, 'ki_feldprotokoll');
  expect(protokoll).toHaveLength(8);
  expect(protokoll.find((z) => z['feld'] === 'art')).toMatchObject({
    wert_ki: 'Minze',
    wert_final: 'Minze',
    status: 'uebernommen',
  });
  // «gespeichert» steht vor der Anfrage der Recherche: zuerst auf ihr Ergebnis warten
  await expect(page.getByText(/noch nicht eingerichtet/)).toBeVisible({ timeout: 15_000 });
  expect(s.recherche).toHaveLength(1);
});

test('NS1-AK4 Blatt «Gemüse» zeigt die neue Art mit Namen und Pflanzengruppe; eine andere Art gewählt: keine neue Art, Name als Endwert im Feldprotokoll', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probeminze Dunkel', 'Minze', MINZE));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });

  await wertKnopf(page, 'Gemüse').click();
  const gemuese = blatt(page, 'Gemüse');
  await expect(gemuese).toBeVisible();
  const auswahl = gemuese.getByLabel('Art', { exact: true });
  await expect(auswahl.locator('option').last()).toHaveText('Neue Art');
  await expect(gemuese.getByLabel('Deutscher Name')).toHaveValue('Minze');
  await expect(gemuese.getByLabel('Botanischer Name')).toHaveValue('Mentha spicata');
  await expect(gemuese.getByLabel('Pflanzengruppe')).toHaveValue('kraut_ausdauernd');
  await expect(gemuese.getByRole('group', { name: 'Kulturtyp' })).toBeVisible();

  await auswahl.selectOption('petroselinum_crispum');
  await gemuese.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await expect(gemuese).toHaveCount(0);
  await expect(wertKnopf(page, 'Gemüse', 'Petersilie')).toBeVisible();
  await expect(page.locator('main').getByText('neue Art', { exact: true })).toHaveCount(0);
  nichtsGeschrieben(s);

  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Petersilie Probeminze Dunkel gespeichert')).toBeVisible({ timeout: 15_000 });
  expect(aktionen(s)).not.toContain('art_neu');
  expect(s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten['art_id']).toBe('petroselinum_crispum');
  expect(zeilen(s, 'ki_feldprotokoll').find((z) => z['feld'] === 'art')).toMatchObject({
    wert_ki: 'Minze',
    wert_final: 'Petersilie',
    status: 'geaendert',
  });
});

test('NS1-AK4 unbekannte Art ohne Zuordnung: «Gemüse: fehlt», kein Vorschlag, «Speichern» öffnet das Blatt mit «Wähle die Art»', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probekraut Offen', 'Krautstiel', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await expect(wertKnopf(page, 'Gemüse', 'fehlt')).toBeVisible();
  await expect(page.locator('main').getByText('neue Art', { exact: true })).toHaveCount(0);

  await knopf(page, 'Speichern').click();
  await expect(blatt(page, 'Gemüse')).toContainText('Wähle die Art');
  nichtsGeschrieben(s);
});

test('NS1-AK4 «Schliessen» auf «Stimmt das?» schreibt nichts', async ({ page }) => {
  const s = await appVorbereiten(page, kiOk('Probeminze Verworfen', 'Minze', MINZE));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await knopf(page, 'Schliessen').click();
  await expect(titel(page, 'Saatgut')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(300);
  nichtsGeschrieben(s);
  expect(s.recherche).toEqual([]);
});

test('NS1-AK4 Teilerfolg: erstes Tütenfoto 503 nach Wissen und Packung; erneutes «Speichern» ohne zweites art_neu, dieselbe Packung, am Ende gespeichert', async ({
  page,
}) => {
  const name = 'Probeminze Teilerfolg';
  const s = await appVorbereiten(page, kiOk(name, 'Minze', MINZE));
  // erstes Tütenfoto antwortet 503, danach wieder normal (rest.ts)
  let fotoVersuche = 0;
  await page.route(`${REST}/tuetenfoto*`, async (route: Route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    fotoVersuche += 1;
    if (fotoVersuche === 1)
      return route.fulfill({ status: 503, json: { message: 'Dienst nicht verfügbar', code: '503' } });
    return route.fallback();
  });
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });

  await knopf(page, 'Speichern').click();
  await expect.poll(() => fotoVersuche, { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
  await expect(titel(page, `Minze ${name} gespeichert`)).toHaveCount(0);
  expect(aktionen(s).filter((a) => a === 'art_neu')).toHaveLength(1);
  expect(zeilen(s, 'saatgut')).toHaveLength(1);
  const erstePackung = zeilen(s, 'saatgut')[0] ?? {};
  // das Bündel kennt die neue Art und die Sorte schon
  expect((s.daten['art'] ?? []).some((a) => a['art_id'] === 'mentha_spicata')).toBe(true);

  await knopf(page, 'Speichern').click();
  await expect(titel(page, `Minze ${name} gespeichert`)).toBeVisible({ timeout: 15_000 });
  expect(aktionen(s).filter((a) => a === 'art_neu')).toHaveLength(1);
  expect(aktionen(s).filter((a) => a === 'sorte_neu')).toHaveLength(1);
  const packungen = zeilen(s, 'saatgut');
  for (const p of packungen) {
    expect(p['client_id']).toBe(erstePackung['client_id']);
    expect(p['id']).toBe(erstePackung['id']);
  }
  const fotos = zeilen(s, 'tuetenfoto');
  expect(fotos.map((f) => f['seite'])).toEqual(['vorne', 'hinten']);
  for (const f of fotos) expect(f['saatgut_id']).toBe(erstePackung['id']);
});

test('NS1-AK4 Teilerfolg: die Art steht, die Sorte scheitert mit 503; mit nachgeladenem Bündel geht «Speichern» ohne Rückfrage durch, mit einem art_neu', async ({
  page,
}) => {
  const name = 'Probeminze Halb';
  const s = await appVorbereiten(page, kiOk(name, 'Minze', MINZE));
  let sorteVersuche = 0;
  await page.route(`${REST}/rpc/wissen_app_schreiben`, async (route: Route) => {
    const body = route.request().postDataJSON() as { aktion: string };
    if (body.aktion !== 'sorte_neu') return route.fallback();
    sorteVersuche += 1;
    if (sorteVersuche === 1)
      return route.fulfill({ status: 503, json: { message: 'Dienst nicht verfügbar', code: '503' } });
    return route.fallback();
  });
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await knopf(page, 'Speichern').click();
  await expect.poll(() => sorteVersuche, { timeout: 15_000 }).toBe(1);
  expect(aktionen(s)).toEqual(['art_neu']);

  // das Netz kommt zurück: das Bündel lädt neu und kennt die Art, aber noch keine Sorte dazu
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('main').getByText('neue Art', { exact: true })).toHaveCount(0, {
    timeout: 15_000,
  });
  await expect(wertKnopf(page, 'Gemüse', 'Minze')).toBeVisible();

  await knopf(page, 'Speichern').click();
  await expect(titel(page, `Minze ${name} gespeichert`)).toBeVisible({ timeout: 15_000 });
  expect(aktionen(s).filter((a) => a === 'art_neu')).toHaveLength(1);
  const sorten = s.wissen.filter((w) => w.aktion === 'sorte_neu');
  expect(sorten).toHaveLength(1);
  expect(sorten[0]?.daten).toMatchObject({ art_id: 'mentha_spicata', kulturtyp: 'blatt' });
  expect(zeilen(s, 'saatgut')).toHaveLength(1);
});

// ---------------------------------------------------------------------
// NS1-AK6 Vorhandene Sorte
// ---------------------------------------------------------------------

test('NS1-AK6 vorhandene Sorte: «Eichblatt hast du schon», «Packung hinzufügen» schreibt nur Packung, Fotos und Feldprotokoll zur bestehenden Sorte', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('„EICHBLATT“ ', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Salat Eichblatt hast du schon')).toBeVisible({ timeout: 15_000 });
  await expect(knopf(page, 'Ist eine andere Sorte')).toBeVisible();
  const fotopfade = fotopfadeAus(s);
  expect(fotopfade).toHaveLength(2);
  nichtsGeschrieben(s);

  await tipp(s, knopf(page, 'Packung hinzufügen'));
  await expect(titel(page, 'Packung hinzugefügt')).toBeVisible({ timeout: 15_000 });
  expect(s.tipper).toBe(4);

  expect(s.wissen).toEqual([]);
  expect([...new Set(geschrieben(s))].sort()).toEqual(['ki_feldprotokoll', 'saatgut', 'tuetenfoto']);
  const packungen = zeilen(s, 'saatgut');
  expect(packungen).toHaveLength(1);
  expect(packungen[0]).toMatchObject({ sorte_id: SORTE.eichblatt });
  expect(packungen[0]?.['id']).not.toBe(PACKUNG.eichblatt);
  expect(zeilen(s, 'tuetenfoto').map((f) => [f['seite'], f['pfad'], f['sorte_id'], f['saatgut_id']])).toEqual(
    [
      ['vorne', fotopfade[0], SORTE.eichblatt, packungen[0]?.['id']],
      ['hinten', fotopfade[1], SORTE.eichblatt, packungen[0]?.['id']],
    ],
  );
  for (const z of zeilen(s, 'ki_feldprotokoll')) expect(z['sorte_id']).toBe(SORTE.eichblatt);
  expect(s.recherche).toEqual([]);

  await knopf(page, 'Zum Saatgut').click();
  await expect(titel(page, 'Saatgut')).toBeVisible();
});

test('NS1-AK6 «Ist eine andere Sorte» führt zu «Stimmt das?» ohne zu schreiben', async ({ page }) => {
  const s = await appVorbereiten(page, kiOk('Eichblatt', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Salat Eichblatt hast du schon')).toBeVisible({ timeout: 15_000 });
  await knopf(page, 'Ist eine andere Sorte').click();
  await expect(stimmtDas(page)).toBeVisible();
  await expect(wertKnopf(page, 'Sorte')).toBeVisible();
  nichtsGeschrieben(s);
  // Entscheid 0061: auch der Hinweis auf den vergebenen Namen nennt das Gemüse
  await knopf(page, 'Speichern').click();
  await expect(page.getByText('Salat Eichblatt hast du schon. Gib einen anderen Namen ein')).toBeVisible();
  nichtsGeschrieben(s);
});

// ---------------------------------------------------------------------
// NS1-AK7 Nicht lesbar, kein Netz, keine Kamera: Fotos bleiben
// ---------------------------------------------------------------------

test('NS1-AK7 nicht lesbar (Name und Art leer): «Neu fotografieren» öffnet die Kamera, das zweite Lesen führt zu «Stimmt das?»', async ({
  page,
}) => {
  let lauf = 0;
  const s = await appVorbereiten(page, () => {
    lauf += 1;
    return lauf === 1 ? kiOk(null, null, null) : kiOk('Probesalat Zweiter Versuch', 'Salat', null);
  });
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Tüte nicht lesbar')).toBeVisible({ timeout: 15_000 });
  await expect(knopf(page, 'Von Hand ausfüllen')).toBeVisible();
  nichtsGeschrieben(s);

  await knopf(page, 'Neu fotografieren').click();
  await expect(erfassenKamera(page)).toBeVisible();
  await expect(kameraSeite(page, 'Vorderseite')).toHaveAttribute('aria-current', 'step');
  await beideSeiten(s, page);
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  await expect(wertKnopf(page, 'Sorte', 'Probesalat Zweiter Versuch')).toBeVisible();
  expect(s.tuete).toHaveLength(2);
  nichtsGeschrieben(s);
});

test('NS1-AK7 Hochladen scheitert: «Kein Netz», «Deine Fotos bleiben hier.», «Erneut lesen» liest mit denselben Fotos', async ({
  page,
}) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Netz', 'Salat', null));
  s.ohneNetz = true;
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Kein Netz')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Deine Fotos bleiben hier.')).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(2);
  await expect(knopf(page, 'Von Hand ausfüllen')).toBeVisible();
  expect(s.tuete).toHaveLength(0);
  nichtsGeschrieben(s);

  s.ohneNetz = false;
  await knopf(page, 'Erneut lesen').click();
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  expect(s.tuete).toHaveLength(1);
  expect(fotopfadeAus(s)).toHaveLength(2);
  expect(s.hochgeladen).toHaveLength(2);
  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Netz gespeichert')).toBeVisible({ timeout: 15_000 });
  expect(zeilen(s, 'tuetenfoto').map((f) => f['pfad'])).toEqual(fotopfadeAus(s));
});

test('NS1-AK7 KI antwortet «von_hand»: «Lesen gerade nicht möglich» mit Hinweis; «Von Hand ausfüllen» behält die Fotos', async ({
  page,
}) => {
  const hinweis = 'Das Tageslimit für das Lesen von Tüten ist erreicht. Trag die Werte von Hand ein.';
  const s = await appVorbereiten(page, { ergebnis: 'von_hand', grund: 'grenze', hinweis, dauerMs: 0 });
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Lesen gerade nicht möglich')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(hinweis)).toBeVisible();
  await expect(knopf(page, 'Erneut lesen')).toBeVisible();
  const fotopfade = fotopfadeAus(s);
  expect(fotopfade).toHaveLength(2);

  await knopf(page, 'Von Hand ausfüllen').click();
  await expect(titel(page, 'Angaben zur Tüte')).toBeVisible();
  await expect(wertKnopf(page, 'Sorte', 'fehlt')).toBeVisible();
  await vonHandAusfuellen(page, 'Probesalat Von Hand', 'lactuca_sativa');
  await expect(wertKnopf(page, 'Gemüse', 'Salat')).toBeVisible();
  nichtsGeschrieben(s);

  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Von Hand gespeichert')).toBeVisible({ timeout: 15_000 });
  expect(s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten).toMatchObject({
    name: 'Probesalat Von Hand',
    art_id: 'lactuca_sativa',
  });
  // die Fotos bleiben: beide Zeilen tuetenfoto mit den Pfaden des ersten Hochladens, kein zweites Hochladen
  expect(zeilen(s, 'tuetenfoto').map((f) => [f['seite'], f['pfad']])).toEqual([
    ['vorne', fotopfade[0]],
    ['hinten', fotopfade[1]],
  ]);
  expect(s.hochgeladen).toHaveLength(2);
  expect(zeilen(s, 'ki_feldprotokoll')).toEqual([]);
});

test('NS1-AK7 «Von Hand ausfüllen» nach «Kein Netz» behält die Fotos für das Speichern', async ({ page }) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Unbenutzt', 'Salat', null));
  s.ohneNetz = true;
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await beideSeiten(s, page);
  await expect(titel(page, 'Kein Netz')).toBeVisible({ timeout: 15_000 });
  await knopf(page, 'Von Hand ausfüllen').click();
  await expect(titel(page, 'Angaben zur Tüte')).toBeVisible();
  await vonHandAusfuellen(page, 'Probesalat Offline', 'lactuca_sativa');
  nichtsGeschrieben(s);

  s.ohneNetz = false;
  await knopf(page, 'Speichern').click();
  await expect(titel(page, 'Salat Probesalat Offline gespeichert')).toBeVisible({ timeout: 15_000 });
  expect(s.tuete).toEqual([]);
  expect(s.hochgeladen).toHaveLength(2);
  const sorteId = String(s.wissen.find((w) => w.aktion === 'sorte_neu')?.daten['sorte_id']);
  expect(zeilen(s, 'tuetenfoto').map((f) => [f['seite'], f['pfad']])).toEqual([
    ['vorne', s.hochgeladen[0]],
    ['hinten', s.hochgeladen[1]],
  ]);
  for (const p of s.hochgeladen) expect(p.startsWith(`${sorteId}/`)).toBe(true);
});

test('NS1-AK7 Kamera ohne Freigabe: Meldung, «Foto aufnehmen» als Dateifeld mit capture, Galerie und «Von Hand» bleiben; die Fotos führen zum Lesen', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => Promise.reject(new DOMException('verweigert', 'NotAllowedError')),
    });
  });
  const s = await appVorbereiten(page, kiOk('Probesalat Ohne Kamera', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  const kamera = erfassenKamera(page);
  await expect(kamera.getByRole('alert')).toContainText('nicht freigegeben', { timeout: 15_000 });
  const aufnehmen = kamera.locator('input[type=file][aria-label="Foto aufnehmen"]');
  await expect(aufnehmen).toHaveAttribute('capture', 'environment');
  await expect(kamera.locator('input[type=file][aria-label="Vorderseite"]')).toHaveCount(1);
  await expect(kamera).toContainText('Galerie');
  await expect(knopf(page, 'Von Hand')).toBeVisible();

  await aufnehmen.setInputFiles({
    name: 'vorne.jpg',
    mimeType: 'image/jpeg',
    buffer: await testbild(page, '#2e7d32', 'Vorne'),
  });
  await expect(kameraSeite(page, 'Rückseite')).toHaveAttribute('aria-current', 'step');
  await galerieWaehlen(page, 'Rückseite', await testbild(page, '#1565c0', 'Hinten'));
  await expect(stimmtDas(page)).toBeVisible({ timeout: 15_000 });
  expect(s.tuete).toHaveLength(1);
  expect(fotopfadeAus(s)).toHaveLength(2);
});

test('NS1-AK7 «Von Hand» in der Kamera führt ohne Lesen zu «Angaben zur Tüte»', async ({ page }) => {
  const s = await appVorbereiten(page, kiOk('Probesalat Nie Gelesen', 'Salat', null));
  await tipp(s, knopf(page, NEUES_SAATGUT));
  await expect(erfassenKamera(page)).toBeVisible();
  await knopf(page, 'Von Hand').click();
  await expect(titel(page, 'Angaben zur Tüte')).toBeVisible();
  await expect(wertKnopf(page, 'Sorte', 'fehlt')).toBeVisible();
  await expect(knopf(page, 'Speichern')).toBeVisible();
  expect(s.tuete).toEqual([]);
  nichtsGeschrieben(s);
});
