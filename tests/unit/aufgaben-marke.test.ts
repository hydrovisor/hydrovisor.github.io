// Fälligkeit als Marke und Text der Aufgabenzeile (Issue #342, Plan 342 Entscheid 2, «Datenflüsse» Marke, Testliste
// «aufgaben-marke.test.ts»; VH-AK2; R5.1, R5.3, R5.6, G1; A2, A3). Reine Funktionen in src/domain/aufgaben-marke.ts;
// der Kalendertag `heute` ist Parameter (A3), in den Tests aus kalendertag(jetzt, 'Europe/Zurich') mit injizierter Uhr.
// Aufgaben von Hand (Form wie faelligeAufgaben(), aufgabe() aus tests/unit/rundgang-fixture.ts) für die Zweige der
// Marke; dazu grundstand() (tests/unit/aufgaben-fixture.ts, Di 12.1.2027 09:00 Zürich) über verteilteAufgaben() und
// keimTeile({ zweiterSatz, dritterSatz }) (tests/fixtures/keimung.ts, Mo 11.1.2027 09:00 Zürich) für die Boxzeile.
// Keine Personendaten.
//
// Vertrag (Plan 342 «Betroffene Dateien» und «Datenflüsse»):
//   src/domain/aufgaben-marke.ts
//     faelligMarke(a: Aufgabe, heute: string): { text: string; warn: boolean }, Regeln in dieser Reihenfolge:
//       1. a.morgen.verschoben >= 2 → warn, «n Tag(e) verschoben» mit n = a.tageUeberfaellig (R5.3)
//       2. a.tageUeberfaellig > 0 → warn, «1 Tag überfällig» bzw. «n Tage überfällig»
//       3. a.faelligAm === heute → «heute», nicht warn
//       4. sonst «fällig T.M.» (tagKurz(), ohne Wochentag), nicht warn
//     zeilenText(a: Aufgabe): string — bei eigene_aufgabe mit verschoben < 2 der eigene Grund, dazu der Hinweis
//       («mitmarkiert» → «Pumpe mitmarkiert», sonst a.hinweis), mit « · » verbunden; für alle anderen Typen nur der
//       Hinweis; ohne beides ''. Nie die Fälligkeit.
//   src/domain/pflanzung/keimbox.ts (additiv): KeimBox.sorten («Lollo Rossa × 2, Eichblatt × 1»), KeimBox.aelteste
//     (die Aufgabe der Box mit der frühesten Fälligkeit, dasselbe Objekt); KeimBox.grund unverändert.
import { describe, expect, it } from 'vitest';
import { faelligMarke, zeilenText } from '../../src/domain/aufgaben-marke.ts';
import { verteilteAufgaben } from '../../src/domain/aufgaben-verteilung.ts';
import { einstellungenAus, faelligeAufgaben, type Aufgabe } from '../../src/domain/aufgaben.ts';
import { heuteZeilen, type KeimBox } from '../../src/domain/pflanzung/keimbox.ts';
import { kalendertag } from '../../src/domain/zeit.ts';
import { KEIM_JETZT, KEIM_SATZ, KEIM_SATZ_3, keimTeile } from '../fixtures/keimung.ts';
import { pflanzSichtenNachrechnen } from '../fixtures/sichten.ts';
import { grundstand, JETZT, ZONE } from './aufgaben-fixture.ts';
import { aufgabe as handAufgabe, HEUTE, platzId } from './rundgang-fixture.ts';

/** Aufgabe von Hand mit Überständen (Fälligkeit, Aufschub, Grund, Hinweis) */
function mit(a: Aufgabe, extra: Partial<Aufgabe>): Aufgabe {
  return { ...a, ...extra };
}

/** eigene Aufgabe von Hand (Form wie aufgaben-eigene.ts: ohne Ort, Bezug die Definition) */
function eigene(extra: Partial<Aufgabe> = {}): Aufgabe {
  const ohneOrt: Aufgabe = { ...handAufgabe('reinigen', 'R-2.1') };
  delete ohneOrt.ort;
  return {
    ...ohneOrt,
    typ: 'eigene_aufgabe',
    bezug: 'f3420000-0000-4000-8000-0000000000e1',
    bezugArt: 'eigene_aufgabe',
    schluessel: `eigene_aufgabe|f3420000-0000-4000-8000-0000000000e1|${HEUTE}`,
    titel: 'Zelt und Luftsteine reinigen',
    grund: 'alle 30 Tage · zuletzt vor 3 Tagen',
    erledigtKnopf: true,
    ueberspringen: true,
    ...extra,
  };
}

