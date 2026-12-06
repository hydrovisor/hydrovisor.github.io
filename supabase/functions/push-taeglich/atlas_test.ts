// Sammel-Push und Tagesliste mit zweiter echter Anlage «Atlas» (Issue #327, Plan 327 Testliste «Deno»; Punkt 5 und 6,
// A8, A10; Konzept 5.1, 8.6, R5.5). Läuft mit `deno test --allow-read --allow-env supabase/functions` ohne Netz und
// ohne Secrets: Uhr, Daten (tests/unit/push-speicher.ts) und Sender eingespritzt. Teile aus
// tests/unit/aufgaben-fixture.ts (R echt, X demo) mit der Anlage AT aus tests/unit/atlas-fixture.ts. Keine
// Personendaten; «Filter reinigen» ist ein erfundener Aufgabenname.
// Vorausgesetzt (Plan 327 Punkt 5, A8, A10):
// - Die Tagesliste schreibt je Zeile anlage_id: die Anlage der Aufgabe (Platz, Satz, eigene Aufgabe).
// - Ab zwei echten Anlagen erhalten Zeilen ohne Ort im Text der Sammel-Push «· Kürzel» («Filter reinigen · AT»);
//   Zeilen mit Ort nennen die Anlage über den Code («AT-1.1»). Mit einer echten Anlage bleibt der Text wie bisher.
import { signieren } from '../_shared/hmac.ts';
import {
  ANLAGE,
  ansatzDazu,
  fertig,
  gefaessDazu,
  jetztAm,
  kalibrierungDazu,
  leer,
  messungDazu,
  platzId,
  satzId,
  uid,
  zh,
  type Teile,
} from '../../../tests/unit/aufgaben-fixture.ts';
import {
  AT_A,
  atlasAufgabenDazu,
  atlasSatzDazu,
  eigeneAufgabeDazu,
} from '../../../tests/unit/atlas-fixture.ts';
import {
  FakeSender,
  PushSpeicher,
  SAMMEL,
  SCHLUESSEL,
  abo,
  gleich,
  lauf as laufMit,
  wahr,
} from '../../../tests/unit/push-speicher.ts';

const signiert = (text: string) => signieren(SCHLUESSEL, text);
const lauf = (jetzt: string | Date, daten: PushSpeicher, sender: FakeSender) =>
  laufMit(SAMMEL, jetzt, daten, sender, signiert);

/** 12.1.2027 07:00 Zürich (Push-Zeit) */
const SIEBEN = jetztAm('2027-01-12', '07:00');
const FILTER = uid('e9', 'atlas-filter');

/**
 * R-1.1 DWC: Neuansatz 2.1., Messung 10.1. → Messen und nachfüllen, Kurzprüfung 12.1.
 * AT-1.1 DWC: Neuansatz 2.1., Messung 10.1., Satz 1 Lollo Rossa gesät 8.1. in Loch 3 → Messen und nachfüllen,
 * Kurzprüfung, Keimung prüfen (Satz) 12.1.; eigene Aufgabe «Filter reinigen» an AT seit 5.1. (ohne Ort).
 * Kalibrierung 11.1.: Messgerät heute ohne Aufgabe.
 */
function zweiAnlagen(): Teile {
  const t = leer();
  kalibrierungDazu(t, zh('2027-01-11'));
  gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc', luftpumpe: 'P1' });
  ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-02') });
  messungDazu(t, 'R-1.1', { gilt: zh('2027-01-10') });
  atlasAufgabenDazu(t);
  ansatzDazu(t, 'AT-1.1', { begonnen: zh('2027-01-02') });
  messungDazu(t, 'AT-1.1', { gilt: zh('2027-01-10') });
  atlasSatzDazu(t, { nr: 1, sorte: 'lollo', saat: '2027-01-08', loecher: [3] });
  eigeneAufgabeDazu(t, {
    id: FILTER,
    anlageId: AT_A.anlage,
    name: 'Filter reinigen',
    intervall: 30,
    erfasst: zh('2027-01-05'),
  });
  return fertig(t);
}

