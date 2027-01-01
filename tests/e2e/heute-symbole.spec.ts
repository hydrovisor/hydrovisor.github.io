// Heute mit Symbolen: Aufgabenart als Symbol, Fälligkeit als Marke, Kurzprüfung als Felder (Issue #342, Plan 342
// «Erwartete Oberfläche», AK-Tabelle, Testliste «heute-symbole.spec.ts», «Entscheide des Leads nach dem Plan» und
// Festlegungen des Leads vom 6.12.2026; VH-AK1, VH-AK2, VH-AK3, VH-AK5; R5.1, R5.2, R5.3, R10.5, U13; A1 bis A17).
// REST nachgebildet (tests/e2e/rest.ts) mit beimSchreiben und beimStornieren, feste Uhr je Datenstand, Europe/Zurich
// und 360 × 640 aus der Konfiguration. Ausnahme: die Tests mit Demo-Daten laufen wie UH-AK3 (heute-dicht.spec.ts) gegen
// die lokale Datenbank über tests/e2e/konto.ts, ohne injizierte Uhr und nur lesend (kein Tipp, der schreibt; A9).
// Datenstände:
// - grundstand() (tests/unit/aufgaben-fixture.ts, Di 12.1.2027 09:00 Zürich): 14 Aufgabenarten, «Wurzeln prüfen» R-2.1
//   seit 9.1. und «Gefäss prüfen» R-2.2 seit 8.1. überfällig; mit einer eigenen Aufgabe (erfasst 10.1., wie EA-AK7).
// - rundgangTeile() (tests/fixtures/rundgang.ts, 12.1.2027): R-1.1 DWC und R-2.1 «Messen und nachfüllen» und
//   «Kurzprüfung» (heute), R-3.1 Kratky belüftet «Messen» und «Kurzprüfung»; mitWurzeln11() zusätzlich «Wurzeln
//   prüfen» R-1.1 fällig seit 10.1.; mitBelueftung11() gestern «Pumpe sprudelt nicht» in 1.1 → «Belüftung prüfen»;
//   lichtLuefterEbene3() Licht und Lüfter der Ebene 3 heute 08:30 erfasst; direktsaat31() Direktsaat Lollo Rossa am
//   5.1. in 3.1 (Satzalter 7 Tage → «Topfboden», A16).
// - keimTeile({ zweiterSatz, dritterSatz }) (tests/fixtures/keimung.ts, Mo 11.1.2027) mit Satz 82 am 4.1. gesät:
//   Boxzeile «Keimung prüfen · 3 Sätze», Satz 82 seit 8.1. fällig.
// - Demo-Daten der lokalen Datenbank (Szenarien S1 bis S9): Anlage X mit X-2.3 (DWC, Pumpe).
// Keine Personendaten, die Claude API wird nicht berührt.
//
// Erwartete Oberfläche (Plan 342 und Festlegungen des Leads):
// - Je Aufgabenzeile `li.hv-aufgabe` in `.hv-ortskarten` (Ortskarten und Liste «Aufgaben») und in der Maske Gefäss
//   (`section[aria-label="Offene Aufgaben"]`) genau ein `svg.hv-symbol[role="img"][data-symbol][aria-label]` ausserhalb
//   jeder Taste, im Dokument vor dem Titel (`.hv-aufgabe-titel`). Name und Symbol nach AUFGABEN_NAME und
//   AUFGABEN_SYMBOL (src/domain/symbole.ts).
// - `.hv-aufgabe-unter .hv-marke` mit «heute», «fällig T.M.», «n Tag(e) überfällig» oder «n Tag(e) verschoben»;
//   `.hv-marke-warn` mit genau einem `svg.hv-status-icon`, `.hv-marke` ohne -warn ohne. Kein «seit … überfällig» und
//   kein «heute fällig» in `.hv-ortskarten` und in «Offene Aufgaben».
// - Kurzprüfung `li.hv-aufgabe-kurz`: Titelzeile `.hv-aufgabe-kurz-kopf` (Symbol «Kurzprüfung», `.hv-aufgabe-titel`,
//   `small` «Nicht ok? Antippen»); `div.hv-kurzfelder[role="group"]` mit Namen «Etwas stimmt nicht? Feld
//   antippen», darin `button.hv-kurzfeld[aria-pressed]` mit Namen (aria-label) «Pumpe», «Luftzone», «Topfboden»,
//   «Licht», «Lüfter», gedrückt «Pumpe aus», «Luftzone fehlt», «Topfboden trocken», «Licht aus», «Lüfter aus»; je
//   Feld `svg.hv-symbol[data-symbol]` bzw. gedrückt `svg.hv-status-icon`. Haupttaste in `.hv-aufgabe-knoepfe` mit
//   Namen «Alles ok», «Licht melden» bzw. «2 melden». Kein `button.hv-aufgabe-mehr`, kein «Etwas stimmt nicht».
//   Sichtbare Texte dürfen weiche Trennstriche enthalten: Felder und Tasten nur über getByRole mit exaktem Namen.
// - Meldezeile «Kurzprüfung ok: R-1.1» bzw. «Kurzprüfung gespeichert: R-1.1 mit 1 Abweichung · <Massnahme>» mit
//   «Rückgängig machen».
// Zählung: jede Berührung über tipp().
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { AufgabenArt } from '../../src/domain/aufgaben.ts';
import { AUFGABEN_NAME, AUFGABEN_SYMBOL } from '../../src/domain/symbole.ts';
import { KEIM_JETZT, KEIM_SATZ_3, keimTeile, satzAnlegen } from '../fixtures/keimung.ts';
import { SORTE } from '../fixtures/messen.ts';
import { platzId, uid, type Teile } from '../fixtures/regal.ts';
import { JETZT, rundgangTeile } from '../fixtures/rundgang.ts';
import {
  pflanzSichtenNachrechnen,
  sichtenNachrechnen,
  stornoAufnehmen,
  zeileAufnehmen,
} from '../fixtures/sichten.ts';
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

const P11 = platzId('1.1');
const P31 = platzId('3.1');
const GRENZE_PX = 6600;
const GRUPPE = 'Etwas stimmt nicht? Feld antippen';
/** Name der eigenen Aufgabe (wie eigene-aufgaben.spec.ts) */
const EIGENE_NAME = 'Zelt und Luftsteine reinigen';
const EIGENE_ID = 'f3420000-0000-4000-8000-0000000000e1';

