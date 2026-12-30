// pH-Minus als Pulver (mg) und flüssig (ml) (Issue #370, Plan 370 Testliste «Unit tests/unit/ph-minus.test.ts» 1 bis 8;
// PM-AK1, PM-AK2, Unit-Zusätze zu PM-AK5 und PM-AK6, GR-AK6 und GR-AK8 zum Rückfall von v_ec_wasser; Konzept R4.9,
// R4.11, R4.13, R4.14, 8.1 Regel 2, 11.4; Entscheide 0051 und 0052). Injizierte Uhr Di 12.1.2027 (Zürich), Zeitzone
// Europe/Zurich. Keine Personendaten, keine Claude API.
//
// Vertrag (Plan 370 «Verträge»). Einheiten: pH in Hundertsteln, Volumen in Hundertsteln l, flüssig in Zehnteln ml,
// Pulver in ganzen mg; w je Form ml bzw. mg je l je 0.1 pH; s ml bzw. mg je l.
//   src/domain/ph-minus.ts (neu)
//     PhForm = 'fluessig' | 'pulver'; PH_PRODUKT = { fluessig: 'ph_minus', pulver: 'ph_minus_pulver' }
//     PhMenge = { form: 'fluessig'; zehntelMl } | { form: 'pulver'; mg }
//     phMengeText(m) → «2.9 ml» / «290 mg»; phMengeAusPosition(p) (Pulver ist_mg ?? soll_mg, flüssig ist_ml ?? soll_ml,
//     anderes Produkt undefined); istPhMinus(produktId)
//   src/domain/rechner-ph.ts
//     phWirkung(sicht, form = 'fluessig'): Startwert flüssig 1/10, Pulver 10 (A3)
//     phKorrekturVorschlag({ volumen, phIst, phZiel, w, form?, menge? }): Pulver Vorschlag mg = w · V · Δ / 1000;
//       zuerst = ⌊Vorschlag / 2 / 10⌋ · 10, mindestens 10; erwartet = runde(pHIst − zuerst · 1000 / (w · V))
//     saeurebedarf(sicht) → Bruch | undefined; saeureVorschlag({ form, s, volumen }): flüssig Zehntel ml = s · V / 10
//       nach R4.11 kaufmännisch (unter 5 ml 0.1, sonst 0.5), mindestens 0.1 ml; Pulver mg = s · V / 100 kaufmännisch auf
//       10 mg, mindestens 10 mg; ohne s «Noch keine Erfahrung mit Pulver» bzw. «… mit flüssigem pH-Minus»; s = 0
//       «Nachfüllwasser nicht ansäuern» (A4)
//   src/domain/rundgang/nachfuellen.ts
//     nachfuellSaeure(teile, platzId, form, liter (l)); nachfuellVorgang({ …, phMinus?: { ist; soll? } })
//   src/domain/abhakliste/vorgaenge.ts
//     phMinusPosition({ ansatzId, ids, ist, soll?, bezugsvolumenL }) → { id, schritt }; phKorrekturVorgang() mit
//     { form: 'pulver'; sollMg; istMg }
//   src/domain/abhakliste/stand.ts
//     phFormWaehlen(stand, form, jetzt) nur bei aktiver Zeile 12; phMengeAendern(stand, menge, jetzt);
//     standAusSchritten() liest ph_minus_mg
//   src/domain/anlage/gefaess.ts  gefaessAnsicht(): Dosis nur aus den Komponenten, Marker «pH-Minus 2.9 ml» bzw.
//     «pH-Minus Pulver 290 mg» am Verlaufseintrag des Ansatzes
//
// Rechenbeispiele (vom Testentwickler nachgerechnet; Text mit zwei Nachkommastellen nach Entscheid 0052, nicht «6.6»
// wie im Plan):
//   PM-AK1 9 l, pH 6.90 → 6.25 (Δ 0.65): flüssig w 0.1 → Vorschlag 0.1 · 9 · 6.5 = 5.85 ml, zuerst 2.9 ml, erwartet
//     6.90 − 2.9 / 0.9 · 0.1 = 6.578 → 6.58. Pulver w 10 → 10 · 9 · 6.5 = 585 mg, zuerst ⌊292.5 / 10⌋ · 10 = 290 mg,
//     erwartet 6.90 − 290 / 90 · 0.1 = 6.578 → 6.58.
//   PM-AK2 2 l: s 0.2 ml/l → 0.4 ml; s 60 mg/l → 120 mg.
//
// Die neuen Teile fehlen vor der Umsetzung: ph-minus.ts wird je Test dynamisch geladen, neue Exporte bestehender
// Module über eine Typumwandlung angesprochen, damit die Datei als Ganzes läuft und jeder Fall einzeln rot ist.
import { describe, expect, it } from 'vitest';
import { grundwasserEc } from '../../src/domain/abhakliste/rechnung.ts';
import * as standModul from '../../src/domain/abhakliste/stand.ts';
import {
  abhaken,
  abwaehlen,
  mengeAendern,
  standNeu,
  type AblaufStand,
} from '../../src/domain/abhakliste/stand.ts';
import * as vorgaengeModul from '../../src/domain/abhakliste/vorgaenge.ts';
import { kopfVorgang, schrittVorgang, type KopfAngaben } from '../../src/domain/abhakliste/vorgaenge.ts';
import { zeilenAus, type ZeileDef } from '../../src/domain/abhakliste/zeilen.ts';
import { gefaessAnsicht } from '../../src/domain/anlage/gefaess.ts';
import { einstellungenAus, faelligeAufgaben, type Aufgabe } from '../../src/domain/aufgaben.ts';
import { vorgangPruefen, type Schritt, type Vorgang } from '../../src/domain/datenpfad/erfassung.ts';
import type { Kalibrierstand } from '../../src/domain/kalibrierung/stand.ts';
import * as rechnerPh from '../../src/domain/rechner-ph.ts';
import { HERSTELLERDOSIS, neuansatz, type NeuansatzErgebnis } from '../../src/domain/rechner.ts';
import { nachfuellen } from '../../src/domain/rechner-nachfuellen.ts';
import { alsZahl, type Bruch } from '../../src/domain/rechner-zahlen.ts';
import * as nachfuellModul from '../../src/domain/rundgang/nachfuellen.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { ANLAGE_R, platzId, regalTeile, uid, type Teile } from '../fixtures/regal.ts';
import { JETZT as RUNDGANG_JETZT, VOLUMEN_21_L } from '../fixtures/rundgang.ts';
import * as af from './aufgaben-fixture.ts';
import {
  ANLAGE_AT,
  AT_A,
  atlasAufgabenDazu,
  atlasSaatTeile,
  atlasSollwerte,
  PLATZ_AT,
} from './atlas-fixture.ts';

// ---------------------------------------------------------------------------------------------------------------
// Typen des Vertrags (Plan 370 «Verträge»)
// ---------------------------------------------------------------------------------------------------------------

type PhForm = 'fluessig' | 'pulver';
type PhMenge = { form: 'fluessig'; zehntelMl: number } | { form: 'pulver'; mg: number };
type Zeile = Record<string, unknown>;

interface PhMinusModul {
  PH_PRODUKT: Record<PhForm, string>;
  phMengeText(m: PhMenge): string;
  phMengeAusPosition(p: Zeile): PhMenge | undefined;
  istPhMinus(produktId: string): boolean;
}

