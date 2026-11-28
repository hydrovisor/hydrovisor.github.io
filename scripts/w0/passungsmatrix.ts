// Passungsmatrix der ersten Runde (Konzept 9.6, R3.2): rechnet aus den freigegebenen W0-Zeilen mit passung() der App.
// Aufruf: node scripts/w0/passungsmatrix.ts > docs/plaene/passungsmatrix_runde1.md
// Annahmen (A): Auflösung der Sollwerte Art vor Kulturgruppe vor Standard (wie v_sollwert; die Ebene Sorte hat in W0
// keine Zeilen und ist nicht nachgebildet); EC-Basis «zuwachs» plus ECWasser 0.5 (W0 hat keine solche Zeile); u_EC 0.10
// (Standard ohne Geräteprüfung); Bereiche mit den Startwerten aus Konzept 5.2 (15 h Licht, nutzbare Höhe 450, 200,
// 150, 150 mm); ein Loch frei, keine gemessene Wassertemperatur. Abschnitt 2 rechnet am geplanten Umsetztag aus Konzept
// 14.1 mit der Phase nach dem Alter (Wachstum ab Keimung + Anzucht, typische Dauern aus W0; die App nutzt phaseAm()) und
// zusätzlich «später» mit allen im Wachstum. Jede Kultur zählt gegen alle übrigen Töpfe ihres Gefässes nach der
// Topfzahl aus Konzept 5.5, auch der eigenen Art.
import { dateienLesen } from '../seed/dateien.ts';
import { artAuswahl } from '../../src/domain/w0/auswahl.ts';
import { ladeplan, type Zielzeile } from '../../src/domain/w0/abbildung.ts';
import { seedKonstanten } from '../../src/domain/w0/konstanten.ts';
import { inHundertstel, type Band } from '../../src/domain/bewertung/bewertung.ts';
import { dezimal } from '../../src/domain/phasen/sollbereich.ts';
import type { Kulturform, Phase } from '../../src/domain/phasen/profil.ts';
import { bandSchnitt } from '../../src/domain/zielbereich-passung.ts';
import {
  EINSTUFUNG_NAME,
  passung,
  type Passung,
  type PassungKontext,
} from '../../src/domain/passung/passung.ts';

const { dateien } = dateienLesen(process.cwd());
const plan = ladeplan(dateien, artAuswahl(dateien, seedKonstanten.pflichtgroessen), seedKonstanten);
const T = plan.tabellen;
const zahl = (x: unknown): number | undefined =>
  x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? undefined : Number(x);
const EC_WASSER = 50;
const U_EC = 10;

const art = (name: string): Zielzeile => {
  const a = T.art.find((z) => z['name_de'] === name);
  if (!a) throw new Error(`Art fehlt: ${name}`);
  return a;
};
const kulturform = (artId: string, kf: string) =>
  T.art_kulturform.find((z) => z['art_id'] === artId && z['kulturform'] === kf);

/** Sollwert einer Art in einer Phase: Art vor Kulturgruppe vor Standard */
function sollwert(a: Zielzeile, phase: string, groesse: string): { z: Zielzeile; ebene: string } | undefined {
  const pw = T.profilwert.filter((z) => z['phase'] === phase && z['groesse'] === groesse);
  const aufArt = pw.find((z) => z['ebene'] === 'art' && z['art_id'] === a['art_id']);
  if (aufArt) return { z: aufArt, ebene: 'Art' };
  const aufGruppe = pw.find(
    (z) => z['ebene'] === 'kulturgruppe' && z['kulturgruppe_id'] === a['kulturgruppe_id'],
  );
  if (aufGruppe) return { z: aufGruppe, ebene: 'Kulturgruppe' };
  const standard = pw.find((z) => z['ebene'] === 'standard');
  return standard ? { z: standard, ebene: 'Standard' } : undefined;
}
function band(a: Zielzeile, phase: string, groesse: string): Band | undefined {
  const s = sollwert(a, phase, groesse);
  const min = zahl(s?.z['wert_min']);
  const max = zahl(s?.z['wert_max']);
  if (!s || min === undefined || max === undefined) return undefined;
  const plus = groesse === 'ec' && s.z['ec_basis_quelle'] === 'zuwachs' ? EC_WASSER : 0;
  return { min: inHundertstel(min) + plus, max: inHundertstel(max) + plus };
}
const ebene = (a: Zielzeile, phase: string, groesse: string) => sollwert(a, phase, groesse)?.ebene ?? '–';
const mit = <K extends string, V>(k: K, v: V | undefined) =>
  v === undefined ? {} : ({ [k]: v } as Record<K, V>);