/** nur R echt: dieselbe eigene Aufgabe an R */
function eineAnlage(): Teile {
  const t = leer();
  kalibrierungDazu(t, zh('2027-01-11'));
  gefaessDazu(t, { code: 'R-1.1', betriebsart: 'dwc', luftpumpe: 'P1' });
  ansatzDazu(t, 'R-1.1', { begonnen: zh('2027-01-02') });
  messungDazu(t, 'R-1.1', { gilt: zh('2027-01-10') });
  eigeneAufgabeDazu(t, {
    id: FILTER,
    anlageId: ANLAGE.R,
    name: 'Filter reinigen',
    intervall: 30,
    erfasst: zh('2027-01-05'),
  });
  return fertig(t);
}

const anlageVon = (z: unknown) => (z as Record<string, unknown>)['anlage_id'];

Deno.test('AT-AK6 Tagesliste schreibt anlage_id', async () => {
  const daten = new PushSpeicher([abo(1)], zweiAnlagen());
  await lauf(SIEBEN, daten, new FakeSender());
  const liste = daten.tagesliste;
  wahr(liste.length > 0, 'Tagesliste geschrieben');

  const amAtlas = liste.filter((z) => z.platz_id === AT_A.platz);
  wahr(amAtlas.length >= 2, `Platz-Aufgaben an AT-1.1: ${amAtlas.map((z) => z.typ).join(', ')}`);
  gleich([...new Set(amAtlas.map(anlageVon))], [AT_A.anlage], 'anlage_id der Platz-Aufgaben an AT-1.1');

  const keimung = liste.filter((z) => z.aufgabe_schluessel === `keimung_pruefen|${satzId(1)}|2027-01-12`);
  gleich(
    keimung.map((z) => [z.platz_id, anlageVon(z)]),
    [[null, AT_A.anlage]],
    'Satz-Aufgabe im Atlas',
  );

  const eigene = liste.filter((z) => z.aufgabe_schluessel.startsWith(`eigene_aufgabe|${FILTER}|`));
  gleich(
    eigene.map((z) => [z.platz_id, anlageVon(z)]),
    [[null, AT_A.anlage]],
    'eigene Aufgabe ohne Ort',
  );

  const amRegal = liste.filter((z) => z.platz_id === platzId('R-1.1'));
  wahr(amRegal.length >= 1, 'Platz-Aufgaben an R-1.1');
  gleich([...new Set(amRegal.map(anlageVon))], [ANLAGE.R], 'anlage_id der Platz-Aufgaben an R-1.1');
});

Deno.test('AT-AK7 Sammel-Push nennt AT bei Aufgaben ohne Ort', async () => {
  const daten = new PushSpeicher([abo(1)], zweiAnlagen());
  const sender = new FakeSender();
  await lauf(SIEBEN, daten, sender);
  const heute = sender.mitTag('heute');
  gleich(heute.length, 1, 'Sammel-Pushes');
  const zeilen = String(heute[0]?.nutzlast['text']).split('\n').slice(1);
  wahr(
    zeilen.some((z) => z === 'Filter reinigen · AT' || z.startsWith('Filter reinigen · AT ·')),
    `Zeile ohne Ort mit Kürzel: ${zeilen.join(' | ')}`,
  );
  // Zeilen mit Ort nennen den Code
  wahr(
    zeilen.some((z) => z.includes('AT-1.1')),
    `Zeile mit Ort AT-1.1: ${zeilen.join(' | ')}`,
  );
  wahr(
    zeilen.some((z) => z.includes('R-1.1')),
    `Zeile mit Ort R-1.1: ${zeilen.join(' | ')}`,
  );
});

Deno.test('AT-AK7 mit einer echten Anlage bleibt die Zeile ohne Ort ohne Kürzel', async () => {
  const daten = new PushSpeicher([abo(1)], eineAnlage());
  const sender = new FakeSender();
  await lauf(SIEBEN, daten, sender);
  const zeilen = String(sender.mitTag('heute')[0]?.nutzlast['text']).split('\n').slice(1);
  wahr(zeilen.includes('Filter reinigen'), `Zeile wie bisher: ${zeilen.join(' | ')}`);
  wahr(!zeilen.some((z) => z.startsWith('Filter reinigen · R')), 'kein Kürzel mit einer echten Anlage');
});
