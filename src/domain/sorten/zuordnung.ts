// Zuordnung der Art beim Erfassen einer Tüte (Issue #380, Plan 380, Entscheid 0055): bekannte Art, Vorschlag für eine
// neue Art oder offen (Tim wählt). Rein. Der Vorschlag der KI gilt erst mit «Speichern»; im Zweifel bleibt die Art
// offen, damit keine zweite Art für dieselbe Pflanze entsteht.
import { KULTURFORMEN_JE_TYP, type Kulturtyp } from '../wissen/luecken.ts';
import type { Artzuordnung } from '../ki/schema.ts';
import {
  artVorschlagen,
  kulturtypVorschlagen,
  neueArtId,
  type ArtZeile,
  type KulturgruppeZeile,
  type SorteZeile,
} from './erfassung.ts';

export type ArtErgebnis =
  | { art: 'bekannt'; artId: string }
  | { art: 'neu'; neueArt: { nameDe: string; nameWiss: string; kulturgruppeId: string } }
  | { art: 'offen' };

const OFFEN: ArtErgebnis = { art: 'offen' };
const RANG = /^(subsp|ssp|var|convar|f|cv)\.?$/i;
const klein = (w: string): string => w.trim().replace(/\s+/g, ' ').toLowerCase();

/** botanischer Name ohne Autorkürzel: «Mentha spicata L.» → «Mentha spicata», «Mentha x piperita» → «Mentha × piperita» */
export function nameOhneAutor(name: string): string {
  const woerter = name.trim().replace(/×/g, ' × ').split(/\s+/).filter(Boolean);
  const kern: string[] = [];
  let i = 0;
  const gattung = woerter[i++];
  if (gattung === undefined) return '';
  kern.push(gattung);
  if (/^[×x]$/i.test(woerter[i] ?? '')) {
    kern.push('×');
    i++;
  }
  const art = woerter[i++];
  if (art === undefined) return kern.join(' ');
  kern.push(art);
  for (; i < woerter.length; i++) {
    const rang = woerter[i] ?? '';
    const epithet = woerter[i + 1];
    // «L. f. ex Hort.» nennt Autoren (filius, ex), keine Form
    if (RANG.test(rang) && epithet !== undefined && epithet !== 'ex' && /^[a-z-]+$/.test(epithet)) {
      kern.push(rang.endsWith('.') ? rang : `${rang}.`, epithet);
      i++;
    }
  }
  return kern.join(' ');
}

const vergleichsname = (name: string): string => klein(nameOhneAutor(name).replace(/×/g, ' '));
const gattungArt = (name: string): string => vergleichsname(name).split(' ').slice(0, 2).join(' ');

/** Art aus dem gedruckten Text und der Einordnung der KI; Regeln 1 bis 6 in docs/plaene/380.md */
export function artZuordnen(
  arten: readonly ArtZeile[],
  gruppen: readonly KulturgruppeZeile[],
  kiArt: string | null | undefined,
  zuordnung: Artzuordnung | null | undefined,
): ArtErgebnis {
  const gedruckt = artVorschlagen(arten, kiArt);
  if (gedruckt) return { art: 'bekannt', artId: gedruckt };
  if (!zuordnung) return OFFEN;

  const nameWiss = nameOhneAutor(zuordnung.name_wiss);
  const nameDe = zuordnung.name_de.trim();
  const gueltig = arten.filter((a) => a.gueltig_bis === null);
  const gleiche = gueltig.filter(
    (a) => a.name_wiss.trim() !== '' && gattungArt(a.name_wiss) === gattungArt(nameWiss),
  );
  if (gleiche.length > 0) {
    // eine Unterart oder Varietät zählt nur mit gleichem Epithet: Mizuna (Brassica rapa) ist kein Pak Choi
    const unterart = (n: string) => vergleichsname(n).split(' ').slice(2).at(-1);
    const passend = gleiche.filter((a) => {
      const epithet = unterart(a.name_wiss);
      return epithet === undefined || epithet === unterart(nameWiss);
    });
    return passend.length === 1 && passend[0] ? { art: 'bekannt', artId: passend[0].art_id } : OFFEN;
  }
  if (nameDe === '' || gueltig.some((a) => klein(a.name_de) === klein(nameDe))) return OFFEN;
  if (!/^[A-Z][a-z-]+ (× )?[a-z-]{2,}( |$)/.test(nameWiss)) return OFFEN;
  const leitkultur = gruppen.find((g) => g.kulturgruppe_id === zuordnung.kulturgruppe)?.leitkultur_art_id;
  if (!leitkultur || !gueltig.some((a) => a.art_id === leitkultur)) return OFFEN;
  if (arten.some((a) => a.art_id === neueArtId(nameWiss))) return OFFEN;
  return { art: 'neu', neueArt: { nameDe, nameWiss, kulturgruppeId: zuordnung.kulturgruppe } };
}

const FOLGE: readonly Kulturtyp[] = ['blatt', 'knolle', 'frucht'];

/** Kulturtyp einer neuen Art: der häufigste in der Kulturgruppe, der zu den Kulturformen der Leitkultur passt */
export function kulturtypFuerGruppe(
  sorten: readonly SorteZeile[],
  arten: readonly ArtZeile[],
  gruppen: readonly KulturgruppeZeile[],
  kulturgruppeId: string,
): Kulturtyp | undefined {
  const leitkultur = gruppen.find((g) => g.kulturgruppe_id === kulturgruppeId)?.leitkultur_art_id;
  const formen = arten.find((a) => a.art_id === leitkultur && a.gueltig_bis === null)?.kulturformen_erlaubt;
  if (!formen) return undefined;
  const artIds = new Set(
    arten.filter((a) => a.gueltig_bis === null && a.kulturgruppe_id === kulturgruppeId).map((a) => a.art_id),
  );
  const zahl = (typ: Kulturtyp) =>
    sorten.filter((s) => s.gueltig_bis === null && artIds.has(s.art_id) && s.kulturtyp === typ).length;
  const passend = FOLGE.filter((typ) => KULTURFORMEN_JE_TYP[typ].some((k) => formen.includes(k)));
  let beste = passend[0];
  for (const typ of passend) if (beste && zahl(typ) > zahl(beste)) beste = typ;
  return beste;
}

/**
 * Kulturtyp zur gewählten Art: nach ihren Sorten, sonst nach ihrer Kulturgruppe. Eine bekannte Art ohne Sorten bekommt
 * damit denselben Wert wie als neue Art; nach einem Teilerfolg (Art steht, Sorte fehlt) bleibt der Vorschlag gleich.
 */
export function kulturtypHerleiten(
  sorten: readonly SorteZeile[],
  arten: readonly ArtZeile[],
  gruppen: readonly KulturgruppeZeile[],
  wahl: { artId?: string | undefined; neueArt?: { kulturgruppeId: string } | undefined },
): Kulturtyp | undefined {
  if (wahl.neueArt) return kulturtypFuerGruppe(sorten, arten, gruppen, wahl.neueArt.kulturgruppeId);
  const eigene = kulturtypVorschlagen(sorten, wahl.artId);
  if (eigene) return eigene;
  const art = arten.find((a) => a.art_id === wahl.artId && a.gueltig_bis === null);
  if (!art) return undefined;
  const passend = FOLGE.filter((typ) =>
    KULTURFORMEN_JE_TYP[typ].some((k) => art.kulturformen_erlaubt.includes(k)),
  );
  const ausGruppe = kulturtypFuerGruppe(sorten, arten, gruppen, art.kulturgruppe_id);
  return ausGruppe && passend.includes(ausGruppe) ? ausGruppe : passend[0];
}