interface Pflanze {
  name: string;
  art: Zielzeile;
  kf: Kulturform;
  /** Töpfe im Gefäss nach Konzept 5.5 */
  toepfe: number;
  /**
   * Saat und geplantes Umsetzen in Tagen ab 1.1.2027 (Welle 1, Konzept 14.1 v1.13, E36, Entscheid 0037; W2 = 20,
   * W3 = 34); ohne Umsetzen: Direktsaat
   */
  saat: number;
  umsetzen?: number;
}
const P = (
  name: string,
  artName: string,
  kf: Kulturform,
  toepfe: number,
  saat = 0,
  umsetzen?: number,
): Pflanze => ({ name, art: art(artName), kf, toepfe, saat, ...mit('umsetzen', umsetzen) });

function kandidat(p: Pflanze, phase: Phase, ohneSystem = false): PassungKontext['kandidat'] {
  const a = p.art;
  const kf = kulturform(String(a['art_id']), p.kf);
  return {
    sorteId: p.name,
    name: p.name,
    artId: String(a['art_id']),
    kulturgruppeId: String(a['kulturgruppe_id'] ?? ''),
    kulturform: p.kf,
    phase,
    ...(ohneSystem
      ? {}
      : mit('systemeignung', (a['systemeignung'] ?? undefined) as 'dwc' | 'kratky' | 'beide' | undefined)),
    ...mit('ph', band(a, phase, 'ph')),
    ...mit('ec', band(a, phase, 'ec')),
    ...mit('temp', band(a, phase, 'wassertemp')),
    ...mit('lichtMaxH', zahl(sollwert(a, phase, 'licht_h')?.z['wert_max'])),
    ...mit(
      'photoperiode',
      (a['photoperiode'] ?? undefined) as 'langtag' | 'kurztag' | 'tagneutral' | undefined,
    ),
    ...mit('kritischeTageslaengeH', zahl(a['kritische_tageslaenge_h'])),
    ...mit('kulturdauerTypischD', zahl(kf?.['kulturdauer_typisch_d'])),
    entspitzen: kf?.['entspitzen'] === true || kf?.['entspitzen'] === 'true' || kf?.['entspitzen'] === 'ja',
    ...mit('wuchshoeheMm', zahl(a['wuchshoehe_max_mm'])),
    ...mit(
      'wuchsform',
      (a['wuchsform'] ?? undefined) as 'aufrecht' | 'buschig' | 'haengend' | 'rosette' | undefined,
    ),
    ...mit('pythium', (a['pythium'] ?? undefined) as 'hoch' | 'mittel' | 'gering' | undefined),
    ...mit('wasserbedarfL', zahl(a['wasserbedarf_je_pflanze_l'])),
  };
}

