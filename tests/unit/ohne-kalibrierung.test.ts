// Messgerät ohne Kalibrierung in der App (Plan 376 Testliste, Entscheid 0053; R4.6, R5.1, R5.2, R5.5, UC0, 8.1 Regel 2).
// Injizierte Uhr (Di 12.1.2027 09:00 Zürich bzw. Stichtag der Push-Fixture 20.1.2027), Zeitzone Europe/Zurich.
// Fixtures tests/unit/aufgaben-fixture.ts, tests/unit/push-fixture.ts, tests/fixtures/ansatz.ts und
// tests/fixtures/wechselblock.ts; keine Personendaten.
//
// Vertrag nach Plan 376 und Ergänzung des Leads vom 31.12.2026:
// - faelligeAufgaben()/alleAufgaben() kennen die Typen «kalibrieren» und «ph_kontrolle» nicht mehr, auch nicht mit
//   Kalibrierung, Geräte-Ereignis oder pH-Kontrolle in den Teilen.
// - zeilenAus({ rechnung, ersterAnsatz, volumen, phZiel, restdosis?, gerechnetFuer? }) ohne jetzt und Zeitzone liefert
//   die Zeilen ab 1 («Alte Lösung absaugen»); ENTFALLENE_ZEILEN enthält 0. Ein alter lokaler Stand mit Zeile 0 läuft
//   über defsUebernehmen(), aktiveZeileAnzeige(), ohneEntfallene() und buendelZeile() bei Zeile 1 weiter; ein
//   nicht begonnenes Aufgaben-Glied im Wechselblock steht auf Zeile 1 «absaugen».
// - einrichtungsStand(): acht Punkte; Punkt 2 «Einweichen» erledigt mit einer echten Messung oder dem gemessenen
//   Wasserwert (Plan 376 A5), ohne Timer.
// - routeAusHash('#/kalibrieren…') ergibt Heute, weiterleitung() ersetzt die alte Adresse durch #/heute (A9).
//
// Hinweis zum Aufbau: Die Tests rufen zeilenAus() mit der neuen Eingabe auf. Damit der Aufruf auch gegen die alte
// Fassung ohne Laufzeitfehler bleibt, trägt die Eingabe zusätzlich ein (danach unbeachtetes) Feld kalibrierung; so
// scheitern die Tests vor dem Umbau am Ergebnis (Zeile 0 vorhanden), nicht an einer Ausnahme.
import { describe, expect, it } from 'vitest';
import { buendelZeile, gliedAusStand, wechselblock } from '../../src/domain/abhakliste/block.ts';
import {
  abhaken,
  aktiveZeile,
  aktiveZeileAnzeige,
  defsUebernehmen,
  ohneEntfallene,
  standNeu,
  type AblaufStand,
} from '../../src/domain/abhakliste/stand.ts';
import { kopfVorgang, type KopfAngaben } from '../../src/domain/abhakliste/vorgaenge.ts';
import { ENTFALLENE_ZEILEN, zeilenAus, type ZeileDef } from '../../src/domain/abhakliste/zeilen.ts';
import {
  alleAufgaben,
  einstellungenAus,
  faelligeAufgaben,
  nurEcht,
  type Aufgabe,
} from '../../src/domain/aufgaben.ts';
import { verteilteAufgaben } from '../../src/domain/aufgaben-verteilung.ts';
import type { Schritt } from '../../src/domain/datenpfad/erfassung.ts';
import { einrichtungsStand, EINWEICHEN_MS } from '../../src/domain/einrichtung/checkliste.ts';
import { sammelInhalt, tageslisteZeilen } from '../../src/domain/push/inhalt.ts';
import { neuansatz, type NeuansatzErgebnis } from '../../src/domain/rechner.ts';
import { kalendertag } from '../../src/domain/zeit.ts';
import { routeAusHash, weiterleitung } from '../../src/ui/router.ts';
import { ansatzTeile, laufenderWechsel, um } from '../fixtures/ansatz.ts';
import { platzId as regalPlatz } from '../fixtures/regal.ts';
import { aufgabe as ansatzAufgabe, wechselblockTeile } from '../fixtures/wechselblock.ts';
import {
  JETZT,
  ZONE,
  fertig,
  gefaessDazu,
  geraetEreignisDazu,
  jetztAm,
  kalibrierungDazu,
  leer,
  messungDazu,
  phKontrolleDazu,
  ansatzDazu,
  zh,
  type Teile,
} from './aufgaben-fixture.ts';
import { MESSGERAET_ID, STICHTAG, teileFuer } from './push-fixture.ts';

