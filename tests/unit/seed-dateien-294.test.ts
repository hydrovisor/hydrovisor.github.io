// WK-AK1 und WK-AK2 [Unit] (Issue #294, Plan docs/plaene/294.md Testliste; 03_import_w0.md 4.7, 4.8, V1, V2, V9,
// V10; Konzept R7.2; Entscheid W8 in docs/spec/00_rueckfragen.md): Die Seed-Dateien data/stammdaten/duengerschema.csv
// und data/wissen/wissenseintrag.csv liegen im Repository und genügen der Spezifikation.
//   WK-AK1: Düngerschema 1:1 aus docs/input/TriPart_hydro_coco.csv (Dosen, Summen, EC-Richtwerte, ec_basis,
//           herkunft), stadium in STADIUM, Summe ±0.01, Quelle in quelle.csv (Klasse hersteller), Evidenz B2,
//           Validator ohne Verstoss (wie npm run w0:pruefen).
//   WK-AK2: Wissenskarten decken jede Art und Phase der Startbelegung (aus sorten.csv und profilwert.csv abgeleitet,
//           ohne Datenbank, Plan A8), Herkunft vollständig, höchstens 600 Zeichen, ohne KCl, Lagerlösung und die
//           W8-Sätze (Näherung, Plan A9); Karten auf Ebene Art tragen Kurzzitat und Quelle einer freigegebenen Zeile
//           derselben Art wörtlich, Karten aus dem Düngeplan zitieren ihn wörtlich.
// Keine Uhr: die Tests sind nicht zeitabhängig. Dateien über Vite gelesen (tests/unit hat keine Node-Typen).
import { describe, expect, it } from 'vitest';
import { csvLesen } from '../../src/domain/w0/csv.ts';
import { AUFZAEHLUNG, PHASEN, STADIUM } from '../../src/domain/w0/schema.ts';
import { pruefen } from '../../src/domain/w0/validator.ts';
import { repository } from './w0-fixture.ts';
import { PFAD, type Dateien, type Tabelle, type Zeile } from './w0-hilfen.ts';

type W0Dateien = Parameters<typeof pruefen>[0];