interface Gefaess {
  kennung: string;
  betriebsart: 'dwc' | 'kratky_belueftet';
  loch: 50 | 80;
  liter: number;
  loecher: number;
  ebene: number;
  leitkultur: string;
  pflanzen: Pflanze[];
}
const HOEHE = [450, 200, 150, 150];
const G: Gefaess[] = [
  {
    kennung: '1.1',
    betriebsart: 'dwc',
    loch: 80,
    liter: 20,
    loecher: 4,
    ebene: 1,
    leitkultur: 'Tomate',
    pflanzen: [P('Tomate', 'Tomate', 'dauerkultur_frucht', 4, 0, 21)],
  },
  {
    kennung: '1.2',
    betriebsart: 'dwc',
    loch: 80,
    liter: 20,
    loecher: 4,
    ebene: 1,
    leitkultur: 'Chili',
    pflanzen: [P('Chili', 'Chili', 'dauerkultur_frucht', 4, 0, 21)],
  },
  {
    kennung: '2.1',
    betriebsart: 'dwc',
    loch: 80,
    liter: 9,
    loecher: 6,
    ebene: 2,
    leitkultur: 'Basilikum',
    pflanzen: [
      P('Basilikum', 'Basilikum', 'dauerkultur_blatt', 3, 34, 54),
      P('Pak Choi', 'Pak Choi', 'kopf', 3, 34, 48),
    ],
  },
  {
    kennung: '2.2',
    betriebsart: 'dwc',
    loch: 80,
    liter: 4,
    loecher: 2,
    ebene: 2,
    leitkultur: 'Petersilie',
    pflanzen: [
      P('Petersilie', 'Petersilie', 'dauerkultur_blatt', 1, 0, 35),
      P('Schnittlauch', 'Schnittlauch', 'dauerkultur_blatt', 1, 0, 28),
    ],
  },
  {
    kennung: '2.3',
    betriebsart: 'dwc',
    loch: 80,
    liter: 9,
    loecher: 6,
    ebene: 2,
    leitkultur: 'Salat',
    pflanzen: [P('Schnittsalat (Lollo Rossa, Eissalat, Eichblatt)', 'Salat', 'schnitt', 6, 0, 14)],
  },
  {
    kennung: '3.1',
    betriebsart: 'kratky_belueftet',
    loch: 50,
    liter: 7,
    loecher: 8,
    ebene: 3,
    leitkultur: 'Nüsslisalat',
    pflanzen: [P('Nüsslisalat', 'Nüsslisalat', 'kopf', 8)],
  },
  {
    kennung: '3.2',
    betriebsart: 'kratky_belueftet',
    loch: 50,
    liter: 3,
    loecher: 6,
    ebene: 3,
    leitkultur: 'Spinat',
    pflanzen: [P('Spinat Babyleaf', 'Spinat', 'babyleaf', 6, 20)],
  },
  {
    kennung: '3.3',
    betriebsart: 'kratky_belueftet',
    loch: 50,
    liter: 7,
    loecher: 8,
    ebene: 3,
    leitkultur: 'Salat',
    pflanzen: [P('Babyleaf-Mischung', 'Salat', 'babyleaf', 8, 20)],
  },
];

function kontext(
  k: Pflanze,
  phase: Phase,
  g: Gefaess,
  andere: Pflanze[],
  ohneGefaess = false,
  phaseVon: (p: Pflanze) => Phase = () => phase,
): PassungKontext {
  const baender = (gr: string) =>
    andere
      .map((p) => band(p.art, phaseVon(p), gr))
      .reduce<Band | undefined>((s, b) => (s && b ? bandSchnitt(s, b) : (s ?? b)), undefined);
  const leit = andere.find((p) => p.art['name_de'] === g.leitkultur) ?? andere[0];
  const leitKf = leit ? kulturform(String(leit.art['art_id']), leit.kf) : undefined;
  return {
    kandidat: kandidat(k, phase, ohneGefaess),
    gefaess: {
      platzId: g.kennung,
      kennung: g.kennung,
      betriebsart: g.betriebsart,
      lochGroesseMm: g.loch,
      betriebsvolumenL: g.liter,
      lochzahl: g.loecher,
      freieLoecher: [1],
      randloecher: [1],
      bereich: ohneGefaess
        ? { name: `Ebene ${String(g.ebene)}` }
        : {
            name: `Ebene ${String(g.ebene)}`,
            lichtstundenH: 15,
            nutzbareHoeheMm: HOEHE[g.ebene - 1] as number,
          },
    },
    zielbereich: {
      ...mit('ph', baender('ph')),
      ...mit('ec', baender('ec')),
      ...mit('temp', baender('wassertemp')),
      zaehlende: andere.length,
    },
    ...(leit
      ? {
          leitkultur: {
            artId: String(leit.art['art_id']),
            name: leit.name,
            kulturgruppeId: String(leit.art['kulturgruppe_id'] ?? ''),
            ...mit('kulturdauerTypischD', zahl(leitKf?.['kulturdauer_typisch_d'])),
            ...mit('wuchshoeheMm', zahl(leit.art['wuchshoehe_max_mm'])),
            ...mit('ec', band(leit.art, phaseVon(leit), 'ec')),
          },
        }
      : {}),
    mitbewohnerArten: [...new Map(andere.map((p) => [String(p.art['art_id']), p])).values()].map((p) => ({
      artId: String(p.art['art_id']),
      ...mit('pythium', (p.art['pythium'] ?? undefined) as 'hoch' | 'mittel' | 'gering' | undefined),
    })),
    uEc: U_EC,
  };
}

const b = (x: Band | undefined, teiler = 1) =>
  x
    ? x.min > x.max
      ? 'leer'
      : teiler === 100
        ? `${String(x.min / 100)} bis ${String(x.max / 100)}`
        : `${dezimal(x.min)} bis ${dezimal(x.max)}`
    : '–';