const GERAETE_TYPEN = ['kalibrieren', 'ph_kontrolle'];
const typen = (l: readonly Aufgabe[]) => l.map((a) => a.typ as string);
const faellig = (t: Teile, jetzt = JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, ZONE);
const alle = (t: Teile, jetzt = JETZT) => alleAufgaben(t, einstellungenAus(t), jetzt, ZONE);

function ohneGeraeteAufgaben(l: readonly Aufgabe[]): void {
  for (const typ of GERAETE_TYPEN) expect(typen(l)).not.toContain(typ);
  expect(l.filter((a) => a.bezugArt === 'messgeraet')).toEqual([]);
  expect(l.map((a) => a.titel).join('\n')).not.toMatch(/kalibr|pH-Kontrolle/i);
}

// --- OK-AK1 Aufgaben (R5.2) ---

describe('OK-AK1 keine Geräteaufgaben (R5.2, Entscheid 0053)', () => {
  it('OK-AK1 Messgerät ohne Kalibrierung: weder kalibrieren noch ph_kontrolle', () => {
    const t = leer();
    gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc', luftpumpe: 'P1' });
    ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-02') });
    messungDazu(t, 'R-1.1', { gilt: zh('2027-01-08') });
    fertig(t);
    const l = faellig(t);
    // die übrigen Aufgaben bleiben (Messen und nachfüllen am Gefäss), nur die Geräteaufgaben fehlen
    expect(typen(l)).toContain('messen_nachfuellen');
    ohneGeraeteAufgaben(l);
    ohneGeraeteAufgaben(alle(t));
  });

  it('OK-AK1 Kalibrierung vor 40 Tagen und echte pH-Kontrolle vor 8 Tagen: weder kalibrieren noch ph_kontrolle', () => {
    const t = leer();
    gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc', luftpumpe: 'P1' });
    ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-02') });
    messungDazu(t, 'R-1.1', { gilt: zh('2027-01-08') });
    kalibrierungDazu(t, zh('2026-12-03'));
    phKontrolleDazu(t, zh('2027-01-04'));
    // «Sonde gereinigt» machte die Kalibrierung früher sofort fällig; auch das wirkt nicht mehr
    geraetEreignisDazu(t, 'sonde_gereinigt', zh('2027-01-10', '18:00'));
    t['einstellung'] = [{ id: 'e', vorlauf_n: 2, feste_kalibriertermine: ['2027-01-12'], zeitzone: ZONE }];
    fertig(t);
    const l = faellig(t);
    expect(typen(l)).toContain('messen_nachfuellen');
    ohneGeraeteAufgaben(l);
    ohneGeraeteAufgaben(alle(t));
    // auch an späteren Tagen (TZ: Kalendertag Zürich) entsteht keine Geräteaufgabe
    ohneGeraeteAufgaben(faellig(t, jetztAm('2027-02-01', '00:30')));
    ohneGeraeteAufgaben(faellig(t, jetztAm('2027-01-12', '23:59')));
  });
});

// --- OK-AK2 Sammel-Push (R5.1, R5.5) ---

/** Teile der Push-Fixture mit Kalibrierung 40 Tage vor dem Stichtag 20.1.2027 und echter pH-Kontrolle vor 8 Tagen */
function pushTeile(orte: Parameters<typeof teileFuer>[0]['orte']) {
  const t = teileFuer({ echtKalibriert: '2026-12-11T10:00:00.000Z', orte });
  (t['messung'] as unknown[]).push({
    id: '00000000-0000-4000-8000-0000000e9001',
    platz_id: null,
    messgeraet_id: MESSGERAET_ID,
    messart: 'ph_kontrolle',
    ph: 7.0,
    datenart: 'echt',
    gilt_ab: '2027-01-12T08:00:00.000Z',
    storniert_am: null,
  });
  return t;
}