/** REST nachbilden, Uhr setzen, Seite öffnen; geschriebene Zeilen und Stornos landen im Datenstand */
async function oeffnen(
  page: Page,
  e: {
    teile: Teile;
    jetzt: Date;
    pfad: string;
    ueberschrift: string | RegExp;
    nachrechnen?: (t: Teile) => Teile;
  },
): Promise<Mitschnitt> {
  const nachrechnen = e.nachrechnen ?? ((t: Teile) => t);
  const m: Mitschnitt = {
    daten: nachrechnen(structuredClone(e.teile)),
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
        zeileAufnehmen(m.daten, tabelle, z, e.jetzt);
      }
      nachrechnen(m.daten);
    },
    (tabelle, clientId, felder) => {
      m.storniert.push([tabelle, clientId, felder]);
      stornoAufnehmen(m.daten, tabelle, clientId, e.jetzt);
      nachrechnen(m.daten);
    },
  );
  await page.clock.setFixedTime(e.jetzt);
  await page.goto(e.pfad);
  await page.reload();
  await expect(page.getByRole('heading', { name: e.ueberschrift, level: 1 })).toBeVisible({
    timeout: 15_000,
  });
  return m;
}

const nachRundgang = (t: Teile) => sichtenNachrechnen(t);
const nachPflanzen = (t: Teile) => pflanzSichtenNachrechnen(sichtenNachrechnen(t));

const heute = (page: Page, teile: Teile, jetzt = JETZT, nachrechnen: (t: Teile) => Teile = nachRundgang) =>
  oeffnen(page, { teile, jetzt, pfad: '/#/heute', ueberschrift: 'Heute', nachrechnen });

const gefaess = (page: Page, teile: Teile, code: string, jetzt = JETZT) =>
  oeffnen(page, {
    teile,
    jetzt,
    pfad: `/#/gefaess/${code}`,
    ueberschrift: new RegExp(code.slice(2).replace('.', '\\.')),
    nachrechnen: nachRundgang,
  });

/** jede Berührung zählen */
async function tipp(m: Mitschnitt, ziel: Locator): Promise<void> {
  m.tipper += 1;
  await ziel.click();
}

const region = (page: Page, code: string) => page.getByRole('region', { name: code, exact: true });
const zeileIn = (page: Page, code: string, text: string) =>
  region(page, code).getByRole('listitem').filter({ hasText: text });
const kurzIn = (page: Page, code: string) => region(page, code).locator('li.hv-aufgabe-kurz');
const offen = (page: Page) => page.getByRole('region', { name: 'Offene Aufgaben', exact: true });
const gruppe = (zeile: Locator) => zeile.getByRole('group', { name: GRUPPE, exact: true });
const feld = (zeile: Locator, name: string) => gruppe(zeile).getByRole('button', { name, exact: true });
const haupt = (zeile: Locator, name: string) =>
  zeile.locator('.hv-aufgabe-knoepfe').getByRole('button', { name, exact: true });
const marke = (zeile: Locator) => zeile.locator('.hv-aufgabe-unter .hv-marke');
const meldezeile = (page: Page) => page.locator('.hv-meldezeile[role="status"]');
const rueckgaengig = (page: Page) =>
  meldezeile(page).getByRole('button', { name: 'Rückgängig machen', exact: true });
const hash = (page: Page) => page.evaluate(() => window.location.hash);
const zeilenVon = (m: Mitschnitt, tabelle: string) =>
  m.geschrieben.filter(([t]) => t === tabelle).map(([, z]) => z);
const kurzpruefungen = (m: Mitschnitt) => zeilenVon(m, 'ereignis').filter((z) => z['typ'] === 'kurzpruefung');
const punktVon = (z: Zeile) => (z['daten'] as { punkt?: string } | undefined)?.punkt;
const okVon = (z: Zeile) => (z['daten'] as { ok?: boolean } | undefined)?.ok;
const amPlatz = (m: Mitschnitt, platz: string, punkt: string) =>
  kurzpruefungen(m).filter((z) => z['platz_id'] === platz && punktVon(z) === punkt);
const amBereich = (m: Mitschnitt) => kurzpruefungen(m).filter((z) => (z['platz_id'] ?? null) === null);
const punktOk = (m: Mitschnitt) =>
  kurzpruefungen(m)
    .map((z) => `${String(punktVon(z))} ${String(okVon(z))}`)
    .sort();

/** fachlicher Inhalt der Zeilen kurzpruefung, ohne id, client_id und gilt_ab, sortiert */
const fachlich = (m: Mitschnitt) =>
  kurzpruefungen(m)
    .map((z) => {
      const d = (z['daten'] ?? {}) as { punkt?: string; ok?: boolean; ausnahmen?: unknown };
      return JSON.stringify({
        punkt: d.punkt,
        ok: d.ok,
        ausnahmen: d.ausnahmen ?? [],
        platz_id: z['platz_id'] ?? null,
        bereich_id: z['bereich_id'] ?? null,
        aufgabe_schluessel: z['aufgabe_schluessel'] ?? null,
        war_faellig_am: z['war_faellig_am'] ?? null,
      });
    })
    .sort();

/** zwei Frames: Scroll- und Render-Ereignisse sind verarbeitet */
const frames = (page: Page) =>
  page.evaluate(() => new Promise((fertig) => requestAnimationFrame(() => requestAnimationFrame(fertig))));

/** aktiv: sichtbar, nicht gesperrt (Sperre 400 ms nach einer Aktion bzw. nach dem Erscheinen) */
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

/** Namen (aria-label) der Felder einer Kurzprüfung in der Reihenfolge der Oberfläche */
const feldNamen = (zeile: Locator) =>
  gruppe(zeile)
    .locator('button.hv-kurzfeld')
    .evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') ?? ''));

/** bereich_id der Ebene n */
const bereichVon = (t: Teile, nummer: number) =>
  (t['bereich'] ?? []).find((b) => b['nummer'] === nummer)?.['id'];

// ---------------------------------------------------------------------------------------------------------------
// Datenstände
// ---------------------------------------------------------------------------------------------------------------

function ohneWurzelpruefung11(t: Teile): Teile {
  t['ereignis'] = (t['ereignis'] ?? []).filter(
    (e) => !(e['typ'] === 'kurzpruefung' && e['platz_id'] === P11 && punktVon(e) === 'wurzeln'),
  );
  return t;
}

/** ohne die Wurzelprüfung vom 11.1. in 1.1: «Wurzeln prüfen» R-1.1 fällig seit 10.1. (wie kurzpruefung-heute.spec.ts) */
const mitWurzeln11 = (): Teile => ohneWurzelpruefung11(rundgangTeile());

/** Kurzprüfung am Platz oder Bereich (Tabelle ereignis) */
function kurzpruefungDazu(
  t: Teile,
  nr: number,
  e: { platz?: string; bereich?: unknown; punkt: string; ok: boolean; gilt: string },
): void {
  const id = uid('5e', nr);
  (t['ereignis'] ??= []).push({
    id,
    client_id: id,
    typ: 'kurzpruefung',
    anlage_id: ((t['anlage'] ?? [])[0] as Zeile | undefined)?.['id'],
    platz_id: e.platz ?? null,
    bereich_id: e.bereich ?? null,
    daten: { punkt: e.punkt, ok: e.ok, ausnahmen: [] },
    gilt_ab: e.gilt,
    storniert_am: null,
  });
}