const urteil = (p: Passung) => `**${EINSTUFUNG_NAME[p.einstufung]}** · ${p.texte.join(' · ')}`;
const PHASE: Record<string, string> = {
  anzucht: 'Anzucht',
  wachstum: 'Wachstum',
  bluete: 'Blüte',
  fruchtbildung_reife: 'Fruchtbildung und Reife',
};
const out: string[] = [];
const w = (s = '') => out.push(s);

w('# Passungsmatrix der ersten Runde (Konzept 9.6)');
w();
w(
  `Stand 28.11.2026 · Lead · gerechnet mit \`scripts/w0/passungsmatrix.ts\` aus \`data/wissensbasis/freigegeben/\` (${String(T.profilwert.length)} Profilwerte, ${String(T.art.length)} Arten) und der Entscheidungstabelle R3.2 der App (\`passung()\`). Tim bestätigt damit den Mix je Gefäss aus Konzept 5.5 oder passt ihn an.`,
);
w();
const ecZeilen = T.profilwert.filter((z) => z['groesse'] === 'ec');
const ecUnbekannt = ecZeilen.filter((z) => (z['ec_basis_quelle'] ?? 'unbekannt') === 'unbekannt').length;
w(
  `Annahmen (A): Sollwerte der Art, sonst der Kulturgruppe, sonst der Standard (die Ebene Sorte hat in W0 keine Sollwerte); Wuchshöhe und Wuchsform der Art (die App nimmt zuerst den Katalogwert der Sorte aus der Sortendatei, Befund 7); EC-Basis «Zuwachs» plus ECWasser 0.5 (W0 hat keine solche Zeile; ${String(ecUnbekannt)} von ${String(ecZeilen.length)} EC-Zeilen tragen die Basis «unbekannt», die App zeigt dazu «EC-Basis unklar»); u_EC 0.10; Bereiche mit den Startwerten aus Konzept 5.2 (15 h Licht, nutzbare Höhe 45, 20, 15, 15 cm); keine gemessene Wassertemperatur. Die Phase am Umsetztag folgt dem Alter nach den typischen Dauern aus W0, ohne bestätigte Phasen. «nicht geprüft» nennt die Zeilen von R3.2, für die in W0 ein Stammwert fehlt; sie werten nicht ab (Fachregeln R3.4).`,
);
w();
w(
  'Codes: P1 Systemeignung, P2 Restbreite pH oder EC, P3 freies Loch, P4 Licht und Schossen, P5 Höhe, P6 Wassertemperatur, P7 Pythium, P8 Kulturdauer gegen Leitkultur, P9 Beschattung, P10 EC-Mitte, P11 Liter je Pflanze.',
);
w();
w('## 1 Sollbereiche der Arten der ersten Runde');
w();
w('| Art | Phase | pH | EC (mS/cm) | Wasser (°C) | Licht max. (h) | Herkunft pH / EC |');
w('|---|---|---|---|---|---|---|');
const runde = [...new Map(G.flatMap((g) => g.pflanzen).map((p) => [String(p.art['art_id']), p])).values()];
for (const p of runde)
  for (const ph of ['anzucht', 'wachstum', 'bluete', 'fruchtbildung_reife'] as Phase[]) {
    const fr = p.kf === 'dauerkultur_frucht';
    if (!fr && (ph === 'bluete' || ph === 'fruchtbildung_reife')) continue;
    w(
      `| ${String(p.art['name_de'])} | ${PHASE[ph] as string} | ${b(band(p.art, ph, 'ph'))} | ${b(band(p.art, ph, 'ec'))} | ${b(band(p.art, ph, 'wassertemp'), 100)} | ${String(zahl(sollwert(p.art, ph, 'licht_h')?.z['wert_max']) ?? '–')} | ${ebene(p.art, ph, 'ph')} / ${ebene(p.art, ph, 'ec')} |`,
    );
  }
