// Haupt- und Nebentasten der dichten Aufgabenzeile in Heute (Issue #334, Plan 334 Testliste und A7; UH-AK2; R5.1,
// R5.3). tastenTeilen() ist eine reine Funktion über der Ausgabe von aufgabenTasten(): keine Uhr nötig. Aufgaben von
// Hand (tests/unit/rundgang-fixture.ts) mit den Flags, die die Aufgaben-Rechnung setzt. Keine Personendaten.
//
// Vertrag (Plan 334, Betroffene Dateien und A7):
//   src/domain/aufgaben-tasten.ts
//     tastenTeilen(tasten: readonly AufgabenTaste[]): { haupt: AufgabenTaste | undefined; neben: AufgabenTaste[] }
//   haupt ist die erste Taste, die weder «Morgen» noch «Überspringen», «Pegel ok» oder «Öffnen» ist; fehlt sie, ist es
//   «Öffnen», sonst die erste. haupt kommt mit betont: true, neben behält die Reihenfolge mit betont: false.
//   aufgabenTasten() bleibt unverändert.
import { describe, expect, it } from 'vitest';
import { aufgabenTasten, tastenTeilen, type AufgabenTaste } from '../../src/domain/aufgaben-tasten.ts';
import { TYPEN } from '../../src/domain/aufgaben-aufschub.ts';
import type { Aufgabe, AufgabenTyp } from '../../src/domain/aufgaben.ts';
import { aufgabe as handAufgabe } from './rundgang-fixture.ts';

/** Nebentasten nach A7 */
const NEBEN = new Set(['Morgen', 'Überspringen', 'Pegel ok', 'Öffnen']);

const texte = (l: readonly (AufgabenTaste | undefined)[]) => l.map((t) => t?.text);

/** Aufgabe am Ort mit den gegebenen Flags */
function mit(
  typ: AufgabenTyp,
  code: string,
  flags: { morgen?: boolean; ueberspringen?: boolean; pegelOk?: boolean; erledigtKnopf?: boolean } = {},
): Aufgabe {
  const a = handAufgabe(typ, code);
  return {
    ...a,
    morgen: { erlaubt: flags.morgen ?? true, verschoben: 0 },
    ueberspringen: flags.ueberspringen ?? false,
    pegelOk: flags.pegelOk ?? false,
    erledigtKnopf: flags.erledigtKnopf ?? false,
  };
}

const schreibTaste = (
  aktion: 'morgen' | 'ueberspringen' | 'pegel_ok' | 'erledigt',
  text: string,
  betont: boolean,
): AufgabenTaste => ({ art: 'schreiben', aktion, text, betont });
const oeffnen = (betont: boolean): AufgabenTaste => ({
  art: 'link',
  ziel: { name: 'gefaess', code: 'R-2.1' },
  text: 'Öffnen',
  betont,
});

