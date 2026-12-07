// Liste «Saatgut» und Sortenansicht (Issue #353, Plan 353 Testliste Unit; SV-AK3, SV-AK8; Entscheid 0045): reine
// Funktionen aus src/domain/sorten/ansicht.ts gegen die Fixture tests/fixtures/saatgut-ansicht.ts. Keine Personendaten.
import { describe, expect, it } from 'vitest';
import {
  herkunftJePhase,
  keimwerte,
  phasentabelle,
  quellenliste,
  steckbrief,
  zusatzzeile,
} from '../../src/domain/sorten/ansicht.ts';
import { ansichtTeile, QUELLE, SORTE } from '../fixtures/saatgut-ansicht.ts';

const basis = { aufgebraucht: false, vollstaendig: true, ohneFoto: false };

describe('SV-AK3 Zusatzzeile der Liste', () => {
  it('SV-AK3 vorrätig, vollständig, mit Foto: «<Keimart> · keimt in a–b Tagen»', () => {
    expect(zusatzzeile({ ...basis, keimart: 'licht', keimdauer: { min: 5, typ: 8, max: 14 } })).toEqual({
      art: 'wissen',
      text: 'Lichtkeimer · keimt in 5–14 Tagen',
    });
    expect(zusatzzeile({ ...basis, keimart: 'dunkel', keimdauer: { min: 7, max: 7 } })).toEqual({
      art: 'wissen',
      text: 'Dunkelkeimer · keimt in 7 Tagen',
    });
  });

  it('SV-AK3 aus dem Bündel: Lollo Rossa «Lichtkeimer · keimt in 2–7 Tagen»', () => {
    const k = keimwerte(ansichtTeile(), SORTE.lollo);
    expect(k).toEqual({
      keimart: 'licht',
      keimdauer: { min: 2, typ: 4, max: 7 },
      keimtemp: { min: 15, typ: 18, max: 20 },
    });
    expect(zusatzzeile({ ...basis, ...k })).toEqual({
      art: 'wissen',
      text: 'Lichtkeimer · keimt in 2–7 Tagen',
    });
  });

  it('SV-AK3 fehlt ein Teil, entfällt er', () => {
    expect(zusatzzeile({ ...basis, keimart: 'indifferent', keimdauer: {} })).toEqual({
      art: 'wissen',
      text: 'Keimart beliebig',
    });
    expect(zusatzzeile({ ...basis, keimdauer: { typ: 1 } })).toEqual({
      art: 'wissen',
      text: 'keimt in 1 Tag',
    });
  });

  it('SV-AK3 fehlen Keimart und Keimdauer, steht «vollständig»', () => {
    expect(zusatzzeile({ ...basis })).toEqual({ art: 'wissen', text: 'vollständig' });
    expect(zusatzzeile({ ...basis, keimdauer: {} })).toEqual({ art: 'wissen', text: 'vollständig' });
  });

  it('SV-AK3 Abweichung als Wort: «Recherche offen», «ohne Foto», auch zusammen, ohne Keimwerte', () => {
    const keim = { keimart: 'licht', keimdauer: { min: 5, max: 14 } };
    expect(zusatzzeile({ ...basis, ...keim, vollstaendig: false })).toEqual({
      art: 'status',
      woerter: ['Recherche offen'],
    });
    expect(zusatzzeile({ ...basis, ...keim, ohneFoto: true })).toEqual({
      art: 'status',
      woerter: ['ohne Foto'],
    });
    expect(zusatzzeile({ ...basis, ...keim, vollstaendig: false, ohneFoto: true })).toEqual({
      art: 'status',
      woerter: ['Recherche offen', 'ohne Foto'],
    });
  });

  it('SV-AK3 aufgebrauchte Sorte nur «aufgebraucht»', () => {
    expect(
      zusatzzeile({
        aufgebraucht: true,
        vollstaendig: false,
        ohneFoto: true,
        keimart: 'licht',
        keimdauer: { min: 2 },
      }),
    ).toEqual({ art: 'status', woerter: ['aufgebraucht'] });
  });
});