w();
w('## 2 Mix je Gefäss nach Konzept 5.5');
w();
w(
  'Jede Kultur wird gegen alle übrigen Töpfe ihres Gefässes gerechnet, nach der Topfzahl aus Konzept 5.5 und auch gegen die der eigenen Art. Zeile «Umsetztag»: wie die App beim Säen, am geplanten Umsetztag aus Konzept 14.1, jede Pflanze in der Phase ihres Alters an diesem Tag (Wachstum ab Keimung + Anzucht nach den typischen Dauern in W0, davor Anzucht). Zeile «später»: alle im Wachstum, bei Fruchtgemüse auch Blüte und Fruchtbildung (A, unabhängig vom Datum). Direktsaat (3.1 bis 3.3) zählt in der App immer im Wachstum. (A) Der Kandidat gilt als zuletzt gesät, und die übrigen Töpfe des eigenen Satzes zählen mit; die App zählt sie beim Säen erst ab dem nächsten Satz, bei Basilikum und Pak Choi nennt sie deshalb einen anderen Zielbereich im Text, die Einstufung bleibt gleich.',
);
w();
w(
  '| Gefäss | Kultur (Töpfe) | Zeitpunkt und Phase | Urteil | Gemeinsamer Bereich pH | Gemeinsamer Bereich EC | nicht geprüft |',
);
w('|---|---|---|---|---|---|---|');
const typ = (p: Pflanze, phase: string) => zahl(sollwert(p.art, phase, 'dauer')?.z['wert_typ']) ?? 0;
const wachstumAb = (p: Pflanze) => typ(p, 'keimung') + typ(p, 'anzucht');
const phaseAmTag = (p: Pflanze, tag: number): Phase =>
  p.umsetzen === undefined || tag - p.saat >= wachstumAb(p) ? 'wachstum' : 'anzucht';
const datum = (tag: number) => {
  const d = new Date(Date.UTC(2027, 0, 1 + tag));
  return `${String(d.getUTCDate())}.${String(d.getUTCMonth() + 1)}.`;
};
for (const g of G)
  for (const k of g.pflanzen) {
    const andere = g.pflanzen.flatMap((p) => Array<Pflanze>(p === k ? p.toepfe - 1 : p.toepfe).fill(p));
    const zeile = (titel: string, ph: Phase, phaseVon?: (p: Pflanze) => Phase) => {
      const kx = kontext(k, ph, g, andere, false, phaseVon);
      const p = passung(kx);
      const phS = bandSchnitt(kx.kandidat.ph, kx.zielbereich.ph) ?? kx.kandidat.ph;
      const ecS = bandSchnitt(kx.kandidat.ec, kx.zielbereich.ec) ?? kx.kandidat.ec;
      w(
        `| ${g.kennung} | ${k.name} (${String(k.toepfe)}) | ${titel} | ${urteil(p)} | ${b(phS)} | ${b(ecS)} | ${p.nichtGeprueft.join(', ') || '–'} |`,
      );
    };
    if (k.umsetzen === undefined) {
      zeile('Direktsaat: Wachstum', 'wachstum');
      continue;
    }
    const tag = k.umsetzen;
    const amTag = phaseAmTag(k, tag);
    const mit2 = g.pflanzen
      .filter((p) => p !== k)
      .map((p) => `${p.name} ${PHASE[phaseAmTag(p, tag)] as string}`);
    zeile(
      `Umsetztag ${datum(tag)} (Tag ${String(tag - k.saat)}, Wachstum ab Tag ${String(wachstumAb(k))}): ${PHASE[amTag] as string}${mit2.length > 0 ? `; ${mit2.join(', ')}` : ''}`,
      amTag,
      (p) => phaseAmTag(p, tag),
    );
    const spaeter: Phase[] =
      k.kf === 'dauerkultur_frucht' ? ['wachstum', 'bluete', 'fruchtbildung_reife'] : ['wachstum'];
    for (const ph of spaeter)
      if (!(
        ph === 'wachstum' &&
        amTag === 'wachstum' &&
        g.pflanzen.every((p) => phaseAmTag(p, tag) === 'wachstum')
      ))
        zeile(`später: ${PHASE[ph] as string}`, ph);
  }