type PhVorschlag =
  | { art: 'kein' }
  | {
      art: 'vorschlag';
      form: 'fluessig';
      vorschlagMl: Bruch;
      zuerstMl: number;
      erwartet: number;
      text: string;
    }
  | {
      art: 'vorschlag';
      form: 'pulver';
      vorschlagMg: Bruch;
      zuerstMg: number;
      erwartet: number;
      text: string;
    };

type SaeureVorschlag =
  | { art: 'keine_erfahrung'; text: string }
  | { art: 'nicht_ansaeuern'; text: string }
  | { art: 'vorschlag'; menge: PhMenge; text: string };

interface RechnerPhNeu {
  phWirkung(sicht: number | null, form?: PhForm): Bruch;
  phKorrekturVorschlag(e: {
    volumen: number;
    phIst: number;
    phZiel: number;
    w: Bruch;
    form?: PhForm;
    menge?: number;
  }): PhVorschlag;
  saeurebedarf(sicht: number | null | undefined): Bruch | undefined;
  saeureVorschlag(e: { form: PhForm; s: Bruch | undefined; volumen: number }): SaeureVorschlag;
}

interface VorgaengeNeu {
  phMinusPosition(e: {
    ansatzId: string;
    ids: () => string;
    ist: PhMenge;
    soll?: PhMenge;
    bezugsvolumenL: number;
  }): { id: string; schritt: Schritt };
  phKorrekturVorgang(
    e: {
      platzId: string;
      phVorher: number;
      volumenL: number;
      ids: () => string;
    } & ({ sollMl: number; istMl: number } | { form: 'pulver'; sollMg: number; istMg: number }),
    jetzt: Date,
    zeitzone: string,
  ): Vorgang;
}

interface StandNeu {
  phFormWaehlen(stand: AblaufStand, form: PhForm, jetzt: Date): AblaufStand;
  phMengeAendern(stand: AblaufStand, menge: PhMenge, jetzt: Date): AblaufStand;
  standAusSchritten(
    e: {
      platzId: string;
      code: string;
      ansatzId: string;
      defs: readonly ZeileDef[];
      schritte: readonly Zeile[];
      begonnenAm: string;
      volumen: number;
    },
    jetzt: Date,
  ): AblaufStand;
}

interface NachfuellNeu {
  nachfuellSaeure(teile: Teile, platzId: string, form: PhForm, liter: number): SaeureVorschlag;
  nachfuellVorgang(
    e: {
      platzId: string;
      liter: number;
      ergebnis?: ReturnType<typeof nachfuellen>;
      volumenL: number;
      ecErwartet?: number;
      ecWasser?: number;
      phMinus?: { ist: PhMenge; soll?: PhMenge };
    },
    ids: () => string,
    jetzt: Date,
  ): Vorgang;
}

const MODUL = '../../src/domain/ph-minus.ts';
const laden = async (): Promise<PhMinusModul> => (await import(/* @vite-ignore */ MODUL)) as PhMinusModul;
const ph = rechnerPh as unknown as RechnerPhNeu;
const vg = vorgaengeModul as unknown as VorgaengeNeu;
const st = standModul as unknown as StandNeu;
const nf = nachfuellModul as unknown as NachfuellNeu;

const ZONE = 'Europe/Zurich';

function vorschlag(e: Parameters<RechnerPhNeu['phKorrekturVorschlag']>[0]) {
  const r = ph.phKorrekturVorschlag(e);
  if (r.art !== 'vorschlag') throw new Error(`erwartet Vorschlag, erhalten ${r.art}`);
  return r;
}

function pulver(e: Parameters<RechnerPhNeu['phKorrekturVorschlag']>[0]) {
  const r = vorschlag(e);
  expect(r.form, 'Form des Vorschlags').toBe('pulver');
  return r as Extract<PhVorschlag, { form: 'pulver' }>;
}

type Neu = Extract<Schritt, { art: 'neu' }>;
const neue = (v: Vorgang) => v.filter((s): s is Neu => s.art === 'neu');
const felder = (s: Schritt | undefined): Zeile => (s?.art === 'neu' ? s.felder : {});

