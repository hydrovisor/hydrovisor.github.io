// Symbole auf allen Tasten (Issue #408, Plan 408; Entscheid 0060 Punkt 6, Entscheid 0063). Liest den Quelltext von
// src/ui und die Tabelle «Handlung, Wörter, Symbol» aus design-system/components/Symbol.md: jede Taste mit einer
// Handlung trägt ein Symbol (SY-AK1), und zwar das der Tabelle; kein Symbol steht für zwei Handlungen (SY-AK2).
// Keine Personendaten.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { aufgabenTasten, tastenSymbol, ZIEL_WORT, type Aktion } from '../../src/domain/aufgaben-tasten.ts';
import type { Aufgabe, AufgabenArt } from '../../src/domain/aufgaben.ts';
import { einrichtungsStand, punktTaste } from '../../src/domain/einrichtung/checkliste.ts';
import { SYMBOLE } from '../../src/domain/symbole.ts';
import { einrichtungsTeile } from '../fixtures/einrichtung.ts';

interface Taste {
  ort: string;
  /** Ausdruck der Prop `symbol` bzw. `name` des Symbols */
  symbol: ts.Node | undefined;
  /** zusätzliche Merkmale: `aria-pressed` und `aria-current` kennzeichnen eine Auswahl */
  auswahl: boolean;
  kinder: readonly ts.JsxChild[];
  /** Wortlaut im Quelltext ohne Symbol */
  text: string;
}

/** Antworten, Auswahl und Umschalter ohne Symbol (Button.md «Ohne Symbol»); Platzhalter stehen für Werte aus Daten */
const AUSNAHMEN: Readonly<Record<string, readonly string[]>> = {
  'Tile.tsx': ['{nein}', '{ja}'],
  'Ansatz.tsx': [
    'Stimmt nicht',
    'Nein, beibehalten',
    'Ja, ändern',
    'Nein, jetzt geben',
    'Ja, war schon drin',
  ],
  'GefaessPruefen.tsx': ['Stimmt', 'Stimmt nicht'],
  'Phasenkarten.tsx': ['Alle Ja'],
  'Messen.tsx': ['über ⅓', 'unter ⅓'],
  // Wahl des Zielgefässes im ersten Schritt
  'Umsetzen.tsx': ['{`${p.kennung} · ${String(frei)} frei`}'],
  // Umschalter mit Statussymbol («Keimtemperatur eingehalten»)
  'KeimungBox.tsx': ['<StatusIcon'],
};

/**
 * Tasten, deren Wort oder Symbol aus Daten kommt: je Datei der Anfang des Worts im Quelltext und die Datei, aus der es
 * stammt. Ihre Wörter prüfen die Tests «aus der Domäne» und «Wort und Symbol im selben Objekt»; `woerter` nennt, was
 * dort nicht steht, jedes muss in der Quelle vorkommen.
 */
