// Laufende Wechsel von vor dem Update (Issue #410, Plan 410; LK-AK5; Konzept R4.6, 8.1 Regel 2; Entscheid 0064). Ein
// lokaler Stand oder ein Bündel mit den Zeilen 10, 11, 13 und 16 läuft bei der nächsten verbleibenden Zeile weiter; kein
// Haken und kein ausstehender Schritt geht verloren. Tims Stand in AT-1.1 vom 1.1.2027 (Plan 410 AK-Tabelle): Zeilen 1
// bis 10 erledigt, Micro, Grow und Bloom mit Ist 0.0 ml, Kopf mit Dosis > 0; danach 12, dann 17, keine Restdosis.
// Injizierte Uhr Sa 9.1.2027 09:00 Zürich, Zeitzone Europe/Zurich. Teile aus tests/unit/atlas-fixture.ts. Keine
// Personendaten.
//
// Vertrag (Plan 410 «Schnittstellen», Annahmen 1 und 2 mit der Korrektur des Leads vom 1.1.2027):
//   stand.ts  AblaufStand.ohneDuenger?: boolean (ab Zeile 4 eingefroren)
//             wechselOhneDuenger({ lage, gemerkt?, kopfDosis?, zugabenMl }): boolean = gemerkt, sonst true bei
//               kopfDosis === 0, sonst lage und keine Zugabe > 0
//             defsUebernehmen(stand, defs): erledigte Zeilen ohne Definition bleiben (ausser ENTFALLENE_ZEILEN); offene
//               Zeilen ohne Definition fallen weg, auch begonnene; fehlende Zeilen der Definition kommen sortiert dazu;
//               begonnene Zeilen mit Definition bleiben unverändert
//   block.ts  buendelZeile(schritte, ohneDuenger = false): { zeile: number }
import { describe, expect, it } from 'vitest';
import { buendelZeile, gliedAusStand } from '../../src/domain/abhakliste/block.ts';
import { rechnen, rechnungEingaben } from '../../src/domain/abhakliste/rechnung.ts';
import * as standModul from '../../src/domain/abhakliste/stand.ts';
import {
  abhakbar,
  abhaken,
  aktiveZeile,
  aktiveZeileAnzeige,
  defsUebernehmen,
  messungZuordnen,
  ohneEntfallene,
  standAusSchritten,
  standNeu,
  type AblaufStand,
  type ZeilenStand,
} from '../../src/domain/abhakliste/stand.ts';
import { zeilenAus, type ZeileDef } from '../../src/domain/abhakliste/zeilen.ts';
import type { Schritt } from '../../src/domain/datenpfad/erfassung.ts';
import { neuansatz, type NeuansatzErgebnis } from '../../src/domain/rechner.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import * as zielbereichModul from '../../src/domain/zielbereich.ts';
import { platzId, type Teile } from '../fixtures/regal.ts';
import { atlasSaatTeile, atlasSatz, atlasSollwerte, PLATZ_AT, SORTE_GENOVESER } from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Sa 9.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-09T08:00:00.000Z');
const T0 = new Date('2027-01-09T07:30:00.000Z');
const min = (m: number) => new Date(T0.getTime() + m * 60_000);
const ANSATZ = '29000000-0000-4000-8000-000000000410';
const P23 = platzId('2.3');

interface Lage {
  lage: boolean;
  gemerkt?: boolean;
  kopfDosis?: number;
  zugabenMl: readonly number[];
}
function wechselOhneDuenger(e: Lage): boolean {
  const f = (standModul as Record<string, unknown>)['wechselOhneDuenger'];
  if (typeof f !== 'function') throw new Error('wechselOhneDuenger fehlt in src/domain/abhakliste/stand.ts');
  return (f as (x: Lage) => boolean)(e);
}
function ohneDuengerAm(teile: Teile, platz: string): boolean {
  const f = (zielbereichModul as Record<string, unknown>)['ohneDuengerAm'];
  if (typeof f !== 'function') throw new Error('ohneDuengerAm fehlt in src/domain/zielbereich.ts');
  return (f as (t: Teile, p: string) => boolean)(teile, platz);
}

const mitMerker = (s: AblaufStand) => s as AblaufStand & { ohneDuenger?: boolean };
const nummern = (s: AblaufStand) => s.zeilen.map((z) => z.nr);
const erledigt = (s: AblaufStand) => s.zeilen.filter((z) => z.erledigtAm !== undefined).map((z) => z.nr);
const zeile = (s: AblaufStand, nr: number): ZeilenStand => {
  const z = s.zeilen.find((x) => x.nr === nr);
  if (!z) throw new Error(`Zeilenstand ${nr} fehlt`);
  return z;
};

