// Entscheid 0056 (#384): Keimart Pak Choi von «dunkel» auf «licht», neue Quelle. Die Vergleiche älterer Runden mit ihrem
// Ausgangsstand (w0-runde15, w0-runde16, w0-entscheid-0036, w0-korrektur-1128) setzen dafür genau diese eine Zeile auf
// ihren früheren Wortlaut zurück und lassen genau die eine neue Quelle weg; jede andere Abweichung fällt weiter auf.
import { PFAD, type tabelle, type Zeile } from './w0-hilfen.ts';

export const KEIMART_PAK_CHOI = 'pw.brassica_rapa_chinensis.keimung.keimart';
export const QUELLE_0056 = 'sajb-keimung-blattgemuese-2015';

const VORHER: Zeile = {
  text_wert: 'dunkel',
  system_quelle: 'substrat_inert',
  umgebung_quelle: 'andere',
  quelle_id: 'frankiesgarten-pakchoi-2026',
  fundstelle:
    'Abschnitt «1 Keimen in der Anzuchtbox» (Keimung in Schaumstoffwürfeln, Deckel der Anzuchtbox dunkelt ab); ebenso Abschnitt «Pak Choi im Steckbrief», Zeile «Keimung»',
  kurzzitat: 'Pak Choi ist ein Dunkelkeimer.',
  evidenzklasse: 'C',
  vermerk: 'keine',
  freigegeben_am: '2026-11-12',
};

export function vor0056(pfad: string, t: ReturnType<typeof tabelle>): ReturnType<typeof tabelle> {
  if (pfad === PFAD.quelle) return { ...t, zeilen: t.zeilen.filter((z) => z['zeile_id'] !== QUELLE_0056) };
  if (pfad === PFAD.profilwert)
    return {
      ...t,
      zeilen: t.zeilen.map((z) => (z['zeile_id'] === KEIMART_PAK_CHOI ? { ...z, ...VORHER } : z)),
    };
  return t;
}