w();
w('## 3 Matrix Art gegen Art');
w();
w(
  'Zeile: Kultur, die dazukommt. Spalte: Kultur, die schon im Gefäss steht (Leitkultur). Gerechnet in einem DWC-Gefäss ohne Angaben zu Bereich und Systemeignung, also nur die Zeilen, die vom Paar abhängen (P2, P6, P7, P8, P10). E = Empfohlen, M = Möglich, N = Nicht empfohlen, mit den Codes der Gründe.',
);
const alle: Pflanze[] = T.art.map((a) => {
  const kf = String(a['kulturform_vorgabe'] ?? 'kopf') as Kulturform;
  return (
    runde.find((p) => p.art === a && p.kf === kf) ?? {
      name: String(a['name_de']),
      art: a,
      kf,
      toepfe: 1,
      saat: 0,
    }
  );
});
const neutral: Gefaess = {
  kennung: 'X',
  betriebsart: 'dwc',
  loch: 80,
  liter: 9,
  loecher: 6,
  ebene: 2,
  leitkultur: '',
  pflanzen: [],
};
const KURZ = { empfohlen: 'E', moeglich: 'M', nicht_empfohlen: 'N' } as const;
for (const ph of ['anzucht', 'wachstum'] as Phase[]) {
  w();
  w(
    `### Phase ${PHASE[ph] as string}${ph === 'anzucht' ? ' (nur zum Vergleich; im Zielgefäss bewertet die App ab Wachstum)' : ''}`,
  );
  w();
  w(`| dazu ↓ / steht → | ${alle.map((p) => String(p.art['name_de'])).join(' | ')} |`);
  w(`|---|${alle.map(() => '---').join('|')}|`);
  for (const k of alle) {
    const zellen = alle.map((s) => {
      if (s === k) return '·';
      const p = passung(kontext(k, ph, { ...neutral, leitkultur: String(s.art['name_de']) }, [s], true));
      return `${KURZ[p.einstufung]}${p.gruende.length > 0 ? ` ${p.gruende.join(' ')}` : ''}`;
    });
    w(`| ${String(k.art['name_de'])} (${k.kf}) | ${zellen.join(' | ')} |`);
  }
}
w();
w('## 4 Befunde (Lead, 28.11.2026, nach W0 Runde 15 und den Entscheiden 0036 und 0037)');
w();
w(
  'Stand nach der W0-Nachrecherche Runde 15 (#290, Entscheid 0018) und Tims Antworten vom 28.11.2026 (Entscheid 0036, #292). Seit Konzept v1.13 (E36, Entscheid 0037, #302) zählt die Matrix ab der Saat der Welle 1 am 1.1.2027 statt am 7.1.: Die Termine der Welle 1 rücken um 6 Tage vor, W2 bis W6 behalten ihr Datum; die Tage ab Saat und damit alle Urteile bleiben gleich. Am Umsetztag sind 1.1, 1.2, 2.3 und 3.2 «Empfohlen», 3.3 «Möglich», 2.1 und 3.1 «Nicht empfohlen»; in 2.2 ist Petersilie «Empfohlen», Schnittlauch am 29.1. «Nicht empfohlen» und ab dem Wachstum «Empfohlen». Vor Runde 15 waren es fünf Gefässe mit «Nicht empfohlen» (1.1, 2.1, 2.2, 3.1, 3.2).',
);
w();
w(
  '1. **2.1 Basilikum mit Pak Choi: «Nicht empfohlen», von Tim entschieden.** Am Umsetztag gibt es keine gemeinsame EC: am 18.2. stehen beide in der Anzucht (Basilikum 0.4 bis 0.8, Pak Choi 1.0 bis 1.4), am 24.2. ist Pak Choi im Wachstum (1.5 bis 2.0) und Basilikum noch in der Anzucht. Später, beide im Wachstum, bleibt nur 1.5 bis 1.6 (Basilikum 1.0 bis 1.6), schmaler als die Mindestbreite 0.3. Beide EC-Bänder tragen in W0 die Basis «unbekannt». Tim hat am 28.11.2026 entschieden, den Mix zu lassen (Entscheid 0035); bei jedem Ansatz verlangt die App den Mischentscheid nach R2.4. Neu seit Runde 15: Pak Choi trägt die Wuchshöhe 45.7 cm (Vollgrösse), die App meldet zusätzlich «zu hoch für Ebene 2 (20 cm)» (Befund 7).',
);
w(
  '2. **Systemeignung: Widerspruch zur Startbelegung behoben.** Runde 15 hat für Tomate DWC belegt (zwei Quellen der Klasse B1, eine davon ausdrücklich für Miniatur-Tomaten), für Spinat ein nicht zirkulierendes Verfahren ohne Belüftung (Klasse A, Floating in stehender Lösung ohne Ertragsverlust) und für Nüsslisalat Kratky (nur Klasse C, ein Praxisbericht). Alle drei tragen jetzt «beide»; Chili trägt «dwc» (Klasse A). Die App meldet in 1.1 nicht mehr «nicht für DWC» und in 3.1 und 3.2 nicht mehr «nicht für Kratky». Für Schnittlauch fehlt der Wert weiter (nicht geprüft, wertet nicht ab). Zur Kenntnis für Tim: Nüsslisalat in «Kratky belüftet» stützt sich nur auf Klasse C; die Quelle setzt am Tag 16 ins Glas um und wechselt die Lösung einmal, 3.1 sät direkt mit einem Ansatz je Satz.',
);
w(
  '3. **Tomate in 1.1: am Umsetztag «Empfohlen», im Wachstum bleibt die EC zu schmal.** Der pH der Anzucht war 5.6 bis 5.8; die Fundstelle belegte nur das einmalige Tränken der Steinwollblöcke. Runde 15 hat ihn durch 5.3 bis 5.7 ersetzt (Klasse A, Einzelwert 5.5 für Sämlinge in 2-cm-Schwämmen unter LED, Regel E1). Damit ist 1.1 am Umsetztag 22.1. «Empfohlen». Im Wachstum bleibt die EC 1.2 bis 1.4 (Klasse A, 0.2 breit): Keine geprüfte Quelle nennt eine breitere Spanne, die App meldet weiter «EC bleibt 1.2 bis 1.4, schmaler als 0.3» und verlangt bei jedem Ansatz im Wachstum den Mischentscheid nach R2.4. Tim hat am 28.11.2026 entschieden, den Wert zu lassen (Entscheid 0036); ein eigener Wert 1.0 bis 1.4 aus einem Einzelwert der Klasse B1 wäre eine Abweichung von Konzept 9.3 Regel 1 gewesen.',
);
w(
  '4. **2.2 Petersilie mit Schnittlauch: am Umsetztag des Schnittlauchs «Nicht empfohlen».** Am 29.1. steht Schnittlauch nach W0 noch in der Anzucht (EC 0.4 bis 0.8), Petersilie zählt als reservierte Pflanze im Wachstum (1.0 bis 1.3): keine gemeinsame EC. Sind beide im Wachstum, passen pH 5.5 bis 6.0 und EC 1.0 bis 1.3. Tim kann den Umsetztag des Schnittlauchs beim Säen ab Tag 31 (1.2.) wählen, das Fenster in W0 reicht bis 12.2. (Umsetzen bis Tag 42); Konzept 14.1 nennt seit v1.13 das Fenster aus W0, 29.1. bis 12.2. (E31, E36; bis v1.12 4.2. bis 11.2.), und plant den 29.1. Beide Arten tragen seit Runde 15 eine Wuchshöhe (Petersilie 60 cm, Schnittlauch 46 cm); als geschnittene Kulturen sind sie nach Tims Entscheid vom 28.11.2026 von der Höhenregel ausgenommen (Entscheid 0036, Befund 7).',
);
const frueh = runde
  .filter((p) => p.umsetzen !== undefined && (zahl(p.art['umsetzen_ab_d']) ?? 0) < wachstumAb(p))
  .map(
    (p) =>
      `${String(p.art['name_de'])} (Umsetzen ab Tag ${String(zahl(p.art['umsetzen_ab_d']))}, Wachstum ab Tag ${String(wachstumAb(p))})`,
  );