type Messung = Parameters<typeof messungZuordnen>[2];
const ENDMESSUNG: Messung = { id: '24000000-0000-4000-8000-000000000517', ph: 600, ec: 50, temperatur: 2000 };
const KONTROLLE: Messung = { id: '24000000-0000-4000-8000-000000000514', ph: 620, ec: 110, temperatur: 2000 };

/** Atlas AT-1.1 mit 9 × Basilikum in der Keimung (Tims erster Ansatz, gesät 30.12.2026) */
function atlasKeimlinge(): Teile {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2026-12-30',
    loecher: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    phase: 'keimung',
  });
  return t;
}

/** Zeilen der Maske für AT-1.1 nach dem Update */
function atlasDefs(ohneDuenger: boolean): ZeileDef[] {
  const r = rechnungEingaben(atlasKeimlinge(), PLATZ_AT, JETZT, Z);
  return zeilenAus({
    rechnung: rechnen(r),
    ersterAnsatz: false,
    volumen: 800,
    phZiel: 600,
    gerechnetFuer: r.gerechnetFuer,
    ohneDuenger,
  } as Parameters<typeof zeilenAus>[0]);
}

/** Zeilen mit Dünger (Regal 2.3, Rechenbeispiel R4.2: Micro 7.0, Grow 10.5, Bloom 3.5 ml) */
function defsMit(e: { ohneDuenger?: boolean } = {}): ZeileDef[] {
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
  return zeilenAus({
    rechnung: r as NeuansatzErgebnis,
    ersterAnsatz: false,
    volumen: 900,
    phZiel: 625,
    ...e,
  } as Parameters<typeof zeilenAus>[0]);
}

/**
 * Zeilen vor dem Update (Plan 29, UX8, Entscheide 0051 und 0053): 1, 2, 4, 5, 7, 9, 10 Umrühren, 11 Timer, 12, 13 Timer,
 * 14, 15, 16 Timer, 17; Timerzeilen mit timerMin 15 wie im gespeicherten Stand. `soll` für Micro, Grow, Bloom in Zehnteln.
 */
function alteDefs(soll: { micro: number; grow: number; bloom: number }): ZeileDef[] {
  const timer = (nr: number) => ({ nr, schritt: 'timer', titel: '15 min warten', aufzuege: 1, timerMin: 15 });
  const liste = [
    { nr: 1, schritt: 'absaugen', titel: 'Alte Lösung absaugen', aufzuege: 1 },
    { nr: 2, schritt: 'frischwasser', titel: 'Frischwasser 8 l, temperiert', aufzuege: 1 },
    { nr: 4, schritt: 'gerechnet_fuer', titel: 'Gerechnet für: 9 × Basilikum Anzucht', aufzuege: 1 },
    { nr: 5, schritt: 'micro', titel: 'Micro', sollMl: soll.micro, aufzuege: 1, zugabe: 'Micro' },
    { nr: 7, schritt: 'grow', titel: 'Grow', sollMl: soll.grow, aufzuege: 1, zugabe: 'Grow' },
    { nr: 9, schritt: 'bloom', titel: 'Bloom', sollMl: soll.bloom, aufzuege: 1, zugabe: 'Bloom' },
    { nr: 10, schritt: 'umruehren', titel: 'Umrühren', aufzuege: 1 },
    timer(11),
    { nr: 12, schritt: 'ph_einstellen', titel: 'pH einstellen auf 6.00', aufzuege: 1 },
    timer(13),
    {
      nr: 14,
      schritt: 'kontrollmessung',
      titel: 'Kontrollmessung',
      aufzuege: 1,
      messfelder: ['ph', 'ec', 'temperatur'],
    },
    { nr: 15, schritt: 'restdosis', titel: 'Restdosis: keine', sollMl: 0, aufzuege: 1, teilschritte: [] },
    timer(16),
    {
      nr: 17,
      schritt: 'endmessung',
      titel: 'Endmessung',
      aufzuege: 1,
      messfelder: ['ph', 'ec', 'temperatur'],
    },
  ];
  return liste as unknown as ZeileDef[];
}

/**
 * Gespeicherter lokaler Stand vor dem Update: die Zeilen bis und mit `bisNr` erledigt (je eine Minute ab T0), Zugaben
 * mit `istMl`, Kopf ab Zeile 4 geschrieben, timerMin in den Timerzeilen wie früher
 */