const pushListe = (t: Record<string, unknown[]>) =>
  nurEcht(verteilteAufgaben(t, einstellungenAus(t), STICHTAG, ZONE));

describe('OK-AK2 Push ohne Geräteaufgaben (R5.1, R5.5)', () => {
  it('OK-AK2 Sammel-Push mit Messgerät und Kalibrierung vor 40 Tagen nennt weder Kalibrieren noch pH-Kontrolle', () => {
    const t = pushTeile([
      { anlage: 'R', kennung: '2.3', letzteMessung: '2027-01-17T08:00:00.000Z' },
      { anlage: 'R', kennung: '4.1', letzteMessung: '2027-01-19T08:00:00.000Z' },
    ]);
    const liste = pushListe(t);
    ohneGeraeteAufgaben(liste);
    // Messen und nachfüllen in R-2.3 bleibt fällig, die Push hat Inhalt
    expect(liste.some((a) => a.typ === 'messen_nachfuellen' && a.ort?.code === 'R-2.3')).toBe(true);
    const inhalt = sammelInhalt(liste);
    expect(inhalt.anzahl).toBe(liste.length);
    expect(`${inhalt.titel}\n${inhalt.text}`).not.toMatch(/kalibr|pH-Kontrolle|Messgerät/i);
    // die Tagesliste für die Termintreue enthält die Typen auch nicht
    for (const typ of GERAETE_TYPEN)
      expect(tageslisteZeilen(liste, '2027-01-20').map((z) => z.typ as string)).not.toContain(typ);
  });

  it('OK-AK2 nur Messgerät, sonst nichts fällig: anzahl 0 und «nichts fällig»', () => {
    const t = pushTeile([{ anlage: 'R', kennung: 'W', messstelle: true }]);
    const liste = pushListe(t);
    expect(liste).toEqual([]);
    const inhalt = sammelInhalt(liste);
    expect(inhalt.anzahl).toBe(0);
    expect(inhalt.titel).toBe('Hydrovisor heute: nichts fällig');
    // auch ohne jede Kalibrierung (früher «Erstkalibrierung») bleibt die Liste leer
    expect(pushListe(teileFuer({ echtKalibriert: null, orte: [] }))).toEqual([]);
  });
});

// --- OK-AK3 Router (Ergänzung zur E2E) ---

describe('OK-AK3 alte Adresse #/kalibrieren', () => {
  it('OK-AK3 routeAusHash und weiterleitung: #/kalibrieren mit und ohne datenart führt nach Heute', () => {
    for (const hash of ['#/kalibrieren', '#/kalibrieren?datenart=demo', '#/kalibrieren?datenart=test']) {
      expect(routeAusHash(hash), hash).toEqual({ name: 'heute' });
      expect(weiterleitung(hash), hash).toBe('#/heute');
    }
    // die übrigen Weiterleitungen bleiben
    expect(weiterleitung('#/sorten')).toBe('#/saatgut');
    expect(weiterleitung('#/heute')).toBeUndefined();
  });
});

// --- OK-AK5 Lösungswechsel ohne Zeile 0 (R4.6, 8.1 Regel 2) ---

// 12.1.2027 18:30 Zürich
const T0 = new Date('2027-01-12T17:30:00.000Z');
const PLATZ = '2b000000-0000-4000-8000-000000000005';
const ANSATZ = '29000000-0000-4000-8000-000000000001';
const min = (n: number) => new Date(T0.getTime() + n * 60_000);

function rechnung(): NeuansatzErgebnis {
  const r = neuansatz({
    volumen: 900,
    stadium: 'wachstum',
    zielbereich: { min: 100, max: 140 },
    ecWasser: 50,
    k: { grow: 300, micro_hard_water: 300, bloom: 300 },
    teilDosis: 100,
    istStation: false,
    ueberHerstellerdosisBestaetigt: false,
  });
  if (r.art !== 'ergebnis') throw new Error('Rechnung erwartet');
  return r;
}