/** gestern «Pumpe sprudelt nicht» in 1.1 (P1): heute «Belüftung prüfen» R-1.1 mit «Prüfen» */
function mitBelueftung11(): Teile {
  const t = rundgangTeile();
  kurzpruefungDazu(t, 1, { platz: P11, punkt: 'pumpe', ok: false, gilt: '2027-01-11T09:00:00.000Z' });
  return sichtenNachrechnen(t);
}

/** Licht und Lüfter der Ebene 3 heute 08:30 Zürich schon erfasst */
function lichtLuefterEbene3(): Teile {
  const t = rundgangTeile();
  const ebene3 = bereichVon(t, 3);
  for (const [i, punkt] of (['licht', 'luefter'] as const).entries())
    kurzpruefungDazu(t, 10 + i, { bereich: ebene3, punkt, ok: true, gilt: '2027-01-12T07:30:00.000Z' });
  return sichtenNachrechnen(t);
}

/** Direktsaat Lollo Rossa am 5.1. in 3.1 (Kratky belüftet): Satzalter 7 Tage, Kurzprüfung mit «Topfboden» (A16) */
function direktsaat31(): Teile {
  const t = rundgangTeile();
  satzAnlegen(t, {
    nr: 342,
    sorteId: SORTE.lollo,
    saatgutId: null,
    direktsaat: '3.1',
    schwaemme: 2,
    samen: 2,
    saatdatum: '2027-01-05',
    zieltoepfe: [],
  });
  return nachPflanzen(t);
}

/** Boxzeile mit drei Sätzen, Satz 82 am 4.1. gesät (fällig seit 8.1., wie keimbox.test.ts) */
function keimBoxAlt(): Teile {
  const t = keimTeile({ zweiterSatz: true, dritterSatz: true });
  const s82 = (t['satz'] ?? []).find((s) => s['id'] === KEIM_SATZ_3);
  if (!s82) throw new Error('Satz 82 fehlt');
  s82['saatdatum'] = '2027-01-04';
  return t;
}