function alterStand(
  e: { platz: string; code: string; defs: ZeileDef[]; bisNr: number; istMl?: number },
  ausstehend: Schritt[] = [],
): AblaufStand {
  const s = standNeu({ platzId: e.platz, code: e.code, ansatzId: ANSATZ, defs: e.defs }, T0);
  const zeilen = s.zeilen.map((z) => {
    const d = e.defs.find((x) => x.nr === z.nr) as ZeileDef & { timerMin?: number };
    const alt = { ...z, ...(d.timerMin === undefined ? {} : { timerMin: d.timerMin }) } as ZeilenStand;
    if (z.nr > e.bisNr) return alt;
    const zugabe = [5, 7, 9].includes(z.nr);
    const ist = zugabe && e.istMl !== undefined ? e.istMl : z.sollMl;
    return {
      ...alt,
      erledigtAm: min(z.nr).toISOString(),
      aufzuegeErledigt: z.aufzuege,
      begonnen: zugabe,
      ...(ist === undefined ? {} : { istMl: ist }),
      ...(z.nr >= 4
        ? { schrittClientId: `4a000000-0000-4000-8000-0000000004${String(z.nr).padStart(2, '0')}` }
        : {}),
      ...(MESSFELD.has(z.nr) ? { messungId: `24000000-0000-4000-8000-0000000005${String(z.nr)}` } : {}),
    };
  });
  return {
    ...s,
    zeilen,
    begonnenAm: min(1).toISOString(),
    letzteAktionAm: min(e.bisNr).toISOString(),
    kopfGeschrieben: e.bisNr >= 4,
    volumen: 800,
    ausstehend,
  };
}
const MESSFELD = new Set([14, 17]);

/** zwei noch nicht gesendete Schritte (Bloom 9 und Umrühren 10), wie im Stand nach einem Funkloch */
function ausstehendeSchritte(): Schritt[] {
  return [9, 10].map(
    (nr) =>
      ({
        art: 'neu',
        tabelle: 'ansatz_schritt',
        felder: {
          id: `4a000000-0000-4000-8000-0000000004${String(nr).padStart(2, '0')}`,
          client_id: `4a000000-0000-4000-8000-0000000004${String(nr).padStart(2, '0')}`,
          ansatz_id: ANSATZ,
          nr,
          schritt: nr === 9 ? 'bloom' : 'umruehren',
          erledigt_am: min(nr).toISOString(),
          soll_ml: nr === 9 ? 1.0 : null,
          ist_ml: nr === 9 ? 0 : null,
        },
      }) as Schritt,
  );
}

/** Tims Stand in AT-1.1: 1 bis 10 erledigt, Micro 2.0 / Grow 3.0 / Bloom 1.0 ml gerechnet, Ist 0.0 ml */
const timsStand = () =>
  alterStand(
    {
      platz: PLATZ_AT,
      code: 'AT-1.1',
      defs: alteDefs({ micro: 20, grow: 30, bloom: 10 }),
      bisNr: 10,
      istMl: 0,
    },
    ausstehendeSchritte(),
  );

/** Zugaben des Stands in ml für wechselOhneDuenger() */
const zugabenMl = (s: AblaufStand) =>
  s.zeilen
    .filter((z) => [5, 7, 9].includes(z.nr) && z.erledigtAm !== undefined)
    .map((z) => (z.istMl ?? 0) / 10);