/** fester ids-Zähler: gleiche Wiederholung, gleiche client_id (TO2) */
function zaehler(praefix = '7a'): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `${praefix}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// 1 und 2: PM-AK1 pH-Korrektur je Form (R4.14)
// ---------------------------------------------------------------------------------------------------------------

describe('PM-AK1 pH-Korrektur flüssig und als Pulver (R4.14, A3)', () => {
  it('PM-AK1 9 l, pH 6.9 → 6.25: flüssig unverändert «zuerst 2.9 ml, erwartet 6.58, nach 15 min nachmessen»', () => {
    const r = vorschlag({ volumen: 900, phIst: 690, phZiel: 625, w: ph.phWirkung(null) });
    expect(r.form).toBe('fluessig');
    if (r.form !== 'fluessig') return;
    expect(alsZahl(r.vorschlagMl)).toBe(58.5);
    expect(r.zuerstMl).toBe(29);
    expect(r.erwartet).toBe(658);
    expect(r.text).toBe('zuerst 2.9 ml, erwartet 6.58, nach 15 min nachmessen');
    // ausdrücklich flüssig: gleich
    const f = vorschlag({
      volumen: 900,
      phIst: 690,
      phZiel: 625,
      w: ph.phWirkung(null, 'fluessig'),
      form: 'fluessig',
    });
    expect(f).toEqual(r);
  });

  it('PM-AK1 9 l, pH 6.9 → 6.25, Pulver mit w 10: Vorschlag 585 mg, «zuerst 290 mg, erwartet 6.58, nach 15 min nachmessen»', () => {
    const r = pulver({
      volumen: 900,
      phIst: 690,
      phZiel: 625,
      w: ph.phWirkung(null, 'pulver'),
      form: 'pulver',
    });
    // der volle Vorschlag bleibt ungerundet (A3)
    expect(alsZahl(r.vorschlagMg)).toBe(585);
    // ⌊585 / 2 / 10⌋ · 10 = 290
    expect(r.zuerstMg).toBe(290);
    // 6.90 − 290 · 1000 / (10 · 900) / 100 = 6.578 → 6.58
    expect(r.erwartet).toBe(658);
    expect(r.text).toBe('zuerst 290 mg, erwartet 6.58, nach 15 min nachmessen');
    expect(r).not.toHaveProperty('vorschlagMl');
    expect(r).not.toHaveProperty('zuerstMl');
  });

  it('PM-AK1 Pulver: «zuerst» auf 10 mg abgerundet, mindestens 10 mg (Issue Punkt 5)', () => {
    const w = ph.phWirkung(null, 'pulver');
    // 1 l, Δ 0.05: Vorschlag 10 · 1 · 0.5 = 5 mg, die Hälfte 2.5 mg → nicht 0, sondern 10 mg; erwartet 6.30 − 0.10
    const klein = pulver({ volumen: 100, phIst: 630, phZiel: 625, w, form: 'pulver' });
    expect(alsZahl(klein.vorschlagMg)).toBe(5);
    expect(klein.zuerstMg).toBe(10);
    expect(klein.erwartet).toBe(620);
    // 10 l, Δ 0.60: Vorschlag 600 mg, die Hälfte 300 mg bleibt; erwartet 6.85 − 300 / 100 · 0.1 = 6.55
    const genau = pulver({ volumen: 1000, phIst: 685, phZiel: 625, w, form: 'pulver' });
    expect(alsZahl(genau.vorschlagMg)).toBe(600);
    expect(genau.zuerstMg).toBe(300);
    expect(genau.erwartet).toBe(655);
    // 10 l, Δ 0.61: Vorschlag 610 mg, die Hälfte 305 mg → 300 mg (abrunden, «höchstens die Hälfte»)
    const ab = pulver({ volumen: 1000, phIst: 686, phZiel: 625, w, form: 'pulver' });
    expect(alsZahl(ab.vorschlagMg)).toBe(610);
    expect(ab.zuerstMg).toBe(300);
    expect(ab.erwartet).toBe(656);
    // 10 l, Δ 0.62: Vorschlag 620 mg, die Hälfte 310 mg liegt auf der Stufe
    expect(pulver({ volumen: 1000, phIst: 687, phZiel: 625, w, form: 'pulver' }).zuerstMg).toBe(310);
    // 10 l, Δ 0.63: die Hälfte 315 mg → 310 mg (nicht kaufmännisch auf 320)
    expect(pulver({ volumen: 1000, phIst: 688, phZiel: 625, w, form: 'pulver' }).zuerstMg).toBe(310);
  });

  it('PM-AK1 Pulver: eine geänderte Menge wird übernommen und rechnet den erwarteten Wert neu', () => {
    const r = pulver({
      volumen: 900,
      phIst: 690,
      phZiel: 625,
      w: ph.phWirkung(null, 'pulver'),
      form: 'pulver',
      menge: 200,
    });
    expect(alsZahl(r.vorschlagMg)).toBe(585);
    expect(r.zuerstMg).toBe(200);
    // 6.90 − 200 / 90 · 0.1 = 6.678 → 6.68
    expect(r.erwartet).toBe(668);
    expect(r.text).toBe('zuerst 200 mg, erwartet 6.68, nach 15 min nachmessen');
  });

  it('PM-AK1 Pulver: pH gleich dem Ziel oder darunter ergibt keinen Vorschlag', () => {
    const w = ph.phWirkung(null, 'pulver');
    expect(ph.phKorrekturVorschlag({ volumen: 900, phIst: 625, phZiel: 625, w, form: 'pulver' })).toEqual({
      art: 'kein',
    });
    expect(ph.phKorrekturVorschlag({ volumen: 900, phIst: 610, phZiel: 625, w, form: 'pulver' })).toEqual({
      art: 'kein',
    });
  });

  it('PM-AK1 Wirkung je Form: Mittel der Sicht, sonst Startwert flüssig 0.1, Pulver 10 (A3)', () => {
    expect(alsZahl(ph.phWirkung(null))).toBe(0.1);
    expect(alsZahl(ph.phWirkung(0.12))).toBe(0.12);
    expect(alsZahl(ph.phWirkung(0.12, 'fluessig'))).toBe(0.12);
    expect(alsZahl(ph.phWirkung(null, 'pulver'))).toBe(10);
    expect(alsZahl(ph.phWirkung(9.2, 'pulver'))).toBe(9.2);
    expect(alsZahl(ph.phWirkung(9.2063, 'pulver'))).toBe(9.2063);
    for (const ungueltig of [0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      expect(alsZahl(ph.phWirkung(ungueltig, 'pulver')), `Sicht ${String(ungueltig)}`).toBe(10);
    // mit w 9.2 statt 10: Vorschlag 9.2 · 9 · 6.5 = 538.2 mg, zuerst ⌊26.91⌋ · 10 = 260 mg
    const r = pulver({
      volumen: 900,
      phIst: 690,
      phZiel: 625,
      w: ph.phWirkung(9.2, 'pulver'),
      form: 'pulver',
    });
    expect(alsZahl(r.vorschlagMg)).toBeCloseTo(538.2, 6);
    expect(r.zuerstMg).toBe(260);
    // 6.90 − 260 / (9.2 · 9) · 0.1 = 6.586 → 6.59
    expect(r.erwartet).toBe(659);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Hilfen ph-minus.ts (Verträge)
// ---------------------------------------------------------------------------------------------------------------

describe('PM-AK5 Menge mit Einheit (ph-minus.ts)', () => {
  it('PM-AK5 phMengeText: flüssig mit einer Nachkommastelle in ml, Pulver ganze mg', async () => {
    const m = await laden();
    expect(m.phMengeText({ form: 'fluessig', zehntelMl: 29 })).toBe('2.9 ml');
    expect(m.phMengeText({ form: 'fluessig', zehntelMl: 4 })).toBe('0.4 ml');
    expect(m.phMengeText({ form: 'fluessig', zehntelMl: 60 })).toBe('6.0 ml');
    expect(m.phMengeText({ form: 'pulver', mg: 290 })).toBe('290 mg');
    expect(m.phMengeText({ form: 'pulver', mg: 10 })).toBe('10 mg');
  });

  it('PM-AK6 phMengeAusPosition: Pulver nur aus mg, flüssig nur aus ml, anderes Produkt undefined', async () => {
    const m = await laden();
    expect(m.PH_PRODUKT).toEqual({ fluessig: 'ph_minus', pulver: 'ph_minus_pulver' });
    expect(
      m.phMengeAusPosition({
        produkt_id: 'ph_minus_pulver',
        soll_ml: 0,
        ist_ml: null,
        soll_mg: 290,
        ist_mg: 280,
      }),
    ).toEqual({ form: 'pulver', mg: 280 });
    expect(
      m.phMengeAusPosition({
        produkt_id: 'ph_minus_pulver',
        soll_ml: 0,
        ist_ml: null,
        soll_mg: 290,
        ist_mg: null,
      }),
    ).toEqual({ form: 'pulver', mg: 290 });
    // Zahlen aus PostgREST als Text
    expect(m.phMengeAusPosition({ produkt_id: 'ph_minus', soll_ml: '2.90', ist_ml: '3.00' })).toEqual({
      form: 'fluessig',
      zehntelMl: 30,
    });
    expect(m.phMengeAusPosition({ produkt_id: 'ph_minus', soll_ml: 2.9, ist_ml: null })).toEqual({
      form: 'fluessig',
      zehntelMl: 29,
    });
    expect(m.phMengeAusPosition({ produkt_id: 'grow', soll_ml: 21, ist_ml: 21 })).toBeUndefined();
    expect(m.istPhMinus('ph_minus')).toBe(true);
    expect(m.istPhMinus('ph_minus_pulver')).toBe(true);
    expect(m.istPhMinus('grow')).toBe(false);
    expect(m.istPhMinus('bloom')).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 3 und 4: PM-AK2 Säurebedarf fürs Nachfüllwasser (R4.13, R4.9, R4.11)
// ---------------------------------------------------------------------------------------------------------------

describe('PM-AK2 Nachfüllwasser ansäuern je Form (R4.13, R4.11, A4)', () => {
  it('PM-AK2 2 l: s flüssig 0.2 ml/l → «Vorschlag 0.4 ml», s Pulver 60 mg/l → «Vorschlag 120 mg»', () => {
    expect(ph.saeureVorschlag({ form: 'fluessig', s: ph.saeurebedarf(0.2), volumen: 200 })).toEqual({
      art: 'vorschlag',
      menge: { form: 'fluessig', zehntelMl: 4 },
      text: 'Vorschlag 0.4 ml',
    });
    expect(ph.saeureVorschlag({ form: 'pulver', s: ph.saeurebedarf(60), volumen: 200 })).toEqual({
      art: 'vorschlag',
      menge: { form: 'pulver', mg: 120 },
      text: 'Vorschlag 120 mg',
    });
  });

  it('PM-AK2 Rundung: Pulver kaufmännisch auf 10 mg, mindestens 10 mg; flüssig nach R4.11, mindestens 0.1 ml', () => {
    const menge = (form: PhForm, s: number, volumen: number) => {
      const r = ph.saeureVorschlag({ form, s: ph.saeurebedarf(s), volumen });
      return r.art === 'vorschlag' ? r.menge : r;
    };
    // 63 mg/l × 2.5 l = 157.5 mg → 160 mg
    expect(menge('pulver', 63, 250)).toEqual({ form: 'pulver', mg: 160 });
    // 62 mg/l × 2.5 l = 155 mg → 160 mg (kaufmännisch: 5 auf)
    expect(menge('pulver', 62, 250)).toEqual({ form: 'pulver', mg: 160 });
    // 61 mg/l × 2.5 l = 152.5 mg → 150 mg
    expect(menge('pulver', 61, 250)).toEqual({ form: 'pulver', mg: 150 });
    // 2 mg/l × 1 l = 2 mg → nicht 0, sondern 10 mg
    expect(menge('pulver', 2, 100)).toEqual({ form: 'pulver', mg: 10 });
    // 3 ml/l × 2 l = 6.0 ml (Stufe 0.5)
    expect(menge('fluessig', 3, 200)).toEqual({ form: 'fluessig', zehntelMl: 60 });
    // 2.6 ml/l × 2 l = 5.2 ml → 5.0 ml; 2.65 ml/l × 2 l = 5.3 ml → 5.5 ml (ab 5 ml auf 0.5, kaufmännisch)
    expect(menge('fluessig', 2.6, 200)).toEqual({ form: 'fluessig', zehntelMl: 50 });
    expect(menge('fluessig', 2.65, 200)).toEqual({ form: 'fluessig', zehntelMl: 55 });
    // 0.23 ml/l × 2 l = 0.46 ml → 0.5 ml (unter 5 ml auf 0.1)
    expect(menge('fluessig', 0.23, 200)).toEqual({ form: 'fluessig', zehntelMl: 5 });
    // 0.02 ml/l × 2 l = 0.04 ml → nicht 0, sondern 0.1 ml (keine Komponente auf 0)
    expect(menge('fluessig', 0.02, 200)).toEqual({ form: 'fluessig', zehntelMl: 1 });
  });

  it('PM-AK2 s = 0 aus Erfahrung: «Nachfüllwasser nicht ansäuern»; ohne s «Noch keine Erfahrung mit …»', () => {
    for (const form of ['fluessig', 'pulver'] as const)
      expect(ph.saeureVorschlag({ form, s: ph.saeurebedarf(0), volumen: 200 })).toEqual({
        art: 'nicht_ansaeuern',
        text: 'Nachfüllwasser nicht ansäuern',
      });
    expect(ph.saeureVorschlag({ form: 'pulver', s: undefined, volumen: 200 })).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit Pulver',
    });
    expect(ph.saeureVorschlag({ form: 'fluessig', s: undefined, volumen: 200 })).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit flüssigem pH-Minus',
    });
  });

  it('PM-AK2 saeurebedarf: fehlend, nicht endlich oder negativ ergibt keinen Wert, 0 bleibt 0', () => {
    expect(ph.saeurebedarf(null)).toBeUndefined();
    expect(ph.saeurebedarf(undefined)).toBeUndefined();
    expect(ph.saeurebedarf(Number.NaN)).toBeUndefined();
    expect(ph.saeurebedarf(Number.POSITIVE_INFINITY)).toBeUndefined();
    expect(ph.saeurebedarf(-0.1)).toBeUndefined();
    const null0 = ph.saeurebedarf(0);
    expect(null0).toBeDefined();
    expect(alsZahl(null0 as Bruch)).toBe(0);
    expect(alsZahl(ph.saeurebedarf(0.2) as Bruch)).toBe(0.2);
    expect(alsZahl(ph.saeurebedarf(60) as Bruch)).toBe(60);
  });
});

/** Regal R mit v_saeurebedarf; 2.3 gehört zu R */
function saeureTeile(zeilen: Zeile[] | undefined): Teile {
  const t = regalTeile(RUNDGANG_JETZT);
  if (zeilen === undefined) delete t['v_saeurebedarf'];
  else t['v_saeurebedarf'] = zeilen;
  return t;
}
const P23 = platzId('2.3');
const ANDERE_ANLAGE = uid('2a', 9);

describe('PM-AK2 ohne Wert der gewählten Form kein Vorschlag (nachfuellSaeure)', () => {
  it('PM-AK2 ohne Wert der gewählten Form kein Vorschlag, auch wenn die andere Form einen hat', () => {
    const nurFluessig = saeureTeile([{ anlage_id: ANLAGE_R, ml_je_l: 0.2, mg_je_l: null }]);
    expect(nf.nachfuellSaeure(nurFluessig, P23, 'fluessig', 2)).toEqual({
      art: 'vorschlag',
      menge: { form: 'fluessig', zehntelMl: 4 },
      text: 'Vorschlag 0.4 ml',
    });
    expect(nf.nachfuellSaeure(nurFluessig, P23, 'pulver', 2)).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit Pulver',
    });

    const nurPulver = saeureTeile([{ anlage_id: ANLAGE_R, ml_je_l: null, mg_je_l: 60 }]);
    expect(nf.nachfuellSaeure(nurPulver, P23, 'fluessig', 2)).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit flüssigem pH-Minus',
    });
    expect(nf.nachfuellSaeure(nurPulver, P23, 'pulver', 2)).toEqual({
      art: 'vorschlag',
      menge: { form: 'pulver', mg: 120 },
      text: 'Vorschlag 120 mg',
    });
    // Liter wirken mit: 2.5 l Pulver 60 mg/l = 150 mg
    expect(nf.nachfuellSaeure(nurPulver, P23, 'pulver', 2.5)).toMatchObject({
      menge: { form: 'pulver', mg: 150 },
    });
  });

  it('PM-AK2 nur die Anlage des Platzes zählt; ohne Teil kein Vorschlag', () => {
    const fremd = saeureTeile([{ anlage_id: ANDERE_ANLAGE, ml_je_l: 0.2, mg_je_l: 60 }]);
    expect(nf.nachfuellSaeure(fremd, P23, 'fluessig', 2).art).toBe('keine_erfahrung');
    expect(nf.nachfuellSaeure(fremd, P23, 'pulver', 2).art).toBe('keine_erfahrung');
    // eigene Zeile nach der fremden: gilt
    const beide = saeureTeile([
      { anlage_id: ANDERE_ANLAGE, ml_je_l: 0.5, mg_je_l: 90 },
      { anlage_id: ANLAGE_R, ml_je_l: 0.2, mg_je_l: 60 },
    ]);
    expect(nf.nachfuellSaeure(beide, P23, 'pulver', 2)).toMatchObject({ menge: { form: 'pulver', mg: 120 } });
    expect(nf.nachfuellSaeure(saeureTeile(undefined), P23, 'fluessig', 2)).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit flüssigem pH-Minus',
    });
    expect(nf.nachfuellSaeure(saeureTeile([]), P23, 'pulver', 2).art).toBe('keine_erfahrung');
    // s = 0 aus Erfahrung
    expect(
      nf.nachfuellSaeure(saeureTeile([{ anlage_id: ANLAGE_R, ml_je_l: 0, mg_je_l: 0 }]), P23, 'pulver', 2),
    ).toEqual({ art: 'nicht_ansaeuern', text: 'Nachfüllwasser nicht ansäuern' });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 5: PM-AK6 Positionen und Schritte: mg nie in ml
// ---------------------------------------------------------------------------------------------------------------

const ANSATZ = '29000000-0000-4000-8000-000000000001';
const PLATZ = '2b000000-0000-4000-8000-000000000005';

describe('PM-AK6 Positionen: mg nie in ml (Konzept 11.4)', () => {
  it('PM-AK6 phMinusPosition Pulver: Produkt ph_minus_pulver, soll_ml 0, soll_mg und ist_mg, kein Schlüssel ist_ml', () => {
    const ids = zaehler();
    const p = vg.phMinusPosition({
      ansatzId: ANSATZ,
      ids,
      ist: { form: 'pulver', mg: 290 },
      soll: { form: 'pulver', mg: 290 },
      bezugsvolumenL: 9,
    });
    expect(p.schritt).toEqual({
      art: 'neu',
      tabelle: 'ansatz_position',
      felder: {
        id: p.id,
        client_id: p.id,
        ansatz_id: ANSATZ,
        produkt_id: 'ph_minus_pulver',
        soll_ml: 0,
        soll_mg: 290,
        ist_mg: 290,
        bezugsvolumen_l: 9,
      },
    });
    expect('ist_ml' in felder(p.schritt)).toBe(false);
  });

  it('PM-AK6 phMinusPosition flüssig: Produkt ph_minus in ml, ohne Schlüssel soll_mg und ist_mg', () => {
    const p = vg.phMinusPosition({
      ansatzId: ANSATZ,
      ids: zaehler(),
      ist: { form: 'fluessig', zehntelMl: 29 },
      soll: { form: 'fluessig', zehntelMl: 29 },
      bezugsvolumenL: 9,
    });
    expect(felder(p.schritt)).toEqual({
      id: p.id,
      client_id: p.id,
      ansatz_id: ANSATZ,
      produkt_id: 'ph_minus',
      soll_ml: 2.9,
      ist_ml: 2.9,
      bezugsvolumen_l: 9,
    });
    expect('soll_mg' in felder(p.schritt)).toBe(false);
    expect('ist_mg' in felder(p.schritt)).toBe(false);
  });

  it('PM-AK6 phMinusPosition: Soll einer anderen Form oder ohne Soll ergibt 0', () => {
    const pul = vg.phMinusPosition({
      ansatzId: ANSATZ,
      ids: zaehler(),
      ist: { form: 'pulver', mg: 120 },
      soll: { form: 'fluessig', zehntelMl: 4 },
      bezugsvolumenL: 2,
    });
    expect(felder(pul.schritt)).toMatchObject({
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      soll_mg: 0,
      ist_mg: 120,
    });
    const fl = vg.phMinusPosition({
      ansatzId: ANSATZ,
      ids: zaehler(),
      ist: { form: 'fluessig', zehntelMl: 4 },
      bezugsvolumenL: 2,
    });
    expect(felder(fl.schritt)).toMatchObject({
      produkt_id: 'ph_minus',
      soll_ml: 0,
      ist_ml: 0.4,
      bezugsvolumen_l: 2,
    });
    expect('soll_mg' in felder(fl.schritt)).toBe(false);
  });

  it('PM-AK6 phKorrekturVorgang mit Pulver: Kopf ph_korrektur, danach die Position Pulver in mg', () => {
    // Di 12.1.2027 18:00 Zürich
    const jetzt = new Date('2027-01-12T17:00:00.000Z');
    const v = vg.phKorrekturVorgang(
      {
        platzId: PLATZ,
        phVorher: 690,
        volumenL: 9,
        form: 'pulver',
        sollMg: 290,
        istMg: 290,
        ids: zaehler('7b'),
      },
      jetzt,
      ZEITZONE,
    );
    expect(vorgangPruefen(v)).toEqual([]);
    const [kopf, pos, ...rest] = neue(v);
    expect(rest).toEqual([]);
    expect(kopf?.tabelle).toBe('naehrloesungsansatz');
    expect(kopf?.felder).toMatchObject({
      typ: 'ph_korrektur',
      ph_vorher: 6.9,
      volumen_l: 9,
      ist_ersteinstellung: false,
    });
    expect(Date.parse(String(kopf?.felder['timer_ende']))).toBe(jetzt.getTime() + 15 * 60_000);
    expect(pos?.tabelle).toBe('ansatz_position');
    expect(pos?.felder).toMatchObject({
      ansatz_id: kopf?.felder['id'],
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      soll_mg: 290,
      ist_mg: 290,
      bezugsvolumen_l: 9,
    });
    expect('ist_ml' in (pos?.felder ?? {})).toBe(false);

    // flüssig wie bisher, ohne mg-Schlüssel (Bestand und alte Datenbank, Plan Entscheid 3)
    const fl = neue(
      vg.phKorrekturVorgang(
        { platzId: PLATZ, phVorher: 690, volumenL: 9, sollMl: 29, istMl: 29, ids: zaehler('7c') },
        jetzt,
        ZEITZONE,
      ),
    )[1];
    expect(fl?.felder).toMatchObject({ produkt_id: 'ph_minus', soll_ml: 2.9, ist_ml: 2.9 });
    expect('soll_mg' in (fl?.felder ?? {})).toBe(false);
    expect('ist_mg' in (fl?.felder ?? {})).toBe(false);
  });

  it('PM-AK6 nachfuellVorgang mit pH-Minus Pulver: vierte Position ph_minus_pulver mit bezugsvolumen_l = Liter', () => {
    const ergebnis = ak2(120);
    const v = nf.nachfuellVorgang(
      {
        platzId: platzId('2.1'),
        liter: 2,
        ergebnis,
        volumenL: VOLUMEN_21_L,
        phMinus: { ist: { form: 'pulver', mg: 120 } },
      },
      zaehler('7d'),
      RUNDGANG_JETZT,
    );
    expect(vorgangPruefen(v)).toEqual([]);
    const kopf = neue(v).find((s) => s.tabelle === 'naehrloesungsansatz');
    const positionen = neue(v).filter((s) => s.tabelle === 'ansatz_position');
    expect(positionen).toHaveLength(4);
    expect(positionen.map((p) => p.felder['produkt_id']).sort()).toEqual([
      'bloom',
      'grow',
      'micro_hard_water',
      'ph_minus_pulver',
    ]);
    const saeure = positionen.find((p) => p.felder['produkt_id'] === 'ph_minus_pulver');
    // ohne Vorschlag Soll 0 (A7)
    expect(saeure?.felder).toMatchObject({
      ansatz_id: kopf?.felder['id'],
      soll_ml: 0,
      soll_mg: 0,
      ist_mg: 120,
      bezugsvolumen_l: 2,
    });
    expect('ist_ml' in (saeure?.felder ?? {})).toBe(false);

    // mit Vorschlag als Soll
    const mitSoll = neue(
      nf.nachfuellVorgang(
        {
          platzId: platzId('2.1'),
          liter: 2,
          ergebnis,
          volumenL: VOLUMEN_21_L,
          phMinus: { ist: { form: 'pulver', mg: 130 }, soll: { form: 'pulver', mg: 120 } },
        },
        zaehler('7e'),
        RUNDGANG_JETZT,
      ),
    ).find((s) => s.felder['produkt_id'] === 'ph_minus_pulver');
    expect(mitSoll?.felder).toMatchObject({ soll_ml: 0, soll_mg: 120, ist_mg: 130 });

    // flüssig 0.4 ml: ph_minus in ml, ohne mg-Schlüssel
    const fluessig = neue(
      nf.nachfuellVorgang(
        {
          platzId: platzId('2.1'),
          liter: 2,
          ergebnis,
          volumenL: VOLUMEN_21_L,
          phMinus: { ist: { form: 'fluessig', zehntelMl: 4 }, soll: { form: 'fluessig', zehntelMl: 4 } },
        },
        zaehler('7f'),
        RUNDGANG_JETZT,
      ),
    ).find((s) => s.felder['produkt_id'] === 'ph_minus');
    expect(fluessig?.felder).toMatchObject({ soll_ml: 0.4, ist_ml: 0.4, bezugsvolumen_l: 2 });
    expect('soll_mg' in (fluessig?.felder ?? {})).toBe(false);
  });

  it('PM-AK6 nachfuellVorgang ohne Menge pH-Minus: drei Positionen wie bisher; «nur Wasser» mit Pulver: nur pH-Minus', () => {
    const ergebnis = ak2(120);
    const basis = { platzId: platzId('2.1'), liter: 2, ergebnis, volumenL: VOLUMEN_21_L };
    const ohne = neue(nf.nachfuellVorgang(basis, zaehler('70'), RUNDGANG_JETZT));
    expect(ohne.filter((s) => s.tabelle === 'ansatz_position')).toHaveLength(3);
    const null0 = neue(
      nf.nachfuellVorgang(
        { ...basis, phMinus: { ist: { form: 'pulver', mg: 0 } } },
        zaehler('71'),
        RUNDGANG_JETZT,
      ),
    );
    expect(null0.filter((s) => s.tabelle === 'ansatz_position')).toHaveLength(3);
    // EC 1.60: Zähler negativ → nur Wasser (nachfuellen-gefaess.test.ts); die Säure gehört trotzdem dazu (A)
    const nurWasser = ak2(160);
    expect(nurWasser.nurWasser).toBe(true);
    const wasser = neue(
      nf.nachfuellVorgang(
        { ...basis, ergebnis: nurWasser, phMinus: { ist: { form: 'pulver', mg: 120 } } },
        zaehler('72'),
        RUNDGANG_JETZT,
      ),
    ).filter((s) => s.tabelle === 'ansatz_position');
    expect(wasser.map((s) => s.felder['produkt_id'])).toEqual(['ph_minus_pulver']);
  });
});

/** Rechenbeispiel GR-AK2 aus nachfuellen-gefaess.test.ts: V 8 l, V2 2 l, Wasser 0.50, k 0.3, Wachstum */
const ak2 = (ec1: number) =>
  nachfuellen({
    volumen: 800,
    nachgefuellt: 200,
    ec1,
    ecWasser: 50,
    zielbereich: { min: 110, max: 150 },
    k: { grow: 300, micro_hard_water: 300, bloom: 300 },
    dosis: HERSTELLERDOSIS.wachstum,
    dAnsatz: 360,
    istStation: false,
    ueberHerstellerdosisBestaetigt: false,
  });

// ---------------------------------------------------------------------------------------------------------------
// Zeile 12 des Lösungswechsels (R4.6): Fixture wie abhakliste-vorgaenge.test.ts (9 l, Wachstum, k 0.3)
// ---------------------------------------------------------------------------------------------------------------

// 12.1.2027 18:30 Zürich
const T0 = new Date('2027-01-12T17:30:00.000Z');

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

const GUELTIG: Kalibrierstand = {
  art: 'gueltig',
  letzte: '2027-01-11T07:00:00.000Z',
  faelligAm: '2027-01-31',
};

function defs(): ZeileDef[] {
  return zeilenAus(
    {
      rechnung: rechnung(),
      ersterAnsatz: false,
      volumen: 900,
      kalibrierung: GUELTIG,
      festeTermine: ['2027-01-31'],
      phZiel: 625,
    },
    T0,
    ZEITZONE,
  );
}

const KOPF: KopfAngaben = {
  volumen: 900,
  pflanzungIds: ['33000000-0000-4000-8000-000000000001'],
  schnappschuss: { zielbereich: { ph_min: 6.0, ph_max: 6.5, ec_min: 1.0, ec_max: 1.4 }, betriebsart: 'dwc' },
  ecWasser: 50,
  rechnung: rechnung(),
  messgeraetId: '23000000-0000-4000-8000-000000000001',
};

const zeitNach = (nr: number) => {
  // Timerzeilen 11, 13, 16 erst nach 15 min; sonst je eine Minute
  let t = T0.getTime();
  for (let i = 1; i <= nr; i += 1) t += (i === 11 || i === 13 || i === 16 ? 16 : 1) * 60_000;
  return new Date(t);
};

function haken(s: AblaufStand, nr: number): AblaufStand {
  const neu = abhaken(s, nr, zeitNach(nr));
  if (neu.zeilen.find((z) => z.nr === nr)?.erledigtAm === undefined)
    throw new Error(`Zeile ${nr} nicht abgehakt`);
  return neu;
}

/** Zeilen 0 bis 11 abgehakt, Kopf geschrieben: Zeile 12 ist aktiv */
function bisZeile12(ids: () => string): AblaufStand {
  let s = standNeu({ platzId: PLATZ, code: 'R-2.3', ansatzId: ANSATZ, defs: defs() }, T0);
  for (let nr = 0; nr <= 11; nr += 1) {
    if (!s.zeilen.some((z) => z.nr === nr)) continue;
    s = haken(s, nr);
    if (nr < 4) continue;
    s = (nr === 4 ? kopfVorgang(s, KOPF, ids) : schrittVorgang(s, nr, ids)).stand;
  }
  if (s.zeilen.find((z) => z.erledigtAm === undefined)?.nr !== 12) throw new Error('Zeile 12 nicht aktiv');
  return s;
}

const zeile12 = (s: AblaufStand) => (s.zeilen.find((z) => z.nr === 12) ?? {}) as Zeile;

describe('PM-AK6 Zeile 12 je Form (R4.6, A10)', () => {
  it('PM-AK6 Zeile 12 Pulver 540 mg: Schritt ph_minus_mg 540 und ph_minus_ml null, Position ph_minus_pulver', () => {
    const ids = zaehler();
    let s = bisZeile12(ids);
    s = st.phMengeAendern(s, { form: 'pulver', mg: 540 }, zeitNach(12));
    expect(zeile12(s)).toMatchObject({ phForm: 'pulver', istMg: 540 });
    expect(zeile12(s)['istMl']).toBeUndefined();
    s = haken(s, 12);
    const v = neue(schrittVorgang(s, 12, ids).vorgang);
    expect(v.map((x) => x.tabelle)).toEqual(['ansatz_position', 'ansatz_schritt']);
    expect(v[0]?.felder).toMatchObject({
      ansatz_id: ANSATZ,
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_mg: 540,
      bezugsvolumen_l: 9,
    });
    expect('ist_ml' in (v[0]?.felder ?? {})).toBe(false);
    expect(v[1]?.felder).toMatchObject({
      nr: 12,
      schritt: 'ph_einstellen',
      ph_minus_ml: null,
      ph_minus_mg: 540,
      soll_ml: null,
      ist_ml: null,
    });
  });

  it('PM-AK6 Zeile 12 Pulver abwählen: die Menge ist weg, die Form bleibt', () => {
    const gehakt = haken(
      st.phMengeAendern(bisZeile12(zaehler()), { form: 'pulver', mg: 540 }, zeitNach(12)),
      12,
    );
    expect(zeile12(gehakt)).toMatchObject({ phForm: 'pulver', istMg: 540 });
    const z = zeile12(abwaehlen(gehakt, 12, zeitNach(12)));
    expect(z['erledigtAm']).toBeUndefined();
    expect(z['istMg']).toBeUndefined();
    expect(z['phForm']).toBe('pulver');
  });

  it('PM-AK6 Zeile 12 flüssig: Schritt ph_minus_ml ohne Schlüssel ph_minus_mg, Position ph_minus in ml', () => {
    const ids = zaehler();
    let s = st.phMengeAendern(bisZeile12(ids), { form: 'fluessig', zehntelMl: 18 }, zeitNach(12));
    expect(zeile12(s)).toMatchObject({ phForm: 'fluessig', istMl: 18 });
    expect(zeile12(s)['istMg']).toBeUndefined();
    s = haken(s, 12);
    const v = neue(schrittVorgang(s, 12, ids).vorgang);
    expect(v[0]?.felder).toMatchObject({ produkt_id: 'ph_minus', ist_ml: 1.8, soll_ml: 0 });
    expect('ist_mg' in (v[0]?.felder ?? {})).toBe(false);
    expect(v[1]?.felder).toMatchObject({ nr: 12, ph_minus_ml: 1.8 });
    expect('ph_minus_mg' in (v[1]?.felder ?? {})).toBe(false);
  });

  it('PM-AK6 Form wählen löscht die Menge; Pulver ohne Menge schreibt ph_minus_mg 0 ohne Position (A10)', () => {
    const ids = zaehler();
    let s = mengeAendern(bisZeile12(ids), 12, 10, zeitNach(12));
    s = st.phFormWaehlen(s, 'pulver', zeitNach(12));
    expect(zeile12(s)['phForm']).toBe('pulver');
    expect(zeile12(s)['istMl']).toBeUndefined();
    expect(zeile12(s)['istMg']).toBeUndefined();
    s = haken(s, 12);
    const v = neue(schrittVorgang(s, 12, ids).vorgang);
    expect(v.map((x) => x.tabelle)).toEqual(['ansatz_schritt']);
    expect(v[0]?.felder).toMatchObject({ nr: 12, ph_minus_ml: null, ph_minus_mg: 0 });
    // zurück auf flüssig: Menge wieder leer
    const z = st.phFormWaehlen(
      st.phMengeAendern(bisZeile12(zaehler()), { form: 'pulver', mg: 540 }, zeitNach(12)),
      'fluessig',
      zeitNach(12),
    );
    expect(zeile12(z)).toMatchObject({ phForm: 'fluessig' });
    expect(zeile12(z)['istMg']).toBeUndefined();
    expect(zeile12(z)['istMl']).toBeUndefined();
  });

  it('PM-AK6 Form wählen und Menge ändern nur bei aktiver Zeile 12', () => {
    let s = standNeu({ platzId: PLATZ, code: 'R-2.3', ansatzId: ANSATZ, defs: defs() }, T0);
    for (const nr of [0, 1, 2]) s = haken(s, nr);
    // Zeile 4 ist aktiv
    expect(st.phFormWaehlen(s, 'pulver', zeitNach(3))).toEqual(s);
    expect(st.phMengeAendern(s, { form: 'pulver', mg: 540 }, zeitNach(3))).toEqual(s);
    // ungültige Menge: unverändert
    const z12 = bisZeile12(zaehler());
    expect(st.phMengeAendern(z12, { form: 'pulver', mg: -10 }, zeitNach(12))).toEqual(z12);
  });

  it('PM-AK6 alter lokaler Stand ohne phForm mit istMl 20 schreibt flüssig 2.0 ml', () => {
    const ids = zaehler();
    // alter Stand: nur mengeAendern() wie vor #370, durch JSON (IndexedDB)
    let s = JSON.parse(JSON.stringify(mengeAendern(bisZeile12(ids), 12, 20, zeitNach(12)))) as AblaufStand;
    expect(zeile12(s)['phForm']).toBeUndefined();
    s = haken(s, 12);
    const v = neue(schrittVorgang(s, 12, ids).vorgang);
    expect(v[0]?.felder).toMatchObject({ produkt_id: 'ph_minus', ist_ml: 2.0 });
    expect(v[1]?.felder).toMatchObject({ nr: 12, ph_minus_ml: 2.0 });
    expect('ph_minus_mg' in (v[1]?.felder ?? {})).toBe(false);
  });

  it('PM-AK6 Stand aus dem Bündel erkennt Pulver an ph_minus_mg (A10)', () => {
    const zeiten = Array.from({ length: 13 }, (_, nr) => zeitNach(nr).toISOString());
    const schritte = defs()
      .filter((d) => d.nr <= 12)
      .map((d) => ({
        client_id: uid('7a', 100 + d.nr),
        nr: d.nr,
        schritt: d.schritt,
        erledigt_am: zeiten[d.nr] ?? null,
        storniert_am: null,
        soll_ml: d.nr === 12 ? null : (d.sollMl ?? 0) / 10,
        ist_ml: d.nr === 12 ? null : (d.sollMl ?? 0) / 10,
        ph_minus_ml: null,
        ph_minus_mg: d.nr === 12 ? 540 : null,
      }));
    const s = st.standAusSchritten(
      {
        platzId: PLATZ,
        code: 'R-2.3',
        ansatzId: ANSATZ,
        defs: defs(),
        schritte,
        begonnenAm: zeiten[1] as string,
        volumen: 900,
      },
      zeitNach(13),
    );
    expect(zeile12(s)).toMatchObject({ phForm: 'pulver', istMg: 540 });
    expect(zeile12(s)['istMl']).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 6: PM-AK6 Bündel ohne neue Spalten
// ---------------------------------------------------------------------------------------------------------------

describe('PM-AK6 Bündel ohne neue Spalten (alte Datenbank, altes Bündel)', () => {
  it('PM-AK6 v_ph_wirkung nur mit der ml-Spalte: Pulver rechnet mit dem Startwert 10', () => {
    const sicht: Zeile = { wirkung_ml_je_l_je_0_1: 0.12 };
    const roh = sicht['wirkung_mg_je_l_je_0_1'] as number | null | undefined;
    // die Spalte fehlt: undefined wie null
    expect(alsZahl(ph.phWirkung(roh as number | null, 'pulver'))).toBe(10);
    expect(alsZahl(ph.phWirkung(sicht['wirkung_ml_je_l_je_0_1'] as number, 'fluessig'))).toBe(0.12);
  });

  it('PM-AK6 v_saeurebedarf ohne Spalte mg_je_l oder ohne Teil: Pulver ohne Erfahrung', () => {
    const alt = saeureTeile([{ anlage_id: ANLAGE_R, ml_je_l: 0.2 }]);
    expect(nf.nachfuellSaeure(alt, P23, 'pulver', 2)).toEqual({
      art: 'keine_erfahrung',
      text: 'Noch keine Erfahrung mit Pulver',
    });
    expect(nf.nachfuellSaeure(alt, P23, 'fluessig', 2)).toMatchObject({
      menge: { form: 'fluessig', zehntelMl: 4 },
    });
    expect(nf.nachfuellSaeure(saeureTeile(undefined), P23, 'pulver', 2).art).toBe('keine_erfahrung');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 7: PM-AK5 Verlauf und Dosis in der Maske «Gefäss»
// ---------------------------------------------------------------------------------------------------------------

const GEFAESS_JETZT = new Date('2026-12-10T08:00:00Z');

/** Regal R: Neuansatz 2.3 vor 12 Tagen; dazu eine pH-Korrektur am 9.12. mit einer Position */
function mitKorrektur(position: Zeile | undefined): Teile {
  const t = regalTeile(GEFAESS_JETZT);
  (t['naehrloesungsansatz'] ??= []).push({
    id: 'ph-1',
    platz_id: P23,
    typ: 'ph_korrektur',
    status: 'abgeschlossen',
    begonnen_am: '2026-12-09T08:00:00Z',
    gilt_ab: '2026-12-09T08:00:00Z',
    volumen_l: 9,
    schnappschuss: {},
    storniert_am: null,
  });
  if (position)
    (t['ansatz_position'] ??= []).push({
      id: uid('7a', 900),
      ansatz_id: 'ph-1',
      bezugsvolumen_l: 9,
      storniert_am: null,
      ...position,
    });
  return t;
}

const markerVon = (t: Teile, typ: string) =>
  gefaessAnsicht(t, 'R-2.3', GEFAESS_JETZT, ZONE)?.verlauf.find((v) => v.marker[0] === typ)?.marker;

describe('PM-AK5 Verlauf zeigt Pulver in mg und flüssig in ml (Maske «Gefäss»)', () => {
  it('PM-AK5 Verlauf: pH-Korrektur mit Pulver 290 mg «pH-Minus Pulver 290 mg», flüssig 2.9 ml «pH-Minus 2.9 ml»', () => {
    const pul = mitKorrektur({
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_ml: null,
      soll_mg: 290,
      ist_mg: 290,
    });
    expect(markerVon(pul, 'pH-Korrektur')).toEqual(['pH-Korrektur', 'pH-Minus Pulver 290 mg']);
    const fl = mitKorrektur({ produkt_id: 'ph_minus', soll_ml: 2.9, ist_ml: 2.9 });
    expect(markerVon(fl, 'pH-Korrektur')).toEqual(['pH-Korrektur', 'pH-Minus 2.9 ml']);
    // Ist vor Soll
    const ist = mitKorrektur({
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_ml: null,
      soll_mg: 290,
      ist_mg: 250,
    });
    expect(markerVon(ist, 'pH-Korrektur')).toEqual(['pH-Korrektur', 'pH-Minus Pulver 250 mg']);
    // ohne Position oder storniert: nur der Typ
    expect(markerVon(mitKorrektur(undefined), 'pH-Korrektur')).toEqual(['pH-Korrektur']);
    const storniert = mitKorrektur({
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_ml: null,
      soll_mg: 290,
      ist_mg: 290,
      storniert_am: '2026-12-09T09:00:00Z',
    });
    expect(markerVon(storniert, 'pH-Korrektur')).toEqual(['pH-Korrektur']);
  });

  it('PM-AK5 Dosis je Komponente ohne Zeile für pH-Minus Pulver; der Neuansatz trägt die Menge im Verlauf', () => {
    const t = regalTeile(GEFAESS_JETZT);
    const ansatzId = (t['naehrloesungsansatz']?.[0] as Zeile)['id'];
    (t['ansatz_position'] ??= []).push({
      id: uid('7a', 901),
      ansatz_id: ansatzId,
      produkt_id: 'ph_minus_pulver',
      soll_ml: 0,
      ist_ml: null,
      soll_mg: 0,
      ist_mg: 540,
      bezugsvolumen_l: 9,
      storniert_am: null,
    });
    (t['produkt'] ??= []).push({ produkt_id: 'ph_minus_pulver', name: 'pH- Powder' });
    const a = gefaessAnsicht(t, 'R-2.3', GEFAESS_JETZT, ZONE);
    expect(a?.dosis).toEqual([
      { komponente: 'Grow', mlProL: '2.33' },
      { komponente: 'Micro', mlProL: '1.56' },
      { komponente: 'Bloom', mlProL: '0.78' },
    ]);
    expect(a?.verlauf.find((v) => v.marker[0] === 'Ansatz')?.marker).toEqual([
      'Ansatz',
      'pH-Minus Pulver 540 mg',
    ]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 8: Rückfall von v_ec_wasser (Plan 369 A1, Entscheid 0051 «Umsetzung»; Migration Punkt 7)
// ---------------------------------------------------------------------------------------------------------------

const GW_JETZT = new Date('2027-01-12T08:00:00.000Z');
const wasserTeile = (wasser: Zeile[]): Teile => {
  const t = atlasSollwerte(atlasSaatTeile(GW_JETZT));
  t['v_ec_wasser'] = wasser;
  return t;
};

describe('GR-AK6 Rückfall der Sicht v_ec_wasser (Herkunft andere_anlage)', () => {
  it('GR-AK6 Rückfall der Sicht: eigene Zeile andere_anlage mit Quellzeile messung → Wert der Quelle, Quelle andere_anlage', () => {
    const t = wasserTeile([
      { anlage_id: ANLAGE_AT, ec: 0.4, gemessen_am: '2027-01-03T08:00:00Z', herkunft: 'andere_anlage' },
      { anlage_id: ANLAGE_R, ec: 0.4, gemessen_am: '2027-01-03T08:00:00Z', herkunft: 'messung' },
    ]);
    expect(grundwasserEc(t, PLATZ_AT)).toEqual({
      wert: 40,
      quelle: 'andere_anlage',
      gemessenAm: '2027-01-03T08:00:00Z',
    });
    // R misst selbst
    expect(grundwasserEc(t, platzId('2.3'))).toMatchObject({ wert: 40, quelle: 'eigene' });
  });

  it('GR-AK6 Rückfall der Sicht ohne Quellzeile (Bündel nur mit der eigenen Zeile): derselbe Wert, Quelle andere_anlage', () => {
    const t = wasserTeile([
      { anlage_id: ANLAGE_AT, ec: 0.4, gemessen_am: '2027-01-03T08:00:00Z', herkunft: 'andere_anlage' },
    ]);
    expect(grundwasserEc(t, PLATZ_AT)).toEqual({
      wert: 40,
      quelle: 'andere_anlage',
      gemessenAm: '2027-01-03T08:00:00Z',
    });
  });
});

const faellig = (t: af.Teile, jetzt = af.JETZT) => faelligeAufgaben(t, einstellungenAus(t), jetzt, af.ZONE);
const grundwasser = (l: readonly Aufgabe[]) => l.filter((a) => (a.typ as string) === 'grundwasser_messen');

describe('GR-AK8 Erinnerung mit Rückfall der Sicht', () => {
  it('GR-AK8 grundwasserMessen: R messung und AT andere_anlage zur gleichen Zeit → genau eine Aufgabe mit Anlage R', () => {
    const t = af.leer();
    atlasAufgabenDazu(t);
    af.messstelleDazu(t, 'R-W');
    af.kalibrierungDazu(t, af.zh('2027-01-11'));
    af.fertig(t);
    // 14.10.2026 09:00 Zürich: genau 90 Tage vor dem 12.1. → heute fällig
    t['v_ec_wasser'] = [
      {
        anlage_id: AT_A.anlage,
        ec: 0.45,
        gemessen_am: '2026-10-14T07:00:00.000Z',
        herkunft: 'andere_anlage',
      },
      { anlage_id: af.ANLAGE.R, ec: 0.45, gemessen_am: '2026-10-14T07:00:00.000Z', herkunft: 'messung' },
    ];
    expect(grundwasser(faellig(t)).map((a) => a.schluessel)).toEqual([
      `grundwasser_messen|${af.ANLAGE.R}|2027-01-12`,
    ]);
    // umgekehrte Reihenfolge der Zeilen: gleich
    t['v_ec_wasser'] = [...(t['v_ec_wasser'] ?? [])].reverse();
    expect(grundwasser(faellig(t)).map((a) => a.schluessel)).toEqual([
      `grundwasser_messen|${af.ANLAGE.R}|2027-01-12`,
    ]);
  });
});
