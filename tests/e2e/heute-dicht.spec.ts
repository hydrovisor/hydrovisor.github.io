// Heute verdichten: eine Zeile je Aufgabe, Nebentasten hinter «Mehr», «Rundgang starten» im ersten Bildschirm, Orte-Raster
// eingeklappt und ohne Umbruch (Issue #334, Plan 334 AK-Tabelle, Testliste und «Entscheide des Leads» vom 6.12.2026;
// UH-AK1 bis UH-AK5; R5.1, R5.3, U13; Konzept 6.3, E11). REST nachgebildet (tests/e2e/rest.ts) mit beimSchreiben und
// beimStornieren, feste Uhr je Datenstand, Europe/Zurich und 360 × 640 aus der Konfiguration. Ausnahme UH-AK3: gegen
// die lokale Datenbank mit W0 und Demo-Daten über tests/e2e/konto.ts wie demo-echt.spec.ts, ohne injizierte Uhr
// (Demo-Daten stehen relativ zum Ladezeitpunkt, Plan 199), 360 × 780. Datenstände:
// - grundstand() (tests/unit/aufgaben-fixture.ts, 12.1.2027): alle Aufgabentypen; R-2.1 «Lösung wechseln» mit
//   «Morgen», R-3.1 «Messen» (Kratky belüftet) mit «Überspringen», R-A1 «Würfel feucht» mit «Öffnen», R-A3 «Würfel
//   feucht» und darunter «Deckel öffnen». Die Liste «Aufgaben» ohne Ort zeigte die pH-Kontrolle; seit Entscheid 0053
//   (Plan 376) entfällt sie, mitGrundwasser() hängt dafür «Grundwasser messen» an (letzte Wassermessung 14.10.2026).
// - rundgangTeile() (tests/fixtures/rundgang.ts, 12.1.2027): «Rundgang starten (3 Orte)», R-1.1 «Kurzprüfung»; ohne die
//   Wurzelprüfung vom 11.1. in 1.1 zusätzlich «Wurzeln prüfen» R-1.1.
// - keimTeile({ zweiterSatz, dritterSatz }) (tests/fixtures/keimung.ts, 11.1.2027): Boxzeile «Keimung prüfen · 3 Sätze».
// - wechselblockTeile() (tests/fixtures/wechselblock.ts, 12.1.2027 18:50): offener Wechselblock.
// - ernteTeile() (tests/fixtures/ernte.ts, 18.2.2027): «Ernte möglich · Lollo Rossa» mit «Alle 2 abernten».
// - regalTeile() mit Demo X und Test Y (wie anlage.spec.ts UC1-AK5, 10.12.2026) für das Orte-Raster.
// Keine Personendaten, die Claude API wird nicht berührt.
//
// Erwartete Oberfläche (Vertrag des Leads zu Plan 334):
// - Zeile `li.hv-aufgabe.hv-aufgabe-dicht`: `button.hv-aufgabe-mehr` mit aria-expanded, Name «<Titel> Mehr» bzw.
//   «<Titel> Weniger», darin `.hv-aufgabe-titel` und `.hv-aufgabe-unter`; daneben `.hv-aufgabe-knoepfe` mit genau einer
//   Haupttaste. Aufgeklappt `.hv-aufgabe-neben` im selben li mit den Nebentasten; eingeklappt nicht im Dokument.
//   Ausnahme seit Plan 342: die Kurzprüfung `li.hv-aufgabe-kurz` hat kein «Mehr», sondern Felder
//   (`div.hv-kurzfelder[role="group"]`) und die Haupttaste «Alles ok» bzw. «<Feld> melden», die umbrechen darf; sie
//   prüft heute-symbole.spec.ts (VH-AK3), hier nur Überstand und Titelzeile.
// - Rundgang `nav.hv-heute-fuss` (aria-label «Rundgang»): ohne Wechselblock fest über der Leiste; mit offenem
//   Wechselblock im Fluss direkt nach `section.hv-block`, vor der ersten Aufgabe, ganz im ersten Bildschirm.
// - Seite «Mehr»: «Stromausfall» (#/stromausfall) zuoberst; «Kalibrierung» entfällt seit Entscheid 0053 (Plan 376).
// - Orte-Raster: eingeklappt hinter «Alle Orte · n anzeigen», solange Aufgaben fällig sind (in der Sitzung gemerkt);
//   aufgeklappt seit #345 je Anlage ein Regalbild (`.hv-regalbild`), Kennung ohne Umbruch, Wort ohne Ellipse.
// Zählung: jede Berührung über tipp().
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ernteSichtenNachrechnen, ernteTeile, um as ernteUm } from '../fixtures/ernte.ts';
import { KEIM_JETZT, KEIM_SATZ, KEIM_SATZ_2, KEIM_SATZ_3, keimTeile } from '../fixtures/keimung.ts';
import {
  buendelTeile,
  GLEICH_JETZT,
  GLEICH_TITEL,
  gleicheSaetzeTeile,
  phasenNachrechnen,
} from '../fixtures/phasen.ts';
import { platzId, regalTeile, vereinen, weitereAnlage, type Teile } from '../fixtures/regal.ts';
import { JETZT as RUNDGANG_JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import {
  pflanzSichtenNachrechnen,
  sichtenNachrechnen,
  stornoAufnehmen,
  zeileAufnehmen,
} from '../fixtures/sichten.ts';
import { um, wechselblockTeile } from '../fixtures/wechselblock.ts';
import { ANLAGE, grundstand, JETZT as GRUND_JETZT } from '../unit/aufgaben-fixture.ts';
import { authNachbilden, sitzungSpeichern } from './hilfen.ts';
import { test as mitKonto } from './konto.ts';
import { restNachbilden } from './rest.ts';

type Zeile = Record<string, unknown>;

interface Mitschnitt {
  daten: Teile;
  geschrieben: [string, Zeile][];
  storniert: [string, string, Zeile][];
  tipper: number;
}

/** Do 10.12.2026 09:00 Zürich (wie anlage.spec.ts) */
const REGAL_JETZT = new Date('2026-12-10T08:00:00Z');
const ERNTE_JETZT = ernteUm('2027-02-18');
const P11 = platzId('1.1');
const RUNDGANG = /^Rundgang starten \(\d+ Orte?\)$/;

/** REST nachbilden, Uhr setzen, Heute öffnen; geschriebene Zeilen und Stornos landen im Datenstand */
async function heute(
  page: Page,
  teile: Teile,
  jetzt: Date,
  nachrechnen: (t: Teile) => Teile = (t) => t,
): Promise<Mitschnitt> {
  const m: Mitschnitt = {
    daten: nachrechnen(structuredClone(teile)),
    geschrieben: [],
    storniert: [],
    tipper: 0,
  };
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
      nachrechnen(m.daten);
    },
    (tabelle, clientId, felder) => {
      m.storniert.push([tabelle, clientId, felder]);
      stornoAufnehmen(m.daten, tabelle, clientId, jetzt);
      nachrechnen(m.daten);
    },
  );
  await page.clock.setFixedTime(jetzt);
  await page.goto('/#/heute');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible({ timeout: 15_000 });
  return m;
}

const nachRundgang = (t: Teile) => sichtenNachrechnen(t);
const nachKeimung = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));

/** jede Berührung zählen */
async function tipp(m: Mitschnitt, ziel: Locator): Promise<void> {
  m.tipper += 1;
  await ziel.click();
}