describe('LK-AK5 alter Wechsel läuft weiter (R4.6, 8.1 Regel 2)', () => {
  it('LK-AK5 lokaler Stand auf 10, 11, 13, 16 → nächste verbleibende Zeile', () => {
    const alt = (bisNr: number) =>
      alterStand({
        platz: P23,
        code: 'R-2.3',
        defs: alteDefs({ micro: 70, grow: 105, bloom: 35 }),
        bisNr,
      });
    // offene Zeile → nächste verbleibende Zeile
    const faelle: [number, number, number][] = [
      [10, 9, 12],
      [11, 10, 12],
      [13, 12, 14],
      [16, 15, 17],
    ];
    for (const [offen, bisNr, naechste] of faelle) {
      const a = alt(bisNr);
      expect(aktiveZeile(a), `alter Stand offen auf ${offen}`).toBe(offen);
      // Maske: defsUebernehmen() mit den neuen Zeilen
      const s = defsUebernehmen(a, defsMit());
      expect(aktiveZeile(s), `offen ${offen}`).toBe(naechste);
      expect(nummern(s), `offen ${offen}`).toEqual([1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
      // die Haken der verbleibenden Zeilen bleiben unverändert
      for (const nr of erledigt(s)) expect(zeile(s, nr), `offen ${offen}, Zeile ${nr}`).toEqual(zeile(a, nr));
      expect(erledigt(s)).toEqual(erledigt(a).filter((nr) => ![10, 11, 13, 16].includes(nr)));
      // sofort abhakbar, keine Sperre bis zu einem Timerende (ausser die Messzeile ohne Messung)
      const bereit = naechste === 14 || naechste === 17 ? messungZuordnen(s, naechste, KONTROLLE) : s;
      expect(abhakbar(bereit, naechste, min(bisNr)), `offen ${offen}`).toBe(true);
      // Heute und Wechselblock ohne defsUebernehmen()
      expect(aktiveZeileAnzeige(a), `Anzeige offen ${offen}`).toBe(naechste);
      const g = gliedAusStand(ohneEntfallene(a), { code: 'R-2.3', kennung: '2.3' });
      expect(g?.zeile, `Glied offen ${offen}`).toBe(naechste);
      expect(g && 'timerEnde' in g).toBe(false);
    }
  });

  it('LK-AK5 Tims Stand AT-1.1 (1–10, Ist 0.0 in 5, 7, 9, Kopf Dosis > 0): 12, dann 17, keine Restdosis', () => {
    const t = atlasKeimlinge();
    const alt = timsStand();
    const vorher = JSON.parse(JSON.stringify(alt)) as AblaufStand;
    expect(aktiveZeile(alt)).toBe(11);
    // vor dem Update ohne Merker: Lage ohne Dünger und keine Zugabe > 0
    expect(mitMerker(alt).ohneDuenger).toBeUndefined();
    const ohne = wechselOhneDuenger({
      lage: ohneDuengerAm(t, PLATZ_AT),
      kopfDosis: 6.0,
      zugabenMl: zugabenMl(alt),
    });
    expect(ohne).toBe(true);

    const s = defsUebernehmen(alt, atlasDefs(ohne));
    // erledigte Zugaben bleiben im Stand, die Zeilen 10, 11, 13, 14, 15 und 16 fallen weg
    expect(nummern(s)).toEqual([1, 2, 4, 5, 7, 9, 12, 17]);
    for (const nr of [1, 2, 4, 5, 7, 9]) expect(zeile(s, nr), `Zeile ${nr}`).toEqual(zeile(vorher, nr));
    expect([5, 7, 9].map((nr) => zeile(s, nr).istMl)).toEqual([0, 0, 0]);
    expect(aktiveZeile(s)).toBe(12);
    expect(abhakbar(s, 12, min(11))).toBe(true);

    // pH einstellen, danach sofort die Endmessung; keine Kontrollmessung und keine Restdosis
    const nach12 = abhaken(s, 12, min(11));
    expect(aktiveZeile(nach12)).toBe(17);
    expect(nach12.zeilen.find((z) => z.nr === 14)).toBeUndefined();
    expect(nach12.zeilen.find((z) => z.nr === 15)).toBeUndefined();
    const fertig = abhaken(messungZuordnen(nach12, 17, ENDMESSUNG), 17, min(12));
    expect(aktiveZeile(fertig)).toBeUndefined();
  });

  it('LK-AK5 gleicher Stand aus dem Bündel (standAusSchritten, buendelZeile)', () => {
    const schritte = [1, 2, 4, 5, 7, 9, 10].map((nr) => ({
      nr,
      schritt:
        { 1: 'absaugen', 2: 'frischwasser', 4: 'gerechnet_fuer', 5: 'micro', 7: 'grow', 9: 'bloom' }[nr] ??
        'umruehren',
      erledigt_am: min(nr).toISOString(),
      storniert_am: null as string | null,
      client_id: `4a000000-0000-4000-8000-0000000004${String(nr).padStart(2, '0')}`,
      ist_ml: [5, 7, 9].includes(nr) ? 0 : null,
    }));
    const ohne = wechselOhneDuenger({
      lage: ohneDuengerAm(atlasKeimlinge(), PLATZ_AT),
      kopfDosis: 6.0,
      zugabenMl: schritte.filter((x) => [5, 7, 9].includes(x.nr)).map((x) => Number(x.ist_ml)),
    });
    expect(ohne).toBe(true);

    // Wechselblock und Heute: nach 10 folgt 12, ohne Timer
    expect(buendelZeile(schritte, true)).toEqual({ zeile: 12 });
    expect(buendelZeile(schritte)).toEqual({ zeile: 12 });
    const mit12 = [
      ...schritte,
      { ...schritte[0], nr: 12, schritt: 'ph_einstellen', erledigt_am: min(12).toISOString() },
    ];
    expect(buendelZeile(mit12, true)).toEqual({ zeile: 17 });
    expect(buendelZeile(mit12, false)).toEqual({ zeile: 14 });
    // Schritte 11, 13, 16 alter Wechsel zählen nicht
    const mit11 = [
      ...schritte,
      { ...schritte[0], nr: 11, schritt: 'timer', erledigt_am: min(11).toISOString() },
    ];
    expect(buendelZeile(mit11, true)).toEqual({ zeile: 12 });

    // Maske nach einem Gerätewechsel
    const s = standAusSchritten(
      {
        platzId: PLATZ_AT,
        code: 'AT-1.1',
        ansatzId: ANSATZ,
        defs: atlasDefs(ohne),
        schritte,
        begonnenAm: min(1).toISOString(),
        volumen: 800,
      },
      JETZT,
    );
    expect(erledigt(s)).toEqual(expect.arrayContaining([1, 2, 4]));
    expect(aktiveZeile(s)).toBe(12);
    expect(s.zeilen.find((z) => z.nr === 15)).toBeUndefined();
    const nach12 = abhaken(s, 12, JETZT);
    expect(aktiveZeile(nach12)).toBe(17);
  });

  it('LK-AK5 ausstehende Schritte und Haken bleiben', () => {
    const alt = timsStand();
    const vorher = JSON.parse(JSON.stringify(alt)) as AblaufStand;
    const s = defsUebernehmen(alt, atlasDefs(true));
    // die Schritte 9 und 10 sind noch nicht gesendet und bleiben ausstehend (Ereignisse bleiben gültig)
    expect(s.ausstehend).toEqual(vorher.ausstehend);
    expect(s.ausstehend).toHaveLength(2);
    // Kopf, Volumen, Beginn und client_id der Haken bleiben
    expect(s.kopfGeschrieben).toBe(true);
    expect(s.volumen).toBe(800);
    expect(s.begonnenAm).toBe(vorher.begonnenAm);
    for (const nr of [4, 5, 7, 9])
      expect(zeile(s, nr).schrittClientId).toBe(zeile(vorher, nr).schrittClientId);
    // mit Dünger übernommen bleiben dieselben Haken
    const mit = defsUebernehmen(alt, atlasDefs(false));
    for (const nr of [1, 2, 4, 5, 7, 9]) expect(zeile(mit, nr)).toEqual(zeile(vorher, nr));
    expect(mit.ausstehend).toEqual(vorher.ausstehend);
  });

  it('LK-AK5 begonnene offene Zeile ohne Definition fällt weg: Zeile 5 mit Ist 0 nicht abgehakt, danach 12 aktiv', () => {
    // Stand mit Dünger ohne Merker, Zeile 4 erledigt, in Zeile 5 nur «Menge ändern» auf 0 getippt
    const alt = alterStand({ platz: PLATZ_AT, code: 'AT-1.1', defs: atlasDefs(false), bisNr: 4 });
    const begonnen: AblaufStand = {
      ...alt,
      zeilen: alt.zeilen.map((z) => (z.nr === 5 ? { ...z, istMl: 0, begonnen: true } : z)),
    };
    expect(aktiveZeile(begonnen)).toBe(5);
    const s = defsUebernehmen(begonnen, atlasDefs(true));
    expect(nummern(s)).toEqual([1, 2, 4, 12, 17]);
    expect(aktiveZeile(s)).toBe(12);
    expect(erledigt(s)).toEqual([1, 2, 4]);
  });

  it('LK-AK5 begonnene Zeile mit Definition bleibt unverändert', () => {
    const alt = alterStand({ platz: P23, code: 'R-2.3', defs: defsMit(), bisNr: 4 });
    const begonnen: AblaufStand = {
      ...alt,
      zeilen: alt.zeilen.map((z) => (z.nr === 5 ? { ...z, istMl: 65, begonnen: true } : z)),
    };
    const neueDefs = defsMit().map((d) => (d.nr === 5 ? { ...d, sollMl: 80 } : d));
    const s = defsUebernehmen(begonnen, neueDefs);
    expect(zeile(s, 5)).toEqual(zeile(begonnen, 5));
    expect(aktiveZeile(s)).toBe(5);
  });
});

describe('LK-AK5 Merker ohne Dünger und Übergang der Liste (Plan 410 A1, A2)', () => {
  it('LK-AK5 wechselOhneDuenger: Merker vor Kopfdosis vor Lage und Zugaben', () => {
    // eingefroren: der Merker gilt, gleich welche Lage
    expect(wechselOhneDuenger({ lage: false, gemerkt: true, zugabenMl: [] })).toBe(true);
    expect(wechselOhneDuenger({ lage: true, gemerkt: false, zugabenMl: [] })).toBe(false);
    // ohne Merker: Kopf mit Dosis 0 ist ohne Dünger angesetzt
    expect(wechselOhneDuenger({ lage: false, kopfDosis: 0, zugabenMl: [2, 3, 1] })).toBe(true);
    // ohne Merker, Kopf mit Dosis: Lage ohne Dünger und keine Zugabe > 0
    expect(wechselOhneDuenger({ lage: true, kopfDosis: 6, zugabenMl: [0, 0, 0] })).toBe(true);
    expect(wechselOhneDuenger({ lage: true, kopfDosis: 6, zugabenMl: [0, 0.5, 0] })).toBe(false);
    expect(wechselOhneDuenger({ lage: false, kopfDosis: 6, zugabenMl: [0, 0, 0] })).toBe(false);
    // vor dem Kopf (Zeile 4 offen): nur die Lage
    expect(wechselOhneDuenger({ lage: true, zugabenMl: [] })).toBe(true);
    expect(wechselOhneDuenger({ lage: false, zugabenMl: [] })).toBe(false);
  });

  it('LK-AK5 Keimung zwischen Zeile 2 und 4: defsUebernehmen ergänzt 5, 7, 9, 14, 15 sortiert', () => {
    const d = atlasDefs(true);
    let s = standNeu({ platzId: PLATZ_AT, code: 'AT-1.1', ansatzId: ANSATZ, defs: d }, T0);
    s = abhaken(abhaken(s, 1, min(1)), 2, min(2));
    expect(nummern(s)).toEqual([1, 2, 4, 12, 17]);
    const vorher = JSON.parse(JSON.stringify(s)) as AblaufStand;
    // erste gekeimte Pflanze vor dem Kopf: ohne Merker gilt die neue Lage
    expect(wechselOhneDuenger({ lage: false, zugabenMl: [] })).toBe(false);
    const mit = defsUebernehmen(s, defsMit());
    expect(nummern(mit)).toEqual([1, 2, 4, 5, 7, 9, 12, 14, 15, 17]);
    expect(zeile(mit, 1)).toEqual(zeile(vorher, 1));
    expect(zeile(mit, 2)).toEqual(zeile(vorher, 2));
    expect(aktiveZeile(mit)).toBe(4);
    expect([5, 7, 9].map((nr) => zeile(mit, nr).sollMl)).toEqual([70, 105, 35]);
  });

  it('LK-AK5 eingefrorener Merker: Zeile 4 erledigt, danach Keimung, die Liste bleibt ohne Dünger', () => {
    const d = atlasDefs(true);
    let s = standNeu({ platzId: PLATZ_AT, code: 'AT-1.1', ansatzId: ANSATZ, defs: d }, T0);
    s = [1, 2, 4].reduce((st, nr) => abhaken(st, nr, min(nr)), s);
    const gemerkt = { ...s, ohneDuenger: true } as AblaufStand;
    // JSON-serialisierbar (IndexedDB, Neustart)
    const neustart = JSON.parse(JSON.stringify(gemerkt)) as AblaufStand;
    expect(mitMerker(neustart).ohneDuenger).toBe(true);
    // nach der Keimung ist die Lage mit Dünger; der Merker entscheidet
    const merker = mitMerker(neustart).ohneDuenger;
    const ohne = wechselOhneDuenger({
      lage: false,
      ...(merker === undefined ? {} : { gemerkt: merker }),
      zugabenMl: [],
    });
    expect(ohne).toBe(true);
    expect(wechselOhneDuenger({ lage: false, zugabenMl: [] })).toBe(false);
    const weiter = defsUebernehmen(neustart, atlasDefs(ohne));
    expect(nummern(weiter)).toEqual([1, 2, 4, 12, 17]);
    expect(aktiveZeile(weiter)).toBe(12);
    expect(mitMerker(weiter).ohneDuenger).toBe(true);
  });
});
