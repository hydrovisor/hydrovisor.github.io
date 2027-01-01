// Symbole auf allen Tasten (Issue #408, Plan 408; Entscheid 0060 Punkt 6, Entscheid 0063). Liest den Quelltext von
// src/ui und die Tabelle «Handlung, Wörter, Symbol» aus design-system/components/Symbol.md: jede Taste mit einer
// Handlung trägt ein Symbol (SY-AK1), und zwar das der Tabelle; kein Symbol steht für zwei Handlungen (SY-AK2).
// Keine Personendaten.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { tastenSymbol, type Aktion } from '../../src/domain/aufgaben-tasten.ts';
import { SYMBOLE } from '../../src/domain/symbole.ts';

interface Taste {
  ort: string;
  /** Ausdruck der Prop `symbol` bzw. `name` des Symbols */
  symbol: ts.Node | undefined;
  /** zusätzliche Merkmale: `aria-pressed` und `aria-current` kennzeichnen eine Auswahl */
  auswahl: boolean;
  kinder: readonly ts.JsxChild[];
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
        if (art === 'Button' || (['a', 'button', 'label'].includes(art) && /\bhv-btn\b/.test(klasse)))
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
  if (ts.isJsxExpression(wort)) return wort.expression ? paare(wort.expression, symbol) : [];
  // Unterzeilen (<small>) und Symbole gehören nicht zum Wort
  if (ts.isJsxElement(wort) && wort.openingElement.tagName.getText() !== 'small')
    return wort.children.flatMap((c) => paare(c, symbol));
  return [];
}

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

  it('SY-AK2 die Tasten der Aufgabenzeilen (Wort aus der Domäne) tragen das Symbol ihrer Handlung', () => {
    const woerter: Record<Exclude<Aktion, 'deckel'>, string> = {
      erledigt: 'Erledigt',
      morgen: 'Morgen',
      ueberspringen: 'Überspringen',
      pegel_ok: 'Pegel ok',
      pruefung_ok: 'Alles ok',
      pruefung_auffaellig: 'Auffällig',
      pruefung_melden: 'Pumpe melden',
    };
    for (const [aktion, wort] of Object.entries(woerter))
      expect(sollSymbole(zeilen, wort), wort).toEqual([
        tastenSymbol({ art: 'schreiben', aktion: aktion as Aktion }),
      ]);
    for (const wort of ['Deckel geöffnet', 'Abdeckung entfernt'])
      expect(sollSymbole(zeilen, wort), wort).toEqual([tastenSymbol({ art: 'schreiben', aktion: 'deckel' })]);
    const ziele = {
      messen: 'Messen',
      ansatz: 'Ansetzen',
      nachfuellen: 'Nachfüllen',
      umsetzen: 'Umsetzen',
      gefaess: 'Öffnen',
      keimung: 'Keimung prüfen',
      pruefen: 'Gefäss prüfen',
    } as const;
    for (const [name, wort] of Object.entries(ziele))
      expect(sollSymbole(zeilen, wort), wort).toEqual([
        tastenSymbol({ art: 'link', ziel: { name: name as keyof typeof ziele } }),
      ]);
  });

  it('SY-AK2 jede Taste mit festem Wort trägt das Symbol ihrer Handlung', () => {
    const falsch = alle.flatMap((t) =>
      t.symbol
        ? t.kinder
            .flatMap((kind) => (t.symbol ? paare(kind, t.symbol) : []))
            .filter(([wort, symbol]) => {
              // reiner Wert aus Daten (Titel der nächsten Aufgabe)
              if (/^[# ]*$/.test(wort)) return false;
              const soll = sollSymbole(zeilen, wort);
              return soll.length !== 1 || soll[0] !== symbol;
            })
            .map(
              ([wort, symbol]) =>
                `${t.ort} «${wort}» trägt ${symbol}, Tabelle: ${sollSymbole(zeilen, wort).join(', ') || 'fehlt'}`,
            )
        : [],
    );
    expect(falsch).toEqual([]);
  });
});
