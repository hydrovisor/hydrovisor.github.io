// W15-AK1 und W15-AK4 [Unit] (Issue #290, W0 Runde 15; Plan docs/plaene/290.md, Konzept 9.3, 9.4 und 9.6,
// 03_import_w0.md Abschnitt 7, V1 bis V13): Der Validator über die echten Dateien in data/ (wie npm run w0:pruefen)
// meldet keinen Verstoss; die Zeilen der Runde 15 (data/wissensbasis/kandidaten/berichte/lead_entscheide_runde-15.md)
// stehen mit genau diesen Werten und freigegeben_am 2026-11-28 in freigegeben/art.csv und profilwert.csv; die
// ersetzten Fassungen (Systemeignung Tomate kratky, Nüsslisalat dwc, Spinat dwc; pH der Tomaten-Anzucht 5.6 bis 5.8
// auf Ebene Art und Kulturgruppe; nach Prüfer Runde 1 umsetzen_bis_d Tomate 16 und Chili 20, neu je 42) stehen nicht
// mehr in freigegeben/ und sind in kandidaten/ verworfen mit Verweis «ersetzt durch»; die geprüften und nicht
// geänderten Werte (EC Tomate Wachstum, umsetzen_ab_d Tomate und Chili, Umsetzfenster Pak Choi und Schnittlauch)
// bleiben; alle übrigen
// Zeilen der fünf freigegebenen Dateien entsprechen dem Stand vor der Runde (origin/main 6d06f91, Zeilenzahl und
// Prüfsumme als Konstante); Lücken ohne Quelle erzeugen keine Zeile; jede Quelle neuer Zeilen steht in quelle.csv;
// sorten.csv trägt die 13 Katalogwerte von 11 Sorten mit katalog_quelle, sonst unverändert.
// W15-AK4: docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von scripts/w0/passungsmatrix.ts und trägt die
// Einstufungen am Umsetztag bzw. bei Direktsaat nach Runde 15.
// Datenpaket: Die Daten sind vor den Tests freigegeben (Commits 1e19bb8, 56f430b), die Tests sind deshalb sofort grün.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pruefen } from '../../src/domain/w0/validator.ts';
import { csvLesen } from '../../src/domain/w0/csv.ts';
import { repository } from './w0-fixture.ts';
import { PFAD, tabelle, type Zeile } from './w0-hilfen.ts';
import { vor0056 } from './w0-stand-vor-0056.ts';

type W0Dateien = Parameters<typeof pruefen>[0];