describe('UH-AK2 tastenTeilen()', () => {
  it('UH-AK2 tastenTeilen: Haupttaste ist die Aktion der Aufgabe, «Morgen», «Überspringen», «Pegel ok» und «Öffnen» stehen in neben in der Reihenfolge von aufgabenTasten()', () => {
    // Messen (Kratky belüftet): Messen, Morgen, Überspringen
    const messen = aufgabenTasten(mit('messen', 'R-3.1', { ueberspringen: true }), 'heute', false);
    expect(texte(messen)).toEqual(['Messen', 'Morgen', 'Überspringen']);
    const m = tastenTeilen(messen);
    expect(m.haupt?.text).toBe('Messen');
    expect(m.haupt?.art).toBe('link');
    expect(texte(m.neben)).toEqual(['Morgen', 'Überspringen']);

    // Messen und nachfüllen: Messen, Morgen, Pegel ok
    const nachfuellen = aufgabenTasten(mit('messen_nachfuellen', 'R-1.1', { pegelOk: true }), 'heute', false);
    expect(texte(nachfuellen)).toEqual(['Messen', 'Morgen', 'Pegel ok']);
    const n = tastenTeilen(nachfuellen);
    expect(n.haupt?.text).toBe('Messen');
    expect(texte(n.neben)).toEqual(['Morgen', 'Pegel ok']);

    // Würfel feucht: Erledigt, Morgen, Überspringen, Öffnen
    const wuerfel = aufgabenTasten(
      mit('wuerfel_feucht', 'R-A1', { erledigtKnopf: true, ueberspringen: true }),
      'heute',
      false,
    );
    expect(texte(wuerfel)).toEqual(['Erledigt', 'Morgen', 'Überspringen', 'Öffnen']);
    const w = tastenTeilen(wuerfel);
    expect(w.haupt).toMatchObject({ art: 'schreiben', aktion: 'erledigt', text: 'Erledigt' });
    expect(texte(w.neben)).toEqual(['Morgen', 'Überspringen', 'Öffnen']);

    // tabellengetrieben über alle Typen mit Ort, alle Flags gesetzt: haupt ist die erste Taste ausser den Nebentasten,
    // neben sind alle übrigen in der Reihenfolge von aufgabenTasten()
    let geprueft = 0;
    for (const typ of TYPEN) {
      if (typ === 'kalibrieren' || typ === 'ph_kontrolle' || typ.startsWith('strom_')) continue;
      const code =
        typ.includes('keimung') || typ === 'deckel_oeffnen' || typ === 'wuerfel_feucht' ? 'R-A1' : 'R-2.1';
      const tasten = aufgabenTasten(
        mit(typ as AufgabenTyp, code, { ueberspringen: true, pegelOk: true }),
        'heute',
        false,
      );
      if (tasten.length === 0) continue;
      const erwartetHaupt =
        tasten.find((t) => !NEBEN.has(t.text)) ?? tasten.find((t) => t.text === 'Öffnen') ?? tasten[0];
      const { haupt, neben } = tastenTeilen(tasten);
      expect(haupt?.text, `${typ}: Haupttaste`).toBe(erwartetHaupt?.text);
      expect(texte(neben), `${typ}: Nebentasten in der Reihenfolge`).toEqual(
        texte(tasten.filter((t) => t !== erwartetHaupt)),
      );
      // keine Taste geht verloren, keine kommt dazu
      expect(neben.length + 1, typ).toBe(tasten.length);
      geprueft += 1;
    }
    expect(geprueft, 'Typen geprüft').toBeGreaterThan(8);
  });

  it('UH-AK2 tastenTeilen: Kurzprüfung hat «Alles ok» als Haupttaste und «Etwas stimmt nicht» in neben; Wurzeln «Wurzeln ok» und «Auffällig» ebenso', () => {
    const kurz = tastenTeilen(aufgabenTasten(mit('kurzpruefung', 'R-1.1'), 'heute', false));
    expect(kurz.haupt).toMatchObject({ art: 'schreiben', aktion: 'pruefung_ok', text: 'Alles ok' });
    expect(kurz.neben[0]).toMatchObject({
      art: 'link',
      text: 'Etwas stimmt nicht',
      ziel: { name: 'kurzpruefung', code: 'R-1.1' },
    });
    expect(texte(kurz.neben)).toContain('Öffnen');
    expect(texte(kurz.neben)).not.toContain('Alles ok');

    const wurzeln = tastenTeilen(
      aufgabenTasten(mit('wurzeln_pruefen', 'R-1.1', { ueberspringen: true }), 'heute', false),
    );
    expect(wurzeln.haupt).toMatchObject({ art: 'schreiben', aktion: 'pruefung_ok', text: 'Wurzeln ok' });
    expect(wurzeln.neben[0]).toMatchObject({
      art: 'schreiben',
      aktion: 'pruefung_auffaellig',
      text: 'Auffällig',
    });
    expect(texte(wurzeln.neben)).toEqual(['Auffällig', 'Morgen', 'Überspringen', 'Öffnen']);
  });

  it('UH-AK2 tastenTeilen: ohne eigene Aktion (Ziel Maske Gefäss) wird «Öffnen» Haupttaste, «Morgen» bleibt in neben', () => {
    // so liefert aufgabenTasten() eine Zeile ohne eigene Taste: «Morgen» zuerst (betont), «Öffnen» am Ende
    const ohneAktion = [schreibTaste('morgen', 'Morgen', true), oeffnen(false)];
    const t = tastenTeilen(ohneAktion);
    expect(t.haupt).toMatchObject({ art: 'link', text: 'Öffnen', ziel: { name: 'gefaess', code: 'R-2.1' } });
    expect(texte(t.neben)).toEqual(['Morgen']);

    // mit «Überspringen» und «Pegel ok» ebenso
    const mehr = [
      schreibTaste('morgen', 'Morgen', true),
      schreibTaste('ueberspringen', 'Überspringen', false),
      schreibTaste('pegel_ok', 'Pegel ok', false),
      oeffnen(false),
    ];
    const u = tastenTeilen(mehr);
    expect(u.haupt?.text).toBe('Öffnen');
    expect(texte(u.neben)).toEqual(['Morgen', 'Überspringen', 'Pegel ok']);

    // weder Aktion noch «Öffnen»: die erste Taste
    const nurNeben = [
      schreibTaste('morgen', 'Morgen', true),
      schreibTaste('ueberspringen', 'Überspringen', false),
    ];
    const v = tastenTeilen(nurNeben);
    expect(v.haupt?.text).toBe('Morgen');
    expect(texte(v.neben)).toEqual(['Überspringen']);
  });

  it('UH-AK2 tastenTeilen: nur haupt ist betont, alle in neben sind nachrangig; leere Liste ergibt haupt undefined', () => {
    const faelle: AufgabenTaste[][] = [
      aufgabenTasten(
        mit('wuerfel_feucht', 'R-A1', { erledigtKnopf: true, ueberspringen: true }),
        'heute',
        false,
      ),
      aufgabenTasten(mit('kurzpruefung', 'R-1.1'), 'heute', false),
      aufgabenTasten(mit('messen_nachfuellen', 'R-1.1', { pegelOk: true }), 'heute', false),
      [schreibTaste('morgen', 'Morgen', true), oeffnen(false)],
      [schreibTaste('morgen', 'Morgen', true)],
    ];
    for (const tasten of faelle) {
      const { haupt, neben } = tastenTeilen(tasten);
      const name = texte(tasten).join(', ');
      expect(haupt?.betont, `${name}: haupt betont`).toBe(true);
      expect(
        neben.every((t) => !t.betont),
        `${name}: neben nachrangig`,
      ).toBe(true);
    }
    const leer = tastenTeilen([]);
    expect(leer.haupt).toBeUndefined();
    expect(leer.neben).toEqual([]);
  });

  it('UH-AK2 tastenTeilen ändert aufgabenTasten() nicht', () => {
    const aufgaben = [
      mit('wuerfel_feucht', 'R-A1', { erledigtKnopf: true, ueberspringen: true }),
      mit('kurzpruefung', 'R-1.1'),
      mit('messen_nachfuellen', 'R-1.1', { pegelOk: true }),
      mit('loesung_wechseln', 'R-2.1'),
    ];
    for (const a of aufgaben) {
      for (const wo of ['heute', 'gefaess'] as const) {
        const vorher = aufgabenTasten(a, wo, false);
        const kopie = structuredClone(vorher);
        tastenTeilen(vorher);
        // die Eingabe bleibt, wie sie war (keine Mutation)
        expect(vorher, `${a.typ} ${wo}: Eingabe unverändert`).toEqual(kopie);
        // aufgabenTasten() liefert danach dasselbe wie vorher
        expect(aufgabenTasten(a, wo, false), `${a.typ} ${wo}: gleiche Ausgabe`).toEqual(kopie);
      }
    }
    // auch wenn die Haupttaste nicht die erste ist, bleibt betont der Eingabe unverändert
    const ohneAktion = [schreibTaste('morgen', 'Morgen', true), oeffnen(false)];
    tastenTeilen(ohneAktion);
    expect(ohneAktion.map((t) => t.betont)).toEqual([true, false]);
    // Maske Gefäss: erste Taste betont, nie «Öffnen» (unverändert, UX3-AK4)
    const gefaess = aufgabenTasten(mit('wuerfel_feucht', 'R-A1', { erledigtKnopf: true }), 'gefaess', false);
    expect(texte(gefaess)).not.toContain('Öffnen');
    expect(gefaess[0]?.betont).toBe(true);
  });
});