const region = (page: Page, code: string) => page.getByRole('region', { name: code, exact: true });
const zeileIn = (page: Page, code: string, text: string) =>
  region(page, code).getByRole('listitem').filter({ hasText: text });
/** Aufklapptaste der Zeile (Textteil) */
const mehr = (zeile: Locator) => zeile.locator('button.hv-aufgabe-mehr');
/** aufgeklappter Teil der Zeile mit den Nebentasten */
const neben = (zeile: Locator) => zeile.locator('.hv-aufgabe-neben');
const knopf = (ort: Page | Locator, name: string) =>
  ort.getByRole('link', { name, exact: true }).or(ort.getByRole('button', { name, exact: true }));
const meldezeile = (page: Page) => page.locator('.hv-meldezeile[role="status"]');
const rueckgaengig = (page: Page) =>
  meldezeile(page).getByRole('button', { name: 'Rückgängig machen', exact: true });
const leiste = (page: Page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const hash = (page: Page) => page.evaluate(() => window.location.hash);
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const kurzpruefungen = (m: Mitschnitt) => zeilenVon(m, 'ereignis').filter((z) => z['typ'] === 'kurzpruefung');
const punktVon = (z: Zeile) => (z['daten'] as { punkt?: string } | undefined)?.punkt;
const okVon = (z: Zeile) => (z['daten'] as { ok?: boolean } | undefined)?.ok;

/** zwei Frames: Scroll- und Render-Ereignisse sind verarbeitet */
const frames = (page: Page) =>
  page.evaluate(() => new Promise((fertig) => requestAnimationFrame(() => requestAnimationFrame(fertig))));

/** aktiv: sichtbar, nicht gesperrt (Sperre 400 ms nach einer Aktion) */
async function aktiv(ort: Locator): Promise<void> {
  await expect(ort).toBeVisible();
  await expect(ort).not.toHaveAttribute('aria-disabled', 'true');
  await expect(ort).toBeEnabled();
}

/** Storno der Zeile mit dieser client_id, Grund rueckgaengig */
async function storniert(m: Mitschnitt, tabelle: string, clientId: unknown): Promise<void> {
  expect(typeof clientId, 'client_id der geschriebenen Zeile').toBe('string');
  await expect
    .poll(() => m.storniert.find(([t, id]) => t === tabelle && id === clientId)?.[2]['storno_grund'])
    .toBe('rueckgaengig');
}

/** ganz im Bild und nicht verdeckt (fester Fuss, Leiste): der Tipp in die Mitte trifft das Element */
async function ohneScrollenTippbar(ort: Locator): Promise<void> {
  await expect(ort).toBeInViewport({ ratio: 1 });
  const trifft = await ort.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return t !== null && (e === t || e.contains(t));
  });
  expect(trifft, 'Mitte des Elements frei').toBe(true);
}

interface Zeilenbefund {
  name: string;
  dicht: boolean;
  mehr: boolean;
  zu: boolean;
  nebenImDokument: boolean;
  tasten: string[];
  hauptInKnoepfen: boolean;
  titelMitte: number;
  hauptOben: number;
  hauptUnten: number;
  zuHoch: string[];
  umgebrochen: string[];
  ueberstand: string[];
}

/**
 * Prüft jede Zeile im Browser: dichte Zeile mit Aufklapptaste (zu), genau eine sichtbare Taste ausserhalb der
 * Aufklapptaste und in `.hv-aufgabe-knoepfe`, die Mitte des Titels auf der Höhe der Haupttaste, jede Taste höchstens
 * 68.5 dp hoch, Text auf einer Zeile, ohne Überstand.
 */
async function zeilenBefund(zeilen: Locator): Promise<Zeilenbefund[]> {
  return zeilen.evaluateAll((liste) =>
    liste.map((li) => {
      const sichtbar = (e: Element) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
      };
      const knopf = li.querySelector('button.hv-aufgabe-mehr');
      const titel = li.querySelector('.hv-aufgabe-titel');
      const name = (titel?.textContent ?? li.textContent ?? '').trim().slice(0, 50);
      const tasten = [...li.querySelectorAll('a, button')].filter(
        (e) => e !== knopf && !(knopf?.contains(e) ?? false) && sichtbar(e),
      );
      const haupt = tasten[0];
      const hb = haupt?.getBoundingClientRect();
      const tb = titel?.getBoundingClientRect();
      /** Anzahl Zeilen des Texts: verschiedene Oberkanten der Textstücke (2 px Toleranz) */
      const zeilenVon = (e: Element) => {
        const oben: number[] = [];
        const gang = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = gang.nextNode(); n; n = gang.nextNode()) {
          if (!(n.textContent ?? '').trim()) continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          for (const b of r.getClientRects())
            if (b.width > 0 && !oben.some((o) => Math.abs(o - b.top) < 2)) oben.push(b.top);
        }
        return oben.length;
      };
      const text = (e: Element) => (e.textContent ?? '').trim();
      return {
        name,
        dicht: li.classList.contains('hv-aufgabe-dicht'),
        mehr: knopf !== null,
        zu: knopf?.getAttribute('aria-expanded') === 'false',
        nebenImDokument: li.querySelector('.hv-aufgabe-neben') !== null,
        tasten: tasten.map(text),
        hauptInKnoepfen: Boolean(haupt?.closest('.hv-aufgabe-knoepfe')),
        titelMitte: tb ? tb.top + tb.height / 2 : Number.NaN,
        hauptOben: hb?.top ?? Number.NaN,
        hauptUnten: hb?.bottom ?? Number.NaN,
        zuHoch: tasten.filter((e) => e.getBoundingClientRect().height > 68.5).map(text),
        umgebrochen: tasten.filter((e) => zeilenVon(e) > 1).map(text),
        ueberstand: tasten.filter((e) => e.scrollWidth > e.clientWidth).map(text),
      };
    }),
  );
}

function zeilenPruefen(befund: readonly Zeilenbefund[], wo: string): void {
  for (const z of befund) {
    const name = `${wo} «${z.name}»`;
    expect(z.dicht, `${name}: dichte Zeile`).toBe(true);
    expect(z.mehr, `${name}: Aufklapptaste «Mehr»`).toBe(true);
    expect(z.zu, `${name}: eingeklappt`).toBe(true);
    expect(z.nebenImDokument, `${name}: Nebentasten eingeklappt nicht im Dokument`).toBe(false);
    expect(z.tasten, `${name}: genau eine Taste in der Zeile`).toHaveLength(1);
    expect(z.hauptInKnoepfen, `${name}: Haupttaste in .hv-aufgabe-knoepfe`).toBe(true);
    expect(z.titelMitte, `${name}: Titel auf der Höhe der Haupttaste (oben)`).toBeGreaterThanOrEqual(
      z.hauptOben,
    );
    expect(z.titelMitte, `${name}: Titel auf der Höhe der Haupttaste (unten)`).toBeLessThanOrEqual(
      z.hauptUnten,
    );
    expect(z.zuHoch, `${name}: Tasten höchstens 68.5 dp`).toEqual([]);
    expect(z.umgebrochen, `${name}: Tastentext auf einer Zeile`).toEqual([]);
    expect(z.ueberstand, `${name}: Tastentext ohne Überstand`).toEqual([]);
  }
}

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