describe('SV-AK8 Quellenliste', () => {
  const liste = quellenliste(ansichtTeile(), SORTE.lollo);

  it('SV-AK8 jede Quelle einmal, beste Klasse zuerst (A, B1, B2, C), bei Gleichstand nach Titel', () => {
    expect(liste.map((q) => [q.klasse, q.quelleId])).toEqual([
      ['A', QUELLE.studieAnzucht],
      ['A', QUELLE.studieWachstum],
      ['B1', QUELLE.bbch],
      ['B1', QUELLE.fachstelle],
      ['B2', QUELLE.hersteller],
      // «Salat «Lollo Rossa» …» steht in de-CH vor «Salat im Hydro-Turm …»
      ['C', QUELLE.tuete],
      ['C', QUELLE.praxis],
    ]);
    expect(new Set(liste.map((q) => q.quelleId)).size).toBe(liste.length);
    // die Zahl im Titel «Quellen · 7» ist die Länge der Liste
    expect(liste).toHaveLength(7);
  });

  it('SV-AK8 Verwendung je Grösse und Phase', () => {
    const verwendung = Object.fromEntries(liste.map((q) => [q.quelleId, q.verwendung]));
    expect(verwendung).toEqual({
      [QUELLE.studieAnzucht]: 'Klasse A · Dauer Anzucht',
      [QUELLE.studieWachstum]: 'Klasse A · Dauer Wachstum',
      [QUELLE.bbch]: 'Klasse B1 · BBCH aller Phasen, Wechsel K → A',
      [QUELLE.fachstelle]: 'Klasse B1 · pH und EC Wachstum',
      [QUELLE.hersteller]: 'Klasse B2 · Keimtemperatur',
      [QUELLE.praxis]: 'Klasse C · Dauer Keimung, pH Anzucht, Wechsel A → W',
      [QUELLE.tuete]: 'Klasse C · Tüte · Keimart',
    });
  });

  it('SV-AK8 Titel und Link aus quelle; Werte ohne Quelle erscheinen nicht', () => {
    expect(liste[0]).toMatchObject({
      titel: 'Anzucht von Blattsalat unter LED: Nährstoffmenge und Lichtspektrum',
      link: `https://example.org/${QUELLE.studieAnzucht}`,
    });
    // EC der Anzucht kommt aus der Kulturgruppe ohne Quelle
    expect(liste.some((q) => q.verwendung.includes('EC Anzucht'))).toBe(false);
  });

  it('SV-AK8 eine Quelle, die das Bündel nicht kennt, und Sorten ohne Quellen ergeben keinen Eintrag', () => {
    const t = ansichtTeile();
    t['quelle'] = (t['quelle'] ?? []).filter((q) => q['quelle_id'] !== QUELLE.tuete);
    const ohne = quellenliste(t, SORTE.lollo);
    expect(ohne).toHaveLength(6);
    expect(ohne.some((q) => q.quelleId === QUELLE.tuete)).toBe(false);
    expect(quellenliste(ansichtTeile(), SORTE.cayenne)).toEqual([]);
  });

  it('SV-AK8 die beste Klasse einer Quelle zählt, auch wenn sie Werte tieferer Klasse belegt', () => {
    const t = ansichtTeile();
    t['v_sollwert'] = (t['v_sollwert'] ?? []).map((s) =>
      s['sorte_id'] === SORTE.lollo && s['phase'] === 'anzucht' && s['groesse'] === 'ph'
        ? { ...s, quelle_id: QUELLE.studieWachstum }
        : s,
    );
    const q = quellenliste(t, SORTE.lollo).find((e) => e.quelleId === QUELLE.studieWachstum);
    expect(q).toMatchObject({ klasse: 'A', verwendung: 'Klasse A · Dauer Wachstum, pH Anzucht' });
  });
});