const RUNDE15_DATUM = '2026-11-28';
const WURZEL = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Stand vor Runde 15: Dateien auf origin/main 6d06f91 (28.11.2026, nach der Korrektur #277 und der Passungsmatrix
 * #287). Zeilenzahl und Prüfsumme einmalig am 28.11.2026 aus `git show origin/main:<datei>` mit pruefsumme() unten
 * berechnet (dieselbe Funktion wie in w0-runde13.test.ts); bei art.csv ohne die drei ersetzten Systemeignungen und
 * (Nachbesserung nach Prüfer Runde 1) ohne umsetzen_bis_d von Tomate und Chili (168 Zeilen, davon 163 unverändert;
 * vorher 165 und '97454cbb87b20'), bei profilwert.csv ohne die zwei ersetzten pH-Zeilen (381, davon 379). quelle.csv
 * hat in Runde 15 nur neue Zeilen. Der Test braucht so keine Git-Historie (Job unit checkt flach aus).
 */
const AUSGANGSCOMMIT = '6d06f91';
const AUSGANGSSTAND: Record<string, { zeilen: number; pruefsumme: string }> = {
  [PFAD.art]: { zeilen: 163, pruefsumme: '10f9da92f56728' },
  [PFAD.profilwert]: { zeilen: 379, pruefsumme: 'cf918ed526c29' },
  [PFAD.quelle]: { zeilen: 113, pruefsumme: 'b968398b3933e' },
  [PFAD.kulturgruppe]: { zeilen: 6, pruefsumme: '136f279f3faf77' },
  [PFAD.saatempfehlung]: { zeilen: 17, pruefsumme: '744523c0c062e' },
};

/** sorten.csv vor Runde 15: alle 22 Zeilen ohne die drei Katalogspalten, und die 11 Sorten ohne Katalogwert ganz */
const SORTEN_AUSGANGSSTAND = {
  zeilen: 22,
  ohneKatalogspalten: '1a3f8cc7c91329',
  uebrigeZeilen: 11,
  uebrigePruefsumme: '1e0cc38e8a13fb',
} as const;

interface NeueZeile {
  wert: string;
  quelleId: string;
}

/**
 * Tabelle «Neue oder geänderte freigegebene Zeilen auf Ebene Art» im Bericht (27 Zeilen in art.csv; davon zwei aus
 * der Nachbesserung nach Prüfer Runde 1: umsetzen_bis_d Tomate und Chili 42, Regel D8 Satz 2, Klasse B1)
 */
const RUNDE15_ART: Record<string, NeueZeile> = {
  'ak.lactuca_sativa.babyleaf.kulturdauer_typisch_d': {
    wert: '25',
    quelleId: 'frontiers-babyleaf-nitrat-floating-2021',
  },
  'ak.lactuca_sativa.schnitt.kulturdauer_typisch_d': {
    wert: '42',
    quelleId: 'jas-lettuce-cut-and-come-again-2017',
  },
  'art.allium_schoenoprasum.wuchshoehe_max_mm': { wert: '460', quelleId: 'plantvillage-psu-schnittlauch' },
  'art.beta_vulgaris_cicla.pythium': { wert: 'gering', quelleId: 'ufl-hs1279' },
  'art.beta_vulgaris_cicla.systemeignung': { wert: 'dwc', quelleId: 'plants-mangold-durchfluss-2021' },
  'art.beta_vulgaris_cicla.wuchsform': { wert: 'aufrecht', quelleId: 'ufl-hs1279' },
  'art.beta_vulgaris_cicla.wuchshoehe_max_mm': { wert: '610', quelleId: 'ufl-hs1279' },
  'art.beta_vulgaris_conditiva.wuchsform': {
    wert: 'aufrecht',
    quelleId: 'ncsu-toolbox-beta-vulgaris-garden-beet',
  },
  'art.beta_vulgaris_conditiva.wuchshoehe_max_mm': {
    wert: '457',
    quelleId: 'ncsu-toolbox-beta-vulgaris-garden-beet',
  },
  'art.brassica_rapa_chinensis.wuchshoehe_max_mm': { wert: '457', quelleId: 'risegardens-bok-choy-2026' },
  'art.capsicum_annuum.systemeignung': { wert: 'dwc', quelleId: 'bmc-paprika-sauerstoff-hydroponik-2024' },
  'art.lactuca_sativa.wasserbedarf_je_pflanze_l': { wert: '5.7', quelleId: 'ufl-hs1488-2025' },
  'art.lactuca_sativa.wuchshoehe_max_mm': { wert: '305', quelleId: 'ncsu-toolbox-lactuca-sativa' },
  'art.ocimum_basilicum.umsetzen_bis_d': {
    wert: '41',
    quelleId: 'adv-hort-sci-39-basilikum-dauerlicht-2025',
  },
  'art.ocimum_basilicum.wuchshoehe_max_mm': { wert: '700', quelleId: 'fao-aquaponik-2014' },
  'art.petroselinum_crispum.wuchsform': { wert: 'aufrecht', quelleId: 'plantvillage-psu-petersilie' },
  'art.petroselinum_crispum.wuchshoehe_max_mm': { wert: '600', quelleId: 'fao-aquaponik-2014' },
  'art.solanum_lycopersicum.systemeignung': {
    wert: 'beide',
    quelleId: 'missouri-tomaten-hydroponik-einsteiger',
  },
  'art.solanum_lycopersicum.wasserbedarf_je_pflanze_l': {
    wert: '168',
    quelleId: 'frontiers-nft-cherry-bari-2016',
  },
  'art.solanum_lycopersicum.umsetzen_bis_d': { wert: '42', quelleId: 'alberta-tomaten-vermehrung' },
  'art.capsicum_annuum.umsetzen_bis_d': { wert: '42', quelleId: 'alberta-sweet-bell-peppers' },
  'art.spinacia_oleracea.systemeignung': { wert: 'beide', quelleId: 'ahs-spinat-floating-belueftung-2011' },
  'art.spinacia_oleracea.wuchsform': { wert: 'rosette', quelleId: 'bbch-monografie-2001' },
  'art.spinacia_oleracea.wuchshoehe_max_mm': { wert: '305', quelleId: 'ncsu-toolbox-spinacia-oleracea' },
  'art.valerianella_locusta.systemeignung': { wert: 'beide', quelleId: 'buckethydroponics-mache-2016' },
  'art.valerianella_locusta.wuchsform': {
    wert: 'rosette',
    quelleId: 'johnnys-mache-key-growing-information',
  },
  'art.valerianella_locusta.wuchshoehe_max_mm': {
    wert: '76',
    quelleId: 'johnnys-mache-key-growing-information',
  },
};

/** Korrektur #277 (gleiches Datum 2026-11-28, eigener Test w0-korrektur-1128.test.ts) */
const KORREKTUR_277 = [
  'ak.lactuca_sativa.schnitt.kulturdauer_max_d',
  'ak.valerianella_locusta.kopf.ernte_ab_d',
];

/**
 * #292 (Entscheid 0036, gleiches Datum 2026-11-28, eigener Test w0-entscheid-0036.test.ts): zwei neue Zeilen nach der
 * Runde; im Vergleich mit dem Stand vor der Runde wie die Zeilen der Runde ausgenommen
 */
const ENTSCHEID_0036 = [
  'ak.petroselinum_crispum.dauerkultur_blatt.entspitzen',
  'ak.allium_schoenoprasum.dauerkultur_blatt.entspitzen',
];

interface NeuerProfilwert {
  ebene: string;
  bezug: string;
  min: string;
  max: string;
  quelleId: string;
}

/** pH der Tomaten-Anzucht: Art (Regel E1 aus pH 5.5, Klasse A) und Mindestzeile V13 der Kulturgruppe als Kopie */
const RUNDE15_PROFILWERT: Record<string, NeuerProfilwert> = {
  'pw.solanum_lycopersicum.anzucht.ph': {
    ebene: 'art',
    bezug: 'solanum_lycopersicum',
    min: '5.3',
    max: '5.7',
    quelleId: 'frontiers-led-saemlinge-2023',
  },
  'pw.fruchtgemuese.anzucht.ph': {
    ebene: 'kulturgruppe',
    bezug: 'fruchtgemuese',
    min: '5.3',
    max: '5.7',
    quelleId: 'frontiers-led-saemlinge-2023',
  },
};

interface Ersetzt {
  /** kandidat_id der alten, bisher freigegebenen Fassung */
  alt: string;
  altWert: string;
  /** kandidat_id der neuen Fassung, auf die der Verweis «ersetzt durch» zeigt */
  neu: string;
}

/** Ersetzte Fassungen (Abschnitt «Ersetzte Fassungen» im Bericht) */
const ERSETZT_ART: Record<string, Ersetzt> = {
  'art.solanum_lycopersicum.systemeignung': {
    alt: 'art.solanum_lycopersicum.systemeignung#1',
    altWert: 'kratky',
    neu: 'art.solanum_lycopersicum.systemeignung#4',
  },
  'art.valerianella_locusta.systemeignung': {
    alt: 'art.valerianella_locusta.systemeignung#1',
    altWert: 'dwc',
    neu: 'art.valerianella_locusta.systemeignung#3',
  },
  'art.spinacia_oleracea.systemeignung': {
    alt: 'art.spinacia_oleracea.systemeignung#2',
    altWert: 'dwc',
    neu: 'art.spinacia_oleracea.systemeignung#6',
  },
  // Nachbesserung nach Prüfer Runde 1
  'art.solanum_lycopersicum.umsetzen_bis_d': {
    alt: 'art.solanum_lycopersicum.umsetzen_bis_d#1',
    altWert: '16',
    neu: 'art.solanum_lycopersicum.umsetzen_bis_d#3',
  },
  'art.capsicum_annuum.umsetzen_bis_d': {
    alt: 'art.capsicum_annuum.umsetzen_bis_d#1',
    altWert: '20',
    neu: 'art.capsicum_annuum.umsetzen_bis_d#5',
  },
};

const ERSETZT_PROFILWERT: Record<string, Ersetzt> = {
  'pw.solanum_lycopersicum.anzucht.ph': {
    alt: 'pw.solanum_lycopersicum.anzucht.ph#1',
    altWert: '5.6/5.8',
    neu: 'pw.solanum_lycopersicum.anzucht.ph#7',
  },
  'pw.fruchtgemuese.anzucht.ph': {
    alt: 'pw.fruchtgemuese.anzucht.ph#1',
    altWert: '5.6/5.8',
    neu: 'pw.fruchtgemuese.anzucht.ph#2',
  },
};

/**
 * Abschnitt «Geprüft und nicht geändert»: Wert und freigegeben_am bleiben. umsetzen_bis_d von Tomate (16) und Chili
 * (20) ist seit der Nachbesserung nach Prüfer Runde 1 ersetzt (42, RUNDE15_ART und ERSETZT_ART).
 */
const NICHT_GEAENDERT_ART: [string, string, string][] = [
  ['art.solanum_lycopersicum.umsetzen_ab_d', '10', '2026-11-12'],
  ['art.capsicum_annuum.umsetzen_ab_d', '10', '2026-11-12'],
  ['art.brassica_rapa_chinensis.umsetzen_ab_d', '14', '2026-11-12'],
  ['art.brassica_rapa_chinensis.umsetzen_bis_d', '16', '2026-11-12'],
  ['art.allium_schoenoprasum.umsetzen_ab_d', '28', '2026-11-21'],
  ['art.allium_schoenoprasum.umsetzen_bis_d', '42', '2026-11-21'],
  ['art.ocimum_basilicum.umsetzen_ab_d', '14', '2026-11-21'],
];

/** Tabelle «Verbleibende Lücken» im Bericht (Klasse D): keine Zeile für Art und Feld */
const LUECKEN_OHNE_ZEILE: string[] = [
  // systemeignung
  'art.allium_schoenoprasum.systemeignung',
  'art.beta_vulgaris_conditiva.systemeignung',
  // wuchshoehe_max_mm der Art: Hochdraht-Trieblängen, Sortenmerkmal
  'art.solanum_lycopersicum.wuchshoehe_max_mm',
  'art.capsicum_annuum.wuchshoehe_max_mm',
  // wuchsform
  'art.solanum_lycopersicum.wuchsform',
  'art.capsicum_annuum.wuchsform',
  'art.ocimum_basilicum.wuchsform',
  'art.allium_schoenoprasum.wuchsform',
  // pythium
  'art.lactuca_sativa.pythium',
  'art.valerianella_locusta.pythium',
  'art.solanum_lycopersicum.pythium',
  'art.capsicum_annuum.pythium',
  'art.brassica_rapa_chinensis.pythium',
  'art.petroselinum_crispum.pythium',
  'art.allium_schoenoprasum.pythium',
  'art.beta_vulgaris_conditiva.pythium',
  // wasserbedarf_je_pflanze_l
  'art.valerianella_locusta.wasserbedarf_je_pflanze_l',
  'art.spinacia_oleracea.wasserbedarf_je_pflanze_l',
  'art.capsicum_annuum.wasserbedarf_je_pflanze_l',
  'art.brassica_rapa_chinensis.wasserbedarf_je_pflanze_l',
  'art.ocimum_basilicum.wasserbedarf_je_pflanze_l',
  'art.petroselinum_crispum.wasserbedarf_je_pflanze_l',
  'art.allium_schoenoprasum.wasserbedarf_je_pflanze_l',
  'art.beta_vulgaris_cicla.wasserbedarf_je_pflanze_l',
  'art.beta_vulgaris_conditiva.wasserbedarf_je_pflanze_l',
  // liter_je_pflanze: alle ausser Salat
  'art.valerianella_locusta.liter_je_pflanze',
  'art.solanum_lycopersicum.liter_je_pflanze',
  'art.capsicum_annuum.liter_je_pflanze',
  'art.brassica_rapa_chinensis.liter_je_pflanze',
  'art.ocimum_basilicum.liter_je_pflanze',
  'art.petroselinum_crispum.liter_je_pflanze',
  'art.allium_schoenoprasum.liter_je_pflanze',
  'art.spinacia_oleracea.liter_je_pflanze',
  'art.beta_vulgaris_cicla.liter_je_pflanze',
  'art.beta_vulgaris_conditiva.liter_je_pflanze',
  // photoperiode und kritische_tageslaenge_h
  ...[
    'lactuca_sativa',
    'valerianella_locusta',
    'ocimum_basilicum',
    'petroselinum_crispum',
    'allium_schoenoprasum',
    'solanum_lycopersicum',
    'capsicum_annuum',
    'beta_vulgaris_cicla',
    'beta_vulgaris_conditiva',
  ].flatMap((a) => [`art.${a}.photoperiode`, `art.${a}.kritische_tageslaenge_h`]),
  // kulturdauer_typisch_d
  'ak.solanum_lycopersicum.dauerkultur_frucht.kulturdauer_typisch_d',
  'ak.capsicum_annuum.dauerkultur_frucht.kulturdauer_typisch_d',
  'ak.ocimum_basilicum.dauerkultur_blatt.kulturdauer_typisch_d',
  'ak.ocimum_basilicum.schnitt.kulturdauer_typisch_d',
  'ak.petroselinum_crispum.dauerkultur_blatt.kulturdauer_typisch_d',
  'ak.allium_schoenoprasum.dauerkultur_blatt.kulturdauer_typisch_d',
  'ak.allium_schoenoprasum.schnitt.kulturdauer_typisch_d',
  'ak.beta_vulgaris_cicla.schnitt.kulturdauer_typisch_d',
  'ak.beta_vulgaris_conditiva.schnitt.kulturdauer_typisch_d',
  // umsetzen_bis_d: Direktsaat in der Anlage
  'art.valerianella_locusta.umsetzen_bis_d',
  'art.spinacia_oleracea.umsetzen_bis_d',
];

interface Katalog {
  wuchsform: string;
  wuchshoehe: string;
  quelle: string;
}

/** Abschnitt «Sortenwerte aus dem Katalog»: 13 Werte für 11 Sorten */
const KATALOG: Record<string, Katalog> = {
  'sorte-tomate-vilma-f1': {
    wuchsform: 'buschig',
    wuchshoehe: '300',
    quelle: 'katalog-saemereien-tomate-vilma-f1',
  },
  'sorte-tomate-balconi-red': {
    wuchsform: 'buschig',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-tomate-balconi-red',
  },
  'sorte-tomate-ampelo-gelb-f1': {
    wuchsform: 'haengend',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-tomate-ampelo-gelb-f1',
  },
  'sorte-tomate-tumbling-tom': {
    wuchsform: 'haengend',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-tomate-tumbling-tom',
  },
  'sorte-tomate-balconi-yellow': {
    wuchsform: 'buschig',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-tomate-balconi-yellow',
  },
  'sorte-chili-basket-of-fire-f1': {
    wuchsform: 'buschig',
    wuchshoehe: '300',
    quelle: 'katalog-saemereien-chili-basket-of-fire-f1',
  },
  'sorte-chili-prairie-fire': {
    wuchsform: 'buschig',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-chili-prairie-fire',
  },
  'sorte-pak-choi-misome': {
    wuchsform: 'rosette',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-pak-choi-misome',
  },
  'sorte-schnittlauch-twiggy': {
    wuchsform: 'aufrecht',
    wuchshoehe: '',
    quelle: 'katalog-samen-maier-schnittlauch-twiggy',
  },
  'sorte-nuesslisalat-dunkelgruener-vollherziger-2': {
    wuchsform: 'rosette',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-nuesslisalat-dunkelgruener-vollherziger-2',
  },
  'sorte-basilikum-pourpre': {
    wuchsform: 'buschig',
    wuchshoehe: '',
    quelle: 'katalog-saemereien-basilikum-pourpre',
  },
};

const KATALOGSPALTEN = ['wuchshoehe_max_mm', 'wuchsform', 'katalog_quelle'];

function kandidatenLesen(pfad: string, text: string | undefined): Zeile[] {
  if (text === undefined) throw new Error(`${pfad} fehlt`);
  const t = csvLesen(pfad, text);
  if (Array.isArray(t)) throw new Error(`${pfad} nicht lesbar: ${JSON.stringify(t)}`);
  return (t as unknown as { zeilen: Zeile[] }).zeilen;
}

const KANDIDATEN_ROH = import.meta.glob<string>(
  ['/data/wissensbasis/kandidaten/art.csv', '/data/wissensbasis/kandidaten/profilwert.csv'],
  { query: '?raw', import: 'default', eager: true },
);
const kandidatenArt = (): Zeile[] =>
  kandidatenLesen(
    'data/wissensbasis/kandidaten/art.csv',
    KANDIDATEN_ROH['/data/wissensbasis/kandidaten/art.csv'],
  );
const kandidatenProfilwert = (): Zeile[] =>
  kandidatenLesen(
    'data/wissensbasis/kandidaten/profilwert.csv',
    KANDIDATEN_ROH['/data/wissensbasis/kandidaten/profilwert.csv'],
  );

/** art_id, kulturform ('' bei art.*) und feld aus einer zeile_id der Form art.<art>.<feld> oder ak.<art>.<form>.<feld> */
function teile(zeileId: string): { artId: string; kulturform: string; feld: string } {
  const t = zeileId.split('.');
  if (t[0] === 'art') return { artId: t[1] ?? '', kulturform: '', feld: t[2] ?? '' };
  return { artId: t[1] ?? '', kulturform: t[2] ?? '', feld: t[3] ?? '' };
}

/** cyrb53: einfache, deterministische 53-Bit-Prüfsumme als Hex (kein node:crypto in den Unit-Tests) */
function cyrb53(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/** Prüfsumme über die nach zeile_id sortierten Datenzeilen, je Zeile alle Spalten in Dateireihenfolge (null als '') */
function pruefsumme(spalten: string[], zeilen: Zeile[]): string {
  const sortiert = [...zeilen].sort((a, b) => {
    const x = a['zeile_id'] ?? '';
    const y = b['zeile_id'] ?? '';
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return cyrb53(sortiert.map((z) => JSON.stringify(spalten.map((sp) => z[sp] ?? ''))).join('\n'));
}

/** #294: Quellen von Düngerschema und Wissenskarten, gleiches Datum wie Runde 15, aber nicht aus der Runde */
const QUELLEN_294 = new Set(['terra-aquatica-tripart-2022', 'duengeplan-tripart-v1-6']);

/**
 * W0 Runde 16 (#295, gleiches Datum 2026-11-28, eigener Test w0-runde16.test.ts): eine neue Zeile in profilwert.csv
 * und ihre Quelle in quelle.csv; nicht Teil der Runde 15, im Vergleich mit dem Stand vor der Runde ausgenommen
 */
const RUNDE16 = new Set([
  'pw.valerianella_locusta.wachstum.wassertemp',
  'hortsci-valerianella-wurzeltemperatur-2011',
]);

/** neu in Runde 15 je Datei (diese Zeilen sind im Vergleich mit dem Stand vor der Runde ausgenommen) */
function neuInRunde15(pfad: string, d: ReturnType<typeof repository>): Set<string> {
  // #292: dazu die zwei Zeilen nach Entscheid 0036
  if (pfad === PFAD.art) return new Set([...Object.keys(RUNDE15_ART), ...ENTSCHEID_0036]);
  if (pfad === PFAD.profilwert) return new Set(Object.keys(RUNDE15_PROFILWERT));
  if (pfad === PFAD.quelle)
    return new Set(
      tabelle(d, PFAD.quelle)
        // #294: ohne die zwei Quellen von Düngerschema und Wissenskarten (gleiches Datum, nicht aus Runde 15)
        // #295: ebenso ohne die Quelle der Runde 16
        .zeilen.filter(
          (z) =>
            z['freigegeben_am'] === RUNDE15_DATUM &&
            !QUELLEN_294.has(z['zeile_id'] ?? '') &&
            !RUNDE16.has(z['zeile_id'] ?? ''),
        )
        .map((z) => z['zeile_id'] ?? ''),
    );
  return new Set();
}

describe('W15-AK1 W0 Runde 15 in data/wissensbasis/freigegeben und data/stammdaten/sorten.csv', () => {
  const d = repository();
  const art = tabelle(d, PFAD.art).zeilen;
  const profilwert = tabelle(d, PFAD.profilwert).zeilen;
  const sorten = tabelle(d, PFAD.sorten);

  it('W15-AK1 Validator V1 bis V13 über die echten Dateien meldet keinen Verstoss', () => {
    expect(Object.keys(d)).toContain(PFAD.art);
    expect(Object.keys(d)).toContain(PFAD.sorten);
    expect(pruefen(d as unknown as W0Dateien, { modus: 'freigegeben' }).verstoesse).toEqual([]);
  });

  it('W15-AK1 die 27 Zeilen der Runde 15 stehen mit genau diesen Werten, Quellen und freigegeben_am 2026-11-28 in art.csv', () => {
    expect(Object.keys(RUNDE15_ART)).toHaveLength(27);
    for (const [zeileId, { wert, quelleId }] of Object.entries(RUNDE15_ART)) {
      const treffer = art.filter((z) => z['zeile_id'] === zeileId);
      expect(treffer, zeileId).toHaveLength(1);
      const { artId, kulturform, feld } = teile(zeileId);
      expect(treffer[0]?.['art_id'], zeileId).toBe(artId);
      expect(treffer[0]?.['kulturform'] ?? '', zeileId).toBe(kulturform);
      expect(treffer[0]?.['feld'], zeileId).toBe(feld);
      expect(treffer[0]?.['wert'], zeileId).toBe(wert);
      expect(treffer[0]?.['quelle_id'], zeileId).toBe(quelleId);
      expect(treffer[0]?.['freigegeben_am'], zeileId).toBe(RUNDE15_DATUM);
    }
  });

  it('W15-AK1 Systemeignung Tomate, Nüsslisalat, Spinat «beide», Chili und Mangold «dwc»; Nüsslisalat trägt Klasse C', () => {
    const wert = (id: string) => art.find((z) => z['zeile_id'] === id);
    for (const a of ['solanum_lycopersicum', 'valerianella_locusta', 'spinacia_oleracea'])
      expect(wert(`art.${a}.systemeignung`)?.['wert'], a).toBe('beide');
    for (const a of ['capsicum_annuum', 'beta_vulgaris_cicla'])
      expect(wert(`art.${a}.systemeignung`)?.['wert'], a).toBe('dwc');
    expect(wert('art.valerianella_locusta.systemeignung')?.['evidenzklasse']).toBe('C');
    expect(wert('art.spinacia_oleracea.systemeignung')?.['evidenzklasse']).toBe('A');
    expect(wert('art.solanum_lycopersicum.systemeignung')?.['evidenzklasse']).toBe('B1');
  });

  it('W15-AK1 pH der Tomaten-Anzucht 5.3 bis 5.7 auf Ebene Art und Kulturgruppe (Klasse A, freigegeben_am 2026-11-28)', () => {
    for (const [zeileId, p] of Object.entries(RUNDE15_PROFILWERT)) {
      const treffer = profilwert.filter((z) => z['zeile_id'] === zeileId);
      expect(treffer, zeileId).toHaveLength(1);
      const z = treffer[0];
      expect(z?.['ebene'], zeileId).toBe(p.ebene);
      expect(z?.['bezug'], zeileId).toBe(p.bezug);
      expect(z?.['phase'], zeileId).toBe('anzucht');
      expect(z?.['groesse'], zeileId).toBe('ph');
      expect(z?.['wert_min'], zeileId).toBe(p.min);
      expect(z?.['wert_typ'] ?? '', zeileId).toBe('');
      expect(z?.['wert_max'], zeileId).toBe(p.max);
      expect(z?.['quelle_id'], zeileId).toBe(p.quelleId);
      expect(z?.['evidenzklasse'], zeileId).toBe('A');
      expect(z?.['freigegeben_am'], zeileId).toBe(RUNDE15_DATUM);
    }
  });

  it('W15-AK1 genau die Zeilen der Runde 15, der Korrektur #277 und nach Entscheid 0036 (#292) tragen freigegeben_am 2026-11-28', () => {
    const artNeu = art.filter((z) => z['freigegeben_am'] === RUNDE15_DATUM).map((z) => z['zeile_id']);
    expect([...artNeu].sort()).toEqual(
      [...Object.keys(RUNDE15_ART), ...KORREKTUR_277, ...ENTSCHEID_0036].sort(),
    );
    const pwNeu = profilwert.filter((z) => z['freigegeben_am'] === RUNDE15_DATUM).map((z) => z['zeile_id']);
    // #295: dazu die Zeile der Runde 16
    expect([...pwNeu].sort()).toEqual(
      [...Object.keys(RUNDE15_PROFILWERT), 'pw.valerianella_locusta.wachstum.wassertemp'].sort(),
    );
    for (const pfad of [PFAD.kulturgruppe, PFAD.saatempfehlung])
      expect(
        tabelle(d, pfad).zeilen.filter((z) => z['freigegeben_am'] === RUNDE15_DATUM),
        pfad,
      ).toEqual([]);
  });

  it('W15-AK1 die ersetzten Fassungen (kratky, dwc, dwc, pH 5.6 bis 5.8, Umsetzen bis 16 und 20) stehen nicht mehr in freigegeben/', () => {
    for (const id of Object.keys(ERSETZT_ART)) {
      const zeilen = art.filter((z) => z['zeile_id'] === id);
      expect(zeilen, id).toHaveLength(1);
      expect(zeilen[0]?.['wert'], id).not.toBe(ERSETZT_ART[id]?.altWert);
    }
    expect(art.filter((z) => z['feld'] === 'systemeignung' && z['wert'] === 'kratky')).toEqual([]);
    for (const id of Object.keys(ERSETZT_PROFILWERT)) {
      const zeilen = profilwert.filter((z) => z['zeile_id'] === id);
      expect(zeilen, id).toHaveLength(1);
      expect(`${zeilen[0]?.['wert_min'] ?? ''}/${zeilen[0]?.['wert_max'] ?? ''}`, id).not.toBe('5.6/5.8');
    }
    const altePh = profilwert.filter(
      (z) =>
        z['phase'] === 'anzucht' &&
        z['groesse'] === 'ph' &&
        (z['bezug'] === 'solanum_lycopersicum' || z['bezug'] === 'fruchtgemuese'),
    );
    expect(altePh.map((z) => `${z['wert_min'] ?? ''}/${z['wert_max'] ?? ''}`)).toEqual([
      '5.3/5.7',
      '5.3/5.7',
    ]);
  });

  it('W15-AK1 Kandidaten: die alten Fassungen sind verworfen mit «ersetzt durch», die neuen freigegeben am 2026-11-28', () => {
    const pruefe = (
      k: Zeile[],
      ersetzt: Record<string, Ersetzt>,
      wertVon: (z: Zeile | undefined) => string,
    ) => {
      for (const [zeileId, e] of Object.entries(ersetzt)) {
        const alt = k.filter((z) => z['kandidat_id'] === e.alt);
        expect(alt, e.alt).toHaveLength(1);
        expect(alt[0]?.['zeile_id'], e.alt).toBe(zeileId);
        expect(wertVon(alt[0]), e.alt).toBe(e.altWert);
        expect(alt[0]?.['status'], e.alt).toBe('verworfen');
        expect(alt[0]?.['notiz_tim'] ?? '', e.alt).toContain(`ersetzt durch ${e.neu}`);
        const neu = k.filter((z) => z['kandidat_id'] === e.neu);
        expect(neu, e.neu).toHaveLength(1);
        expect(neu[0]?.['status'], e.neu).toBe('freigegeben');
        expect(neu[0]?.['freigegeben_am'], e.neu).toBe(RUNDE15_DATUM);
        // genau ein freigegebener Kandidat je zeile_id
        expect(
          k
            .filter((z) => z['zeile_id'] === zeileId && z['status'] === 'freigegeben')
            .map((z) => z['kandidat_id']),
          zeileId,
        ).toEqual([e.neu]);
      }
    };
    pruefe(kandidatenArt(), ERSETZT_ART, (z) => z?.['wert'] ?? '');
    pruefe(
      kandidatenProfilwert(),
      ERSETZT_PROFILWERT,
      (z) => `${z?.['wert_min'] ?? ''}/${z?.['wert_max'] ?? ''}`,
    );
  });

  it('W15-AK1 jede Zeile der Runde 15 hat in kandidaten/ genau einen freigegebenen Kandidaten mit demselben Wert', () => {
    const k = kandidatenArt();
    for (const [zeileId, { wert, quelleId }] of Object.entries(RUNDE15_ART)) {
      const frei = k.filter((z) => z['zeile_id'] === zeileId && z['status'] === 'freigegeben');
      expect(frei, zeileId).toHaveLength(1);
      expect(frei[0]?.['wert'], zeileId).toBe(wert);
      expect(frei[0]?.['quelle_id'], zeileId).toBe(quelleId);
      expect(frei[0]?.['freigegeben_am'], zeileId).toBe(RUNDE15_DATUM);
    }
  });

  it('W15-AK1 nicht geändert: EC Tomate Wachstum 1.2 bis 1.4, umsetzen_ab_d Tomate und Chili 10, Umsetzfenster Pak Choi und Schnittlauch', () => {
    const ec = profilwert.filter((z) => z['zeile_id'] === 'pw.solanum_lycopersicum.wachstum.ec');
    expect(ec).toHaveLength(1);
    expect(ec[0]?.['wert_min']).toBe('1.2');
    expect(ec[0]?.['wert_max']).toBe('1.4');
    expect(ec[0]?.['freigegeben_am']).not.toBe(RUNDE15_DATUM);
    for (const [zeileId, wert, datum] of NICHT_GEAENDERT_ART) {
      const treffer = art.filter((z) => z['zeile_id'] === zeileId);
      expect(treffer, zeileId).toHaveLength(1);
      expect(treffer[0]?.['wert'], zeileId).toBe(wert);
      expect(treffer[0]?.['freigegeben_am'], zeileId).toBe(datum);
    }
  });

  it('W15-AK1 alle übrigen Zeilen von art, profilwert, quelle, kulturgruppe und saatempfehlung entsprechen dem Stand 6d06f91', () => {
    for (const [pfad, stand] of Object.entries(AUSGANGSSTAND)) {
      // #384: Keimart Pak Choi und ihre Quelle auf dem Stand vor Entscheid 0056
      const t = vor0056(pfad, tabelle(d, pfad));
      const neu = neuInRunde15(pfad, d);
      // #294: die zwei Quellen von Düngerschema und Wissenskarten kamen nach 6d06f91 dazu; #295: ebenso Runde 16
      const uebrige = t.zeilen.filter(
        (z) =>
          !neu.has(z['zeile_id'] ?? '') &&
          !QUELLEN_294.has(z['zeile_id'] ?? '') &&
          !RUNDE16.has(z['zeile_id'] ?? ''),
      );
      expect(uebrige, pfad).toHaveLength(stand.zeilen);
      expect(pruefsumme(t.spalten, uebrige), `${pfad} Stand ${AUSGANGSCOMMIT}`).toBe(stand.pruefsumme);
    }
  });

  it('W15-AK1 quelle.csv: 25 neue Quellen mit freigegeben_am 2026-11-28, jede quelle_id der neuen Zeilen steht darin', () => {
    const quellen = tabelle(d, PFAD.quelle).zeilen;
    // Nachbesserung nach Prüfer Runde 1: vorher 24, dazu alberta-tomaten-vermehrung
    expect(neuInRunde15(PFAD.quelle, d).size).toBe(25);
    const ids = new Set(quellen.map((z) => z['quelle_id']));
    for (const [zeileId, { quelleId }] of Object.entries(RUNDE15_ART))
      expect(ids.has(quelleId), zeileId).toBe(true);
    for (const [zeileId, { quelleId }] of Object.entries(RUNDE15_PROFILWERT))
      expect(ids.has(quelleId), zeileId).toBe(true);
    for (const [sorte, { quelle }] of Object.entries(KATALOG)) expect(ids.has(quelle), sorte).toBe(true);
  });

  it('W15-AK1 Lücken ohne Quelle erzeugen keine Zeile (z. B. Schnittlauch Systemeignung, Wuchshöhe Tomate und Chili)', () => {
    for (const id of [
      'art.allium_schoenoprasum.systemeignung',
      'art.solanum_lycopersicum.wuchshoehe_max_mm',
      'art.capsicum_annuum.wuchshoehe_max_mm',
      'art.brassica_rapa_chinensis.wasserbedarf_je_pflanze_l',
      'art.valerianella_locusta.liter_je_pflanze',
    ])
      expect(LUECKEN_OHNE_ZEILE, id).toContain(id);
    // keine Lücke ist zugleich eine Zeile der Runde 15
    for (const id of LUECKEN_OHNE_ZEILE) expect(Object.keys(RUNDE15_ART), id).not.toContain(id);
    const ids = new Set(art.map((z) => z['zeile_id']));
    for (const id of LUECKEN_OHNE_ZEILE) {
      expect(ids.has(id), id).toBe(false);
      // auch keine Zeile mit abweichender zeile_id für dasselbe Feld
      const { artId, kulturform, feld } = teile(id);
      const gleichesFeld = art.filter(
        (z) => z['art_id'] === artId && (z['kulturform'] ?? '') === kulturform && z['feld'] === feld,
      );
      expect(gleichesFeld, id).toEqual([]);
    }
  });

  it('W15-AK1 Salat: kulturdauer_typisch_d Babyleaf 25 ≤ max 30 und Schnitt 42 ≤ max 56 (V11), ernte_ab_d darunter', () => {
    const form = (kf: string): Record<string, string> => {
      const f: Record<string, string> = {};
      for (const z of art)
        if (z['art_id'] === 'lactuca_sativa' && z['kulturform'] === kf) f[z['feld'] ?? ''] = z['wert'] ?? '';
      return f;
    };
    const baby = form('babyleaf');
    expect(baby['kulturdauer_typisch_d']).toBe('25');
    expect(baby['kulturdauer_max_d']).toBe('30');
    expect(Number(baby['ernte_ab_d'])).toBeLessThanOrEqual(25);
    const schnitt = form('schnitt');
    expect(schnitt['kulturdauer_typisch_d']).toBe('42');
    expect(schnitt['kulturdauer_max_d']).toBe('56');
    expect(Number(schnitt['ernte_ab_d'])).toBeLessThan(42);
  });

  it('W15-AK1 Basilikum: Umsetzfenster 14 bis 41 (umsetzen_ab_d ≤ umsetzen_bis_d)', () => {
    const wert = (feld: string) =>
      art
        .filter((z) => z['art_id'] === 'ocimum_basilicum' && z['feld'] === feld)
        .map((z) => Number(z['wert']));
    expect(wert('umsetzen_ab_d')).toEqual([14]);
    expect(wert('umsetzen_bis_d')).toEqual([41]);
  });

  it('W15-AK1 Tomate und Chili: Umsetzfenster 10 bis 42 (Nachbesserung nach Prüfer Runde 1, Regel D8 Satz 2)', () => {
    for (const a of ['solanum_lycopersicum', 'capsicum_annuum']) {
      const wert = (feld: string) =>
        art.filter((z) => z['art_id'] === a && z['feld'] === feld).map((z) => Number(z['wert']));
      expect(wert('umsetzen_ab_d'), a).toEqual([10]);
      expect(wert('umsetzen_bis_d'), a).toEqual([42]);
      const bis = art.find((z) => z['zeile_id'] === `art.${a}.umsetzen_bis_d`);
      expect(bis?.['evidenzklasse'], a).toBe('B1');
    }
  });

  it('W15-AK1 sorten.csv: 13 Katalogwerte von 11 Sorten, je Sorte mit katalog_quelle', () => {
    expect(Object.keys(KATALOG)).toHaveLength(11);
    let werte = 0;
    for (const [zeileId, k] of Object.entries(KATALOG)) {
      const z = sorten.zeilen.filter((x) => x['zeile_id'] === zeileId);
      expect(z, zeileId).toHaveLength(1);
      expect(z[0]?.['wuchsform'], zeileId).toBe(k.wuchsform);
      expect(z[0]?.['wuchshoehe_max_mm'] ?? '', zeileId).toBe(k.wuchshoehe);
      expect(z[0]?.['katalog_quelle'], zeileId).toBe(k.quelle);
      werte += 1 + (k.wuchshoehe === '' ? 0 : 1);
    }
    expect(werte).toBe(13);
    // Tumbling Tom und Ampelo Gelb F1 hängend, Vilma F1 300 mm und buschig
    expect(KATALOG['sorte-tomate-tumbling-tom']?.wuchsform).toBe('haengend');
    expect(KATALOG['sorte-tomate-ampelo-gelb-f1']?.wuchsform).toBe('haengend');
    expect(KATALOG['sorte-tomate-vilma-f1']).toMatchObject({ wuchshoehe: '300', wuchsform: 'buschig' });
  });

  it('W15-AK1 sorten.csv: übrige Sorten ohne Katalogwert, übrige Spalten aller Sorten unverändert gegenüber 6d06f91', () => {
    expect(sorten.zeilen).toHaveLength(SORTEN_AUSGANGSSTAND.zeilen);
    for (const z of sorten.zeilen) {
      if (KATALOG[z['zeile_id'] ?? ''] !== undefined) continue;
      for (const sp of KATALOGSPALTEN) expect(z[sp] ?? '', `${z['zeile_id'] ?? ''}.${sp}`).toBe('');
    }
    // fruehzeitigkeit_relativ belegt Runde 15 bei keiner Sorte
    for (const z of sorten.zeilen) expect(z['fruehzeitigkeit_relativ'] ?? '', z['zeile_id'] ?? '').toBe('');
    const ohneKatalog = sorten.spalten.filter((sp) => !KATALOGSPALTEN.includes(sp));
    expect(pruefsumme(ohneKatalog, sorten.zeilen)).toBe(SORTEN_AUSGANGSSTAND.ohneKatalogspalten);
    const uebrige = sorten.zeilen.filter((z) => KATALOG[z['zeile_id'] ?? ''] === undefined);
    expect(uebrige).toHaveLength(SORTEN_AUSGANGSSTAND.uebrigeZeilen);
    expect(pruefsumme(sorten.spalten, uebrige)).toBe(SORTEN_AUSGANGSSTAND.uebrigePruefsumme);
  });
});

const MATRIX = 'docs/plaene/passungsmatrix_runde1.md';
const zeilenenden = (text: string): string => text.replace(/\r\n/g, '\n');

/** Zeilen der Tabelle in Abschnitt 2 als Zellen (ohne die Randstriche) */
function abschnitt2(text: string): string[][] {
  const start = text.indexOf('## 2 ');
  const ende = text.indexOf('## 3 ');
  expect(start, 'Abschnitt 2').toBeGreaterThan(-1);
  expect(ende, 'Abschnitt 3').toBeGreaterThan(start);
  return text
    .slice(start, ende)
    .split('\n')
    .filter((l) => /^\| \d\.\d \|/.test(l))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

describe('W15-AK4 Passungsmatrix der ersten Runde nach W0 Runde 15', () => {
  const datei = zeilenenden(readFileSync(new URL(`../../${MATRIX}`, import.meta.url), 'utf8'));

  it('W15-AK4 docs/plaene/passungsmatrix_runde1.md ist gleich der Ausgabe von node scripts/w0/passungsmatrix.ts', () => {
    const ausgabe = execFileSync(process.execPath, ['scripts/w0/passungsmatrix.ts'], {
      cwd: WURZEL,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    expect(zeilenenden(ausgabe)).toBe(datei);
  }, 120_000);

  it('W15-AK4 am Umsetztag bzw. bei Direktsaat: 1.1, 1.2, 2.3, 3.2 Empfohlen, 3.3 Möglich, 3.1 Nicht empfohlen', () => {
    const zeilen = abschnitt2(datei);
    const urteil = (gefaess: string, kultur: RegExp): string => {
      const z = zeilen.filter(
        (c) => c[0] === gefaess && kultur.test(c[1] ?? '') && /^(Umsetztag|Direktsaat)/.test(c[2] ?? ''),
      );
      expect(z, `${gefaess} ${String(kultur)}`).toHaveLength(1);
      return /^\*\*([^*]+)\*\*/.exec(z[0]?.[3] ?? '')?.[1] ?? '';
    };
    expect(urteil('1.1', /^Tomate/)).toBe('Empfohlen');
    expect(urteil('1.2', /^Chili/)).toBe('Empfohlen');
    expect(urteil('2.3', /^Schnittsalat/)).toBe('Empfohlen');
    expect(urteil('3.2', /^Spinat/)).toBe('Empfohlen');
    expect(urteil('3.3', /^Babyleaf/)).toBe('Möglich');
    expect(urteil('3.1', /^Nüsslisalat/)).toBe('Nicht empfohlen');
  });

  it('W15-AK4 keine Zeile der Tabelle in Abschnitt 2 meldet mehr «nicht für DWC» oder «nicht für Kratky»', () => {
    const zeilen = abschnitt2(datei);
    expect(zeilen.length).toBeGreaterThan(0);
    for (const z of zeilen) {
      const text = z.join(' | ');
      expect(text).not.toMatch(/nicht für DWC/i);
      expect(text).not.toMatch(/nicht für Kratky/i);
    }
  });
});