const AUS_DATEN: readonly {
  datei: string;
  text: string;
  quelle?: string;
  woerter?: Readonly<Record<string, string>>;
}[] = [
  { datei: 'Aufgabenzeilen.tsx', text: '<span>{getrennt(taste)}' },
  { datei: 'Aufgabenzeilen.tsx', text: '{t.text}' },
  { datei: 'Einrichtung.tsx', text: '{taste.text}' },
  { datei: 'Kamera.tsx', text: '{a.text}' },
  { datei: 'Meldezeile.tsx', text: '{aktion.text}' },
  { datei: 'Ablaeufe.tsx', text: '{e.knopf}' },
  { datei: 'NachSpeichern.tsx', text: '{haupt.text}' },
  { datei: 'GefaessDeckel.tsx', text: '{children}' },
  { datei: 'Pflanze.tsx', text: '{SCHOSSEN_KNOPF[' },
  // «Nächste Aufgabe:» steht als kleine Zeile über dem Titel der Aufgabe
  { datei: 'NachSpeichern.tsx', text: '<span> <small>Nächste Aufgabe' },
  // Name der beendeten Pflanze, Ziel ist die Maske Pflanze
  { datei: 'Gefaess.tsx', text: '{b.text}' },
  // Kennung des Nachbargefässes unter dem Winkel (#417)
  { datei: 'Gefaess.tsx', text: '{ort.kennung}' },
  // Beschriftung als Prop, Vorgaben im selben Ausdruck
  {
    datei: 'PhotoField.tsx',
    text: '{knopf ??',
    quelle: 'src/ui/bausteine/PhotoField.tsx',
    woerter: { 'Foto ersetzen': 'kamera', 'Foto aufnehmen': 'kamera' },
  },
  {
    datei: 'GefaessDeckel.tsx',
    text: '{l.text}',
    quelle: 'src/domain/anlage/lochwahl.ts',
    woerter: { '1 Loch säen': 'saeen', ' Löcher säen': 'saeen' },
  },
  {
    datei: 'Gefaess.tsx',
    text: '{a.hauptknopf.text}',
    quelle: 'src/domain/anlage/gefaess.ts',
    woerter: { 'Jetzt: Messen': 'messen', Messen: 'messen' },
  },
  {
    datei: 'Gefaess.tsx',
    text: '{k.text}',
    quelle: 'src/domain/anlage/gefaess.ts',
    woerter: {
      Prüfen: 'kurzpruefung',
      'Lösung wechseln': 'loesung_wechseln',
      'Wechsel fortsetzen': 'weiter',
      Ändern: 'stift',
      Säen: 'saeen',
      Leeren: 'leeren',
      Wiederherstellen: 'rueckgaengig',
    },
  },
  {
    datei: 'Pflanze.tsx',
    text: '{l.text}',
    quelle: 'src/domain/phasen/ansicht.ts',
    woerter: { 'Neu bepflanzen': 'saeen', 'Zum Gefäss': 'gefaess' },
  },
  {
    datei: 'Rundgang.tsx',
    text: '{z.knopf.text}',
    quelle: 'src/domain/rundgang/abschluss.ts',
    woerter: { 'pH korrigieren': 'stift', 'Anlage öffnen': 'anlage', 'Gefäss öffnen': 'gefaess' },
  },
];

const UI = join(process.cwd(), 'src', 'ui');
const dateien = (ordner: string): string[] =>
  readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const pfad = join(ordner, e.name);
    if (e.isDirectory()) return dateien(pfad);
    // die Musterseite zeigt die Bausteine selbst
    return pfad.endsWith('.tsx') && e.name !== 'Muster.tsx' && e.name !== 'Button.tsx' ? [pfad] : [];
  });

