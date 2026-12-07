// Kürzel je Sorte für das Lochbild der Maske «Gefäss» (Issue #343, Plan 343 A5): zwei Zeichen, im Gefäss eindeutig.
// Rein: nur Namen hinein, Kürzel heraus.

const gross = (s: string) => s.charAt(0).toLocaleUpperCase('de-CH') + s.slice(1).toLocaleLowerCase('de-CH');

/** Buchstaben und Ziffern der Wörter des Namens */
function woerter(name: string): string[] {
  return name
    .split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.trim())
    .filter((w) => w !== '');
}

/** Kandidaten in der Reihenfolge der Wahl: Anfangsbuchstaben, dann erster Buchstabe mit jedem weiteren */
function kandidaten(name: string): string[] {
  const w = woerter(name);
  const erstes = w[0] ?? '';
  if (erstes === '') return [];
  const liste: string[] = [];
  const zweites = w[1];
  if (zweites)
    liste.push(erstes.charAt(0).toLocaleUpperCase('de-CH') + zweites.charAt(0).toLocaleUpperCase('de-CH'));
  const rest = w.join('').slice(1);
  for (const z of rest) liste.push(gross(erstes.charAt(0) + z));
  if (liste.length === 0) liste.push(erstes.charAt(0).toLocaleUpperCase('de-CH'));
  return liste;
}

/**
 * Kürzel je Sortenname in der gegebenen Reihenfolge: «Lollo Rossa Loka» → «LR», «Roxette» → «Ro». Bei Gleichheit der
 * nächste freie Kandidat, sonst der erste Buchstabe mit einer Ziffer («R2»).
 */
export function sortenKuerzel(namen: readonly string[]): Map<string, string> {
  const ergebnis = new Map<string, string>();
  const vergeben = new Set<string>();
  for (const name of namen) {
    if (ergebnis.has(name)) continue;
    const k = kandidaten(name);
    let kuerzel = k.find((x) => !vergeben.has(x));
    if (!kuerzel) {
      const anfang = (k[0] ?? '?').charAt(0);
      let n = 2;
      while (vergeben.has(`${anfang}${String(n)}`)) n += 1;
      kuerzel = `${anfang}${String(n)}`;
    }
    vergeben.add(kuerzel);
    ergebnis.set(name, kuerzel);
  }
  return ergebnis;
}