w(
  `5. **Umsetzfenster vor dem Ende der Anzucht: kein Fehler in W0; Bewertung am Umsetztag von Tim bestätigt (Entscheid 0036).** Bei ${String(frueh.length)} Arten beginnt «Umsetzen ab» in W0 vor Keimung + Anzucht nach den typischen Dauern: ${frueh.join(', ')}. Runde 15 hat die Quellen nachgeprüft: Falsch gezählt (Regeln D5 und D8) war kein Wert. Das Umsetzfenster stammt aus Quellen, die früh aus dem kleinen Würfel umsetzen, die Anzuchtdauer aus Quellen mit grosser Jungpflanze; Konzept 5.8 setzt in der Phase Anzucht um. Die neu gefundenen Quellen der Klassen A und B1 setzen nach 35 bis 42 Tagen um (4 bis 8 echte Blätter, zu gross für die Station mit 15 cm). Geändert ist nur «Umsetzen bis», wo der Wert den Zweck der Regel D8 verfehlte oder fehlte: Tomate und Chili Tag 42 (vorher 16 und 20, also vor dem Ende der Anzucht; die App hätte ab Tag 23 und 27 «Umsetzen überfällig» gemeldet, Konzept 14.1 plante bis v1.12 bis Tag 35), Basilikum Tag 41 (vorher ohne Wert). «Umsetzen ab» bleibt bei allen Arten, es ist nur der Vorschlag der App, den Tag wählt Tim beim Säen. Konzept 14.1 nennt für Tomate und Chili seit v1.13 das Fenster aus W0, 11.1. bis 12.2. ab der Saat am 1.1. (E31, E36; bis v1.12 28.1. bis 11.2.), und plant den 22.1. Die Stationen 4.2 und 4.3 müssen trotzdem bis 11.2. frei sein, weil 4.2 dann für Basilikum angesetzt wird (Einzug 11. bis 14.2.). Die App bewertet diese Kulturen am Umsetztag weiter mit den Sollwerten der Anzucht (R3.1). Tim hat am 28.11.2026 entschieden, dass das so bleibt (Entscheid 0036); R3.1 wird nicht geändert.`,
);
w(
  '6. **1.2, 2.3 und 3.2 sind «Empfohlen», 3.3 «Möglich».** Chili in 1.2 hat Reserve (EC-Breite mindestens 0.4). In 2.3 (Salat, EC 1.2 bis 1.5) ist die Restbreite EC genau die Mindestbreite 0.3 ohne Reserve; liegt u_EC aus der Geräteprüfung über 0.15, wird es zum Konfliktfall (Konzept, Risiko u_EC). 3.3 (Babyleaf-Mischung) passt in der EC ebenfalls genau mit 0.3, ist aber neu «Möglich»: Salat trägt seit Runde 15 den Wasserbedarf 5.7 l je Pflanze über die Kultur (Klasse B1, Salatkopf im nicht zirkulierenden Verfahren), 3.3 bietet 0.875 l je Topf, die App meldet «zu wenig Liter je Pflanze». Der Wert gilt für einen Salatkopf, Babyleaf wird nach drei bis vier Wochen geerntet; Tim hat am 28.11.2026 entschieden, dass der Hinweis so bleibt (Entscheid 0036).',
);
w(
  '7. **Höhenregel: Nüsslisalat in 3.1 und Pak Choi in 2.1 «zu hoch», geschnittene Kulturen ausgenommen.** W0 trägt jetzt die Wuchshöhe von neun Arten. Die Passung rechnet Wuchshöhe plus 10 cm Reserve gegen die nutzbare Höhe der Ebene (R3.3; Reserve und Höhen 45, 20, 15, 15 cm sind Annahmen bis zur Messwoche). Befreit sind Babyleaf, Schnitt, Dauerkultur Blatt mit Höhenbegrenzung und hängende Sorten. Tim hat am 28.11.2026 entschieden, geschnittene Kulturen auszunehmen (Entscheid 0036): Petersilie (60 cm) und Schnittlauch (46 cm) tragen in W0 jetzt wie Basilikum die Höhenbegrenzung, 2.2 ist nicht mehr «zu hoch». Es bleiben zwei Kulturen, die nicht geschnitten werden: Nüsslisalat in 3.1 (Kopf, Erntehöhe der Rosetten 7.6 cm, mit Reserve 17.6 cm gegen 15 cm) und Pak Choi in 2.1 (Kopf, Vollgrösse 45.7 cm; Misome ist eine Minisorte ohne Katalogwert). Auf Ebene 3 lässt die Regel ungeschnittene Pflanzen nur bis 5 cm zu, auf Ebene 2 bis 10 cm. Tim ändert die Belegung nicht; die App empfiehlt und sperrt nicht. Die Reserve und die nutzbaren Höhen werden in der Messwoche 1. bis 7.1.2027 nachgemessen. Für Tomate und Chili führt W0 keinen Artwert (A): Die Höhe ist dort ein Sortenmerkmal, die geprüften Quellen nennen Trieblängen von 2 bis 4 m aus der Hochdrahtkultur, und ein Artwert würde jede Sorte ohne Katalogwert als «zu hoch» einstufen; aus dem Katalog stammen 30 cm für Vilma F1 und Basket of Fire F1 und die Wuchsform «hängend» für Tumbling Tom und Ampelo Gelb F1, die übrigen Sorten in 1.1 und 1.2 bleiben in der Höhe nicht geprüft.',
);
w(
  '8. **Weiter fehlende Stammwerte:** Pythium (P7) fehlt bei allen Arten ausser Basilikum, Spinat und Mangold, «Kulturdauer typisch» (P8) bei Tomate, Chili, Basilikum, Petersilie, Schnittlauch, Mangold und Randen, der Wasserbedarf je Pflanze (P11) bei Nüsslisalat und Spinat, die Wuchshöhe der meisten Sorten. Runde 15 fand dafür keine geprüfte Quelle (Liste in `data/wissensbasis/kandidaten/berichte/lead_entscheide_runde-15.md`); diese Zeilen werten nicht ab.',
);
w();
console.log(out.join('\n'));