/** ohne die Wurzelprüfung vom 11.1. in 1.1: «Wurzeln prüfen» R-1.1 fällig seit 10.1. (wie kurzpruefung-heute.spec.ts) */
function mitWurzeln11(): Teile {
  const t = rundgangTeile();
  t['ereignis'] = (t['ereignis'] ?? []).filter(
    (e) => !(e['typ'] === 'kurzpruefung' && e['platz_id'] === P11 && punktVon(e) === 'wurzeln'),
  );
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// UH-AK1 eine Zeile je Aufgabe
// ---------------------------------------------------------------------------------------------------------------

test('UH-AK1 jede Aufgabe eines Orts ist eine Zeile der Ortskarte: Haupttaste auf der Höhe des Titels, keine Taste bricht um (Grundstand, 360 × 640)', async ({
  page,
}) => {
  await heute(page, grundstand(), GRUND_JETZT);
  const karten = page.locator('main section.hv-ortskarte');
  await expect(karten.first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  // Plan 342 (Widerspruch 11): die Kurzprüfung hat Felder statt «Mehr»; sie prüft VH-AK3
  const zeilen = page.locator('main section.hv-ortskarte li.hv-aufgabe:not(.hv-aufgabe-kurz)');
  const befund = await zeilenBefund(zeilen);
  // sonst prüft der Test nichts
  expect(befund.length, 'Zeilen geprüft').toBeGreaterThanOrEqual(10);
  zeilenPruefen(befund, 'Ortskarte');
  await ohneWaagrechtesScrollen(page);
});

test('UH-AK1 Boxzeile «Keimung prüfen · 3 Sätze» ebenso einzeilig: «Prüfen» als einzige Taste, «Morgen» hinter «Mehr»', async ({
  page,
}) => {
  await heute(page, keimTeile({ zweiterSatz: true, dritterSatz: true }), KEIM_JETZT, nachKeimung);
  const box = zeileIn(page, 'R-A1', 'Keimung prüfen · 3 Sätze');
  await expect(box).toHaveCount(1);
  const befund = await zeilenBefund(box);
  zeilenPruefen(befund, 'Boxzeile');
  expect(befund[0]?.tasten).toEqual(['Prüfen']);
  await expect(knopf(box, 'Morgen')).toHaveCount(0);
  await ohneWaagrechtesScrollen(page);
});

/** Grundstand mit «Grundwasser messen» ohne Ort: letzte Wassermessung 14.10.2026, am 12.1.2027 genau 90 Tage (Plan 369) */
function mitGrundwasser(): Teile {
  const t = grundstand();
  t['v_ec_wasser'] = [
    { anlage_id: ANLAGE.R, ec: 0.45, gemessen_am: '2026-10-14T07:00:00.000Z', herkunft: 'messung' },
  ];
  return t;
}

test('UH-AK1 Liste «Aufgaben» ohne Ort ebenso einzeilig (Grundwasser messen statt der früheren pH-Kontrolle)', async ({
  page,
}) => {
  await heute(page, mitGrundwasser(), GRUND_JETZT);
  const liste = page.getByRole('list', { name: 'Aufgaben', exact: true });
  await expect(liste).toBeVisible();
  const zeilen = liste.getByRole('listitem');
  await expect(zeilen.filter({ hasText: 'Grundwasser messen' })).toHaveCount(1);
  await expect(liste).not.toContainText(/kalibr|pH-Kontrolle/i);
  const befund = await zeilenBefund(zeilen);
  expect(befund.length, 'Zeilen ohne Ort').toBeGreaterThanOrEqual(1);
  zeilenPruefen(befund, 'Aufgaben');
});

test('UH-AK1 «Ernte möglich · Lollo Rossa» ist eine Zeile: Link links mit dem Ort darunter, «Alle 2 abernten» rechts auf gleicher Höhe', async ({
  page,
}) => {
  await heute(page, ernteTeile(), ERNTE_JETZT, (t) => {
    ernteSichtenNachrechnen(t);
    return t;
  });
  const karte = page
    .getByRole('heading', { name: 'Ernte und Kulturende', exact: true })
    .locator('xpath=ancestor::section[1]');
  const zeile = karte.getByRole('listitem').filter({ hasText: 'Ernte möglich · Salat Lollo Rossa' });
  await expect(zeile).toHaveCount(1);
  await expect(zeile).toHaveClass(/hv-aufgabe-dicht/);
  const link = zeile.getByRole('link', { name: /^Ernte möglich · Salat Lollo Rossa/ });
  const taste = zeile.getByRole('button', { name: 'Alle 2 abernten', exact: true });
  await expect(link).toBeVisible();
  await expect(taste).toBeVisible();
  const l = await link.boundingBox();
  const t = await taste.boundingBox();
  if (!l || !t) throw new Error('keine Bounding Box');
  // Link links, Taste rechts in derselben Zeile
  expect(l.x + l.width, 'Link links der Taste').toBeLessThanOrEqual(t.x + 0.5);
  expect(l.y + l.height / 2, 'Link auf der Höhe der Taste (oben)').toBeGreaterThanOrEqual(t.y);
  expect(l.y + l.height / 2, 'Link auf der Höhe der Taste (unten)').toBeLessThanOrEqual(t.y + t.height);
  // die Zeile ist nicht höher als eine Taste plus Polster
  const z = await zeile.boundingBox();
  expect(z?.height ?? Infinity, 'eine Zeile').toBeLessThan(t.height + 40);
  // «Kultur beenden oder verlängern?» bleibt mit beiden Tasten (R1.7), falls im Datenstand fällig
  await ohneWaagrechtesScrollen(page);
});

test('UH-AK1 Erntezeile: sichtbar nur die Sorte, «Ernte möglich · » versteckt im Namen, der Ort ungekürzt unter dem Link', async ({
  page,
}) => {
  await heute(page, ernteTeile(), ERNTE_JETZT, (t) => {
    ernteSichtenNachrechnen(t);
    return t;
  });
  const zeile = page
    .getByRole('list', { name: 'Ernte und Kulturende', exact: true })
    .getByRole('listitem')
    .filter({ hasText: 'Salat Lollo Rossa' });
  await expect(zeile).toHaveCount(1);
  const link = zeile.getByRole('link', { name: 'Ernte möglich · Salat Lollo Rossa', exact: true });
  await expect(link).toBeVisible();
  // zugänglicher Name und textContent ganz, sichtbar nur die Sorte
  await expect(link).toHaveText('Ernte möglich · Salat Lollo Rossa');
  await expect(link.locator('.hv-visually-hidden')).toHaveText('Ernte möglich ·');
  // der versteckte Teil nimmt keinen Platz ein (visually-hidden), sichtbar bleibt die Sorte
  const versteckt = await link
    .locator('.hv-visually-hidden')
    .evaluate((e) => ({ breite: e.getBoundingClientRect().width, hoehe: e.getBoundingClientRect().height }));
  expect(versteckt.breite * versteckt.hoehe, '«Ernte möglich · » nicht sichtbar').toBeLessThanOrEqual(1);

  const befund = await zeile.evaluate((li) => {
    const link = li.querySelector('a');
    const ort = li.querySelector('.hv-ernte-ort');
    if (!link || !ort) return undefined;
    // der Link ist 68 dp hoch, der Ort liegt in seinem unteren Polster: Lage gegen die sichtbare Textzeile der Sorte
    const sorte = [...link.childNodes].filter(
      (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim(),
    );
    const bereich = document.createRange();
    const letzte = sorte[sorte.length - 1];
    if (letzte) bereich.selectNodeContents(letzte);
    const l = letzte ? bereich.getBoundingClientRect() : link.getBoundingClientRect();
    const o = ort.getBoundingClientRect();
    const s = getComputedStyle(ort);
    return {
      text: (ort.textContent ?? '').trim(),
      sichtbar: (ort as HTMLElement).innerText.trim(),
      darunter: o.top >= l.bottom - 1,
      breit: o.width > 0 && o.height > 0,
      ueberlauf: ort.scrollWidth > ort.clientWidth,
      ellipse: s.textOverflow === 'ellipsis' && ort.scrollWidth > ort.clientWidth,
    };
  });
  expect(befund, 'Link und .hv-ernte-ort in der Zeile').toBeDefined();
  if (!befund) return;
  expect(befund.text, 'Ort genannt').not.toBe('');
  expect(befund.breit, 'Ort sichtbar').toBe(true);
  expect(befund.sichtbar, 'Ort ganz sichtbar').toBe(befund.text);
  expect(befund.darunter, 'Ort unter dem Sortennamen').toBe(true);
  expect(befund.ueberlauf, `«${befund.text}» ohne Überlauf`).toBe(false);
  expect(befund.ellipse, `«${befund.text}» nicht gekürzt`).toBe(false);
  expect(befund.text, 'ohne Auslassungspunkte').not.toMatch(/…$|\.\.\.$/);
  await ohneWaagrechtesScrollen(page);
});

test('UH-AK1 Kurzprüfung: Felder und Haupttaste ohne Überstand, Titelzeile ungekürzt', async ({ page }) => {
  // Plan 342: statt der Fragen Felder mit Haupttaste; ihre Masse und Namen prüft VH-AK3 (heute-symbole.spec.ts)
  await heute(page, rundgangTeile(), RUNDGANG_JETZT, nachRundgang);
  const zeile = region(page, 'R-1.1').locator('li.hv-aufgabe-kurz');
  await expect(zeile).toHaveCount(1);
  await expect(zeile).toHaveClass(/hv-aufgabe-dicht/);
  await expect(mehr(zeile)).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const befund = await zeile.evaluate((li) => {
    const titel = li.querySelector('.hv-aufgabe-kurz-kopf .hv-aufgabe-titel');
    const tasten = [...li.querySelectorAll('.hv-kurzfelder button, .hv-aufgabe-knoepfe button')];
    return {
      titel: (titel?.textContent ?? '').trim(),
      titelGekuerzt: titel ? titel.scrollWidth > titel.clientWidth : true,
      tasten: tasten.length,
      ueberstand: tasten
        .filter((e) => e.scrollWidth > e.clientWidth || e.getBoundingClientRect().right > 360)
        .map((e) => e.getAttribute('aria-label') ?? (e.textContent ?? '').trim()),
    };
  });
  expect(befund.titel).toBe('Kurzprüfung');
  expect(befund.titelGekuerzt, 'Titel ungekürzt').toBe(false);
  // drei Felder und die Haupttaste, sonst prüft der Test nichts
  expect(befund.tasten, 'Felder und Haupttaste').toBe(4);
  expect(befund.ueberstand, 'Felder und Haupttaste ohne Überstand').toEqual([]);
  await expect(
    zeile.locator('.hv-aufgabe-knoepfe').getByRole('button', { name: 'Alles ok', exact: true }),
  ).toBeVisible();
  await ohneWaagrechtesScrollen(page);
});

/** Lage der Phasenkarte: Titel, Frage (bzw. Taste «Einzeln beantworten»), «Alle Ja», Antworten */
async function phasenLage(karte: Locator) {
  return karte.evaluate((sec) => {
    const box = (e: Element | null) => {
      if (!e) return undefined;
      const r = e.getBoundingClientRect();
      return { oben: r.top, unten: r.bottom, links: r.left, rechts: r.right, breite: r.width };
    };
    const alleJa = [...sec.querySelectorAll('button')].find(
      (b) => (b.textContent ?? '').trim() === 'Alle Ja',
    );
    const frage = sec.querySelector('.hv-phasen-frage');
    const taste = frage?.closest('button.hv-aufgabe-mehr') ?? null;
    const innen = sec.getBoundingClientRect();
    const s = getComputedStyle(sec);
    return {
      karte: {
        links: innen.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth),
        rechts: innen.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth),
      },
      titel: box(sec.querySelector('h3.hv-card-title')?.closest('.hv-card-head') ?? null),
      titelGekuerzt: (() => {
        const h = sec.querySelector('h3.hv-card-title');
        return h ? h.scrollWidth > h.clientWidth : true;
      })(),
      frage: box(taste ?? frage),
      frageText: (frage?.textContent ?? '').trim(),
      alleJa: box(alleJa ?? null),
      segmente: [...sec.querySelectorAll('[role="group"] button')].map((b) => box(b)),
    };
  });
}

test('UH-AK1 Phasenkarte: Frage und «Alle Ja» in einer Zeile, Antworten sichtbar, «Einzeln beantworten» ist die Frage als Taste', async ({
  page,
}) => {
  const m = await heute(page, gleicheSaetzeTeile(), GLEICH_JETZT, phasenNachrechnen);
  const karte = page.locator('main section.hv-card.hv-phasen-karte').filter({
    has: page.getByRole('heading', { name: GLEICH_TITEL, exact: true }),
  });
  await expect(karte).toHaveCount(1);
  const titel = karte.locator('h3.hv-card-title');
  await expect(titel).toHaveText(GLEICH_TITEL);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  // die Frage ist die Taste «Einzeln beantworten» (eine Gruppe hat 5 Sätze); keine zweite Taste dieses Namens
  const einzeln = karte.getByRole('button', { name: 'Einzeln beantworten', exact: true });
  await expect(einzeln).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Einzeln beantworten', exact: true })).toHaveCount(1);
  await expect(einzeln).toHaveClass(/hv-aufgabe-mehr/);
  await expect(einzeln).toHaveAttribute('aria-expanded', 'false');
  const frage = einzeln.locator('.hv-phasen-frage');
  await expect(frage).toHaveCount(1);
  await expect(frage).toBeVisible();
  const frageId = await frage.getAttribute('id');
  expect(frageId, 'id der Frage').toBeTruthy();
  await expect(einzeln).toHaveAttribute('aria-describedby', frageId ?? '');
  await expect(einzeln).toHaveAccessibleDescription(((await frage.textContent()) ?? '').trim());

  const lage = await phasenLage(karte);
  const { titel: t, frage: f, alleJa: a } = lage;
  if (!t || !f || !a) throw new Error(`Titel, Frage oder «Alle Ja» fehlt: ${JSON.stringify(lage)}`);
  expect(lage.frageText, 'Frage mit Text').not.toBe('');
  expect(lage.titelGekuerzt, 'Titel ohne Überlauf').toBe(false);
  // Titel über die ganze Breite der Karte, darunter die Zeile mit Frage und «Alle Ja»
  expect(t.breite, 'Titel über die ganze Breite').toBeGreaterThanOrEqual(
    lage.karte.rechts - lage.karte.links - 1,
  );
  expect(f.oben, 'Frage unter dem Titel').toBeGreaterThanOrEqual(t.unten - 1);
  expect(a.oben, '«Alle Ja» unter dem Titel').toBeGreaterThanOrEqual(t.unten - 1);
  // eine Zeile: Frage links, «Alle Ja» rechts, gleiche senkrechte Lage
  expect(f.rechts, 'Frage links von «Alle Ja»').toBeLessThanOrEqual(a.links + 0.5);
  const fMitte = (f.oben + f.unten) / 2;
  expect(fMitte, 'Frage auf der Höhe von «Alle Ja» (oben)').toBeGreaterThanOrEqual(a.oben);
  expect(fMitte, 'Frage auf der Höhe von «Alle Ja» (unten)').toBeLessThanOrEqual(a.unten);
  expect(a.rechts, '«Alle Ja» im Bild').toBeLessThanOrEqual(360);
  // keine Fusszeile: alle Antworten stehen unter der Zeile mit «Alle Ja»
  expect(lage.segmente.length, 'Antworten je Sorte').toBeGreaterThanOrEqual(6);
  for (const s of lage.segmente)
    expect(s?.oben ?? 0, 'Antwort unter «Alle Ja»').toBeGreaterThanOrEqual(a.unten - 1);

  // UC6-AK6: die Antworten je Sorte sind ohne weiteren Tipp sichtbar
  for (const name of ['Lollo Rossa · Keimung → Anzucht', 'Eichblatt · Keimung → Anzucht']) {
    const gruppe = karte.getByRole('group', { name, exact: true });
    for (const antwort of ['Ja', 'Noch nicht', 'Problem'])
      await expect(
        gruppe.getByRole('button', { name: antwort, exact: true }),
        `${name}: ${antwort}`,
      ).toBeVisible();
  }
  expect(m.tipper, 'kein Tipp zum Zeigen der Antworten').toBe(0);

  // die Frage als Taste klappt die Sätze auf
  await tipp(m, einzeln);
  await expect(einzeln).toHaveAttribute('aria-expanded', 'true');
  await expect(karte.getByRole('group', { name: /^Lollo Rossa \d+ · Keimung → Anzucht$/ })).toHaveCount(5);
  await ohneWaagrechtesScrollen(page);
});

test('UH-AK1 Phasenkarte mit je einem Satz: Frage als Text ohne Taste «Einzeln beantworten», «Alle Ja» in derselben Zeile', async ({
  page,
}) => {
  const jetzt = new Date('2027-01-23T08:00:00Z');
  await heute(page, buendelTeile(jetzt, { ohneSpaete: true }), jetzt, phasenNachrechnen);
  const karte = page.locator('main section.hv-card.hv-phasen-karte').filter({
    has: page.getByRole('heading', { name: 'Salat · 4.4 · gesät 7.1.', exact: true }),
  });
  await expect(karte).toHaveCount(1);
  await expect(karte.getByRole('button', { name: 'Einzeln beantworten', exact: true })).toHaveCount(0);
  await expect(karte.locator('button.hv-aufgabe-mehr')).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const lage = await phasenLage(karte);
  const { titel: t, frage: f, alleJa: a } = lage;
  if (!t || !f || !a) throw new Error(`Titel, Frage oder «Alle Ja» fehlt: ${JSON.stringify(lage)}`);
  expect(t.breite, 'Titel über die ganze Breite').toBeGreaterThanOrEqual(
    lage.karte.rechts - lage.karte.links - 1,
  );
  expect(f.oben, 'Frage unter dem Titel').toBeGreaterThanOrEqual(t.unten - 1);
  expect(f.rechts, 'Frage links von «Alle Ja»').toBeLessThanOrEqual(a.links + 0.5);
  const fMitte = (f.oben + f.unten) / 2;
  expect(fMitte, 'Frage auf der Höhe von «Alle Ja» (oben)').toBeGreaterThanOrEqual(a.oben);
  expect(fMitte, 'Frage auf der Höhe von «Alle Ja» (unten)').toBeLessThanOrEqual(a.unten);
  expect(lage.segmente.length, 'Antworten je Sorte').toBeGreaterThanOrEqual(6);
  for (const s of lage.segmente)
    expect(s?.oben ?? 0, 'Antwort unter «Alle Ja»').toBeGreaterThanOrEqual(a.unten - 1);
  // UC6-AK6: die Antworten je Sorte sind ohne weiteren Tipp sichtbar
  for (const b of await karte.locator('[role="group"] button').all()) await expect(b).toBeVisible();
});

// ---------------------------------------------------------------------------------------------------------------
// UH-AK2 Nebentasten hinter «Mehr», Wirkung wie bisher
// ---------------------------------------------------------------------------------------------------------------

test('UH-AK2 «Morgen» erscheint erst nach «Mehr» der Zeile und schreibt den Aufschub wie bisher, Meldung mit «Rückgängig machen»', async ({
  page,
}) => {
  const m = await heute(page, grundstand(), GRUND_JETZT);
  const zeile = zeileIn(page, 'R-2.1', 'Lösung wechseln');
  await expect(zeile).toHaveCount(1);
  await expect(knopf(zeile, 'Morgen')).toHaveCount(0);
  await expect(neben(zeile)).toHaveCount(0);
  await expect(mehr(zeile)).toHaveAttribute('aria-expanded', 'false');
  await expect(mehr(zeile)).toHaveAccessibleName('Lösung wechseln Mehr');

  await tipp(m, mehr(zeile));
  await expect(mehr(zeile)).toHaveAttribute('aria-expanded', 'true');
  await expect(mehr(zeile)).toHaveAccessibleName('Lösung wechseln Weniger');
  const morgen = neben(zeile).getByRole('button', { name: 'Morgen', exact: true });
  await expect(morgen).toBeVisible();
  await expect(morgen).toHaveClass(/hv-btn-ghost/);
  expect((await morgen.boundingBox())?.height ?? 0, 'Tippfläche im Regal').toBeGreaterThanOrEqual(67.5);

  await tipp(m, morgen);
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Auf morgen verschoben: Lösung wechseln R-2.1');
  await ohneScrollenTippbar(rueckgaengig(page));
  expect(m.tipper, 'Mehr, Morgen').toBe(2);
  await expect.poll(() => zeilenVon(m, 'aufschub').length).toBe(1);
  const aufschub = zeilenVon(m, 'aufschub')[0];
  expect(aufschub?.['art']).toBe('morgen');

  await aktiv(rueckgaengig(page));
  await tipp(m, rueckgaengig(page));
  await storniert(m, 'aufschub', aufschub?.['client_id']);
  await expect(meldezeile(page)).toContainText('Rückgängig gemacht');
  await expect(zeile).toHaveCount(1);
});

test('UH-AK2 «Überspringen» (Messen Kratky belüftet) nach «Mehr» wie bisher', async ({ page }) => {
  const m = await heute(page, grundstand(), GRUND_JETZT);
  const zeile = zeileIn(page, 'R-3.1', 'Messen');
  await expect(zeile).toHaveCount(1);
  // Haupttaste «Messen» in der Zeile, «Überspringen» erst nach «Mehr»
  await expect(
    zeile.locator('.hv-aufgabe-knoepfe').getByRole('link', { name: 'Messen', exact: true }),
  ).toBeVisible();
  await expect(knopf(zeile, 'Überspringen')).toHaveCount(0);
  await expect(mehr(zeile)).toHaveAttribute('aria-expanded', 'false');

  await tipp(m, mehr(zeile));
  await expect(mehr(zeile)).toHaveAttribute('aria-expanded', 'true');
  await tipp(m, neben(zeile).getByRole('button', { name: 'Überspringen', exact: true }));
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Übersprungen: Messen R-3.1');
  expect(m.tipper, 'Mehr, Überspringen').toBe(2);
  await expect.poll(() => zeilenVon(m, 'aufschub').length).toBe(1);
  const aufschub = zeilenVon(m, 'aufschub')[0];
  expect(aufschub?.['art']).toBe('ueberspringen');

  await aktiv(rueckgaengig(page));
  await tipp(m, rueckgaengig(page));
  await storniert(m, 'aufschub', aufschub?.['client_id']);
  await expect(zeile).toHaveCount(1);
});

test('UH-AK2 «Öffnen» nach «Mehr» führt in die Maske Gefäss des Orts', async ({ page }) => {
  const m = await heute(page, grundstand(), GRUND_JETZT);
  const zeile = zeileIn(page, 'R-A1', 'Würfel feucht');
  await expect(zeile).toHaveCount(1);
  await expect(knopf(zeile, 'Erledigt')).toBeVisible();
  await expect(knopf(zeile, 'Öffnen')).toHaveCount(0);

  await tipp(m, mehr(zeile));
  const oeffnen = neben(zeile).getByRole('link', { name: 'Öffnen', exact: true });
  await expect(oeffnen).toBeVisible();
  await expect(oeffnen).toHaveClass(/hv-btn-ghost/);
  await tipp(m, oeffnen);
  await expect.poll(() => hash(page)).toBe('#/gefaess/R-A1');
  expect(m.tipper).toBe(2);
  expect(m.geschrieben).toEqual([]);
});

test('UH-AK2 Abweichung der Kurzprüfung mit 2 Tippern (Feld, «<Feld> melden»)', async ({ page }) => {
  // Plan 342: «Mehr» und der Link «Etwas stimmt nicht» entfallen; die zweite Antwort gibt das Feld
  const m = await heute(page, rundgangTeile(), RUNDGANG_JETZT, nachRundgang);
  const zeile = zeileIn(page, 'R-1.1', 'Kurzprüfung');
  await expect(zeile).toHaveCount(1);
  await expect(
    zeile.locator('.hv-aufgabe-knoepfe').getByRole('button', { name: 'Alles ok', exact: true }),
  ).toBeVisible();
  await expect(knopf(zeile, 'Etwas stimmt nicht')).toHaveCount(0);
  const vorher = await hash(page);

  const felder = zeile.getByRole('group', { name: 'Etwas stimmt nicht? Feld antippen', exact: true });
  await tipp(m, felder.getByRole('button', { name: 'Pumpe', exact: true }));
  await tipp(
    m,
    zeile.locator('.hv-aufgabe-knoepfe').getByRole('button', { name: 'Pumpe melden', exact: true }),
  );
  await expect(zeile).toHaveCount(0);
  expect(m.tipper, 'zweite Antwort mit höchstens 2 Tippern').toBeLessThanOrEqual(2);
  expect(await hash(page), 'ohne Maskenwechsel').toBe(vorher);
  await expect.poll(() => kurzpruefungen(m).filter((z) => punktVon(z) === 'pumpe').length).toBe(1);
  const p = kurzpruefungen(m).find((z) => punktVon(z) === 'pumpe') as Zeile;
  expect(p['platz_id']).toBe(P11);
  expect(okVon(p)).toBe(false);
  await expect(meldezeile(page)).toContainText('Kurzprüfung gespeichert: R-1.1');
  await expect(rueckgaengig(page)).toBeVisible();
});

test('UH-AK2 «Auffällig» bei «Wurzeln prüfen» mit 2 Tippern schreibt die Abweichung', async ({ page }) => {
  const m = await heute(page, mitWurzeln11(), RUNDGANG_JETZT, nachRundgang);
  const zeile = zeileIn(page, 'R-1.1', 'Wurzeln prüfen');
  await expect(zeile).toHaveCount(1);
  await expect(knopf(zeile, 'Wurzeln ok')).toBeVisible();
  await expect(knopf(zeile, 'Auffällig')).toHaveCount(0);

  await tipp(m, mehr(zeile));
  await tipp(m, neben(zeile).getByRole('button', { name: 'Auffällig', exact: true }));
  await expect(zeile).toHaveCount(0);
  expect(m.tipper, 'zweite Antwort mit höchstens 2 Tippern').toBeLessThanOrEqual(2);
  await expect.poll(() => kurzpruefungen(m).filter((z) => punktVon(z) === 'wurzeln').length).toBe(1);
  const w = kurzpruefungen(m).find((z) => punktVon(z) === 'wurzeln') as Zeile;
  expect(w['platz_id']).toBe(P11);
  expect(okVon(w)).toBe(false);
  await expect(meldezeile(page)).toContainText('Wurzeln auffällig: R-1.1');
  await expect(rueckgaengig(page)).toBeVisible();
});

test('UH-AK2 Boxzeile: «Morgen» nach «Mehr» verschiebt alle Sätze', async ({ page }) => {
  const m = await heute(page, keimTeile({ zweiterSatz: true, dritterSatz: true }), KEIM_JETZT, nachKeimung);
  const box = zeileIn(page, 'R-A1', 'Keimung prüfen · 3 Sätze');
  await expect(box).toHaveCount(1);
  await expect(knopf(box, 'Prüfen')).toHaveClass(/hv-btn-secondary/);
  await expect(knopf(box, 'Morgen')).toHaveCount(0);
  await expect(mehr(box)).toHaveAttribute('aria-expanded', 'false');

  await tipp(m, mehr(box));
  const morgen = neben(box).getByRole('button', { name: 'Morgen', exact: true });
  await expect(morgen).toHaveClass(/hv-btn-ghost/);
  await tipp(m, morgen);
  await expect.poll(() => zeilenVon(m, 'aufschub').length).toBe(3);
  expect(m.tipper, 'Mehr, Morgen').toBe(2);
  expect(zeilenVon(m, 'aufschub').map((z) => z['aufgabe_schluessel'])).toEqual(
    [KEIM_SATZ, KEIM_SATZ_2, KEIM_SATZ_3].map((s) => `keimung_pruefen|${s}|2027-01-11`),
  );
  await expect(zeileIn(page, 'R-A1', 'Keimung prüfen · 3 Sätze')).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Auf morgen verschoben: Keimung prüfen · 3 Sätze R-A1');
});

test('UH-AK2 U13 Doppeltipper: zweiter Tipp 100 ms nach «Erledigt» auf die Aufklapptaste der nachgerückten Zeile klappt nicht auf und schreibt nichts', async ({
  page,
}) => {
  const m = await heute(page, grundstand(), GRUND_JETZT);
  // R-A3: «Würfel feucht» (Erledigt), darunter rückt «Deckel öffnen» nach
  const wuerfel = zeileIn(page, 'R-A3', 'Würfel feucht');
  const deckel = zeileIn(page, 'R-A3', 'Deckel öffnen');
  await expect(deckel).toHaveCount(1);
  await expect(mehr(wuerfel)).toBeVisible();
  await expect(mehr(deckel)).toHaveAttribute('aria-expanded', 'false');
  const erledigt = wuerfel.getByRole('button', { name: 'Erledigt', exact: true });
  await erledigt.scrollIntoViewIfNeeded();
  await frames(page);
  const e = await erledigt.boundingBox();
  const a = await mehr(wuerfel).boundingBox();
  if (!e || !a) throw new Error('keine Bounding Box');

  await page.mouse.click(e.x + e.width / 2, e.y + e.height / 2);
  await page.waitForTimeout(100);
  // zweiter Tipp auf die Stelle der Aufklapptaste: dort liegt jetzt die nachgerückte Zeile «Deckel öffnen»
  await page.mouse.click(a.x + a.width / 2, a.y + a.height / 2);
  await expect(wuerfel).toHaveCount(0);
  await page.waitForTimeout(800);

  expect(zeilenVon(m, 'ereignis').filter((z) => z['typ'] === 'aufgabe_erledigt')).toHaveLength(1);
  expect(zeilenVon(m, 'ereignis').filter((z) => z['typ'] === 'deckel_geoeffnet')).toHaveLength(0);
  expect(zeilenVon(m, 'aufschub')).toHaveLength(0);
  await expect(deckel).toHaveCount(1);
  await expect(mehr(deckel)).toHaveAttribute('aria-expanded', 'false');
  await expect(neben(deckel)).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Erledigt: Würfel feucht R-A3');
});

// ---------------------------------------------------------------------------------------------------------------
// UH-AK3 Höhe mit den Demo-Daten (lokale Datenbank)
// ---------------------------------------------------------------------------------------------------------------

mitKonto(
  'UH-AK3 Heute mit den Demo-Daten bei 360 × 780 höchstens 6 600 px hoch',
  async ({ page, konto }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await konto.anmelden(page);
    await page.goto('/#/heute');
    await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible({ timeout: 20_000 });
    // die Übersicht ist geladen: das Raster bzw. seine Aufklappzeile (den Kopf «Messgerät» gibt es seit Entscheid 0053
    // nicht mehr, Plan 376)
    await expect(page.getByRole('region', { name: 'Messgerät' })).toHaveCount(0);
    await expect(
      page
        .getByRole('button', { name: /^Alle Orte · \d+ anzeigen$/ })
        .or(page.locator('main a.hv-regalbild-feld').last()),
    ).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await frames(page);
    const mass = await page.evaluate(() => {
      const main = document.querySelector('main');
      return {
        hoehe: document.documentElement.scrollHeight,
        karten: document.querySelectorAll('main section.hv-ortskarte').length,
        zeilen: document.querySelectorAll('main li.hv-aufgabe').length,
        tasten: document.querySelectorAll('main a, main button').length,
        kinder: [...(main?.children ?? [])].map((e) => ({
          element: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`,
          name: e.getAttribute('aria-label') ?? (e.querySelector('h2')?.textContent ?? '').slice(0, 40),
          hoehe: Math.round(e.getBoundingClientRect().height),
        })),
      };
    });
    await testInfo.attach('heute-hoehen.json', {
      body: JSON.stringify(mass, null, 2),
      contentType: 'application/json',
    });
    // Vorbedingung gegen eine leere Seite (gemessen auf dem alten Stand: 15 Karten, 38 Zeilen, 13 096 px)
    expect(mass.karten, 'Ortskarten der Demo-Daten').toBeGreaterThanOrEqual(10);
    expect(mass.zeilen, 'Aufgabenzeilen der Demo-Daten').toBeGreaterThanOrEqual(25);
    expect(mass.hoehe, 'Höhe von Heute').toBeLessThanOrEqual(6600);
  },
);

// ---------------------------------------------------------------------------------------------------------------
// UH-AK4 «Rundgang starten» im ersten Bildschirm, «Mehr» mit Stromausfall (seit Entscheid 0053 ohne Kalibrierung)
// ---------------------------------------------------------------------------------------------------------------

test('UH-AK4 ohne Wechselblock steht «Rundgang starten» ganz im ersten Bildschirm über der Leiste, nicht verdeckt (360 × 640)', async ({
  page,
}) => {
  await heute(page, rundgangTeile(), RUNDGANG_JETZT, nachRundgang);
  await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const rundgang = page.getByRole('navigation', { name: 'Rundgang' }).getByRole('link', { name: RUNDGANG });
  await expect(rundgang).toHaveText('Rundgang starten (3 Orte)');
  await ohneScrollenTippbar(rundgang);
  const r = await rundgang.boundingBox();
  const n = await leiste(page).boundingBox();
  if (!r || !n) throw new Error('keine Bounding Box');
  expect(r.y + r.height, 'über der Leiste').toBeLessThanOrEqual(n.y + 0.5);
  expect(r.height).toBeGreaterThanOrEqual(68);
});

test('UH-AK4 mit offenem Wechselblock steht der Block vor «Rundgang starten», beide ohne Scrollen ganz sichtbar; «Rundgang starten» direkt nach dem Block vor der ersten Aufgabe, im Fluss', async ({
  page,
}) => {
  await heute(page, wechselblockTeile(), um('18:50'));
  const block = page.getByRole('region', { name: 'Wechselblock' });
  await expect(block).toBeVisible({ timeout: 15_000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const fuss = page.locator('main nav.hv-heute-fuss');
  await expect(fuss).toHaveCount(1);
  const rundgang = fuss.getByRole('link', { name: RUNDGANG });
  await expect(rundgang).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // Block und «Rundgang starten» ganz im ersten Bildschirm, über der Leiste, nicht verdeckt
  await expect(block).toBeInViewport({ ratio: 1 });
  await ohneScrollenTippbar(rundgang);
  const r = await rundgang.boundingBox();
  const n = await leiste(page).boundingBox();
  if (!r || !n) throw new Error('keine Bounding Box');
  expect(r.y + r.height, 'über der Leiste').toBeLessThanOrEqual(n.y + 0.5);
  expect(r.height).toBeGreaterThanOrEqual(68);

  // Reihenfolge im Dokument: Block, Rundgang, dann erst Aufgaben, Ortskarten und Stromausfall
  const lage = await page.evaluate(() => {
    const block = document.querySelector('main section.hv-block');
    const fuss = document.querySelector('main nav.hv-heute-fuss');
    if (!block || !fuss) return { gefunden: false, nachBlock: false, davor: [] as string[], position: '' };
    const nach = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const inhalt = [
      ...document.querySelectorAll('main section.hv-ortskarte, main li.hv-aufgabe, main .hv-heute-ende'),
    ];
    return {
      gefunden: true,
      nachBlock: nach(block, fuss),
      davor: inhalt.filter((e) => !nach(fuss, e)).map((e) => (e.textContent ?? '').trim().slice(0, 40)),
      position: getComputedStyle(fuss).position,
    };
  });
  expect(lage.gefunden, 'section.hv-block und nav.hv-heute-fuss').toBe(true);
  expect(lage.nachBlock, '«Rundgang starten» nach dem Block').toBe(true);
  expect(lage.davor, 'keine Aufgabe, Ortskarte und kein Seitenende vor «Rundgang starten»').toEqual([]);
  expect(['static', 'relative'], 'im Fluss, nicht haftend').toContain(lage.position);
  // «Stromausfall erfassen» bleibt am Seitenende
  await expect(
    page.locator('main .hv-heute-ende').getByRole('link', { name: /^Stromausfall erfassen/ }),
  ).toHaveCount(1);
});

test('UH-AK4 «Mehr» führt zu «Stromausfall» (#/stromausfall) zuoberst, ohne «Kalibrierung»', async ({
  page,
}) => {
  await heute(page, rundgangTeile(), RUNDGANG_JETZT, nachRundgang);
  await leiste(page).getByRole('link', { name: 'Mehr', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mehr', level: 1 })).toBeVisible();
  const eintraege = page.getByRole('list', { name: 'Mehr', exact: true }).getByRole('link');
  await expect(eintraege.nth(0)).toHaveText(/^Stromausfall/);
  await expect(eintraege.filter({ hasText: /Kalibrierung/ })).toHaveCount(0);

  await page
    .getByRole('list', { name: 'Mehr', exact: true })
    .getByRole('link', { name: /^Stromausfall/ })
    .click();
  await expect.poll(() => hash(page)).toBe('#/stromausfall');
  await expect(page.getByRole('heading', { name: 'Stromausfall', level: 1 })).toBeVisible();

  // Stromausfall ist eine Erfassungsmaske ohne Leiste: über «Zu Heute» zurück, dann wieder «Mehr»
  await page.locator('main').getByRole('link', { name: 'Zu Heute', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await leiste(page).getByRole('link', { name: 'Mehr', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mehr', level: 1 })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Mehr', exact: true }).getByRole('link').first()).toHaveText(
    /^Stromausfall/,
  );
});

// ---------------------------------------------------------------------------------------------------------------
// UH-AK5 Orte-Raster ohne Umbruch der Kennung und ohne gekürzten Status
// ---------------------------------------------------------------------------------------------------------------

test('UH-AK5 Orte als Regalbild: keine Kennung bricht um oder ragt hinaus, kein Wort ist gekürzt (R, X, Y, 360 × 640)', async ({
  page,
}) => {
  // seit #345: ein Feld mit langem Wort («Volumen offen», 13 Zeichen) in den Daten, damit der Test die Kürzung prüft;
  // das leere Gefäss 4.5 von R steht dafür auf «Volumen offen»
  const teile = vereinen(regalTeile(REGAL_JETZT), weitereAnlage('X', 'demo'), weitereAnlage('Y', 'test'));
  const platz = (teile['platz'] ?? []).find((p) => p['kennung'] === '4.5');
  const gefaess = (teile['gefaess'] ?? []).find((g) => g['platz_id'] === platz?.['id']);
  teile['v_gefaess_status'] = (teile['v_gefaess_status'] ?? []).map((z) =>
    z['gefaess_id'] === gefaess?.['id'] ? { ...z, status: 'in_betrieb_volumen_offen' } : z,
  );
  await heute(page, teile, REGAL_JETZT);
  await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible();

  // Stufe 2c: mit fälligen Aufgaben ist das Raster eingeklappt hinter «Alle Orte · n anzeigen»
  const zeile = page.getByRole('button', { name: /^Alle Orte · \d+ anzeigen$/ });
  await expect(zeile).toBeVisible();
  await expect(zeile).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main a.hv-regalbild-feld')).toHaveCount(0);
  const anzahl = Number(/Alle Orte · (\d+)/.exec(await zeile.innerText())?.[1]);
  // seit #345 zählt die Zeile alle Felder der Regalbilder: R mit 13 Gefässen, 4 Boxen und W, X und Y je 2.3 und W
  expect(anzahl, 'Zahl der Orte in der Aufklappzeile').toBe(22);
  await zeile.click();
  const offen = page.getByRole('button', { name: /^Alle Orte · \d+ einklappen$/ });
  await expect(offen).toHaveAttribute('aria-expanded', 'true');

  // seit #345 (Plan 345): statt des Rasters mit drei Spalten je Anlage ein Regalbild; die Kennung steht ohne Kürzel
  // im Feld, das Wort darunter ist nie gekürzt
  await expect(page.locator('main .hv-regalbild')).toHaveCount(3);
  await expect(page.locator('main .hv-regalbild-titel')).toHaveText([/^R · /, /^X · /, /^Y · /]);
  await expect(page.locator('main a.hv-regalbild-feld')).toHaveCount(anzahl);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const befund = await page.evaluate(() => {
    const zeilenhoehe = (e: Element) => {
      const s = getComputedStyle(e);
      return parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.25;
    };
    const imFeld = (e: Element) => {
      const r = e.getBoundingClientRect();
      const feld = e.closest('.hv-regalbild-feld')?.getBoundingClientRect();
      return feld ? r.right <= feld.right + 0.5 && r.left >= feld.left - 0.5 : false;
    };
    const kennungen = [...document.querySelectorAll('main .hv-regalbild-kennung')].map((e) => ({
      text: (e.textContent ?? '').trim(),
      ueberstand: e.scrollWidth > e.clientWidth,
      umgebrochen: e.getBoundingClientRect().height >= 1.5 * zeilenhoehe(e),
      hinaus: !imFeld(e),
    }));
    const zeilen = [...document.querySelectorAll('main .hv-regalbild-wort')].map((e) => {
      const s = getComputedStyle(e);
      const ueberlauf = e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1;
      return {
        text: (e.textContent ?? '').trim(),
        gekuerzt:
          ueberlauf &&
          (s.textOverflow === 'ellipsis' || (s.webkitLineClamp !== 'none' && s.webkitLineClamp !== '')),
        auslassung: /…$|\.\.\.$/.test((e.textContent ?? '').trim()),
        waagrecht: e.scrollWidth > e.clientWidth,
        hinaus: !imFeld(e),
      };
    });
    return { kennungen, zeilen };
  });
  expect(befund.kennungen.length).toBe(anzahl);
  for (const k of befund.kennungen) {
    expect(k.text, 'Kennung ohne Kürzel der Anlage').not.toMatch(/-/);
    expect(k.ueberstand, `${k.text}: Kennung ohne Überstand`).toBe(false);
    expect(k.umgebrochen, `${k.text}: Kennung auf einer Zeile`).toBe(false);
    expect(k.hinaus, `${k.text}: Kennung im Feld`).toBe(false);
  }
  // ein langes Wort ist dabei, sonst prüft der Test die Kürzung nicht («Volumen offen», 13 Zeichen)
  expect(Math.max(...befund.zeilen.map((z) => z.text.length)), 'längstes Wort').toBeGreaterThanOrEqual(13);
  for (const z of befund.zeilen) {
    expect(z.gekuerzt, `«${z.text}» nicht gekürzt`).toBe(false);
    expect(z.auslassung, `«${z.text}» ohne Auslassungspunkte`).toBe(false);
    expect(z.waagrecht, `«${z.text}» ohne waagrechten Überlauf`).toBe(false);
    expect(z.hinaus, `«${z.text}» im Feld`).toBe(false);
  }
  await ohneWaagrechtesScrollen(page);

  // in der Sitzung gemerkt: nach einem Maskenwechsel bleibt das Regalbild offen
  await leiste(page).getByRole('link', { name: 'Mehr', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mehr', level: 1 })).toBeVisible();
  await leiste(page).getByRole('link', { name: 'Heute', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Alle Orte · \d+ einklappen$/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.locator('main a.hv-regalbild-feld')).toHaveCount(anzahl);
});
