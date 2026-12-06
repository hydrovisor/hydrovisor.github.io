// Anlage Atlas, Befunde des Prüfers Fachlogik in Runde 1 (Issue #327, Plan 327 AK-Tabelle AT-AK2, AT-AK3, AT-AK4,
// AT-AK7; Konzept v1.15 5.4, 5.8, R2.2, R9.3, E46; Entscheid 0043). Injizierte Uhr Di 12.1.2027 09:00 Zürich,
// Europe/Zurich. Teile aus tests/unit/atlas-fixture.ts (Regal R mit Boxen und Anlage AT ohne Box, Satz je Loch mit
// Ortsereignis verschieben ohne Herkunft, keine Reservierung). Keine Personendaten.
//
// Vertrag (Auftrag Runde 1):
// 1. aenderungPruefen(): 40 mm nur in einer Anlage mit direktsaat_je_loch (Verstoss feld 'topfgroesse'), 50 und 80
//    überall; erfassenPruefen(): 40 mm auch dort nur ohne feste Dosis.
// 2. wiederherstellenVorgang(): ist das Loch inzwischen neu besät, kein Vorgang und ein Hinweis mit «Loch n» und
//    «belegt».
// 3. saatVorschlag() mit Ziel je Loch vor der Lochwahl: Direktsaat ohne Box, ohne Stationsvorschau und ohne Hinweis
//    «ohne Umsetzen»; saatEingabePruefen() lehnt die Eingabe weiter ab (feld 'ziel').
// 4. pflanzenVerlauf(): verschieben ohne Herkunft = «Gesät in Loch n», mit Herkunft «Verschoben».
// 5. keimZusammenfassung(): Nachsäen mit dem Topf aus v_pflanzung_zustand.netztopf_id.
// 6. rundgangAnlage(): gewählte Anlage, sonst die Hauptanlage.
// 7. zaehlendeFuerPassung(): Keimlings-Regel nach der Phase am Stichtag (phaseAm), nicht nach der Phase heute.
import { describe, expect, it } from 'vitest';
import { aenderungPruefen } from '../../src/domain/anlage/aendern.ts';
import { erfassenPruefen, type ErfassenEingabe } from '../../src/domain/anlage/erfassen.ts';
import { pflanzenVerlauf } from '../../src/domain/phasen/ende.ts';
import { phaseAm } from '../../src/domain/phasen/prognose.ts';
import { keimZusammenfassung, wiederherstellenVorgang } from '../../src/domain/pflanzung/keimung.ts';
import {
  saatEingabePruefen,
  saatVorschlag,
  type SaatEingabe,
  type SatzEingabe,
} from '../../src/domain/pflanzung/saeen.ts';
import { rundgangAnlage } from '../../src/domain/rundgang/plan.ts';
import { ZEITZONE } from '../../src/domain/zeit.ts';
import { zaehlendePflanzungen } from '../../src/domain/zielbereich.ts';
import { zaehlendeFuerPassung } from '../../src/domain/zielbereich-passung.ts';
import { ANLAGE_R, deckelId, leeresRegal, platzId, uid, vereinen, type Teile } from '../fixtures/regal.ts';
import {
  ANLAGE_AT,
  atlasSaatTeile,
  atlasSatz,
  atlasSatzId,
  atlasSollwerte,
  atlasTeile,
  BEREICH_AT,
  DECKEL_ATLAS,
  MODELL_ATLAS,
  PLATZ_AT,
  SORTE_GENOVESER,
  SORTE_MOOSKRAUSE,
} from './atlas-fixture.ts';

const Z = ZEITZONE;
/** Di 12.1.2027 09:00 Zürich */
const JETZT = new Date('2027-01-12T08:00:00Z');
const HEUTE = '2027-01-12';
/** Text des Hinweises «ohne Umsetzen» in saeen.ts (HINWEIS_OHNE_UMSETZEN, nicht exportiert) */
const HINWEIS_OHNE_UMSETZEN = 'Umsetzdatum fehlt in der Wissensbasis, Ziel später';

const folge = (praefix: string) => {
  let n = 0;
  return () => uid(praefix, ++n);
};
const topfgroesse = (l: readonly { feld: string }[]) => l.filter((v) => v.feld === 'topfgroesse');