/** neue Eingabe von zeilenAus(); kalibrierung nur für die alte Fassung (siehe Kopf), danach unbeachtet */
function neueDefs(): ZeileDef[] {
  const eingabe = {
    rechnung: rechnung(),
    ersterAnsatz: false,
    volumen: 900,
    phZiel: 625,
    kalibrierung: { art: 'erstkalibrierung' },
    festeTermine: [],
  };
  return zeilenAus(eingabe);
}

/** Definition einer älteren App-Fassung: Zeile 0 «Kalibrierung prüfen» vor den heutigen Zeilen */
function alteDefs(): ZeileDef[] {
  const null0: ZeileDef = {
    nr: 0,
    schritt: 'kalibrierung_pruefen',
    titel: 'Kalibrierung gültig bis 31.01.',
    aufzuege: 1,
  };
  return [null0, ...neueDefs().filter((d) => d.nr !== 0)];
}

/** lokaler Stand einer älteren Fassung (IndexedDB), angelegt um `jetzt` */
const alterStand = (jetzt = T0): AblaufStand =>
  standNeu({ platzId: PLATZ, code: 'R-2.3', ansatzId: ANSATZ, defs: alteDefs() }, jetzt);

const nummern = (s: AblaufStand) => s.zeilen.map((z) => z.nr);

const KOPF: KopfAngaben = {
  volumen: 900,
  pflanzungIds: ['33000000-0000-4000-8000-000000000001'],
  schnappschuss: { betriebsart: 'dwc' },
  ecWasser: 50,
  rechnung: rechnung(),
  messgeraetId: '23000000-0000-4000-8000-000000000001',
};

