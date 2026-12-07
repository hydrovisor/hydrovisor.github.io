// Felder der Kurzprüfung in Heute und im Gefäss (Issue #342, Plan 342 Entscheide 3 und 4, «Datenflüsse» Felder,
// Schreiben, Taste, Testliste «kurzpruefung-felder.test.ts»; VH-AK4, VH-AK3; Konzept R5.2 Zeile «Kurzprüfung», R10.5,
// G1; A4, A5, A7, A8, A13). Die Felder kommen aus der Regel (kurzpruefungPunkte() über ortKurzpruefung()), nicht aus
// der Oberfläche; geschrieben wird über pruefVorgang() mit der Menge der gedrückten Feldschlüssel, gleich wie
// kurzpruefungVorgang() des Rundgangs bzw. der Maske Kurzprüfung für diesen Ort. Injizierte Uhr Di 12.1.2027 09:00
// Zürich (JETZT) bzw. die Uhr des Falls, Zeitzone Europe/Zurich. Datenstand regal() aus tests/unit/rundgang-fixture.ts
// (Ebene 1: R-1.1 DWC P1; Ebene 2: R-2.1 Konstantpegel P2; Ebene 3: R-3.1, R-3.2 Kratky belüftet P3, R-3.3 Kratky;
// Ebene 4: R-4.5 Konstantpegel P3 mit «Wurzeln prüfen», R-A1 mit «Würfel feucht»). Keine Personendaten.
//
// Vertrag (Plan 342, Festlegungen des Leads vom 6.12.2026):
//   src/domain/rundgang/kurzpruefung.ts
//     PruefFeld = { schluessel: string; punkt: 'pumpe' | 'luftzone' | 'loesung_topfboden' | 'licht' | 'luefter';
//                   wort: string; wortAbweichung: string; symbol: SymbolName }
//     pruefFelder(ebene: RundgangEbene): PruefFeld[] — je Hauptpunkt-Zeile ein Feld (Schlüssel platzId|punkt), dann
//       Licht und Lüfter (bereichId|licht, bereichId|luefter) nur bei mitLichtLuefter && bereichId !== null; Zeilen
//       wurzeln und wuerfel_feucht ergeben kein Feld. Wörter «Pumpe»/«Pumpe aus», «Luftzone»/«Luftzone fehlt»,
//       «Topfboden»/«Topfboden trocken», «Licht»/«Licht aus», «Lüfter»/«Lüfter aus» (A8).
//     pruefTaste(felder, abweichungen): «Alles ok» | «<wort> melden» | «<n> melden» (A5)
//     pruefVorgang(teile, faellig, aufgabe, ergebnis, ids, jetzt, zeitzone) mit
//       ergebnis = 'ok' | 'auffaellig' | { abweichungen: ReadonlySet<string> }; leere Menge gleich 'ok'; an der
//       Kurzprüfung zählen nur Schlüssel der Felder (A13).
//   src/domain/aufgaben-tasten.ts: Kurzprüfung ohne Link «Etwas stimmt nicht».
import { describe, expect, it } from 'vitest';
import { aufgabenTasten } from '../../src/domain/aufgaben-tasten.ts';
import {
  einstellungenAus,
  faelligeAufgaben,
  type Aufgabe,
  type AufgabenArt,
} from '../../src/domain/aufgaben.ts';
import type { Schritt, Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import {
  HAUPTPUNKTE,
  kurzpruefungPunkte,
  kurzpruefungVorgang,
  ortKurzpruefung,
  pruefFelder,
  pruefTaste,
  pruefVorgang,
  type PruefFeld,
} from '../../src/domain/rundgang/kurzpruefung.ts';
import { rundgangPlan, type RundgangEbene } from '../../src/domain/rundgang/plan.ts';
import { SYMBOLE } from '../../src/domain/symbole.ts';
import { fertig, satzDazu } from './aufgaben-fixture.ts';
import {
  ANLAGE,
  HEUTE,
  JETZT,
  ZONE,
  bereichEreignisDazu,
  bereichId,
  jetztAm,
  platzId,
  regal,
  uid,
  vorgangDazu,
  zh,
  type Teile,
} from './rundgang-fixture.ts';

type Neu = Extract<Schritt, { art: 'neu' }>;
type Felder = Record<string, unknown> & { daten?: { punkt?: string; ok?: boolean; ausnahmen?: string[] } };

const faellig = (t: Teile, jetzt = JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, ZONE);

function finde(l: readonly Aufgabe[], typ: AufgabenArt, code: string): Aufgabe {
  const a = l.find((x) => x.typ === typ && x.ort?.code === code);
  if (!a) throw new Error(`Vorbedingung: ${typ} ${code} fällig`);
  return a;
}
const hat = (l: readonly Aufgabe[], typ: AufgabenArt, code: string) =>
  l.some((x) => x.typ === typ && x.ort?.code === code);

function idGeber(praefix: string): () => string {
  let n = 0;
  return () => uid('f7', `${praefix}#${(n += 1)}`);
}

const neue = (v: Vorgang): Felder[] =>
  v.filter((s): s is Neu => s.art === 'neu').map((s) => s.felder as Felder);
const amPlatz = (v: Vorgang) => neue(v).filter((f) => (f['platz_id'] ?? null) !== null);
const amBereich = (v: Vorgang) => neue(v).filter((f) => (f['platz_id'] ?? null) === null);
const punktOk = (v: Vorgang) =>
  neue(v)
    .map((f) => `${String(f.daten?.punkt)} ${String(f.daten?.ok)}`)
    .sort();

/** fachlicher Inhalt einer Zeile ohne id, client_id und gilt_ab */
const FACH = ['typ', 'platz_id', 'bereich_id', 'daten', 'aufgabe_schluessel', 'war_faellig_am'] as const;
const fachlich = (f: Record<string, unknown>) =>
  Object.fromEntries(FACH.filter((k) => f[k] !== undefined).map((k) => [k, f[k]]));
const ordnen = (v: Vorgang) =>
  neue(v)
    .map(fachlich)
    .sort((a, b) =>
      `${String(a['platz_id'] ?? '')}|${JSON.stringify(a['daten'])}`.localeCompare(
        `${String(b['platz_id'] ?? '')}|${JSON.stringify(b['daten'])}`,
      ),
    );

/** Ebene des Orts, wie die Oberfläche sie für die Felder rechnet (nur Hauptpunkte) */
function ebeneHaupt(t: Teile, code: string, jetzt = JETZT): RundgangEbene {
  const e = ortKurzpruefung(t, faellig(t, jetzt), platzId(code), jetzt, ZONE, HAUPTPUNKTE);
  if (!e) throw new Error(`Vorbedingung: Ebene von ${code}`);
  return e;
}

const felderVon = (t: Teile, code: string, jetzt = JETZT): PruefFeld[] =>
  pruefFelder(ebeneHaupt(t, code, jetzt));
const punkteVon = (f: readonly PruefFeld[]) => f.map((x) => x.punkt);

/** Kurzprüfung des Orts mit Ergebnis schreiben (Taste der Zeile) */
function schreibe(
  t: Teile,
  code: string,
  ergebnis: Parameters<typeof pruefVorgang>[3],
  praefix: string,
  jetzt = JETZT,
): Vorgang {
  const l = faellig(t, jetzt);
  return pruefVorgang(t, l, finde(l, 'kurzpruefung', code), ergebnis, idGeber(praefix), jetzt, ZONE);
}

const abw = (...schluessel: string[]) => ({ abweichungen: new Set(schluessel) as ReadonlySet<string> });

/** Regal mit Direktsaat in R-3.3 (Kratky) am Tag `saat` */
function direktsaat(saat: string): Teile {
  const t = regal();
  satzDazu(t, { nr: 9, sorte: 'lollo', direktsaat: 'R-3.3', saat });
  return fertig(t);
}

// ---------------------------------------------------------------------------------------------------------------
// VH-AK4 Felder aus der Regel der Kurzprüfung
// ---------------------------------------------------------------------------------------------------------------

describe('VH-AK4 pruefFelder: Felder je Ort aus der Regel', () => {
  it('VH-AK4 DWC R-1.1: Felder Pumpe, Licht, Lüfter mit Schlüsseln platzId|pumpe, bereichId|licht, bereichId|luefter und den Symbolen pumpe, licht, luefter', () => {
    const f = felderVon(regal(), 'R-1.1');
    expect(f).toEqual([
      {
        schluessel: `${platzId('R-1.1')}|pumpe`,
        punkt: 'pumpe',
        wort: 'Pumpe',
        wortAbweichung: 'Pumpe aus',
        symbol: 'pumpe',
      },
      {
        schluessel: `${bereichId(1)}|licht`,
        punkt: 'licht',
        wort: 'Licht',
        wortAbweichung: 'Licht aus',
        symbol: 'licht',
      },
      {
        schluessel: `${bereichId(1)}|luefter`,
        punkt: 'luefter',
        wort: 'Lüfter',
        wortAbweichung: 'Lüfter aus',
        symbol: 'luefter',
      },
    ]);
  });

  it('VH-AK4 Kratky-Direktsaat mit Satzalter 13 Tagen: Topfboden, Licht, Lüfter; kein Feld Pumpe', () => {
    // Saat 30.12.2026, am 12.1. Satzalter 13 Tage
    const f = felderVon(direktsaat('2026-12-30'), 'R-3.3');
    expect(punkteVon(f)).toEqual(['loesung_topfboden', 'licht', 'luefter']);
    expect(f[0]).toEqual({
      schluessel: `${platzId('R-3.3')}|loesung_topfboden`,
      punkt: 'loesung_topfboden',
      wort: 'Topfboden',
      wortAbweichung: 'Topfboden trocken',
      symbol: 'topfboden',
    });
    expect(f.map((x) => x.wort)).toEqual(['Topfboden', 'Licht', 'Lüfter']);
    expect(f.some((x) => x.punkt === 'pumpe' || x.wort === 'Pumpe')).toBe(false);
    expect(f.slice(1).map((x) => x.schluessel)).toEqual([`${bereichId(3)}|licht`, `${bereichId(3)}|luefter`]);
  });

  it('VH-AK4 Kratky belüftet ohne Direktsaat bzw. mit Satzalter 14 Tagen: Luftzone, Licht, Lüfter; kein Feld Pumpe (Regel R5.2 vor dem Wortlaut des Issues)', () => {
    // R-3.1 Kratky belüftet (P3) ohne Direktsaat
    const belueftet = felderVon(regal(), 'R-3.1');
    expect(punkteVon(belueftet)).toEqual(['luftzone', 'licht', 'luefter']);
    expect(belueftet[0]).toEqual({
      schluessel: `${platzId('R-3.1')}|luftzone`,
      punkt: 'luftzone',
      wort: 'Luftzone',
      wortAbweichung: 'Luftzone fehlt',
      symbol: 'luftzone',
    });
    expect(belueftet.some((x) => x.punkt === 'pumpe')).toBe(false);
    // R-3.3 Kratky mit Direktsaat, Satzalter 14 Tage (Saat 29.12.2026)
    const vierzehn = felderVon(direktsaat('2026-12-29'), 'R-3.3');
    expect(punkteVon(vierzehn)).toEqual(['luftzone', 'licht', 'luefter']);
    expect(vierzehn[0]?.schluessel).toBe(`${platzId('R-3.3')}|luftzone`);
  });

  it('VH-AK4 Konstantpegel: Pumpe', () => {
    for (const code of ['R-2.1', 'R-4.5']) {
      const f = felderVon(regal(), code);
      expect(f[0], code).toMatchObject({ punkt: 'pumpe', wort: 'Pumpe', symbol: 'pumpe' });
      expect(f[0]?.schluessel, code).toBe(`${platzId(code)}|pumpe`);
    }
  });

  it('VH-AK4 der Hauptpunkt der Felder ist der Punkt aus kurzpruefungPunkte() für dieselbe Lage (keine eigene Regel in der Oberfläche)', () => {
    const t = direktsaat('2027-01-05');
    const l = faellig(t);
    const plan = rundgangPlan(t, l, ANLAGE.R, JETZT, ZONE);
    let geprueft = 0;
    for (const ebene of plan.ebenen)
      for (const z of ebene.kurzpruefung) {
        if (!HAUPTPUNKTE.includes(z.punkt)) continue;
        const f = felderVon(t, z.code);
        expect(f[0]?.punkt, z.code).toBe(z.punkt);
        // gleich wie die Regel für die Lage des Orts
        const ort = ebene.orte.find((o) => o.platzId === z.platzId);
        expect(
          kurzpruefungPunkte(
            {
              ...(ort?.betriebsart !== undefined ? { betriebsart: ort.betriebsart } : {}),
              anzuchtort: false,
              ...(z.code === 'R-3.3' ? { direktsaatAlterTage: 7 } : {}),
            },
            [],
          ),
          z.code,
        ).toEqual([z.punkt]);
        geprueft += 1;
      }
    expect(geprueft, 'Orte mit Hauptpunkt (1.1, 2.1, 3.1, 3.2, 3.3, 4.4, 4.5)').toBeGreaterThanOrEqual(7);
    expect(felderVon(t, 'R-3.3')[0]?.punkt).toBe('loesung_topfboden');
  });

  it('VH-AK4 Licht und Lüfter an der Ebene heute schon erfasst (lichtLuefterHeute): nur das Feld des Hauptpunkts', () => {
    const t = regal();
    bereichEreignisDazu(t, 1, 'licht', zh(HEUTE, '08:00'));
    bereichEreignisDazu(t, 1, 'luefter', zh(HEUTE, '08:00'));
    const f = felderVon(t, 'R-1.1');
    expect(f.map((x) => x.schluessel)).toEqual([`${platzId('R-1.1')}|pumpe`]);
    // eine andere Ebene behält Licht und Lüfter
    expect(punkteVon(felderVon(t, 'R-3.1'))).toEqual(['luftzone', 'licht', 'luefter']);
  });

  it('VH-AK4 Zeilen wurzeln und wuerfel_feucht ergeben kein Feld', () => {
    const t = regal();
    const l = faellig(t);
    // R-4.5: Kurzprüfung und «Wurzeln prüfen» fällig, die ganze Ebene des Orts (ohne Einschränkung auf Hauptpunkte)
    const e45 = ortKurzpruefung(t, l, platzId('R-4.5'), JETZT, ZONE);
    if (!e45) throw new Error('Ebene R-4.5 fehlt');
    expect(e45.kurzpruefung.map((z) => z.punkt).sort(), 'Vorbedingung').toEqual(['pumpe', 'wurzeln']);
    const f45 = pruefFelder(e45);
    expect(punkteVon(f45)).toEqual(['pumpe', 'licht', 'luefter']);
    expect(f45.some((x) => x.schluessel.endsWith('|wurzeln'))).toBe(false);
    // R-A1: «Würfel feucht» ist eine eigene Zeile
    const eA1 = ortKurzpruefung(t, l, platzId('R-A1'), JETZT, ZONE);
    if (eA1) {
      const fA1 = pruefFelder(eA1);
      expect(fA1.some((x) => x.schluessel.endsWith('|wuerfel_feucht'))).toBe(false);
      expect(punkteVon(fA1).every((p) => p === 'licht' || p === 'luefter')).toBe(true);
    }
  });

  it('VH-AK4 jedes Feld hat genau ein Symbol aus SYMBOLE, ein Wort und ein Abweichungswort; die fünf Punkte haben paarweise verschiedene Symbole', () => {
    const satz = new Set<string>(SYMBOLE);
    const alle = [
      ...felderVon(regal(), 'R-1.1'),
      ...felderVon(regal(), 'R-3.1'),
      ...felderVon(direktsaat('2027-01-05'), 'R-3.3'),
    ];
    const jePunkt = new Map<string, Set<string>>();
    for (const f of alle) {
      expect(typeof f.symbol, f.schluessel).toBe('string');
      expect(satz.has(f.symbol), `${f.punkt}: ${f.symbol} aus SYMBOLE`).toBe(true);
      expect(f.wort.trim(), f.punkt).not.toBe('');
      expect(f.wortAbweichung.startsWith(`${f.wort} `), `${f.punkt}: «${f.wortAbweichung}»`).toBe(true);
      jePunkt.set(f.punkt, (jePunkt.get(f.punkt) ?? new Set()).add(f.symbol));
    }
    expect([...jePunkt.keys()].sort()).toEqual([
      'licht',
      'loesung_topfboden',
      'luefter',
      'luftzone',
      'pumpe',
    ]);
    // je Punkt genau ein Symbol, verschiedene Punkte verschiedene Symbole
    for (const [punkt, s] of jePunkt) expect(s.size, punkt).toBe(1);
    const symbole = [...jePunkt.values()].map((s) => [...s][0]);
    expect(new Set(symbole).size).toBe(5);
  });

  it('VH-AK4 TZ Satzalter nach Kalendertag in Zürich: Saat am 30.12., am 12.1. 23:30 Zürich Topfboden, am 13.1. 00:10 Zürich Luftzone', () => {
    const t = direktsaat('2026-12-30');
    const spaet = new Date('2027-01-12T22:30:00.000Z'); // Di 12.1. 23:30 Zürich: Satzalter 13
    expect(punkteVon(felderVon(t, 'R-3.3', spaet))[0]).toBe('loesung_topfboden');
    const nachMitternacht = new Date('2027-01-12T23:10:00.000Z'); // Mi 13.1. 00:10 Zürich: Satzalter 14
    expect(punkteVon(felderVon(t, 'R-3.3', nachMitternacht))[0]).toBe('luftzone');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// VH-AK3 Schreiben über pruefVorgang() mit den gedrückten Feldern, Text der Taste
// ---------------------------------------------------------------------------------------------------------------

describe('VH-AK3 pruefVorgang mit Abweichungen und pruefTaste', () => {
  it("VH-AK3 pruefVorgang mit leerer Menge ist gleich pruefVorgang(…, 'ok') (ohne id, client_id, gilt_ab)", () => {
    const t = regal();
    const ok = schreibe(t, 'R-1.1', 'ok', 'ok');
    const leer = schreibe(t, 'R-1.1', abw(), 'leer');
    expect(ok.length, 'Licht, Lüfter, Pumpe').toBe(3);
    expect(ordnen(leer)).toEqual(ordnen(ok));
    expect(punktOk(leer)).toEqual(['licht true', 'luefter true', 'pumpe true']);
  });

  it('VH-AK3 pruefVorgang mit { bereichId|licht } ist gleich kurzpruefungVorgang(ortKurzpruefung(…, HAUPTPUNKTE), { bereichId|licht }): licht ok false, luefter ok true, pumpe ok true, ausnahmen leer', () => {
    const t = regal();
    const licht = `${bereichId(1)}|licht`;
    const v = schreibe(t, 'R-1.1', abw(licht), 'licht');
    // bisheriger Weg: die Kurzprüfung des Orts (Maske bzw. Rundgang) mit derselben Abweichung
    const bisher = kurzpruefungVorgang(ebeneHaupt(t, 'R-1.1'), new Set([licht]), idGeber('bisher'), JETZT);
    expect(ordnen(v)).toEqual(ordnen(bisher));
    expect(punktOk(v)).toEqual(['licht false', 'luefter true', 'pumpe true']);
    for (const f of amBereich(v)) {
      expect(f['bereich_id']).toBe(bereichId(1));
      expect(f.daten?.ausnahmen).toEqual([]);
    }
    expect(amPlatz(v)[0]).toMatchObject({
      platz_id: platzId('R-1.1'),
      daten: { punkt: 'pumpe', ok: true },
      aufgabe_schluessel: finde(faellig(t), 'kurzpruefung', 'R-1.1').schluessel,
      war_faellig_am: HEUTE,
    });
    for (const f of neue(v)) {
      expect(f['client_id']).toBe(f['id']);
      expect(Date.parse(String(f['gilt_ab']))).toBe(JETZT.getTime());
    }
  });

  it('VH-AK3 pruefVorgang mit { platzId|pumpe }: pumpe ok false, ausnahmen am Bereich [Code]; danach ist «Belüftung prüfen» an den Gefässen derselben Luftpumpe fällig (R10.5)', () => {
    // R-4.5 Konstantpegel an P3, mit R-3.1 und R-3.2 (Kratky belüftet)
    const t = regal();
    const pumpe = `${platzId('R-4.5')}|pumpe`;
    const v = schreibe(t, 'R-4.5', abw(pumpe), 'pumpe');
    expect(punktOk(v)).toEqual(['licht true', 'luefter true', 'pumpe false']);
    for (const f of amBereich(v)) {
      expect(f['bereich_id']).toBe(bereichId(4));
      expect(f.daten?.ausnahmen).toEqual(['R-4.5']);
    }
    expect(ordnen(v)).toEqual(
      ordnen(kurzpruefungVorgang(ebeneHaupt(t, 'R-4.5'), new Set([pumpe]), idGeber('bisher'), JETZT)),
    );
    expect(hat(faellig(t), 'belueftung_pruefen', 'R-4.5'), 'Vorbedingung').toBe(false);
    vorgangDazu(t, v);
    const danach = faellig(t, jetztAm(HEUTE, '09:05'));
    for (const code of ['R-4.5', 'R-3.1', 'R-3.2'])
      expect(hat(danach, 'belueftung_pruefen', code), code).toBe(true);
    expect(finde(danach, 'belueftung_pruefen', 'R-3.1').hinweis).toBe('mitmarkiert');
    expect(hat(danach, 'kurzpruefung', 'R-4.5')).toBe(false);
  });

  it('VH-AK3 pruefVorgang an der Kurzprüfung verwirft Schlüssel ausserhalb der Felder (platzId|wurzeln schreibt nichts)', () => {
    const t = regal();
    const fremd = schreibe(t, 'R-4.5', abw(`${platzId('R-4.5')}|wurzeln`), 'fremd');
    expect(ordnen(fremd)).toEqual(ordnen(schreibe(t, 'R-4.5', 'ok', 'ok')));
    expect(neue(fremd).some((f) => f.daten?.punkt === 'wurzeln')).toBe(false);
    expect(amBereich(fremd).every((f) => (f.daten?.ausnahmen ?? []).length === 0)).toBe(true);
    // Schlüssel eines anderen Orts oder einer anderen Ebene ebenso
    const anderer = schreibe(
      t,
      'R-1.1',
      abw(`${platzId('R-2.1')}|pumpe`, `${bereichId(2)}|licht`),
      'anderer',
    );
    expect(punktOk(anderer)).toEqual(['licht true', 'luefter true', 'pumpe true']);
  });

  it('VH-AK3 pruefVorgang mit fälliger Wurzelprüfung schreibt keine Zeile wurzeln', () => {
    const t = regal();
    expect(hat(faellig(t), 'wurzeln_pruefen', 'R-4.5'), 'Vorbedingung: Wurzeln 4.5 fällig').toBe(true);
    const v = schreibe(t, 'R-4.5', abw(`${bereichId(4)}|licht`), 'wurzeln');
    expect(neue(v).some((f) => f.daten?.punkt === 'wurzeln')).toBe(false);
    expect(punktOk(v)).toEqual(['licht false', 'luefter true', 'pumpe true']);
    vorgangDazu(t, v);
    const danach = faellig(t, jetztAm(HEUTE, '09:05'));
    expect(hat(danach, 'wurzeln_pruefen', 'R-4.5')).toBe(true);
    expect(hat(danach, 'kurzpruefung', 'R-4.5')).toBe(false);
  });

  it('VH-AK3 pruefTaste: leer «Alles ok», ein Feld «Licht melden», zwei Felder «2 melden»', () => {
    const f = felderVon(regal(), 'R-1.1');
    const [pumpe, licht, luefter] = f.map((x) => x.schluessel);
    expect(pruefTaste(f, new Set())).toBe('Alles ok');
    expect(pruefTaste(f, new Set([String(licht)]))).toBe('Licht melden');
    expect(pruefTaste(f, new Set([String(pumpe)]))).toBe('Pumpe melden');
    expect(pruefTaste(f, new Set([String(luefter)]))).toBe('Lüfter melden');
    expect(pruefTaste(f, new Set([String(licht), String(pumpe)]))).toBe('2 melden');
    expect(pruefTaste(f, new Set([String(licht), String(pumpe), String(luefter)]))).toBe('3 melden');
    // Kratky: das Wort des Felds
    const k = felderVon(regal(), 'R-3.1');
    expect(pruefTaste(k, new Set([String(k[0]?.schluessel)]))).toBe('Luftzone melden');
    const d = felderVon(direktsaat('2027-01-05'), 'R-3.3');
    expect(pruefTaste(d, new Set([String(d[0]?.schluessel)]))).toBe('Topfboden melden');
  });

  it('VH-AK3 aufgabenTasten: Kurzprüfung hat in Heute und im Gefäss keinen Link «Etwas stimmt nicht»; Heute: «Alles ok», «Öffnen»', () => {
    const kurz = finde(faellig(regal()), 'kurzpruefung', 'R-1.1');
    const heute = aufgabenTasten(kurz, 'heute', false);
    const gefaess = aufgabenTasten(kurz, 'gefaess', false);
    expect(heute.map((t) => t.text)).toEqual(['Alles ok', 'Öffnen']);
    expect(gefaess.map((t) => t.text)).toEqual(['Alles ok']);
    for (const t of [...heute, ...gefaess]) {
      expect(t.text).not.toBe('Etwas stimmt nicht');
      if (t.art === 'link') expect(t.ziel.name).not.toBe('kurzpruefung');
    }
    expect(heute[0]).toMatchObject({ art: 'schreiben', aktion: 'pruefung_ok', betont: true });
  });
});