const MARKE =
  /^(heute|fällig \d{1,2}\.\d{1,2}\.|1 Tag (überfällig|verschoben)|\d+ Tage (überfällig|verschoben))$/;

describe('VH-AK2 faelligMarke', () => {
  it('VH-AK2 faelligMarke: faelligAm = heute → «heute», nicht warn', () => {
    const a = handAufgabe('messen_nachfuellen', 'R-1.1', HEUTE);
    expect(faelligMarke(a, HEUTE)).toEqual({ text: 'heute', warn: false });
    // der Grund der Rechnung spielt keine Rolle
    expect(faelligMarke(mit(a, { grund: 'irgendwas' }), HEUTE)).toEqual({ text: 'heute', warn: false });
  });

  it('VH-AK2 faelligMarke: 1 Tag überfällig → «1 Tag überfällig», warn; 5 Tage → «5 Tage überfällig»', () => {
    const eins = mit(handAufgabe('wurzeln_pruefen', 'R-1.1', '2027-01-11'), {
      tageUeberfaellig: 1,
      grund: 'seit 1 Tag überfällig',
    });
    expect(faelligMarke(eins, HEUTE)).toEqual({ text: '1 Tag überfällig', warn: true });
    const fuenf = mit(handAufgabe('messen', 'R-3.1', '2027-01-07'), {
      tageUeberfaellig: 5,
      grund: 'seit 5 Tagen überfällig',
    });
    expect(faelligMarke(fuenf, HEUTE)).toEqual({ text: '5 Tage überfällig', warn: true });
    const zwei = mit(handAufgabe('messen', 'R-3.1', '2027-01-10'), { tageUeberfaellig: 2 });
    expect(faelligMarke(zwei, HEUTE)).toEqual({ text: '2 Tage überfällig', warn: true });
  });

  it('VH-AK2 faelligMarke: nach zweimal «Morgen» → «n Tage verschoben», warn, auch wenn ein eigener Grund vorliegt (Vorrang wie mitAufschub)', () => {
    const messen = mit(handAufgabe('messen', 'R-3.1', '2027-01-10'), {
      anzeigeAb: HEUTE,
      tageUeberfaellig: 2,
      grund: 'seit 2 Tagen verschoben',
      morgen: { erlaubt: false, verschoben: 2, hinweis: 'intervall_anpassen' },
    });
    expect(faelligMarke(messen, HEUTE)).toEqual({ text: '2 Tage verschoben', warn: true });
    // eigene Aufgabe: der eigene Grund geht der Marke nicht vor
    const e = eigene({
      faelligAm: '2027-01-09',
      tageUeberfaellig: 3,
      grund: 'seit 3 Tagen verschoben',
      morgen: { erlaubt: true, verschoben: 3, hinweis: 'intervall_anpassen' },
    });
    expect(faelligMarke(e, HEUTE)).toEqual({ text: '3 Tage verschoben', warn: true });
    // Einzahl
    const einTag = mit(messen, { tageUeberfaellig: 1, faelligAm: '2027-01-11' });
    expect(faelligMarke(einTag, HEUTE)).toEqual({ text: '1 Tag verschoben', warn: true });
  });

  it('VH-AK2 faelligMarke: nach einmal «Morgen» → «1 Tag überfällig», nicht «verschoben»', () => {
    const a = mit(handAufgabe('gefaess_pruefen', 'R-2.1', '2027-01-11'), {
      anzeigeAb: HEUTE,
      tageUeberfaellig: 1,
      grund: 'seit 1 Tag überfällig',
      morgen: { erlaubt: true, verschoben: 1 },
    });
    const m = faelligMarke(a, HEUTE);
    expect(m).toEqual({ text: '1 Tag überfällig', warn: true });
    expect(m.text).not.toContain('verschoben');
  });

  it('VH-AK2 faelligMarke: künftige Fälligkeit (vorgezogener Ansatz R5.6) → «fällig 14.1.», nicht warn', () => {
    const a = mit(handAufgabe('loesung_wechseln', 'R-2.1', '2027-01-14'), {
      anzeigeAb: HEUTE,
      tageUeberfaellig: 0,
      grund: 'fällig 14.1.',
      hinweis: 'vorgezogen',
    });
    expect(faelligMarke(a, HEUTE)).toEqual({ text: 'fällig 14.1.', warn: false });
    // ohne Wochentag, zweistellige Tage und Monate ohne führende Null
    expect(faelligMarke(mit(a, { faelligAm: '2027-11-03' }), HEUTE).text).toBe('fällig 3.11.');
  });

  it('VH-AK2 faelligMarke enthält nie «seit»; die Marke ist für jede Aufgabe aus verteilteAufgaben(grundstand()) gesetzt', () => {
    const t = grundstand();
    const heute = kalendertag(JETZT, ZONE);
    const liste = verteilteAufgaben(t, einstellungenAus(t), JETZT, ZONE);
    expect(liste.length, 'Aufgaben des Grundstands').toBeGreaterThanOrEqual(15);
    let warn = 0;
    for (const a of liste) {
      const m = faelligMarke(a, heute);
      expect(m.text, a.schluessel).toMatch(MARKE);
      expect(m.text, a.schluessel).not.toContain('seit');
      expect(m.text, a.schluessel).not.toContain('heute fällig');
      expect(m.warn, a.schluessel).toBe(a.tageUeberfaellig > 0 || a.morgen.verschoben >= 2);
      if (a.tageUeberfaellig === 0 && a.morgen.verschoben < 2 && a.faelligAm === heute)
        expect(m.text, a.schluessel).toBe('heute');
      if (m.warn) warn += 1;
    }
    // der Grundstand hat überfällige und heute fällige Aufgaben, sonst prüft der Test die Zweige nicht
    expect(warn, 'überfällige Aufgaben im Grundstand').toBeGreaterThanOrEqual(1);
    expect(liste.filter((a) => faelligMarke(a, heute).text === 'heute').length).toBeGreaterThanOrEqual(5);
  });

  it('VH-AK2 TZ faelligMarke mit heute = kalendertag(jetzt, Europe/Zurich): am 12.1. um 23:30 Zürich (22:30Z) ist eine am 12.1. fällige Aufgabe «heute», am 13.1. um 00:10 Zürich (12.1. 23:10Z) «1 Tag überfällig»', () => {
    const t = grundstand();
    const messen11 = (jetzt: Date) => {
      const a = faelligeAufgaben(t, einstellungenAus(t), jetzt, ZONE).find(
        (x) => x.typ === 'messen_nachfuellen' && x.ort?.platzId === platzId('R-1.1'),
      );
      if (!a) throw new Error('Vorbedingung: «Messen und nachfüllen» R-1.1 fällig');
      expect(a.faelligAm, 'fällig 12.1.').toBe('2027-01-12');
      return a;
    };
    const spaet = new Date('2027-01-12T22:30:00.000Z'); // Di 12.1. 23:30 Zürich
    expect(kalendertag(spaet, ZONE)).toBe('2027-01-12');
    expect(faelligMarke(messen11(spaet), kalendertag(spaet, ZONE))).toEqual({ text: 'heute', warn: false });

    const nachMitternacht = new Date('2027-01-12T23:10:00.000Z'); // Mi 13.1. 00:10 Zürich, in UTC noch der 12.1.
    expect(kalendertag(nachMitternacht, ZONE)).toBe('2027-01-13');
    expect(faelligMarke(messen11(nachMitternacht), kalendertag(nachMitternacht, ZONE))).toEqual({
      text: '1 Tag überfällig',
      warn: true,
    });
  });
});