describe('SV-AK6 Phasentabelle und Steckbrief (Domäne)', () => {
  const tabelle = phasentabelle(ansichtTeile(), SORTE.lollo);

  it('SV-AK6 je anwendbarer Phase eine Zeile mit Dauer, pH, EC, Klasse und BBCH', () => {
    expect(tabelle.zeilen.map((z) => [z.buchstabe, z.name, z.bbch])).toEqual([
      ['K', 'Keimung', '0–9'],
      ['A', 'Anzucht', '10–12'],
      ['W', 'Wachstum', '13–49'],
    ]);
    expect(tabelle.zeilen[2]).toMatchObject({
      dauer: { art: 'wert', wert: '18–50', klasse: 'A', pruefauftrag: false },
      ph: { art: 'wert', wert: '5.5–6', klasse: 'B1', pruefauftrag: false },
      ec: { art: 'wert', wert: '1–1.6', klasse: 'B1', pruefauftrag: false },
      anteil: 30,
    });
  });

  it('SV-AK6 pH und EC entfallen in der Keimung; ein Wert aus der Kulturgruppe ist ein Prüfauftrag', () => {
    expect(tabelle.zeilen[0]).toMatchObject({
      ph: { art: 'entfaellt', pruefauftrag: false },
      ec: { art: 'entfaellt', pruefauftrag: false },
    });
    expect(tabelle.zeilen[1]?.ec).toEqual({ art: 'wert', wert: '0.4–0.8', klasse: 'D', pruefauftrag: true });
  });

  it('SV-AK6 ein fehlender Pflichtwert (R1.4) steht als «fehlt» mit Prüfauftrag', () => {
    const t = ansichtTeile();
    t['v_sollwert'] = (t['v_sollwert'] ?? []).filter(
      (s) => !(s['sorte_id'] === SORTE.lollo && s['phase'] === 'wachstum' && s['groesse'] === 'ph'),
    );
    expect(phasentabelle(t, SORTE.lollo).zeilen[2]?.ph).toEqual({ art: 'fehlt', pruefauftrag: true });
  });

  it('SV-AK6 Wechselmerkmale zur nächsten Phase mit Kürzel; die letzte Phase hat keines', () => {
    expect(tabelle.wechsel).toEqual([
      { kuerzel: 'K → A', text: 'Sind die Keimblätter vollständig entfaltet?' },
      {
        kuerzel: 'A → W',
        text: 'Hat der Sämling 3 bis 5 echte Blätter und sind Wurzeln unten am Würfel sichtbar?',
      },
    ]);
  });

  it('SV-AK6 Sorte ohne anwendbare Phase: leere Tabelle', () => {
    expect(phasentabelle(ansichtTeile(), SORTE.cayenne)).toEqual({ zeilen: [], wechsel: [] });
  });

  it('SV-AK5 Steckbrief: Keimart mit Erklärung, Keimtemperatur, Keimdauer, Saatmenge je Schwamm', () => {
    expect(steckbrief(ansichtTeile(), SORTE.lollo, [{ samen: 1 }, { samen: 3 }, { samen: 3 }])).toEqual([
      { id: 'keimart', begriff: 'Keimart', wert: 'Lichtkeimer', erklaerung: 'braucht Licht', offen: false },
      { id: 'keimtemp', begriff: 'Keimtemperatur', wert: '15–20', einheit: '°C', offen: false },
      { id: 'keimdauer', begriff: 'Keimt in', wert: '2–7', einheit: 'Tagen', offen: false },
      {
        id: 'saatmenge',
        begriff: 'Saatmenge',
        wert: '1–3',
        einheit: 'Samen',
        erklaerung: 'je Schwamm',
        offen: false,
      },
    ]);
  });

  it('SV-AK5 Steckbrief ohne Werte: «offen»', () => {
    const t = ansichtTeile();
    t['v_sollwert'] = [];
    expect(steckbrief(t, SORTE.lollo, []).map((k) => [k.wert, k.offen])).toEqual([
      ['offen', true],
      ['offen', true],
      ['offen', true],
      ['offen', true],
    ]);
  });
});

describe('SV-AK7 Herkunft je Phase (Domäne)', () => {
  it('SV-AK7 Werte derselben Quelle stehen in einem Eintrag, mit Klasse, Ebene und Verlässlichkeit', () => {
    const wachstum = herkunftJePhase(ansichtTeile(), SORTE.lollo, 'wachstum');
    expect(wachstum).toEqual([
      {
        werte: ['Dauer 18–50 Tage'],
        klasse: 'A',
        zeile: 'Klasse A · Studie · Wert der Art · belegt',
        verlaesslichkeit: 'belegt',
        quelle: {
          titel: 'Wachstum von sechs Salattypen im Schwimmsystem: eine Vergleichsstudie',
          link: `https://example.org/${QUELLE.studieWachstum}`,
        },
      },
      {
        werte: ['pH 5.5–6', 'EC 1–1.6 mS/cm'],
        klasse: 'B1',
        zeile: 'Klasse B1 · Fachstelle · Wert der Art · belegt',
        verlaesslichkeit: 'belegt',
        quelle: {
          titel: 'Leitfähigkeit und pH in der Hydrokultur, Merkblatt einer Beratungsstelle',
          link: `https://example.org/${QUELLE.fachstelle}`,
        },
      },
      {
        werte: ['BBCH 13–49'],
        klasse: 'B1',
        zeile: 'Klasse B1 · Fachstelle · Wert der Art · belegt',
        verlaesslichkeit: 'belegt',
        quelle: {
          titel: 'Entwicklungsstadien mono- und dikotyler Pflanzen. BBCH-Monografie',
          link: `https://example.org/${QUELLE.bbch}`,
        },
      },
    ]);
  });

  it('SV-AK7 Prüfauftrag ohne Quelle und Wert der Tüte', () => {
    const anzucht = herkunftJePhase(ansichtTeile(), SORTE.lollo, 'anzucht');
    expect(anzucht.find((e) => e.werte.includes('EC 0.4–0.8 mS/cm'))).toEqual({
      werte: ['EC 0.4–0.8 mS/cm'],
      klasse: 'D',
      zeile: 'Klasse D · nicht belegt · Wert der Kulturgruppe · Prüfauftrag',
      verlaesslichkeit: 'Prüfauftrag',
    });
    const keimung = herkunftJePhase(ansichtTeile(), SORTE.lollo, 'keimung');
    expect(keimung.find((e) => e.werte.includes('Keimart Lichtkeimer'))).toMatchObject({
      zeile: 'Klasse C · Tüte · Wert der Sorte · belegt',
    });
  });
});
