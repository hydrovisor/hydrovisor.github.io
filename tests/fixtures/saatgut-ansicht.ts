// Fixture für die Liste «Saatgut» und die Sortenansicht (Issue #353, Plan 353): Regal R mit sechs Sorten (saeen.ts),
// Lollo Rossa mit drei Phasen, Werten je Phase, Quellen und einem Prüfauftrag. Gemeinsam für Unit und E2E. Die Quellen
// sind erfunden (Titel ohne Personendaten, Links auf example.org).
import { SORTE, saatTeile } from './saeen.ts';
import { uid, type Teile } from './regal.ts';

type Zeile = Record<string, unknown>;

export const JETZT = new Date('2027-01-07T08:00:00Z');

export const QUELLE = {
  studieAnzucht: 'q-studie-anzucht',
  studieWachstum: 'q-studie-wachstum',
  fachstelle: 'q-fachstelle-ph-ec',
  bbch: 'q-bbch',
  hersteller: 'q-hersteller',
  praxis: 'q-praxis',
  tuete: 'tuete-lollo-rossa',
} as const;

const QUELLEN: [string, string][] = [
  [QUELLE.praxis, 'Salat im Hydro-Turm anbauen: vom Samen bis zur Ernte'],
  [QUELLE.tuete, 'Salat «Lollo Rossa» Samen (Tüte)'],
  [QUELLE.studieWachstum, 'Wachstum von sechs Salattypen im Schwimmsystem: eine Vergleichsstudie'],
  [QUELLE.studieAnzucht, 'Anzucht von Blattsalat unter LED: Nährstoffmenge und Lichtspektrum'],
  [QUELLE.fachstelle, 'Leitfähigkeit und pH in der Hydrokultur, Merkblatt einer Beratungsstelle'],
  [QUELLE.bbch, 'Entwicklungsstadien mono- und dikotyler Pflanzen. BBCH-Monografie'],
  [QUELLE.hersteller, 'Keimtemperaturen für Blattgemüse, Datenblatt eines Saatgutherstellers'],
];

const MERKMAL_KA = 'Sind die Keimblätter vollständig entfaltet?';
const MERKMAL_AW = 'Hat der Sämling 3 bis 5 echte Blätter und sind Wurzeln unten am Würfel sichtbar?';

/** v_sollwert der Sorte Lollo Rossa: drei Phasen; EC der Anzucht aus der Kulturgruppe (Prüfauftrag, ohne Quelle) */
function lolloSollwerte(): Zeile[] {
  const z = (phase: string, groesse: string, w: Zeile): Zeile => ({
    sorte_id: SORTE.lollo,
    phase,
    groesse,
    wert_min: null,
    wert_typ: null,
    wert_max: null,
    text_wert: null,
    herkunft_ebene: 'art',
    quelle_id: null,
    evidenzklasse: null,
    vermerk: 'recherche',
    ...w,
  });
  const spanne = (min: number, max: number, typ: number | null = null) => ({
    wert_min: min,
    wert_typ: typ,
    wert_max: max,
  });
  const ja = { text_wert: 'ja', evidenzklasse: 'B1', quelle_id: QUELLE.bbch };
  return [
    z('keimung', 'anwendbar', ja),
    z('keimung', 'dauer', { ...spanne(2, 7, 4), evidenzklasse: 'C', quelle_id: QUELLE.praxis }),
    z('keimung', 'bbch', { ...spanne(0, 9), evidenzklasse: 'B1', quelle_id: QUELLE.bbch }),
    z('keimung', 'keimart', {
      text_wert: 'licht',
      herkunft_ebene: 'sorte',
      evidenzklasse: 'C',
      vermerk: 'tuete',
      quelle_id: QUELLE.tuete,
    }),
    z('keimung', 'keimtemp', { ...spanne(15, 20, 18), evidenzklasse: 'B2', quelle_id: QUELLE.hersteller }),
    z('keimung', 'wechselmerkmal', { text_wert: MERKMAL_KA, evidenzklasse: 'B1', quelle_id: QUELLE.bbch }),
    z('anzucht', 'anwendbar', ja),
    z('anzucht', 'dauer', { ...spanne(7, 23, 14), evidenzklasse: 'A', quelle_id: QUELLE.studieAnzucht }),
    z('anzucht', 'bbch', { ...spanne(10, 12), evidenzklasse: 'B1', quelle_id: QUELLE.bbch }),
    z('anzucht', 'ph', { ...spanne(5.5, 6.5), evidenzklasse: 'C', quelle_id: QUELLE.praxis }),
    z('anzucht', 'ec', {
      ...spanne(0.4, 0.8),
      herkunft_ebene: 'kulturgruppe',
      evidenzklasse: 'D',
      vermerk: null,
    }),
    z('anzucht', 'wechselmerkmal', { text_wert: MERKMAL_AW, evidenzklasse: 'C', quelle_id: QUELLE.praxis }),
    z('wachstum', 'anwendbar', ja),
    z('wachstum', 'dauer', { ...spanne(18, 50, 30), evidenzklasse: 'A', quelle_id: QUELLE.studieWachstum }),
    z('wachstum', 'bbch', { ...spanne(13, 49), evidenzklasse: 'B1', quelle_id: QUELLE.bbch }),
    z('wachstum', 'ph', { ...spanne(5.5, 6), evidenzklasse: 'B1', quelle_id: QUELLE.fachstelle }),
    z('wachstum', 'ec', { ...spanne(1, 1.6), evidenzklasse: 'B1', quelle_id: QUELLE.fachstelle }),
  ];
}