function zaehler(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `4b000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  };
}

const schrittNr = (v: readonly Schritt[]) =>
  v
    .filter((s) => s.art === 'neu' && s.tabelle === 'ansatz_schritt')
    .map((s) => (s as Extract<Schritt, { art: 'neu' }>).felder['nr']);

describe('OK-AK5 Lösungswechsel beginnt mit Zeile 1 (R4.6)', () => {
  it('OK-AK5 zeilenAus liefert keine Zeile 0, die Liste beginnt mit «Alte Lösung absaugen»', () => {
    const d = neueDefs();
    expect(d.map((x) => x.nr)).not.toContain(0);
    expect(d.some((x) => x.schritt === 'kalibrierung_pruefen')).toBe(false);
    expect(d[0]).toMatchObject({ nr: 1, schritt: 'absaugen', titel: 'Alte Lösung absaugen' });
    // seit Entscheid 0064 (Plan 410) auch ohne 10, 11, 13 und 16
    expect(d.map((x) => x.nr)).toEqual([1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
    expect(JSON.stringify(d)).not.toMatch(/kalibr/i);
    expect(ENTFALLENE_ZEILEN).toContain(0);
    // ein neuer Stand steht sofort auf Zeile 1
    const s = standNeu({ platzId: PLATZ, code: 'R-2.3', ansatzId: ANSATZ, defs: d }, T0);
    expect(aktiveZeile(s)).toBe(1);
  });

  it('OK-AK5 lokaler Stand mit erledigter Zeile 0 läuft bei Zeile 1 weiter', () => {
    const alt = abhaken(alterStand(), 0, min(1));
    expect(alt.zeilen.find((z) => z.nr === 0)?.erledigtAm).toBeDefined();
    const s = defsUebernehmen(alt, neueDefs());
    expect(nummern(s)).not.toContain(0);
    expect(aktiveZeile(s)).toBe(1);
    expect(aktiveZeileAnzeige(alt)).toBe(1);
    const weiter = abhaken(s, 1, min(2));
    expect(weiter.zeilen.find((z) => z.nr === 1)?.erledigtAm).toBe(min(2).toISOString());
    expect(weiter.begonnenAm).toBe(min(2).toISOString());
    expect(aktiveZeile(weiter)).toBe(2);
  });

  it('OK-AK5 lokaler Stand mit offener Zeile 0 steht auf Zeile 1', () => {
    const alt = alterStand();
    expect(aktiveZeileAnzeige(alt)).toBe(1);
    const s = defsUebernehmen(alt, neueDefs());
    expect(nummern(s)).not.toContain(0);
    expect(aktiveZeile(s)).toBe(1);
    // Zeile 1 ist ohne Haken auf Zeile 0 abhakbar
    expect(aktiveZeile(abhaken(s, 1, min(1)))).toBe(2);
    // Wechselblock und «Wechsel läuft» lesen den Stand ohne defsUebernehmen()
    const o = ohneEntfallene(alt);
    expect(nummern(o)).not.toContain(0);
    expect(gliedAusStand(o, { code: 'R-2.3', kennung: '2.3' })).toMatchObject({
      zeile: 1,
      zeilenText: 'absaugen',
      quelle: 'lokal',
    });
  });

  it('OK-AK5 nicht begonnenes Glied im Wechselblock steht auf Zeile 1 «absaugen»', () => {
    const teile = wechselblockTeile();
    const bloecke = wechselblock(
      {
        teile,
        aufgaben: [ansatzAufgabe({ kennung: '1.1' }), ansatzAufgabe({ kennung: '2.1' })],
        lokal: [],
      },
      um('18:50'),
      ZONE,
    );
    expect(bloecke).toHaveLength(1);
    const auf = bloecke[0]?.glieder.filter((g) => g.quelle === 'aufgabe') ?? [];
    expect(auf.map((g) => [g.kennung, g.zeile, g.zeilenText])).toEqual([
      ['1.1', 1, 'absaugen'],
      ['2.1', 1, 'absaugen'],
    ]);
    expect(JSON.stringify(bloecke)).not.toMatch(/kalibr/i);
    // nächster Schritt: kleinste Zeile, also 1.1 mit Zeile 1 (2.3 steht seit Entscheid 0064 ohne Timer auf Zeile 12)
    expect(bloecke[0]?.naechster).toMatchObject({ art: 'schritt', kennung: '1.1', zeile: 1 });
  });

  it('OK-AK5 Glied aus dem Bündel mit Schritten 0 bis 4 steht auf Zeile 5', () => {
    const teile = laufenderWechsel(ansatzTeile(), 4);
    const b = wechselblock(
      { teile, aufgaben: [ansatzAufgabe({ kennung: '1.1' })], lokal: [] },
      um('18:50'),
      ZONE,
    );
    const g23 = b[0]?.glieder.find((g) => g.platzId === regalPlatz('2.3'));
    expect(g23).toMatchObject({ zeile: 5, quelle: 'buendel', zeilenText: 'Micro' });
    // alte Schritte 0 zählen nicht: ohne Schritt oder nur mit Schritt 0 folgt Zeile 1
    expect(buendelZeile([]).zeile).toBe(1);
    expect(
      buendelZeile([{ nr: 0, schritt: 'kalibrierung_pruefen', erledigt_am: min(1).toISOString() }]).zeile,
    ).toBe(1);
    expect(
      buendelZeile([
        { nr: 0, schritt: 'kalibrierung_pruefen', erledigt_am: min(1).toISOString() },
        { nr: 1, schritt: 'absaugen', erledigt_am: min(2).toISOString() },
      ]).zeile,
    ).toBe(2);
  });

  it('OK-AK5 Kopf nach Zeile 4 schreibt keinen Schritt 0', () => {
    let alt = alterStand();
    alt = abhaken(alt, 0, min(1));
    // wie Ansatz.tsx: der Kopf erhält defsUebernehmen(stand, defs)
    let s = defsUebernehmen(alt, neueDefs());
    for (const [nr, m] of [
      [1, 2],
      [2, 3],
      [4, 4],
    ] as const)
      s = abhaken(s, nr, min(m));
    expect(s.zeilen.find((z) => z.nr === 4)?.erledigtAm).toBeDefined();
    const { vorgang } = kopfVorgang(s, KOPF, zaehler());
    expect(schrittNr(vorgang)).toEqual([1, 2, 4]);
    const kopf = vorgang.find((x) => x.art === 'neu' && x.tabelle === 'naehrloesungsansatz') as
      Extract<Schritt, { art: 'neu' }> | undefined;
    expect(kopf?.felder['begonnen_am']).toBe(min(2).toISOString());
  });

  it('OK-AK5 TZ: Wechsel über Mitternacht Zürich mit alter Zeile 0 behält begonnenAm aus Zeile 1', () => {
    // Zeile 0 am 12.1. 23:55 Zürich, Zeile 1 am 13.1. 00:05 Zürich (MEZ, UTC + 1)
    const vor = new Date('2027-01-12T22:55:00.000Z');
    const nach = new Date('2027-01-12T23:05:00.000Z');
    let alt = alterStand(vor);
    alt = abhaken(alt, 0, vor);
    let s = defsUebernehmen(alt, neueDefs());
    expect(nummern(s)).not.toContain(0);
    s = abhaken(s, 1, nach);
    s = abhaken(s, 2, new Date(nach.getTime() + 60_000));
    s = abhaken(s, 4, new Date(nach.getTime() + 120_000));
    expect(s.begonnenAm).toBe(nach.toISOString());
    expect(kalendertag(new Date(s.begonnenAm as string), ZONE)).toBe('2027-01-13');
    const { vorgang } = kopfVorgang(s, KOPF, zaehler());
    expect(schrittNr(vorgang)).toEqual([1, 2, 4]);
    const kopf = vorgang.find((x) => x.art === 'neu' && x.tabelle === 'naehrloesungsansatz') as
      Extract<Schritt, { art: 'neu' }> | undefined;
    expect(kopf?.felder['begonnen_am']).toBe(nach.toISOString());
    expect(kopf?.felder['gilt_ab']).toBe(nach.toISOString());
  });
});

// --- OK-AK6 Einrichtung (UC0) ---

const E_JETZT = new Date('2026-12-05T08:00:00Z');
const EA = {
  R: '1b000000-0000-4000-8000-000000000001',
  D: '1b000000-0000-4000-8000-000000000002',
  platzR: '1b000000-0000-4000-8000-000000000011',
  platzD: '1b000000-0000-4000-8000-000000000012',
  messgeraet: '1b000000-0000-4000-8000-000000000041',
} as const;

/** Anlage R (echt) und D (demo) mit je einem Gefässplatz, ohne Kalibrierung und ohne Wasserwert */
function einrichtung(): Record<string, unknown[]> {
  const o = { storniert_am: null };
  return {
    messgeraet: [{ id: EA.messgeraet, modell: 'Aquamaster P160 Pro2', u_ec: 0.05, u_ph: 0.05 }],
    anlage: [
      { id: EA.R, kuerzel: 'R', name: 'Regal', datenart: 'echt', aktiv: true, ...o },
      { id: EA.D, kuerzel: 'D', name: 'Demo', datenart: 'demo', aktiv: true, ...o },
    ],
    platz: [
      { id: EA.platzR, anlage_id: EA.R, kennung: '2.3', rolle: 'gefaess', aktiv: true, ...o },
      { id: EA.platzD, anlage_id: EA.D, kennung: '2.3', rolle: 'gefaess', aktiv: true, ...o },
    ],
    v_ec_wasser: [{ anlage_id: EA.R, ec: 0.5, gemessen_am: null, herkunft: 'annahme' }],
  };
}

const messungAn = (platz: string, gilt = '2026-12-04T18:00:00Z', storniert: string | null = null) => ({
  id: `1b000000-0000-4000-8000-0000000009${platz.slice(-2)}`,
  platz_id: platz,
  messgeraet_id: EA.messgeraet,
  messart: 'routine',
  ec: 1.2,
  ph: 6.1,
  datenart: null,
  gilt_ab: gilt,
  storniert_am: storniert,
});

describe('OK-AK6 Einrichtung mit acht Punkten (UC0)', () => {
  it('OK-AK6 Einrichtung hat acht Punkte 1 bis 8 ohne Kalibrieren', () => {
    const stand = einrichtungsStand(undefined, E_JETZT);
    expect(stand.punkte.map((p) => p.nr)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(stand.punkte.map((p) => p.titel)).toEqual([
      'Anlage anlegen',
      'Messstift 12 h einweichen',
      'Leitungswasser-EC messen (W)',
      'Vorlagen für Box, Deckel und Platte',
      'Gefässe, Anzuchtboxen und Messstelle W erfassen',
      'Etiketten drucken und anbringen',
      'Gefässe prüfen, Schritte 1 bis 3',
      'Erste Aussaat',
    ]);
    expect(stand.punkte.map((p) => (p.ziel as { art: string }).art)).not.toContain('kalibrieren');
    expect(JSON.stringify(stand)).not.toMatch(/kalibr/i);
    expect(stand.punkte.map((p) => p.zustand)).toEqual(['aktiv', ...Array(7).fill('offen')]);
    // Punkt 3 ist jetzt das Leitungswasser
    expect(stand.punkte[2]?.knopf).toBe('Leitungswasser messen');
  });

  it('OK-AK6 Einweichen erledigt mit echter Messung, ohne Timer', () => {
    const ohne = einrichtung();
    expect(einrichtungsStand(ohne, E_JETZT).punkte[1]?.erledigt).toBe(false);
    const mit = einrichtung();
    mit['messung'] = [messungAn(EA.platzR)];
    const p = einrichtungsStand(mit, E_JETZT).punkte[1];
    expect(p?.erledigt).toBe(true);
    expect(p?.timerEnde).toBeUndefined();
    // ein laufender Timer zeigt keine Restzeit mehr, sobald gemessen ist
    const laufend = einrichtungsStand(mit, E_JETZT, E_JETZT.getTime() + EINWEICHEN_MS).punkte[1];
    expect(laufend?.erledigt).toBe(true);
    expect(laufend?.timerEnde).toBeUndefined();
    // eine stornierte Messung zählt nicht
    const storniert = einrichtung();
    storniert['messung'] = [messungAn(EA.platzR, '2026-12-04T18:00:00Z', '2026-12-04T19:00:00Z')];
    expect(einrichtungsStand(storniert, E_JETZT).punkte[1]?.erledigt).toBe(false);
    // alte Kalibrierung mit Gegenprobe hakt nicht mehr ab
    const kalibriert = einrichtung();
    kalibriert['kalibrierung'] = [
      {
        id: '1b000000-0000-4000-8000-000000000051',
        messgeraet_id: EA.messgeraet,
        datenart: 'echt',
        gegenprobe_ec: 1.41,
        gilt_ab: '2026-12-01T08:00:00Z',
        storniert_am: null,
      },
    ];
    expect(einrichtungsStand(kalibriert, E_JETZT).punkte[1]?.erledigt).toBe(false);
  });

  it('OK-AK6 Einweichen erledigt mit gemessenem Wasserwert; Demo-Messung zählt nicht', () => {
    const wasser = einrichtung();
    wasser['v_ec_wasser'] = [
      { anlage_id: EA.R, ec: 0.42, gemessen_am: '2026-12-04T09:00:00Z', herkunft: 'messung' },
    ];
    const s = einrichtungsStand(wasser, E_JETZT);
    expect(s.punkte[1]?.erledigt).toBe(true);
    expect(s.punkte[1]?.timerEnde).toBeUndefined();
    expect(s.punkte[2]).toMatchObject({ titel: 'Leitungswasser-EC messen (W)', erledigt: true });
    // Messung in der Demo-Anlage und Wasserwert der Demo-Anlage haken nichts ab
    const demo = einrichtung();
    demo['messung'] = [messungAn(EA.platzD)];
    demo['v_ec_wasser'] = [
      { anlage_id: EA.D, ec: 0.42, gemessen_am: '2026-12-04T09:00:00Z', herkunft: 'messung' },
    ];
    const d = einrichtungsStand(demo, E_JETZT);
    expect(d.punkte[1]?.erledigt).toBe(false);
    expect(d.punkte[2]?.erledigt).toBe(false);
    // Timer abgelaufen hakt weiterhin ab
    const ende = E_JETZT.getTime() - 1;
    expect(einrichtungsStand(einrichtung(), E_JETZT, ende).punkte[1]?.erledigt).toBe(true);
  });
});