/** Grundstand mit einer eigenen Aufgabe, erfasst am 10.1. (am 12.1. zwei Tage überfällig, noch nie erledigt) */
function mitEigener(): Teile {
  const t = grundstand() as Teile;
  t['eigene_aufgabe'] = [
    {
      id: EIGENE_ID,
      client_id: EIGENE_ID,
      anlage_id: ANLAGE.R,
      name: EIGENE_NAME,
      intervall_d: 30,
      letzte_erledigung: null,
      ersetzt_id: null,
      erfasst_am: '2027-01-10T08:00:00.000Z',
      app_version: 'test',
      storniert_am: null,
    },
  ];
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// Befunde im Browser
// ---------------------------------------------------------------------------------------------------------------

interface Symbolbefund {
  titel: string;
  /** Symbole mit role img ausserhalb jeder Taste */
  anzahl: number;
  name: string;
  symbol: string;
  vorTitel: boolean;
  /** Symbole mit role img innerhalb einer Taste oder eines Links */
  inTaste: number;
}

/** je Zeile: das Symbol der Aufgabenart ausserhalb jeder Taste, mit Namen, vor dem Titel */
async function symbolBefund(zeilen: Locator): Promise<Symbolbefund[]> {
  return zeilen.evaluateAll((liste) =>
    liste.map((li) => {
      const titel = li.querySelector('.hv-aufgabe-titel');
      const alle = [...li.querySelectorAll('svg.hv-symbol[role="img"]')];
      const aussen = alle.filter((s) => s.closest('a, button') === null);
      const s = aussen[0];
      return {
        titel: (titel?.textContent ?? li.textContent ?? '').trim().slice(0, 50),
        anzahl: aussen.length,
        name: (s?.getAttribute('aria-label') ?? '').trim(),
        symbol: s?.getAttribute('data-symbol') ?? '',
        vorTitel:
          s !== undefined &&
          titel !== null &&
          (s.compareDocumentPosition(titel) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
        inTaste: alle.length - aussen.length,
      };
    }),
  );
}

/** Paare «Name|Symbol» der Aufgabenarten nach src/domain/symbole.ts */
const PAARE: ReadonlySet<string> = new Set(
  (Object.keys(AUFGABEN_SYMBOL) as AufgabenArt[]).map((t) => `${AUFGABEN_NAME[t]}|${AUFGABEN_SYMBOL[t]}`),
);

function symbolePruefen(befund: readonly Symbolbefund[], wo: string): void {
  for (const z of befund) {
    const was = `${wo} «${z.titel}»`;
    expect(z.anzahl, `${was}: genau ein Symbol mit role img ausserhalb jeder Taste`).toBe(1);
    expect(z.inTaste, `${was}: kein Symbol der Aufgabenart in einer Taste`).toBe(0);
    expect(z.name, `${was}: zugänglicher Name`).not.toBe('');
    expect(z.symbol, `${was}: data-symbol`).not.toBe('');
    expect(z.vorTitel, `${was}: Symbol vor dem Titel`).toBe(true);
    expect(PAARE.has(`${z.name}|${z.symbol}`), `${was}: ${z.name} / ${z.symbol} nach AUFGABEN_*`).toBe(true);
  }
}

/** Name → Symbole und Symbol → Namen: je genau eines */
function eindeutig(befund: readonly Symbolbefund[]): { namen: number; symbole: number } {
  const jeName = new Map<string, Set<string>>();
  const jeSymbol = new Map<string, Set<string>>();
  for (const z of befund) {
    jeName.set(z.name, (jeName.get(z.name) ?? new Set()).add(z.symbol));
    jeSymbol.set(z.symbol, (jeSymbol.get(z.symbol) ?? new Set()).add(z.name));
  }
  for (const [name, s] of jeName) expect([...s], `«${name}»: ein Symbol`).toHaveLength(1);
  for (const [symbol, n] of jeSymbol) expect([...n], `Symbol ${symbol}: ein Name`).toHaveLength(1);
  return { namen: jeName.size, symbole: jeSymbol.size };
}

interface Massbefund {
  name: string;
  breite: number;
  hoehe: number;
  links: number;
  rechts: number;
  ueberstand: boolean;
}

/** Masse der Felder und der Haupttaste einer Kurzprüfung */
async function feldMasse(zeile: Locator): Promise<{ felder: Massbefund[]; taste: Massbefund | undefined }> {
  return zeile.evaluate((li) => {
    const mass = (e: Element) => {
      const r = e.getBoundingClientRect();
      return {
        name: e.getAttribute('aria-label') ?? (e.textContent ?? '').trim(),
        breite: r.width,
        hoehe: r.height,
        links: r.left,
        rechts: r.right,
        ueberstand: e.scrollWidth > e.clientWidth,
      };
    };
    const taste = li.querySelector('.hv-aufgabe-knoepfe button');
    return {
      felder: [...li.querySelectorAll('.hv-kurzfelder button.hv-kurzfeld')].map(mass),
      taste: taste ? mass(taste) : undefined,
    };
  });
}

function masseOhneUeberstand(m: { felder: Massbefund[]; taste: Massbefund | undefined }, wo: string): void {
  for (const f of [...m.felder, ...(m.taste ? [m.taste] : [])]) {
    expect(f.ueberstand, `${wo} «${f.name}»: ohne Überstand`).toBe(false);
    expect(f.links, `${wo} «${f.name}»: links im Bild`).toBeGreaterThanOrEqual(0);
    expect(f.rechts, `${wo} «${f.name}»: rechts im Bild`).toBeLessThanOrEqual(360);
  }
}

async function ohneWaagrechtesScrollen(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
    'kein waagrechtes Scrollen',
  ).toBeLessThanOrEqual(360);
}

/** Heute mit den Demo-Daten geladen (wie UH-AK3) */
async function demoHeute(page: Page): Promise<void> {
  await page.goto('/#/heute');
  await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible({ timeout: 20_000 });
  // seit Entscheid 0053 (Plan 376) ohne Kopf «Messgerät»
  await expect(page.getByRole('region', { name: 'Messgerät' })).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await frames(page);
}

const SEIT_UEBERFAELLIG = /seit \d+ Tag(en)? überfällig/;

// ---------------------------------------------------------------------------------------------------------------
// VH-AK1 Symbol je Aufgabenart
// ---------------------------------------------------------------------------------------------------------------

mitKonto(
  'VH-AK1 Demo-Daten (360 × 780): jede Aufgabenzeile in Ortskarten und Liste «Aufgaben» beginnt mit einem Symbol mit zugänglichem Namen; je Name genau ein Symbol, je Symbol genau ein Name',
  async ({ page, konto }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await konto.anmelden(page);
    await demoHeute(page);
    const befund = await symbolBefund(page.locator('main .hv-ortskarten li.hv-aufgabe'));
    // Vorbedingung gegen eine leere Seite
    expect(befund.length, 'Aufgabenzeilen der Demo-Daten').toBeGreaterThanOrEqual(25);
    symbolePruefen(befund, 'Demo');
    const { namen } = eindeutig(befund);
    expect(namen, 'verschiedene Aufgabenarten der Demo-Daten').toBeGreaterThanOrEqual(8);
  },
);

test('VH-AK1 Grundstand mit allen Typen: verschiedene Symbole je Aufgabenart, Symbol ausserhalb der Aufklapptaste', async ({
  page,
}) => {
  // seit Entscheid 0053 (Plan 376) ohne pH-Kontrolle: «Grundwasser messen» (letzte Wassermessung 14.10.2026) steht
  // als Beispiel ohne Ort in der Liste «Aufgaben»
  const t = grundstand();
  t['v_ec_wasser'] = [
    { anlage_id: ANLAGE.R, ec: 0.45, gemessen_am: '2026-10-14T07:00:00.000Z', herkunft: 'messung' },
  ];
  await heute(page, t, GRUND_JETZT, (x) => x);
  await expect(page.locator('main section.hv-ortskarte').first()).toBeVisible();
  const zeilen = page.locator('main .hv-ortskarten li.hv-aufgabe');
  const befund = await symbolBefund(zeilen);
  expect(befund.length, 'Zeilen des Grundstands').toBeGreaterThanOrEqual(15);
  symbolePruefen(befund, 'Grundstand');
  const { namen, symbole } = eindeutig(befund);
  expect(symbole, 'gleich viele Symbole wie Aufgabenarten').toBe(namen);
  // 13 Aufgabenarten zeigt Heute im Grundstand als Zeilen: «Umsetzen» steht in der Übergangsliste («Kalibrieren» im
  // Kopf «Messgerät» entfällt seit Entscheid 0053); die zwei Sätze in R-A1 sind eine Boxzeile «Keimung prüfen». Die
  // Zahl ist am Browser gemessen (Lauf vom 7.12.2026), nicht aus verteilteAufgaben() hergeleitet: das Bündel aus den Unit-Teilen liefert in
  // Heute «Keimung prüfen» statt «Station auf 1. echte Blätter».
  expect(symbole, 'verschiedene Symbole').toBeGreaterThanOrEqual(13);
  // Liste «Aufgaben» ohne Ort ebenso
  const liste = page.getByRole('list', { name: 'Aufgaben', exact: true });
  const ohneOrt = await symbolBefund(liste.getByRole('listitem'));
  expect(ohneOrt.length).toBeGreaterThanOrEqual(1);
  expect(ohneOrt.map((z) => z.symbol)).toContain('grundwasser');
  expect(ohneOrt.map((z) => z.symbol)).not.toContain('ph');
  // kein Symbol in der Aufklapptaste: der Name der Taste bleibt «<Titel> Mehr»
  const messen = zeileIn(page, 'R-3.1', 'Messen');
  await expect(messen.locator('button.hv-aufgabe-mehr')).toHaveAccessibleName('Messen Mehr');
  await expect(messen.locator('button.hv-aufgabe-mehr svg.hv-symbol')).toHaveCount(0);
  await expect(messen.getByRole('img', { name: 'Messen', exact: true })).toHaveCount(1);
});

test('VH-AK1 Maske Gefäss R-1.1: jede Zeile unter «Offene Aufgaben» mit Symbol', async ({ page }) => {
  await gefaess(page, mitWurzeln11(), 'R-1.1');
  await expect(offen(page)).toBeVisible({ timeout: 15_000 });
  const zeilen = offen(page).locator('li.hv-aufgabe');
  await expect(zeilen).toHaveCount(3);
  const befund = await symbolBefund(zeilen);
  symbolePruefen(befund, 'Gefäss');
  expect(befund.map((z) => z.name).sort()).toEqual([
    'Kurzprüfung',
    'Messen und nachfüllen',
    'Wurzeln prüfen',
  ]);
  expect(befund.map((z) => z.symbol).sort()).toEqual(['kurzpruefung', 'messen_nachfuellen', 'wurzeln']);
});

// ---------------------------------------------------------------------------------------------------------------
// VH-AK2 Fälligkeit als Marke
// ---------------------------------------------------------------------------------------------------------------

test('VH-AK2 «Messen und nachfüllen» heute fällig: Marke «heute» ohne Warnsymbol', async ({ page }) => {
  await heute(page, rundgangTeile());
  const zeile = zeileIn(page, 'R-1.1', 'Messen und nachfüllen');
  await expect(zeile).toHaveCount(1);
  await expect(marke(zeile)).toHaveCount(1);
  await expect(marke(zeile)).toHaveText('heute');
  await expect(marke(zeile)).not.toHaveClass(/hv-marke-warn/);
  await expect(marke(zeile).locator('svg.hv-status-icon')).toHaveCount(0);
  await expect(zeile).not.toContainText('heute fällig');
});

test('VH-AK2 «Wurzeln prüfen» R-1.1 fällig seit 10.1.: Marke «2 Tage überfällig» mit Warnsymbol', async ({
  page,
}) => {
  await heute(page, mitWurzeln11());
  const zeile = zeileIn(page, 'R-1.1', 'Wurzeln prüfen');
  await expect(zeile).toHaveCount(1);
  const warn = zeile.locator('.hv-aufgabe-unter .hv-marke.hv-marke-warn');
  await expect(warn).toHaveCount(1);
  await expect(warn.locator('svg.hv-status-icon')).toHaveCount(1);
  await expect(warn).toContainText('2 Tage überfällig');
  await expect(zeile).not.toContainText(SEIT_UEBERFAELLIG);
  // die Marke ist das Wort, nicht nur Farbe
  expect(((await warn.textContent()) ?? '').trim()).toBe('2 Tage überfällig');
});

test('VH-AK2 der Satz «seit … überfällig» und «heute fällig» kommen in Heute (Grundstand) und im Gefäss nicht vor', async ({
  page,
}) => {
  await heute(page, grundstand(), GRUND_JETZT, (t) => t);
  const karten = page.locator('main .hv-ortskarten');
  await expect(karten).toBeVisible();
  // Vorbedingung: der Grundstand hat überfällige Aufgaben (Wurzeln R-2.1, Gefäss prüfen R-2.2)
  const warn = karten.locator('.hv-marke.hv-marke-warn');
  expect(await warn.count(), 'überfällige Aufgaben').toBeGreaterThanOrEqual(2);
  for (const w of await warn.all()) {
    await expect(w).toContainText('überfällig');
    await expect(w.locator('svg.hv-status-icon')).toHaveCount(1);
  }
  await expect(zeileIn(page, 'R-2.1', 'Wurzeln prüfen').locator('.hv-marke-warn')).toContainText(
    '3 Tage überfällig',
  );
  for (const m of await karten.locator('.hv-marke:not(.hv-marke-warn)').all())
    await expect(m.locator('svg.hv-status-icon')).toHaveCount(0);
  const text = (await karten.textContent()) ?? '';
  expect(text).not.toMatch(SEIT_UEBERFAELLIG);
  expect(text).not.toContain('heute fällig');

  // Maske Gefäss R-1.1 mit «Wurzeln prüfen» seit 10.1.
  const seite = await page.context().newPage();
  await gefaess(seite, mitWurzeln11(), 'R-1.1');
  await expect(offen(seite)).toBeVisible({ timeout: 15_000 });
  await expect(offen(seite).locator('.hv-marke.hv-marke-warn')).toContainText('2 Tage überfällig');
  const imGefaess = (await offen(seite).textContent()) ?? '';
  expect(imGefaess).not.toMatch(SEIT_UEBERFAELLIG);
  expect(imGefaess).not.toContain('heute fällig');
  await seite.close();
});

mitKonto(
  'VH-AK2 der Satz «seit … überfällig» und «heute fällig» kommen in Heute mit den Demo-Daten nicht vor',
  async ({ page, konto }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await konto.anmelden(page);
    await demoHeute(page);
    const karten = page.locator('main .hv-ortskarten');
    expect(
      await karten.locator('li.hv-aufgabe').count(),
      'Aufgabenzeilen der Demo-Daten',
    ).toBeGreaterThanOrEqual(25);
    const text = (await karten.textContent()) ?? '';
    expect(text).not.toMatch(SEIT_UEBERFAELLIG);
    expect(text).not.toContain('heute fällig');
    // jede Marke mit einem der Wörter, Warnsymbol nur bei warn
    for (const m of await karten.locator('.hv-aufgabe-unter .hv-marke').all()) {
      const t = ((await m.textContent()) ?? '').trim();
      expect(t).toMatch(
        /^(heute|fällig \d{1,2}\.\d{1,2}\.|1 Tag (überfällig|verschoben)|\d+ Tage (überfällig|verschoben))$/,
      );
      const istWarn = ((await m.getAttribute('class')) ?? '').includes('hv-marke-warn');
      await expect(m.locator('svg.hv-status-icon')).toHaveCount(istWarn ? 1 : 0);
    }
  },
);

test('VH-AK2 Boxzeile: Sorten als Text, Marke der ältesten Aufgabe', async ({ page }) => {
  await heute(page, keimBoxAlt(), KEIM_JETZT, nachPflanzen);
  const box = zeileIn(page, 'R-A1', 'Keimung prüfen · 3 Sätze');
  await expect(box).toHaveCount(1);
  await expect(box).toContainText('Salat Lollo Rossa × 2');
  await expect(box).toContainText('Salat Eichblatt × 1');
  const warn = box.locator('.hv-aufgabe-unter .hv-marke.hv-marke-warn');
  await expect(warn).toHaveCount(1);
  await expect(warn).toContainText('3 Tage überfällig');
  await expect(warn.locator('svg.hv-status-icon')).toHaveCount(1);
  await expect(box).not.toContainText(SEIT_UEBERFAELLIG);
  // Symbol der Keimung
  const befund = await symbolBefund(box);
  symbolePruefen(befund, 'Boxzeile');
  expect(befund[0]).toMatchObject({ name: 'Keimung prüfen', symbol: 'keimung' });
});

test('VH-AK2 eigene Aufgabe: «alle 30 Tage · …» als Text, Fälligkeit als Marke', async ({ page }) => {
  await heute(page, mitEigener(), GRUND_JETZT, (t) => t);
  const liste = page.getByRole('list', { name: 'Aufgaben', exact: true });
  const zeile = liste.getByRole('listitem').filter({ hasText: EIGENE_NAME });
  await expect(zeile).toHaveCount(1);
  await expect(zeile.locator('.hv-aufgabe-unter')).toContainText('alle 30 Tage · noch nie erledigt');
  const warn = zeile.locator('.hv-aufgabe-unter .hv-marke.hv-marke-warn');
  await expect(warn).toHaveCount(1);
  await expect(warn).toContainText('2 Tage überfällig');
  await expect(warn).not.toContainText('alle 30 Tage');
  await expect(zeile).not.toContainText(SEIT_UEBERFAELLIG);
  const befund = await symbolBefund(zeile);
  symbolePruefen(befund, 'Eigene Aufgabe');
  expect(befund[0]).toMatchObject({ name: 'Eigene Aufgabe', symbol: 'eigene' });
});

// ---------------------------------------------------------------------------------------------------------------
// VH-AK3 Kurzprüfung als Felder
// ---------------------------------------------------------------------------------------------------------------

mitKonto(
  'VH-AK3 Kurzprüfung X-2.3 (Demo-Daten): drei Felder Pumpe, Licht, Lüfter, je mindestens 68 × 68 dp, Taste «Alles ok»',
  async ({ page, konto }) => {
    await konto.anmelden(page);
    await demoHeute(page);
    const zeile = kurzIn(page, 'X-2.3');
    // Vorbedingung: die Kurzprüfung X-2.3 ist fällig (Demo-Stand nach npm run demo -- --laden, A9)
    await expect(
      zeile,
      'Kurzprüfung X-2.3 fällig: Demo-Daten neu laden (npm run demo -- --laden), falls sie schon erledigt ist',
    ).toHaveCount(1);
    await zeile.scrollIntoViewIfNeeded();
    await frames(page);
    expect(await feldNamen(zeile)).toEqual(['Pumpe', 'Licht', 'Lüfter']);
    for (const name of ['Pumpe', 'Licht', 'Lüfter']) {
      await expect(feld(zeile, name)).toHaveAttribute('aria-pressed', 'false');
      await expect(feld(zeile, name).locator('svg.hv-symbol[data-symbol]')).toHaveCount(1);
    }
    await expect(haupt(zeile, 'Alles ok')).toBeVisible();
    await expect(zeile.locator('button.hv-aufgabe-mehr')).toHaveCount(0);
    await expect(zeile.getByRole('link', { name: 'Etwas stimmt nicht' })).toHaveCount(0);
    const masse = await feldMasse(zeile);
    expect(masse.felder).toHaveLength(3);
    for (const f of masse.felder) {
      expect(f.breite, `«${f.name}» breit`).toBeGreaterThanOrEqual(68);
      expect(f.hoehe, `«${f.name}» hoch`).toBeGreaterThanOrEqual(68);
    }
    expect(masse.taste?.hoehe ?? 0, 'Haupttaste hoch').toBeGreaterThanOrEqual(68);
    masseOhneUeberstand(masse, 'X-2.3');
    // nur lesend: kein Tipp
  },
);

test('VH-AK3 ohne Antippen speichert «Alles ok» wie bisher (R-1.1)', async ({ page }) => {
  const m = await heute(page, rundgangTeile());
  const zeile = kurzIn(page, 'R-1.1');
  await expect(zeile).toHaveCount(1);
  expect(await feldNamen(zeile)).toEqual(['Pumpe', 'Licht', 'Lüfter']);
  // Titelzeile mit Symbol, Titel und kleinem Hinweis
  const kopf = zeile.locator('.hv-aufgabe-kurz-kopf');
  await expect(kopf.getByRole('img', { name: 'Kurzprüfung', exact: true })).toHaveCount(1);
  await expect(kopf.locator('.hv-aufgabe-titel')).toHaveText('Kurzprüfung');
  await expect(kopf.locator('small')).toHaveText('Nicht ok? Antippen');
  const vorher = await hash(page);

  await tipp(m, haupt(zeile, 'Alles ok'));
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Kurzprüfung ok: R-1.1');
  await expect(rueckgaengig(page)).toBeVisible();
  expect(m.tipper, 'ein Tipper').toBe(1);
  expect(await hash(page), 'ohne Maskenwechsel').toBe(vorher);

  await expect.poll(() => kurzpruefungen(m).length).toBe(3);
  expect(punktOk(m)).toEqual(['licht true', 'luefter true', 'pumpe true']);
  const pumpe = amPlatz(m, P11, 'pumpe')[0] as Zeile;
  expect(pumpe['aufgabe_schluessel']).toBe(`kurzpruefung|${P11}|2027-01-12`);
  expect(pumpe['war_faellig_am']).toBe('2027-01-12');
  for (const z of amBereich(m)) expect(z['bereich_id']).toBe(bereichVon(m.daten, 1));
});

test('VH-AK3 nach Antippen von «Licht» heisst die Taste «Licht melden» und speichert dieselben Zeilen wie der bisherige Weg über die Maske Kurzprüfung mit Licht', async ({
  page,
}) => {
  // Seite A: Heute, Feld «Licht», «Licht melden»
  const a = await heute(page, rundgangTeile());
  const zeile = kurzIn(page, 'R-1.1');
  await expect(zeile).toHaveCount(1);
  await expect(haupt(zeile, 'Alles ok')).toBeVisible();
  await tipp(a, feld(zeile, 'Licht'));
  const licht = feld(zeile, 'Licht aus');
  await expect(licht).toHaveAttribute('aria-pressed', 'true');
  await expect(licht.locator('svg.hv-status-icon')).toHaveCount(1);
  await expect(licht.locator('svg.hv-symbol')).toHaveCount(0);
  await expect(feld(zeile, 'Pumpe')).toHaveAttribute('aria-pressed', 'false');
  await expect(haupt(zeile, 'Alles ok')).toHaveCount(0);
  expect(a.geschrieben, 'das Feld schreibt nicht').toEqual([]);
  await tipp(a, haupt(zeile, 'Licht melden'));
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Kurzprüfung gespeichert: R-1.1 mit 1 Abweichung');
  await expect(meldezeile(page)).toContainText('AC10-Zeitplan und Stromzufuhr des Lichts prüfen');
  await expect.poll(() => kurzpruefungen(a).length).toBe(3);
  expect(a.tipper, 'Feld, Taste').toBe(2);
  expect(punktOk(a)).toEqual(['licht false', 'luefter true', 'pumpe true']);

  // Seite B: bisheriger Weg über die Maske Kurzprüfung mit «Licht an?» nein
  const seite = await page.context().newPage();
  const b = await oeffnen(seite, {
    teile: rundgangTeile(),
    jetzt: JETZT,
    pfad: '/#/kurzpruefung/R-1.1',
    ueberschrift: /R-1\.1/,
    nachrechnen: nachRundgang,
  });
  await tipp(b, seite.getByRole('button', { name: /^Licht an\?/ }));
  await tipp(b, seite.getByRole('button', { name: 'Speichern mit 1 Abweichung', exact: true }));
  await expect.poll(() => kurzpruefungen(b).length).toBe(3);

  expect(fachlich(a)).toEqual(fachlich(b));
  await seite.close();
});

test('VH-AK3 zweiter Tipp auf «Licht» nimmt die Abweichung zurück, Taste wieder «Alles ok»; zwei Felder ergeben «2 melden»', async ({
  page,
}) => {
  const m = await heute(page, rundgangTeile());
  const zeile = kurzIn(page, 'R-1.1');
  await tipp(m, feld(zeile, 'Licht'));
  await expect(feld(zeile, 'Licht aus')).toHaveAttribute('aria-pressed', 'true');
  await expect(haupt(zeile, 'Licht melden')).toBeVisible();
  await tipp(m, feld(zeile, 'Licht aus'));
  await expect(feld(zeile, 'Licht')).toHaveAttribute('aria-pressed', 'false');
  await expect(feld(zeile, 'Licht').locator('svg.hv-symbol[data-symbol]')).toHaveCount(1);
  await expect(haupt(zeile, 'Alles ok')).toBeVisible();
  await expect(haupt(zeile, 'Licht melden')).toHaveCount(0);

  await tipp(m, feld(zeile, 'Licht'));
  await tipp(m, feld(zeile, 'Pumpe'));
  await expect(feld(zeile, 'Pumpe aus')).toHaveAttribute('aria-pressed', 'true');
  await expect(feld(zeile, 'Licht aus')).toHaveAttribute('aria-pressed', 'true');
  await expect(haupt(zeile, '2 melden')).toBeVisible();
  await expect(gruppe(zeile).locator('button.hv-kurzfeld[aria-pressed="true"]')).toHaveCount(2);
  // die Felder schreiben nichts
  expect(m.geschrieben).toEqual([]);
});

test('VH-AK3 «Pumpe melden»: Meldung «Kurzprüfung gespeichert: R-1.1 mit 1 Abweichung · Pumpe, Schlauch und Luftstein prüfen …», «Rückgängig machen» storniert alle Zeilen (storno_grund rueckgaengig), die Zeile steht wieder mit leeren Feldern', async ({
  page,
}) => {
  const m = await heute(page, rundgangTeile());
  const zeile = kurzIn(page, 'R-1.1');
  await tipp(m, feld(zeile, 'Pumpe'));
  await expect(feld(zeile, 'Pumpe aus')).toHaveAttribute('aria-pressed', 'true');
  await tipp(m, haupt(zeile, 'Pumpe melden'));
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Kurzprüfung gespeichert: R-1.1 mit 1 Abweichung');
  await expect(meldezeile(page)).toContainText('Pumpe, Schlauch und Luftstein prüfen');
  await expect.poll(() => kurzpruefungen(m).length).toBe(3);
  expect(punktOk(m)).toEqual(['licht true', 'luefter true', 'pumpe false']);
  for (const z of amBereich(m))
    expect((z['daten'] as { ausnahmen?: unknown }).ausnahmen, 'Code der Abweichung am Bereich').toEqual([
      'R-1.1',
    ]);
  const ids = kurzpruefungen(m).map((z) => z['client_id']);

  await aktiv(rueckgaengig(page));
  await tipp(m, rueckgaengig(page));
  for (const id of ids) await storniert(m, 'ereignis', id);
  await expect(meldezeile(page)).toContainText('Rückgängig gemacht');
  await expect(zeile).toHaveCount(1);
  await expect(gruppe(zeile).locator('button.hv-kurzfeld[aria-pressed="true"]')).toHaveCount(0);
  expect(await feldNamen(zeile)).toEqual(['Pumpe', 'Licht', 'Lüfter']);
  await expect(haupt(zeile, 'Alles ok')).toBeVisible();
  expect(kurzpruefungen(m)).toHaveLength(3);
});

test('VH-AK3 Kratky belüftet R-3.1: Felder Luftzone, Licht, Lüfter', async ({ page }) => {
  await heute(page, rundgangTeile());
  const zeile = kurzIn(page, 'R-3.1');
  await expect(zeile).toHaveCount(1);
  expect(await feldNamen(zeile)).toEqual(['Luftzone', 'Licht', 'Lüfter']);
  await expect(feld(zeile, 'Luftzone').locator('svg.hv-symbol[data-symbol="luftzone"]')).toHaveCount(1);
  await expect(feld(zeile, 'Pumpe')).toHaveCount(0);
});

// eigener Test mit eigenem Kontext: eine zweite Seite desselben Kontexts teilt das gespeicherte Bündel der ersten
test('VH-AK3 Kratky belüftet R-3.1: nur Luftzone, wenn Licht und Lüfter der Ebene heute erfasst sind', async ({
  page,
}) => {
  const m = await heute(page, lichtLuefterEbene3());
  const nur = kurzIn(page, 'R-3.1');
  await expect(nur).toHaveCount(1);
  expect(await feldNamen(nur)).toEqual(['Luftzone']);
  await tipp(m, feld(nur, 'Luftzone'));
  await expect(feld(nur, 'Luftzone fehlt')).toHaveAttribute('aria-pressed', 'true');
  await tipp(m, haupt(nur, 'Luftzone melden'));
  await expect.poll(() => kurzpruefungen(m).length).toBe(1);
  expect(amPlatz(m, P31, 'luftzone').map(okVon)).toEqual([false]);
  expect(amBereich(m)).toEqual([]);
});

test('VH-AK3 Maske Gefäss R-1.1: dieselben Felder und die Taste, kein «Etwas stimmt nicht»; «Licht melden» schreibt wie in Heute', async ({
  page,
}) => {
  const m = await gefaess(page, rundgangTeile(), 'R-1.1');
  await expect(offen(page)).toBeVisible({ timeout: 15_000 });
  const zeile = offen(page).locator('li.hv-aufgabe-kurz');
  await expect(zeile).toHaveCount(1);
  expect(await feldNamen(zeile)).toEqual(['Pumpe', 'Licht', 'Lüfter']);
  await expect(offen(page).getByRole('link', { name: 'Etwas stimmt nicht' })).toHaveCount(0);
  await expect(offen(page).getByRole('button', { name: 'Etwas stimmt nicht' })).toHaveCount(0);
  await expect(haupt(zeile, 'Alles ok')).toBeVisible();
  const vorher = await hash(page);

  await tipp(m, feld(zeile, 'Licht'));
  await expect(feld(zeile, 'Licht aus')).toHaveAttribute('aria-pressed', 'true');
  await tipp(m, haupt(zeile, 'Licht melden'));
  await expect(zeile).toHaveCount(0);
  await expect(meldezeile(page)).toContainText('Kurzprüfung gespeichert: R-1.1 mit 1 Abweichung');
  await expect.poll(() => kurzpruefungen(m).length).toBe(3);
  expect(punktOk(m)).toEqual(['licht false', 'luefter true', 'pumpe true']);
  expect((amPlatz(m, P11, 'pumpe')[0] as Zeile)['aufgabe_schluessel']).toBe(`kurzpruefung|${P11}|2027-01-12`);
  expect(m.tipper).toBe(2);
  expect(await hash(page), 'bleibt in der Maske Gefäss').toBe(vorher);
});

test('VH-AK3 die Route #/kurzpruefung/R-1.1 bleibt erreichbar: «Prüfen» an «Belüftung prüfen» öffnet sie', async ({
  page,
}) => {
  const m = await heute(page, mitBelueftung11());
  const zeile = zeileIn(page, 'R-1.1', 'Belüftung prüfen');
  await expect(zeile).toHaveCount(1);
  await tipp(m, zeile.locator('.hv-aufgabe-knoepfe').getByRole('link', { name: 'Prüfen', exact: true }));
  await expect.poll(() => hash(page)).toMatch(/^#\/kurzpruefung\/R-1\.1/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('R-1.1');
  await expect(page.getByRole('button', { name: /^Licht an\?/ })).toBeVisible();
  expect(m.tipper).toBe(1);
  expect(kurzpruefungen(m)).toHaveLength(0);
});

test('VH-AK3 U13 Doppeltipper: zweiter Tipp 100 ms nach «Licht melden» auf die nachgerückte Zeile schreibt nichts', async ({
  page,
}) => {
  // R-1.1: «Messen und nachfüllen», «Kurzprüfung», darunter rückt «Wurzeln prüfen» nach
  const m = await heute(page, mitWurzeln11());
  const zeile = kurzIn(page, 'R-1.1');
  const wurzeln = zeileIn(page, 'R-1.1', 'Wurzeln prüfen');
  await expect(wurzeln).toHaveCount(1);
  await tipp(m, feld(zeile, 'Licht'));
  const melden = haupt(zeile, 'Licht melden');
  await melden.scrollIntoViewIfNeeded();
  await frames(page);
  const box = await melden.boundingBox();
  if (!box) throw new Error('«Licht melden»: keine Bounding Box');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.click(x, y);
  await page.waitForTimeout(100);
  await page.mouse.click(x, y);
  await expect(zeile).toHaveCount(0);
  // Zeit für einen allfälligen zweiten Schreibvorgang
  await page.waitForTimeout(800);

  expect(amPlatz(m, P11, 'pumpe')).toHaveLength(1);
  expect(amPlatz(m, P11, 'wurzeln')).toHaveLength(0);
  expect(amBereich(m)).toHaveLength(2);
  expect(punktOk(m)).toEqual(['licht false', 'luefter true', 'pumpe true']);
  expect(zeilenVon(m, 'aufschub')).toHaveLength(0);
  expect(await hash(page)).not.toMatch(/^#\/(messen|gefaess|kurzpruefung)\//);
  await expect(wurzeln).toHaveCount(1);
  await expect(wurzeln.getByRole('button', { name: 'Wurzeln ok', exact: true })).toBeVisible();
});

// ---------------------------------------------------------------------------------------------------------------
// VH-AK5 Höhe und Breite
// ---------------------------------------------------------------------------------------------------------------

mitKonto(
  'VH-AK5 Heute mit den Demo-Daten bei 360 × 780 höchstens 6 600 px hoch',
  async ({ page, konto }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await konto.anmelden(page);
    await demoHeute(page);
    await expect(
      page
        .getByRole('button', { name: /^Alle Orte · \d+ anzeigen$/ })
        .or(page.locator('main a.hv-regalbild-feld').last()),
    ).toBeVisible();
    await frames(page);
    const mass = await page.evaluate(() => {
      const main = document.querySelector('main');
      const zeilen = [...document.querySelectorAll('main li.hv-aufgabe')].map((li) => {
        const titel = li.querySelector('.hv-aufgabe-titel');
        const zeilenhoehe = titel ? parseFloat(getComputedStyle(titel).lineHeight) || 24 : 24;
        const umbrochen = titel ? titel.getBoundingClientRect().height > zeilenhoehe * 1.5 : false;
        return {
          art: li.classList.contains('hv-aufgabe-kurz') ? 'kurz' : umbrochen ? 'dicht-umbrochen' : 'dicht',
          hoehe: Math.round(li.getBoundingClientRect().height),
          titel: (titel?.textContent ?? '').trim().slice(0, 40),
        };
      });
      const jeArt: Record<string, { anzahl: number; summe: number; max: number }> = {};
      for (const z of zeilen) {
        const s = (jeArt[z.art] ??= { anzahl: 0, summe: 0, max: 0 });
        s.anzahl += 1;
        s.summe += z.hoehe;
        s.max = Math.max(s.max, z.hoehe);
      }
      return {
        hoehe: document.documentElement.scrollHeight,
        karten: document.querySelectorAll('main section.hv-ortskarte').length,
        zeilen: zeilen.length,
        kurz: zeilen.filter((z) => z.art === 'kurz').length,
        jeArt,
        bereiche: [...(main?.children ?? [])].map((e) => ({
          element: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`,
          name: e.getAttribute('aria-label') ?? (e.querySelector('h2')?.textContent ?? '').slice(0, 40),
          hoehe: Math.round(e.getBoundingClientRect().height),
        })),
        jeZeile: zeilen,
      };
    });
    await testInfo.attach('heute-hoehen-342.json', {
      body: JSON.stringify(mass, null, 2),
      contentType: 'application/json',
    });
    // Vorbedingung gegen eine leere Seite (Messung vor dem Plan: 7 Kurzprüfungen, 6 366 px)
    expect(mass.zeilen, 'Aufgabenzeilen der Demo-Daten').toBeGreaterThanOrEqual(25);
    expect(mass.kurz, 'Kurzprüfungen der Demo-Daten').toBeGreaterThanOrEqual(7);
    expect(mass.hoehe, 'Höhe von Heute').toBeLessThanOrEqual(GRENZE_PX);
  },
);

mitKonto('VH-AK5 kein waagrechtes Scrollen bei 360 × 640 (Demo-Daten)', async ({ page, konto }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await konto.anmelden(page);
  await demoHeute(page);
  await ohneWaagrechtesScrollen(page);
  const kurz = page.locator('main li.hv-aufgabe-kurz');
  expect(await kurz.count(), 'Kurzprüfungen der Demo-Daten').toBeGreaterThanOrEqual(1);
  for (const z of await kurz.all()) {
    const masse = await feldMasse(z);
    for (const f of masse.felder) {
      expect(f.breite, `«${f.name}» breit`).toBeGreaterThanOrEqual(68);
      expect(f.hoehe, `«${f.name}» hoch`).toBeGreaterThanOrEqual(68);
    }
    masseOhneUeberstand(masse, 'Demo');
  }
});

test('VH-AK5 kein waagrechtes Scrollen bei 360 × 640: Kratky-Direktsaat mit «Topfboden» gedrückt', async ({
  page,
}) => {
  const m = await heute(page, direktsaat31(), JETZT, nachPflanzen);
  const zeile = kurzIn(page, 'R-3.1');
  await expect(zeile).toHaveCount(1);
  expect(await feldNamen(zeile)).toEqual(['Topfboden', 'Licht', 'Lüfter']);
  await expect(feld(zeile, 'Topfboden').locator('svg.hv-symbol[data-symbol="topfboden"]')).toHaveCount(1);
  await tipp(m, feld(zeile, 'Topfboden'));
  await expect(feld(zeile, 'Topfboden trocken')).toHaveAttribute('aria-pressed', 'true');
  const melden = haupt(zeile, 'Topfboden melden');
  await expect(melden).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await melden.scrollIntoViewIfNeeded();
  await frames(page);
  await expect(melden).toBeInViewport({ ratio: 1 });
  const masse = await feldMasse(zeile);
  expect(masse.felder).toHaveLength(3);
  for (const f of masse.felder) {
    expect(f.breite, `«${f.name}» breit`).toBeGreaterThanOrEqual(68);
    expect(f.hoehe, `«${f.name}» hoch`).toBeGreaterThanOrEqual(68);
  }
  expect(masse.taste?.name).toBe('Topfboden melden');
  expect(masse.taste?.hoehe ?? 0).toBeGreaterThanOrEqual(68);
  masseOhneUeberstand(masse, 'Direktsaat');
  await ohneWaagrechtesScrollen(page);
  expect(m.geschrieben, 'das Feld schreibt nicht').toEqual([]);
});