// ---------------------------------------------------------------------------------------------------------------
// 1. Topfgrösse 40 mm beim Ändern und mit fester Dosis (R9.3)
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK2 Topfgrösse 40 mm beim Ändern (R9.3, Plan 327 A6)', () => {
  it('AT-AK2 Deckel «Atlas 17» auf einem Regal-Gefäss: Verstoss topfgroesse', () => {
    const t = atlasSaatTeile(JETZT);
    // R-1.2 (DWC, D1 80 mm, ohne Pflanzen) und R-3.1 (Kratky, D3 50 mm)
    for (const kennung of ['1.2', '3.1']) {
      const v = aenderungPruefen(t, platzId(kennung), { deckeltypId: DECKEL_ATLAS });
      expect(topfgroesse(v), kennung).toHaveLength(1);
    }
  });

  it('AT-AK2 Deckel «Atlas 17» an AT-1.1 (Anlage je Loch): kein Topfgrössen-Verstoss', () => {
    const t = atlasSaatTeile(JETZT);
    // derselbe Deckel, eine andere Änderung und der Wechsel zurück auf Atlas 17 von einem anderen Deckel aus
    expect(topfgroesse(aenderungPruefen(t, PLATZ_AT, { deckeltypId: DECKEL_ATLAS }))).toEqual([]);
    expect(topfgroesse(aenderungPruefen(t, PLATZ_AT, { betriebsvolumenL: 7 }))).toEqual([]);
    const g = (t['gefaess'] ?? []).find((x) => x['platz_id'] === PLATZ_AT);
    if (g) g['deckeltyp_id'] = deckelId('D3');
    expect(topfgroesse(aenderungPruefen(t, PLATZ_AT, { deckeltypId: DECKEL_ATLAS }))).toEqual([]);
  });

  it('AT-AK2 50 und 80 bleiben beim Ändern im Regal und im Atlas gültig', () => {
    const t = atlasSaatTeile(JETZT);
    for (const deckel of ['D1', 'D3']) {
      expect(
        topfgroesse(aenderungPruefen(t, platzId('1.2'), { deckeltypId: deckelId(deckel) })),
        `R-1.2 ${deckel}`,
      ).toEqual([]);
      expect(
        topfgroesse(aenderungPruefen(t, PLATZ_AT, { deckeltypId: deckelId(deckel) })),
        `AT ${deckel}`,
      ).toEqual([]);
    }
  });

  it('AT-AK2 erfassenPruefen(): 40 mm in der Anlage je Loch nur ohne feste Dosis', () => {
    const teile = vereinen(leeresRegal(), atlasTeile({ ohneGefaess: true }));
    const eingabe = (festeDosis: boolean): Extract<ErfassenEingabe, { rolle: 'gefaess' }> => ({
      rolle: 'gefaess',
      anlageId: ANLAGE_AT,
      bereichId: BEREICH_AT,
      position: 1,
      betriebsart: 'konstantpegel',
      festeDosis,
      luftpumpe: null,
      gefaessmodellId: MODELL_ATLAS,
      betriebsvolumenL: 8,
      deckeltypId: DECKEL_ATLAS,
      intervalle: { messenD: 2, nachfuellenD: 2, wechselnD: 14 },
    });
    expect(topfgroesse(erfassenPruefen(teile, eingabe(true)))).toHaveLength(1);
    expect(topfgroesse(erfassenPruefen(teile, eingabe(false)))).toEqual([]);
    // feste Dosis mit 80 mm bleibt gültig (Regal 4.2, 4.3)
    expect(topfgroesse(erfassenPruefen(teile, { ...eingabe(true), deckeltypId: deckelId('S8') }))).toEqual(
      [],
    );
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 2. Wiederherstellen eines Schwamms, dessen Loch neu besät ist
// ---------------------------------------------------------------------------------------------------------------

/**
 * Basilikum gesät 2.1. in Loch 3, am Sa 9.1. mit 0 gekeimt eingetragen (keimung und abschluss keimt_nicht);
 * mit `neueSaat` am So 10.1. Petersilie neu in Loch 3 (aktive Pflanzung mit Ortsereignis dort).
 */
function keimtNichtInLoch3(neueSaat: boolean): { t: Teile; alt: string; neu: string[] } {
  const t = atlasSollwerte(atlasSaatTeile(JETZT));
  const [alt] = atlasSatz(t, {
    nr: 1,
    sorteId: SORTE_GENOVESER,
    kulturform: 'dauerkultur_blatt',
    saatdatum: '2027-01-02',
    loecher: [3],
    phase: 'keimung',
  }) as [string];
  const zustand = (t['v_pflanzung_zustand'] ?? []).find((z) => z['pflanzung_id'] === alt);
  if (zustand) zustand['status'] = 'keimt_nicht';
  const am = '2027-01-09T08:00:00.000Z';
  (t['ereignis_pflanzung'] ??= []).push(
    {
      id: uid('6a', 901),
      client_id: uid('6a', 901),
      typ: 'keimung',
      pflanzung_id: alt,
      satz_id: null,
      netztopf_id: null,
      platz_id: null,
      daten: { samen_gesaet: 1, samen_gekeimt: 0, keimtemp_eingehalten: true },
      gilt_ab: am,
      storniert_am: null,
    },
    {
      id: uid('6a', 902),
      client_id: uid('6a', 902),
      typ: 'abschluss',
      pflanzung_id: alt,
      satz_id: null,
      netztopf_id: null,
      platz_id: null,
      daten: { grund: 'keimt_nicht' },
      gilt_ab: am,
      storniert_am: null,
    },
  );
  const neu = neueSaat
    ? atlasSatz(t, {
        nr: 2,
        sorteId: SORTE_MOOSKRAUSE,
        kulturform: 'schnitt',
        saatdatum: '2027-01-10',
        loecher: [3],
        phase: 'keimung',
      })
    : [];
  return { t, alt, neu };
}

describe('AT-AK3 Wiederherstellen im Gefäss je Loch (Konzept 6.3, R1.7, R8.2)', () => {
  it('AT-AK3 Loch 3 inzwischen neu besät: kein Vorgang, Hinweis «Loch 3 … belegt»', () => {
    const { t, alt } = keimtNichtInLoch3(true);
    const r = wiederherstellenVorgang(t, alt, folge('6b'), JETZT, Z);
    expect(r.vorgang).toEqual([]);
    expect(r.hinweis).toBeDefined();
    expect(r.hinweis).toContain('Loch 3');
    expect(r.hinweis).toContain('belegt');
  });

  it('AT-AK3 ohne neue Aussaat im Loch bleibt Wiederherstellen möglich', () => {
    const { t, alt } = keimtNichtInLoch3(false);
    const r = wiederherstellenVorgang(t, alt, folge('6b'), JETZT, Z);
    expect(r.vorgang.length).toBeGreaterThan(0);
    expect(r.vorgang).toContainEqual(
      expect.objectContaining({
        art: 'neu',
        felder: expect.objectContaining({ typ: 'wiederherstellen', pflanzung_id: alt }),
      }),
    );
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 3. Vorschlag vor der Lochwahl
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK3 Säen im Atlas vor der Lochwahl (Plan 327 A2, R6.1)', () => {
  const satz: SatzEingabe = { sorteId: SORTE_MOOSKRAUSE, kulturform: 'schnitt', zieltopfIds: [] };
  const eingabe: SaatEingabe = {
    anlageId: ANLAGE_AT,
    einstieg: 'gefaess',
    begonnenAm: new Date(JETZT.getTime() - 90_000),
    saatdatum: HEUTE,
    zielPlatzId: PLATZ_AT,
    saetze: [satz],
  };

  it('AT-AK3 ohne Zieltöpfe: Direktsaat ohne Box, ohne Stationsvorschau, ohne Hinweis «ohne Umsetzen»', () => {
    const t = atlasSaatTeile(JETZT);
    const v = saatVorschlag(t, eingabe, JETZT, Z);
    expect(v.saetze).toHaveLength(1);
    const s = v.saetze[0];
    expect(s?.direktsaat).toBe(true);
    expect(s?.box).toBeUndefined();
    expect(v.vorschau.zeilen).toEqual([]);
    expect(v.vorschau.warnungen).toEqual([]);
    expect(v.hinweise).not.toContain(HINWEIS_OHNE_UMSETZEN);
  });

  it('AT-AK3 ohne Zieltöpfe lehnt die Prüfung die Eingabe weiter ab (Feld ziel)', () => {
    const t = atlasSaatTeile(JETZT);
    const v = saatEingabePruefen(t, eingabe, JETZT, Z);
    expect(v.map((x) => x.feld)).toContain('ziel');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 4. Verlauf
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK3 Verlauf der Direktsaat je Loch (R1.7)', () => {
  it('AT-AK3 Verlauf: verschieben ohne Herkunft ist «Gesät in Loch 3», mit Herkunft «Verschoben»', () => {
    const t = atlasSaatTeile(JETZT);
    const [p] = atlasSatz(t, {
      nr: 1,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-02',
      loecher: [3],
      phase: 'keimung',
    }) as [string];
    const texte = () => pflanzenVerlauf(t, p, JETZT, Z).map((z) => z.text);
    expect(texte().some((x) => x.endsWith('Gesät in Loch 3'))).toBe(true);
    expect(texte().some((x) => x.endsWith('Verschoben'))).toBe(false);
    // später auf R-2.3 verschoben: diese Zeile bleibt «Verschoben»
    (t['ereignis_pflanzung'] ??= []).push({
      id: uid('6a', 950),
      client_id: uid('6a', 950),
      typ: 'verschieben',
      pflanzung_id: p,
      satz_id: null,
      netztopf_id: null,
      platz_id: null,
      daten: { von_platz_id: PLATZ_AT, von_loch_nr: 3, nach_platz_id: platzId('2.3'), nach_loch_nr: 2 },
      gilt_ab: '2027-01-10T09:00:00.000Z',
      storniert_am: null,
    });
    const nachher = texte();
    expect(nachher.filter((x) => x.endsWith('Gesät in Loch 3'))).toHaveLength(1);
    expect(nachher.filter((x) => x.endsWith('Verschoben'))).toHaveLength(1);
    expect(nachher.some((x) => x.endsWith('Gesät in Loch 2'))).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 5. Nachsäen
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK3 Nachsäen nach «Keimung prüfen» (Plan 327 A19)', () => {
  it('AT-AK3 Nachsäen: Schwamm in Loch 3 mit 0 gekeimt nennt «Nachsäen in 1.1: Loch 3»', () => {
    const t = atlasSaatTeile(JETZT);
    const [p] = atlasSatz(t, {
      nr: 1,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-02',
      loecher: [3],
      phase: 'keimung',
    }) as [string];
    expect(t['v_reservierung_aktiv']).toEqual([]);
    const z = keimZusammenfassung(t, {
      satzId: atlasSatzId(1),
      keimtempEingehalten: true,
      werte: [{ pflanzungId: p, gekeimt: 0 }],
      station: [],
    });
    expect(z.keimtNicht).toBe(1);
    expect(z.nachsaeen).toEqual(['Nachsäen in 1.1: Loch 3']);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 6. Rundgang
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK7 Anlage des Rundgangs (Anlagenauswahl, Plan 327)', () => {
  it('AT-AK7 rundgangAnlage(): AT gewählt liefert AT, ohne oder mit unbekanntem Kürzel die Hauptanlage R', () => {
    const t = atlasSaatTeile(JETZT);
    expect(rundgangAnlage(t, 'AT')?.id).toBe(ANLAGE_AT);
    expect(rundgangAnlage(t)?.id).toBe(ANLAGE_R);
    expect(rundgangAnlage(t, 'XY')?.id).toBe(ANLAGE_R);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 7. Passung nach der Phase am Stichtag
// ---------------------------------------------------------------------------------------------------------------

describe('AT-AK4 Passung im Atlas nach der Phase am Stichtag (R2.2, R3.1)', () => {
  it('AT-AK4 Keimling, der am Stichtag nicht mehr keimt, zählt für die Passung mit', () => {
    const t = atlasSollwerte(atlasSaatTeile(JETZT));
    const basilikum = atlasSatz(t, {
      nr: 1,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-02',
      loecher: [3],
      phase: 'wachstum',
    });
    // zweiter Basilikum, gesät 9.1., heute noch in der Keimung (Keimdauer typisch 7 Tage)
    const keimling = atlasSatz(t, {
      nr: 2,
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-09',
      loecher: [4],
      phase: 'keimung',
    });
    const stichtag = '2027-01-30';
    const bezug = {
      satzId: atlasSatzId(2),
      sorteId: SORTE_GENOVESER,
      kulturform: 'dauerkultur_blatt',
      saatdatum: '2027-01-09',
      direktsaat: false,
    };
    // Voraussetzung: heute Keimung, am Stichtag nicht mehr
    expect(phaseAm(t, bezug, HEUTE, JETZT, Z)).toBe('keimung');
    const phaseStichtag = phaseAm(t, bezug, stichtag, JETZT, Z);
    expect(phaseStichtag).not.toBe('keimung');
    // heute (Bewertung): der Keimling zählt nicht
    expect(zaehlendePflanzungen(t, PLATZ_AT, 'bewertung', JETZT, Z).map((p) => p.pflanzungId)).toEqual(
      basilikum,
    );
    // am Stichtag (Passung): er zählt mit seiner Phase am Stichtag
    const z = zaehlendeFuerPassung(t, PLATZ_AT, stichtag, JETZT, Z);
    expect(z.map((p) => p.pflanzungId).sort()).toEqual([...basilikum, ...keimling].sort());
    expect(z.find((p) => p.pflanzungId === keimling[0])?.phase).toBe(phaseStichtag);
  });
});