const attribut = (o: ts.JsxOpeningLikeElement, name: string): ts.JsxAttribute | undefined =>
  o.attributes.properties.find(
    (a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText() === name,
  );
const wertVon = (a: ts.JsxAttribute | undefined): ts.Node | undefined => {
  const i = a?.initializer;
  return i && ts.isJsxExpression(i) ? i.expression : i;
};
const oeffnung = (n: ts.Node): ts.JsxOpeningLikeElement | undefined =>
  ts.isJsxElement(n) ? n.openingElement : ts.isJsxSelfClosingElement(n) ? n : undefined;

function symbolIn(kinder: readonly ts.Node[]): ts.Node | undefined {
  for (const kind of kinder) {
    const o = oeffnung(kind);
    if (o?.tagName.getText() === 'Symbol') return wertVon(attribut(o, 'name'));
  }
  return undefined;
}

function tasten(): Taste[] {
  const aus: Taste[] = [];
  for (const pfad of dateien(UI)) {
    const quelle = ts.createSourceFile(
      pfad,
      readFileSync(pfad, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const besuch = (n: ts.Node): void => {
      if (ts.isJsxElement(n)) {
        const o = n.openingElement;
        const art = o.tagName.getText();
        const klasse = attribut(o, 'className')?.getText() ?? '';
        if (
          ['Button', 'Taste'].includes(art) ||
          (['a', 'button', 'label'].includes(art) && /\bhv-btn\b/.test(klasse))
        )
          aus.push({
            ort: `${
              pfad
                .slice(UI.length + 1)
                .split(/[\\/]/)
                .pop() ?? ''
            }:${String(quelle.getLineAndCharacterOfPosition(o.getStart()).line + 1)}`,
            symbol: wertVon(attribut(o, 'symbol')) ?? symbolIn(n.children),
            auswahl: attribut(o, 'aria-pressed') !== undefined || attribut(o, 'aria-current') !== undefined,
            kinder: n.children,
            text: n.children
              .filter((c) => oeffnung(c)?.tagName.getText() !== 'Symbol')
              .map((c) => c.getText())
              .join('')
              .replace(/\s+/g, ' ')
              .trim(),
          });
      }
      ts.forEachChild(n, besuch);
    };
    besuch(quelle);
  }
  return aus;
}

/** `button` ohne `hv-btn`, das nur ein Symbol zeigt und seinen Namen im `aria-label` trägt */
function zeichentasten(): { ort: string; wort: string; symbol: string }[] {
  const aus: { ort: string; wort: string; symbol: string }[] = [];
  for (const pfad of dateien(UI)) {
    const quelle = ts.createSourceFile(
      pfad,
      readFileSync(pfad, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const besuch = (n: ts.Node): void => {
      if (ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'button') {
        const name = wertVon(attribut(n.openingElement, 'aria-label'));
        const symbol = symbolIn(n.children);
        const nurZeichen = n.children.every(
          (c) => oeffnung(c)?.tagName.getText() === 'Symbol' || (ts.isJsxText(c) && !c.text.trim()),
        );
        if (nurZeichen && name && symbol && ts.isStringLiteralLike(name) && ts.isStringLiteralLike(symbol))
          aus.push({ ort: pfad.split(/[\\/]/).pop() ?? '', wort: name.text, symbol: symbol.text });
      }
      ts.forEachChild(n, besuch);
    };
    besuch(quelle);
  }
  return aus;
}

interface Zeile {
  handlung: string;
  woerter: string[];
  symbol: string;
}

/** Tabelle unter «## Tasten» in Symbol.md; «…» steht für ein beliebiges Stück Text */
function tabelle(): Zeile[] {
  const md = readFileSync(join(process.cwd(), 'design-system', 'components', 'Symbol.md'), 'utf8');
  const abschnitt = /\n## Tasten\n([\s\S]*?)(?=\n## |$)/.exec(md)?.[1] ?? '';
  return [...abschnitt.matchAll(/^\| ([^|]+) \| ([^|]+) \| `(\w+)` \|$/gm)].map((m) => ({
    handlung: (m[1] ?? '').trim(),
    woerter: [...(m[2] ?? '').matchAll(/«([^«»]*(?:«[^«»]*»[^«»]*)*)»/g)].map((w) => w[1] ?? ''),
    symbol: m[3] ?? '',
  }));
}

const alsRegel = (wort: string) =>
  new RegExp(
    `^${wort
      .split('…')
      .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*')}$`,
  );

/** Symbole der Tabelle zu einem Wort: zuerst das genaue Wort, sonst die Muster mit «…» */
function sollSymbole(zeilen: readonly Zeile[], wort: string): string[] {
  const genau = zeilen.filter((z) => z.woerter.includes(wort));
  const treffer =
    genau.length > 0 ? genau : zeilen.filter((z) => z.woerter.some((w) => alsRegel(w).test(wort)));
  return treffer.map((z) => z.symbol);
}

/** Paare Wort – Symbol einer Taste; gleiche Bedingung in Wort und Symbol wird Zweig für Zweig verglichen */
function paare(wort: ts.Node, symbol: ts.Node): [string, string][] {
  if (ts.isParenthesizedExpression(wort)) return paare(wort.expression, symbol);
  if (ts.isJsxExpression(wort)) return wort.expression ? paare(wort.expression, symbol) : [];
  if (ts.isConditionalExpression(wort)) {
    const gleich =
      ts.isConditionalExpression(symbol) && symbol.condition.getText() === wort.condition.getText();
    return [
      ...paare(wort.whenTrue, gleich ? symbol.whenTrue : symbol),
      ...paare(wort.whenFalse, gleich ? symbol.whenFalse : symbol),
    ];
  }
  if (!ts.isStringLiteralLike(symbol)) return [];
  if (ts.isStringLiteralLike(wort)) return wort.text.trim() ? [[wort.text.trim(), symbol.text]] : [];
  if (ts.isTemplateExpression(wort))
    return [
      [[wort.head.text, ...wort.templateSpans.map((s) => s.literal.text)].join('#').trim(), symbol.text],
    ];
  if (ts.isJsxText(wort)) {
    const text = wort.text.replace(/\s+/g, ' ').trim();
    return text ? [[text, symbol.text]] : [];
  }
  // Unterzeilen (<small>), nur vorgelesene Ergänzungen und Symbole gehören nicht zum sichtbaren Wort
  if (
    ts.isJsxElement(wort) &&
    wort.openingElement.tagName.getText() !== 'small' &&
    !/hv-visually-hidden/.test(attribut(wort.openingElement, 'className')?.getText() ?? '')
  )
    return wort.children.flatMap((c) => paare(c, symbol));
  return [];
}

/** Objekte mit Wort und Symbol, die keine Tasten sind: Marke der Lösung, Werte im Steckbrief, Wahl der Keimart */
const KEINE_TASTEN = ['gefaesskopf.ts', 'SaeenSortenwahl.tsx', 'SaatgutWerte.tsx'];

/** Wort und Symbol, die im selben Objekt stehen (`{ text: 'Weiter', symbol: 'weiter' }`), in ganz src */
function objektPaare(): [string, string, string][] {
  const aus: [string, string, string][] = [];
  const lauf = (ordner: string): string[] =>
    readdirSync(ordner, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? lauf(join(ordner, e.name)) : /\.tsx?$/.test(e.name) ? [join(ordner, e.name)] : [],
    );
  for (const pfad of lauf(join(process.cwd(), 'src')).filter(
    (p) => ![...KEINE_TASTEN, 'Muster.tsx'].some((d) => p.endsWith(d)),
  )) {
    const quelle = ts.createSourceFile(pfad, readFileSync(pfad, 'utf8'), ts.ScriptTarget.Latest, true);
    const besuch = (n: ts.Node): void => {
      if (ts.isObjectLiteralExpression(n)) {
        const wert = (name: string) =>
          n.properties.find(
            (p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && p.name.getText() === name,
          )?.initializer;
        const symbol = wert('symbol');
        const wort = wert('knopf') ?? wert('text');
        if (symbol && wort)
          for (const [w, s] of paare(wort, symbol)) aus.push([pfad.split(/[\\/]/).pop() ?? '', w, s]);
      }
      ts.forEachChild(n, besuch);
    };
    besuch(quelle);
  }
  return aus;
}

/** trägt das Wort das Symbol seiner Zeile? sonst eine lesbare Zeile */
const falschesSymbol = (ort: string, wort: string, symbol: string): string[] => {
  const soll = sollSymbole(zeilen, wort);
  return soll.length === 1 && soll[0] === symbol
    ? []
    : [`${ort} «${wort}» trägt ${symbol}, Tabelle: ${soll.join(', ') || 'fehlt'}`];
};

/** geprüfte Paare einer Taste, ohne reine Werte aus Daten */
const feste = (t: Taste): [string, string][] => {
  const { symbol } = t;
  return symbol ? t.kinder.flatMap((k) => paare(k, symbol)).filter(([wort]) => !/^[# ]*$/.test(wort)) : [];
};

const alle = tasten();
const zeilen = tabelle();

describe('Symbole auf allen Tasten', () => {
  it('SY-AK1 jede Handlungstaste in src/ui trägt ein Symbol, ausser Auswahl, Antworten und Umschalter', () => {
    expect(alle.length, 'Tasten im Quelltext gefunden').toBeGreaterThan(250);
    const ohne = alle.filter((t) => {
      if (t.symbol || t.auswahl) return false;
      const erlaubt = AUSNAHMEN[t.ort.split(':')[0] ?? ''] ?? [];
      return !erlaubt.some((x) => (/^[{<]/.test(x) ? t.text.startsWith(x) : t.text === x));
    });
    expect(ohne.map((t) => `${t.ort} ${t.text.slice(0, 60)}`)).toEqual([]);
  });

  it('SY-AK1 jede Ausnahme kommt im Quelltext noch vor', () => {
    const fehlt = Object.entries(AUSNAHMEN).flatMap(([datei, texte]) =>
      texte
        .filter((x) => !alle.some((t) => t.ort.startsWith(`${datei}:`) && !t.symbol && t.text.startsWith(x)))
        .map((x) => `${datei} ${x}`),
    );
    expect(fehlt).toEqual([]);
  });

  it('SY-AK2 in der Tabelle steht jedes Symbol und jedes Wort genau einmal', () => {
    expect(zeilen.length, 'Zeilen der Tabelle').toBeGreaterThan(40);
    const doppelt = (l: string[]) => l.filter((x, i) => l.indexOf(x) !== i);
    expect(doppelt(zeilen.map((z) => z.symbol)), 'Symbol für zwei Handlungen').toEqual([]);
    expect(doppelt(zeilen.flatMap((z) => z.woerter)), 'Wort bei zwei Handlungen').toEqual([]);
    expect(
      zeilen.filter((z) => !(SYMBOLE as readonly string[]).includes(z.symbol)),
      'Symbol fehlt im Satz',
    ).toEqual([]);
  });

  it('SY-AK1 kein Symbol ist nur unter einer Bedingung da', () => {
    const fraglich = alle.filter((t) => t.symbol && /\bundefined\b|\bnull\b|&&/.test(t.symbol.getText()));
    expect(fraglich.map((t) => `${t.ort} ${t.symbol?.getText() ?? ''}`)).toEqual([]);
  });

  it('SY-AK1 SY-AK2 Tasten nur mit Zeichen (Name über aria-label) tragen das Symbol ihrer Handlung', () => {
    const gefunden = zeichentasten();
    expect(gefunden.map((z) => z.wort)).toContain('Schliessen');
    expect(gefunden.flatMap((z) => falschesSymbol(z.ort, z.wort, z.symbol))).toEqual([]);
  });

  it('SY-AK2 die Tasten der Aufgabenzeilen (Wort aus der Domäne) tragen das Symbol ihrer Handlung', () => {
    const aufgabe = (typ: AufgabenArt): Aufgabe => ({
      schluessel: `${typ}|x|2027-01-01`,
      typ,
      bezug: 'x',
      bezugArt: 'platz',
      faelligAm: '2027-01-01',
      anzeigeAb: '2027-01-01',
      tageUeberfaellig: 0,
      anlageId: 'x',
      datenart: 'echt',
      titel: '',
      grund: '',
      gewicht: 'routine',
      morgen: { erlaubt: true, verschoben: 0 },
      ueberspringen: true,
      pegelOk: true,
      erledigtKnopf: typ === 'eigene_aufgabe',
    });
    // aus den Funktionen selbst, nicht aus dem Quelltext: der Mutationstest (Stryker) schreibt ihn um
    const schreibend = (
      ['deckel_oeffnen', 'abdeckung_entfernen', 'kurzpruefung', 'wurzeln_pruefen', 'eigene_aufgabe'] as const
    )
      .flatMap((typ) => aufgabenTasten(aufgabe(typ), 'heute', false))
      .flatMap((x): [Aktion, string][] => (x.art === 'schreiben' ? [[x.aktion, x.text]] : []));
    expect(new Set(schreibend.map(([aktion]) => aktion)).size).toBe(7);
    // das Wort der Kurzprüfung mit gedrückten Feldern entsteht in der Zeile («Pumpe melden», «2 melden»)
    schreibend.push(['pruefung_melden', 'Pumpe melden'], ['pruefung_melden', '2 melden']);
    expect(
      schreibend.flatMap(([aktion, wort]) =>
        falschesSymbol(aktion, wort, tastenSymbol({ art: 'schreiben', aktion })),
      ),
    ).toEqual([]);
    const ziele = Object.entries(ZIEL_WORT) as [keyof typeof ZIEL_WORT, string][];
    expect(
      ziele
        // einzige Ausnahme: «Prüfen» führt in der Zeile «Keimung prüfen» zur Keimung (Symbol.md)
        .map(([name, wort]): [typeof name, string] => [name, name === 'keimung' ? 'Keimung prüfen' : wort])
        .flatMap(([name, wort]) => falschesSymbol(name, wort, tastenSymbol({ art: 'link', ziel: { name } }))),
    ).toEqual([]);
  });

  it('SY-AK2 die acht Punkte der Einrichtung tragen in jedem Stand das Symbol ihrer Handlung', () => {
    const jetzt = new Date('2027-01-01T08:00:00Z');
    const punkte = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(
      (stufe) => einrichtungsStand(einrichtungsTeile(stufe), jetzt).punkte,
    );
    expect(new Set(punkte.map((p) => p.nr)).size).toBe(8);
    expect(punkte.map(punktTaste).flatMap((t) => falschesSymbol('Einrichtung', t.text, t.symbol))).toEqual(
      [],
    );
  });

  it('SY-AK2 Wort und Symbol im selben Objekt passen zusammen (Abläufe, Kamera, Meldezeile, Bestätigung)', () => {
    const gefunden = objektPaare();
    expect(gefunden.length).toBeGreaterThan(8);
    expect(gefunden.flatMap(([ort, wort, symbol]) => falschesSymbol(ort, wort, symbol))).toEqual([]);
  });

  it('SY-AK2 die Handlungen beim Schossen tragen das Symbol ihrer Handlung', () => {
    const quelle = readFileSync(join(UI, 'masken', 'Pflanze.tsx'), 'utf8');
    const tafel = (name: string) =>
      new Map(
        [
          ...(new RegExp(`const ${name} = \\{([^}]*)\\}`).exec(quelle)?.[1] ?? '').matchAll(
            /(\w+): '([^']+)'/g,
          ),
        ].map((m) => [m[1], m[2] ?? '']),
      );
    const symbole = tafel('SCHOSSEN_SYMBOL');
    const woerter = [...tafel('SCHOSSEN_KNOPF')];
    expect(woerter).toHaveLength(3);
    expect(
      woerter.flatMap(([k, wort]) => falschesSymbol('Pflanze', wort, symbole.get(k) ?? 'fehlt')),
    ).toEqual([]);
  });

  it('SY-AK2 jede Taste mit Wort aus Daten ist aufgeführt, und ihre Wörter stehen in der Quelle', () => {
    const passt = (t: Taste) =>
      AUS_DATEN.find((x) => t.ort.startsWith(`${x.datei}:`) && t.text.startsWith(x.text));
    expect(
      alle.filter((t) => t.symbol && feste(t).length === 0 && !passt(t)).map((t) => `${t.ort} ${t.text}`),
      'nicht aufgeführt',
    ).toEqual([]);
    expect(
      AUS_DATEN.filter((x) => !alle.some((t) => passt(t) === x)).map((x) => `${x.datei} ${x.text}`),
      'kommt nicht mehr vor',
    ).toEqual([]);
    for (const { datei, text, quelle, woerter = {} } of AUS_DATEN) {
      const inhalt = quelle ? readFileSync(join(process.cwd(), quelle), 'utf8') : '';
      const imCode = alle
        .filter((t) => t.ort.startsWith(`${datei}:`) && t.text.startsWith(text))
        .map((t) => t.symbol?.getText() ?? '')
        .join(' ');
      for (const [wort, symbol] of Object.entries(woerter)) {
        expect(inhalt, `${wort} in ${quelle ?? ''}`).toContain(wort);
        expect(falschesSymbol(datei, wort.trim(), symbol)).toEqual([]);
        expect(imCode, `${datei} «${wort}»`).toMatch(new RegExp(`['"]${symbol}['"]`));
      }
    }
  });

  it('SY-AK2 die Nebenknöpfe im Gefäss tragen je Art ihr eigenes Symbol, nicht nur irgendwo in der Maske', () => {
    const quelle = readFileSync(join(UI, 'masken', 'Gefaess.tsx'), 'utf8');
    const abschnitt = quelle.slice(quelle.indexOf('a.nebenknoepfe.map('));
    const symbolVon = (art: string) =>
      new RegExp(
        `k\\.art === '${art}' \\? \\((?:(?!k\\.text\\}|k\\.art ===)[\\s\\S])*?(?:name|symbol)="(\\w+)"`,
      ).exec(abschnitt)?.[1];
    expect(
      Object.fromEntries(['pruefen', 'aendern', 'saeen', 'leeren'].map((art) => [art, symbolVon(art)])),
    ).toEqual({ pruefen: 'kurzpruefung', aendern: 'stift', saeen: 'saeen', leeren: 'leeren' });
  });

  it('SY-AK2 jede Taste mit festem Wort trägt das Symbol ihrer Handlung', () => {
    expect(
      alle.flatMap((t) =>
        feste(t)
          // «Prüfen» in der Sammelzeile «Keimung prüfen» von Heute führt zur Keimung (Symbol.md)
          .filter(
            ([wort, symbol]) =>
              !(t.ort.startsWith('Aufgabenzeilen.tsx:') && wort === 'Prüfen' && symbol === 'keimung'),
          )
          .flatMap(([wort, symbol]) => falschesSymbol(t.ort, wort, symbol)),
      ),
    ).toEqual([]);
  });
});