describe('VH-AK2 zeilenText', () => {
  it('VH-AK2 zeilenText: eigene Aufgabe → «alle 30 Tage · zuletzt vor 3 Tagen»; nach zweimal «Morgen» leer; Hinweis «mitmarkiert» → «Pumpe mitmarkiert»; übrige Typen nur der Hinweis', () => {
    // eigene Aufgabe: der eigene Grund (Intervall und letzte Erledigung), ohne Fälligkeit
    expect(zeilenText(eigene())).toBe('alle 30 Tage · zuletzt vor 3 Tagen');
    expect(zeilenText(eigene({ morgen: { erlaubt: true, verschoben: 1 } }))).toBe(
      'alle 30 Tage · zuletzt vor 3 Tagen',
    );
    expect(zeilenText(eigene({ grund: 'alle 30 Tage · noch nie erledigt', tageUeberfaellig: 2 }))).toBe(
      'alle 30 Tage · noch nie erledigt',
    );
    // nach zweimal «Morgen» trägt die Marke die Fälligkeit, der Grund «seit … verschoben» fällt weg
    expect(
      zeilenText(
        eigene({
          grund: 'seit 2 Tagen verschoben',
          tageUeberfaellig: 2,
          morgen: { erlaubt: true, verschoben: 2, hinweis: 'intervall_anpassen' },
        }),
      ),
    ).toBe('');
    // eigene Aufgabe mit Hinweis: beides mit « · »
    expect(zeilenText(eigene({ hinweis: 'vorgezogen' }))).toBe(
      'alle 30 Tage · zuletzt vor 3 Tagen · vorgezogen',
    );

    // Belüftung mitmarkiert (R10.5)
    const mitmarkiert = mit(handAufgabe('belueftung_pruefen', 'R-3.2'), { hinweis: 'mitmarkiert' });
    expect(zeilenText(mitmarkiert)).toBe('Pumpe mitmarkiert');
    // übrige Typen: nur der Hinweis, nie der Grund der Rechnung
    const umruehren = mit(handAufgabe('messen_nachfuellen', 'R-1.1'), {
      grund: 'heute fällig',
      hinweis: 'zuerst umrühren',
    });
    expect(zeilenText(umruehren)).toBe('zuerst umrühren');
    expect(zeilenText(mit(handAufgabe('ansatz', 'R-2.1'), { hinweis: '6 Ansätze heute' }))).toBe(
      '6 Ansätze heute',
    );
    const ueberfaellig = mit(handAufgabe('messen', 'R-3.1', '2027-01-10'), {
      tageUeberfaellig: 2,
      grund: 'seit 2 Tagen überfällig',
    });
    expect(zeilenText(ueberfaellig)).toBe('');
    expect(zeilenText(handAufgabe('kurzpruefung', 'R-1.1'))).toBe('');
  });

  it('VH-AK2 zeilenText enthält für keine Aufgabe des Grundstands «seit … überfällig» oder «heute fällig»', () => {
    const t = grundstand();
    for (const a of verteilteAufgaben(t, einstellungenAus(t), JETZT, ZONE)) {
      const text = zeilenText(a);
      expect(text, a.schluessel).not.toMatch(/seit \d+ Tag(en)? (überfällig|verschoben)/);
      expect(text, a.schluessel).not.toContain('heute fällig');
      expect(text, a.schluessel).not.toMatch(/fällig \d{1,2}\.\d{1,2}\./);
    }
  });
});