const foto = (n: number, sorteId: string, seite: 'vorne' | 'hinten'): Zeile => ({
  id: uid('3a', n),
  client_id: uid('3b', n),
  sorte_id: sorteId,
  saatgut_id: null,
  seite,
  pfad: `${sorteId}/${uid('3c', n)}.jpg`,
  erfasst_am: '2026-12-01T10:00:00Z',
  storniert_am: null,
});

/**
 * Bündel für «Saatgut»: Lollo Rossa vollständig mit zwei Fotos; Eichblatt und Rucola vollständig mit Foto; Ochsenherz
 * «Recherche offen» mit Foto; Cayenne vollständig «ohne Foto»; Mooskrause aufgebraucht. `nurVorraetig`: alle Sorten
 * mit Foto und vorrätig (nur der Filter «Vorrätig» bleibt). `ohneAufgebraucht`: Mooskrause vorrätig.
 */
export function ansichtTeile({
  nurVorraetig = false,
  ohneAufgebraucht = false,
  thema = 'hell',
}: { nurVorraetig?: boolean; ohneAufgebraucht?: boolean; thema?: 'hell' | 'dunkel' } = {}): Teile {
  const t: Teile = structuredClone(saatTeile(JETZT, { ohneSatzIn23: true }));
  // name_wiss ist in der Datenbank Pflicht; saatTeile() lässt es weg
  t['art'] = (t['art'] ?? []).map((a) => ({ name_wiss: '', ...a }));
  t['v_sollwert'] = [
    ...(t['v_sollwert'] ?? []).filter((s) => s['sorte_id'] !== SORTE.lollo),
    ...lolloSollwerte(),
  ];
  t['quelle'] = QUELLEN.map(([quelle_id, titel], i) => ({
    id: uid('3d', i + 1),
    quelle_id,
    titel,
    link: `https://example.org/${quelle_id}`,
  }));
  t['saatempfehlung'] = (t['saatempfehlung'] ?? []).map((s) =>
    s['art_id'] === 'lactuca_sativa' ? { ...s, bestaetigt_am: '2026-11-12T09:00:00Z' } : s,
  );
  t['v_vollstaendigkeit'] = Object.values(SORTE).map((sorte_id) => ({
    sorte_id,
    vollstaendig: sorte_id !== SORTE.ochsenherz,
    fehlende_groessen: sorte_id === SORTE.ochsenherz ? 3 : 0,
    pruefauftraege: sorte_id === SORTE.ochsenherz ? 2 : sorte_id === SORTE.lollo ? 1 : 0,
  }));
  t['tuetenfoto'] = [
    foto(1, SORTE.lollo, 'vorne'),
    foto(2, SORTE.lollo, 'hinten'),
    foto(3, SORTE.eichblatt, 'vorne'),
    foto(4, SORTE.ochsenherz, 'vorne'),
    foto(5, SORTE.mooskrause, 'vorne'),
    foto(6, SORTE.rucola, 'vorne'),
    ...(nurVorraetig ? [foto(7, SORTE.cayenne, 'vorne')] : []),
  ];
  t['vorrat_ereignis'] =
    nurVorraetig || ohneAufgebraucht
      ? []
      : [
          {
            id: uid('3e', 1),
            client_id: uid('3f', 1),
            sorte_id: SORTE.mooskrause,
            saatgut_id: null,
            typ: 'aufgebraucht',
            gilt_ab: '2027-01-05T09:00:00Z',
            erfasst_am: '2027-01-05T09:00:00Z',
            storniert_am: null,
          },
        ];
  t['einstellung'] = (t['einstellung'] ?? []).map((e) => ({ ...e, thema }));
  return t;
}

export { SORTE };