const TRIPART_ROH = import.meta.glob<string>('/docs/input/TriPart_hydro_coco.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const DUENGEPLAN_ROH = import.meta.glob<string>('/docs/input/duengeplan_v1.6.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const QUELLE_TRIPART = 'terra-aquatica-tripart-2022';
const QUELLE_DUENGEPLAN = 'duengeplan-tripart-v1-6';

/** Startbelegung laut Seed-Bericht des Trockenlaufs 46168529580 (Issue #294): 37 Kombinationen */
const ARTEN_START = [
  'allium_schoenoprasum',
  'beta_vulgaris_cicla',
  'beta_vulgaris_conditiva',
  'brassica_rapa_chinensis',
  'capsicum_annuum',
  'lactuca_sativa',
  'ocimum_basilicum',
  'petroselinum_crispum',
  'solanum_lycopersicum',
  'spinacia_oleracea',
  'valerianella_locusta',
];
const FRUCHT = ['solanum_lycopersicum', 'capsicum_annuum'];
const ERWARTET_37: string[] = [
  ...ARTEN_START.flatMap((a) => ['keimung', 'anzucht', 'wachstum'].map((p) => `${a}/${p}`)),
  ...FRUCHT.flatMap((a) => ['bluete', 'fruchtbildung_reife'].map((p) => `${a}/${p}`)),
].sort();

/** W8 (00_rueckfragen.md Z. 144) und R7.2: Sätze des Düngeplans, die keine Karte enthalten darf (Näherung, A9) */
const W8_NEGATIV = [
  'täglich',
  'schütteln',
  '10 %',
  'Nachschub aus 4.2',
  '5.6–5.8',
  '5.6 bis 5.8',
  'ersten echten Blattpaar',
  'erstes echtes Blattpaar',
  'alle 30 Tage',
  'KCl',
  'Lagerlösung',
];

const PFLICHT_WISSEN = [
  'zeile_id',
  'ebene',
  'bezug',
  'typ',
  'text',
  'quelle_id',
  'fundstelle',
  'kurzzitat',
  'evidenzklasse',
];

function einziger(roh: Record<string, string>, was: string): string {
  const texte = Object.values(roh);
  if (texte.length !== 1 || texte[0] === undefined) throw new Error(`${was} nicht gefunden`);
  return texte[0];
}

function tripart(): Tabelle {
  const t = csvLesen('docs/input/TriPart_hydro_coco.csv', einziger(TRIPART_ROH, 'TriPart_hydro_coco.csv'));
  if (Array.isArray(t)) throw new Error(`TriPart_hydro_coco.csv nicht lesbar: ${JSON.stringify(t)}`);
  return t as unknown as Tabelle;
}

/** Datei aus dem Repository; fehlt sie, scheitert der Test mit dem Pfad in der Meldung */
function datei(d: Dateien, pfad: string): Tabelle {
  const t = d[pfad];
  expect(t, `${pfad} fehlt im Repository (nicht geliefert)`).toBeDefined();
  if (!t) throw new Error(`${pfad} fehlt`);
  return t;
}

const w = (z: Zeile, spalte: string): string => (z[spalte] ?? '').trim();
const zahl = (z: Zeile, spalte: string): number => Number(w(z, spalte));

/** Leerraum zusammenfassen, Markdown-Sternchen und Tabellenstriche ignorieren */
const normal = (s: string): string => s.replace(/[*|]/g, ' ').replace(/\s+/g, ' ').trim();

/** Startbelegung aus den Dateien (A8): Arten mit Sorte, Phasen mit anwendbar = ja (Art → Kulturgruppe → Standard) */
function startbelegung(d: Dateien): { art: string; phase: string; gruppe: string }[] {
  const art = datei(d, PFAD.art).zeilen;
  const profil = datei(d, PFAD.profilwert).zeilen;
  const sorten = datei(d, PFAD.sorten).zeilen;
  const artIdZuName = new Map<string, string>();
  const gruppe = new Map<string, string>();
  for (const z of art) {
    if (w(z, 'feld') === 'name_de' && !w(z, 'kulturform')) artIdZuName.set(w(z, 'wert'), w(z, 'art_id'));
    if (w(z, 'feld') === 'kulturgruppe_id' && !w(z, 'kulturform')) gruppe.set(w(z, 'art_id'), w(z, 'wert'));
  }
  const arten = new Set<string>();
  for (const s of sorten) {
    const id = artIdZuName.get(w(s, 'art'));
    expect(id, `Art «${w(s, 'art')}» der Sorte ${w(s, 'zeile_id')} ohne name_de in art.csv`).toBeDefined();
    if (id) arten.add(id);
  }
  const anwendbar = (ebene: string, bezug: string, phase: string): string[] =>
    profil
      .filter(
        (z) =>
          w(z, 'groesse') === 'anwendbar' &&
          w(z, 'ebene') === ebene &&
          w(z, 'phase') === phase &&
          (ebene === 'standard' || w(z, 'bezug') === bezug),
      )
      .map((z) => w(z, 'text_wert'));
  const ergebnis: { art: string; phase: string; gruppe: string }[] = [];
  for (const a of [...arten].sort()) {
    const g = gruppe.get(a) ?? '';
    for (const phase of PHASEN) {
      const ebenen = [
        anwendbar('art', a, phase),
        anwendbar('kulturgruppe', g, phase),
        anwendbar('standard', '', phase),
      ];
      const werte = ebenen.find((x) => x.length > 0) ?? [];
      if (werte.includes('ja')) ergebnis.push({ art: a, phase, gruppe: g });
    }
  }
  return ergebnis;
}

describe('WK-AK1 Düngerschema gleicht TriPart_hydro_coco.csv, Stadium im Enum, Summe ±0.01, Quelle in quelle.csv', () => {
  it('WK-AK1a Düngerschema: sechs Zeilen mit gleichen Dosen, Summen, EC-Richtwerten, ec_basis und herkunft wie die Quelldatei, ohne Spalte quelle, Evidenz B2', () => {
    const schema = datei(repository(), PFAD.duengerschema);
    const quelle = tripart();
    expect(quelle.zeilen).toHaveLength(6);
    expect(schema.zeilen).toHaveLength(6);
    expect(schema.spalten).not.toContain('quelle');
    for (const q of quelle.zeilen) {
      const id = w(q, 'zeile_id');
      const z = schema.zeilen.find((x) => w(x, 'zeile_id') === id);
      expect(z, `Zeile ${id} fehlt im Düngerschema`).toBeDefined();
      if (!z) continue;
      expect(w(z, 'stadium'), `${id} stadium`).toBe(w(q, 'stadium'));
      for (const s of [
        'grow_ml_l',
        'micro_ml_l',
        'bloom_ml_l',
        'summe_ml_l',
        'ec_richtwert_min_ms_cm',
        'ec_richtwert_max_ms_cm',
      ])
        expect(zahl(z, s), `${id} ${s}`).toBe(zahl(q, s));
      expect(w(z, 'ec_basis'), `${id} ec_basis`).toBe(w(q, 'ec_basis'));
      expect(w(z, 'herkunft'), `${id} herkunft`).toBe(w(q, 'herkunft'));
      expect(w(z, 'evidenzklasse'), `${id} evidenzklasse`).toBe('B2');
      expect(w(z, 'fundstelle'), `${id} fundstelle`).not.toBe('');
      expect(w(z, 'kurzzitat'), `${id} kurzzitat`).not.toBe('');
    }
  });

  it('WK-AK1b Düngerschema: jedes stadium ist ein Schlüssel von STADIUM', () => {
    const schema = datei(repository(), PFAD.duengerschema);
    expect(schema.zeilen.length).toBeGreaterThan(0);
    for (const z of schema.zeilen)
      expect(Object.keys(STADIUM), `${w(z, 'zeile_id')} stadium`).toContain(w(z, 'stadium'));
  });

  it('WK-AK1c Düngerschema: summe_ml_l liegt innerhalb ±0.01 der Summe von Grow, Micro und Bloom', () => {
    const schema = datei(repository(), PFAD.duengerschema);
    expect(schema.zeilen.length).toBeGreaterThan(0);
    for (const z of schema.zeilen) {
      const summe = zahl(z, 'grow_ml_l') + zahl(z, 'micro_ml_l') + zahl(z, 'bloom_ml_l');
      expect(Math.abs(zahl(z, 'summe_ml_l') - summe), `${w(z, 'zeile_id')} Summe`).toBeLessThanOrEqual(
        0.01 + 1e-9,
      );
    }
  });

  it('WK-AK1d Düngerschema: quelle_id terra-aquatica-tripart-2022 steht in quelle.csv mit Klasse hersteller', () => {
    const d = repository();
    const schema = datei(d, PFAD.duengerschema);
    const quellen = datei(d, PFAD.quelle).zeilen;
    expect(schema.zeilen.length).toBeGreaterThan(0);
    for (const z of schema.zeilen) {
      expect(w(z, 'quelle_id'), `${w(z, 'zeile_id')} quelle_id`).toBe(QUELLE_TRIPART);
      const q = quellen.find((x) => w(x, 'quelle_id') === w(z, 'quelle_id'));
      expect(q, `Quelle ${w(z, 'quelle_id')} fehlt in quelle.csv`).toBeDefined();
      expect(q && w(q, 'klasse')).toBe('hersteller');
    }
  });

  it('WK-AK1e Validator über data/ mit beiden neuen Dateien meldet keinen Verstoss (npm run w0:pruefen)', () => {
    const d = repository();
    datei(d, PFAD.duengerschema);
    datei(d, PFAD.wissenseintrag);
    expect(pruefen(d as unknown as W0Dateien, { modus: 'freigegeben' }).verstoesse).toEqual([]);
  });
});

describe('WK-AK2 jede Art und Phase der Startbelegung hat eine Karte, Herkunft vollständig, ≤ 600 Zeichen, ohne KCl, Lagerlösung und W8-Sätze', () => {
  it('WK-AK2a jede Art und Phase der Startbelegung (37 laut Seed-Bericht) hat eine Karte auf Ebene Art oder Kulturgruppe', () => {
    const d = repository();
    const start = startbelegung(d);
    const abgeleitet = start.map((s) => `${s.art}/${s.phase}`);
    // die abgeleitete Startbelegung enthält die 37 Kombinationen des Seed-Berichts
    expect(abgeleitet).toEqual(expect.arrayContaining(ERWARTET_37));
    const karten = datei(d, PFAD.wissenseintrag).zeilen;
    const gruppe = new Map(start.map((s) => [s.art, s.gruppe]));
    const kombinationen = [...new Set([...abgeleitet, ...ERWARTET_37])].sort();
    const fehlend = kombinationen.filter((k) => {
      const [art, phase] = k.split('/') as [string, string];
      return !karten.some(
        (z) =>
          w(z, 'phase') === phase &&
          ((w(z, 'ebene') === 'art' && w(z, 'bezug') === art) ||
            (w(z, 'ebene') === 'kulturgruppe' && w(z, 'bezug') === gruppe.get(art))),
      );
    });
    expect(fehlend).toEqual([]);
  });

  it('WK-AK2b jede Karte hat alle Pflichtspalten, gültige Aufzählungen und eine quelle_id aus quelle.csv', () => {
    const d = repository();
    const karten = datei(d, PFAD.wissenseintrag);
    const quellen = new Set(datei(d, PFAD.quelle).zeilen.map((q) => w(q, 'quelle_id')));
    const arten = new Set(datei(d, PFAD.art).zeilen.map((z) => w(z, 'art_id')));
    const gruppen = new Set(datei(d, PFAD.kulturgruppe).zeilen.map((z) => w(z, 'kulturgruppe_id')));
    for (const s of PFLICHT_WISSEN) expect(karten.spalten, `Spalte ${s}`).toContain(s);
    expect(karten.zeilen.length).toBeGreaterThan(0);
    const ids = karten.zeilen.map((z) => w(z, 'zeile_id'));
    expect(new Set(ids).size, 'zeile_id eindeutig').toBe(ids.length);
    for (const z of karten.zeilen) {
      const id = w(z, 'zeile_id');
      expect(id.startsWith('we.'), `${id} beginnt mit we.`).toBe(true);
      for (const s of PFLICHT_WISSEN) expect(w(z, s), `${id} ${s}`).not.toBe('');
      expect(AUFZAEHLUNG.wissen_ebene, `${id} ebene`).toContain(w(z, 'ebene'));
      expect(AUFZAEHLUNG.wissenseintrag_typ, `${id} typ`).toContain(w(z, 'typ'));
      expect(AUFZAEHLUNG.evidenzklasse, `${id} evidenzklasse`).toContain(w(z, 'evidenzklasse'));
      if (w(z, 'phase') !== '') expect(PHASEN as readonly string[], `${id} phase`).toContain(w(z, 'phase'));
      if (w(z, 'ebene') === 'art')
        expect(arten.has(w(z, 'bezug')), `${id} bezug ${w(z, 'bezug')}`).toBe(true);
      if (w(z, 'ebene') === 'kulturgruppe')
        expect(gruppen.has(w(z, 'bezug')), `${id} bezug ${w(z, 'bezug')}`).toBe(true);
      expect(quellen.has(w(z, 'quelle_id')), `${id} quelle_id ${w(z, 'quelle_id')} in quelle.csv`).toBe(true);
    }
  });

  it('WK-AK2c kein Kartentext über 600 Zeichen, keiner nennt KCl oder Lagerlösung', () => {
    const karten = datei(repository(), PFAD.wissenseintrag).zeilen;
    expect(karten.length).toBeGreaterThan(0);
    for (const z of karten) {
      const text = w(z, 'text');
      expect([...text].length, `${w(z, 'zeile_id')} Länge`).toBeLessThanOrEqual(600);
      expect(text, w(z, 'zeile_id')).not.toMatch(/KCl/i);
      expect(text, w(z, 'zeile_id')).not.toMatch(/Lagerlösung/i);
    }
  });

  it('WK-AK2d keine Karte enthält einen Satz, den Entscheid W8 an das Konzept angepasst hat (Negativliste)', () => {
    const karten = datei(repository(), PFAD.wissenseintrag).zeilen;
    expect(karten.length).toBeGreaterThan(0);
    const treffer: string[] = [];
    for (const z of karten) {
      const text = w(z, 'text').toLowerCase();
      for (const n of W8_NEGATIV)
        if (text.includes(n.toLowerCase())) treffer.push(`${w(z, 'zeile_id')}: «${n}»`);
    }
    expect(treffer).toEqual([]);
  });

  it('WK-AK2e Karten auf Ebene Art tragen Kurzzitat und Quelle einer freigegebenen Zeile derselben Art wörtlich; Karten aus dem Düngeplan zitieren ihn wörtlich', () => {
    const d = repository();
    const karten = datei(d, PFAD.wissenseintrag).zeilen;
    const profil = datei(d, PFAD.profilwert).zeilen;
    const art = datei(d, PFAD.art).zeilen;
    const plan = normal(einziger(DUENGEPLAN_ROH, 'duengeplan_v1.6.md'));

    // Teil 1 (R7.2): es gibt Karten aus dem Düngeplan, ihr Kurzzitat steht wörtlich darin
    const ausPlan = karten.filter((z) => w(z, 'quelle_id') === QUELLE_DUENGEPLAN);
    expect(ausPlan.length, 'Karten aus dem Düngeplan').toBeGreaterThan(0);
    const nichtImPlan = ausPlan
      .filter((z) => !plan.includes(normal(w(z, 'kurzzitat'))))
      .map((z) => w(z, 'zeile_id'));
    expect(nichtImPlan).toEqual([]);

    // Teil 2: Ebene Art, Quelle aus W0: Kurzzitat und quelle_id einer freigegebenen Zeile derselben Art
    const belegt = (artId: string, quelleId: string, zitat: string): boolean =>
      profil.some(
        (p) =>
          w(p, 'ebene') === 'art' &&
          w(p, 'bezug') === artId &&
          w(p, 'quelle_id') === quelleId &&
          w(p, 'kurzzitat') === zitat,
      ) ||
      art.some(
        (a) => w(a, 'art_id') === artId && w(a, 'quelle_id') === quelleId && w(a, 'kurzzitat') === zitat,
      );
    const ohneBeleg = karten
      .filter((z) => w(z, 'ebene') === 'art' && w(z, 'quelle_id') !== QUELLE_DUENGEPLAN)
      .filter((z) => !belegt(w(z, 'bezug'), w(z, 'quelle_id'), w(z, 'kurzzitat')))
      .map((z) => `${w(z, 'zeile_id')} (${w(z, 'quelle_id')})`);
    expect(ohneBeleg).toEqual([]);
  });
});
