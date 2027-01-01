// Anzeigename einer Sorte mit ihrem Gemüse davor: «Chili Prairie Fire» (Plan zum Titel, Entscheid 0061). Einzige Stelle
// für diesen Namen; der reine Sortenname steht nur, wo das Gemüse schon als Überschrift darüber steht. Rein.
import { zeilen, type Teile } from '../anlage/teile.ts';

interface SorteZeile {
  sorte_id: string;
  art_id?: string;
  name: string;
  gueltig_bis?: string | null;
}
interface ArtZeile {
  art_id: string;
  name_de?: string;
  gueltig_bis?: string | null;
}

/** gültige Fassung, sonst die erste gefundene (Sorte oder Art ausser Betrieb) */
const fassung = <T extends { gueltig_bis?: string | null }>(liste: readonly T[]): T | undefined =>
  liste.find((z) => (z.gueltig_bis ?? null) === null) ?? liste[0];

/** «Gemüse Sorte»; ohne Gemüse oder wenn die Sorte schon damit beginnt («Schnittlauch grob») nur die Sorte */
export function mitGemuese(gemuese: string | null | undefined, sorte: string): string {
  const g = (gemuese ?? '').trim();
  return g === '' || sorte.toLocaleLowerCase('de').startsWith(g.toLocaleLowerCase('de'))
    ? sorte
    : `${g} ${sorte}`;
}

const sorteZeile = (teile: Teile, sorteId: string | undefined) =>
  fassung(zeilen<SorteZeile>(teile, 'sorte').filter((s) => s.sorte_id === sorteId));

/** Anzeigename «Chili Prairie Fire»; unbekannte Sorte undefined */
export function sortenTitel(teile: Teile, sorteId: string | undefined): string | undefined {
  const s = sorteZeile(teile, sorteId);
  if (!s) return undefined;
  const art = fassung(zeilen<ArtZeile>(teile, 'art').filter((a) => a.art_id === s.art_id));
  return mitGemuese(art?.name_de, s.name);
}

const sorteIdVon = (teile: Teile, satzId: string) =>
  zeilen<{ id: string; sorte_id: string }>(teile, 'satz').find((s) => s.id === satzId)?.sorte_id;

/** Anzeigename der Sorte eines Satzes */
export const sorteDesSatzes = (teile: Teile, satzId: string): string | undefined =>
  sortenTitel(teile, sorteIdVon(teile, satzId));

/** Sortenname ohne Gemüse: Grundlage der Kürzel an Loch und Würfel («Prairie Fire» → «PF») */
export const sortennameDesSatzes = (teile: Teile, satzId: string): string | undefined =>
  sorteZeile(teile, sorteIdVon(teile, satzId))?.name;