describe('VH-AK2 Boxzeile «Keimung prüfen · n Sätze»', () => {
  const box = (t: ReturnType<typeof keimTeile>): KeimBox => {
    const z = heuteZeilen(verteilteAufgaben(t, einstellungenAus(t), KEIM_JETZT, ZONE)).find(
      (x) => x.art === 'keimbox',
    );
    if (z?.art !== 'keimbox') throw new Error('Vorbedingung: Boxzeile in R-A1');
    return z.box;
  };

  it('VH-AK2 keimbox: sorten und aelteste der Boxzeile; grund unverändert', () => {
    const heute = kalendertag(KEIM_JETZT, ZONE);
    const b = box(keimTeile({ zweiterSatz: true, dritterSatz: true }));
    expect(b.sorten).toBe('Salat Lollo Rossa × 2, Salat Eichblatt × 1');
    // alle am 11.1. fällig: die erste Aufgabe
    expect(b.aelteste).toBe(b.aufgaben[0]);
    expect(b.aelteste.bezug).toBe(KEIM_SATZ);
    expect(faelligMarke(b.aelteste, heute)).toEqual({ text: 'heute', warn: false });
    // der Grund bleibt (UX5-AK1)
    expect(b.grund).toBe('Salat Lollo Rossa × 2, Salat Eichblatt × 1 · heute fällig');

    // Satz 82 gesät 4.1., fällig seit 8.1.: die älteste Aufgabe ist Satz 82, Eichblatt zuerst
    const t = keimTeile({ zweiterSatz: true, dritterSatz: true });
    const s82 = (t['satz'] ?? []).find((s) => s['id'] === KEIM_SATZ_3);
    if (!s82) throw new Error('Satz 82 fehlt');
    s82['saatdatum'] = '2027-01-04';
    pflanzSichtenNachrechnen(t);
    const spaet = box(t);
    expect(spaet.sorten).toBe('Salat Eichblatt × 1, Salat Lollo Rossa × 2');
    expect(spaet.aelteste.bezug).toBe(KEIM_SATZ_3);
    expect(spaet.aufgaben).toContain(spaet.aelteste);
    expect(faelligMarke(spaet.aelteste, heute)).toEqual({ text: '3 Tage überfällig', warn: true });
    expect(spaet.grund).toContain('seit 3 Tagen überfällig');
  });
});
