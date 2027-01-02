// Nachbarn eines Gefässes oder einer Anzuchtbox (Plan 417, Entscheid 0066 Punkt 2): die Pfeile im Kopf der Maske
// «Gefäss». Dieselbe Reihenfolge wie Rundgang und Heute (ortsfolge(), Laufweg der Anlage). Rein.
import { ortsfolge } from '../rundgang/plan.ts';
import { anlagenAus, gefaessAm, plaetzeAus, type Teile } from './teile.ts';

export interface Nachbarort {
  code: string;
  kennung: string;
}

/**
 * Vorheriger und nächster Ort derselben Anlage und derselben Art: Gefässe unter sich, Anzuchtboxen unter sich; nach dem
 * letzten folgt der erste. Plätze ohne Gefäss zählen nicht. undefined, wenn es keinen zweiten Ort gibt, und für
 * Messstelle und Lager.
 */
export function nachbarOrte(
  teile: Teile,
  code: string,
): { vorher: Nachbarort; naechster: Nachbarort } | undefined {
  for (const anlage of anlagenAus(teile)) {
    const plaetze = plaetzeAus(teile, anlage.id);
    const hier = plaetze.find((p) => `${anlage.kuerzel}-${p.kennung}` === code);
    if (!hier) continue;
    const rolle = hier.rolle;
    if (rolle !== 'gefaess' && rolle !== 'anzuchtort') return undefined;
    // die ganze Anlage ordnen und erst danach die Art wählen: ohne Laufweg hängt die Folge der Ebenen auch an den Boxen
    const orte = plaetze.flatMap((p) => {
      if (p.rolle !== 'anzuchtort' && (p.rolle !== 'gefaess' || !gefaessAm(teile, p.id))) return [];
      return [
        {
          platzId: p.id,
          code: `${anlage.kuerzel}-${p.kennung}`,
          kennung: p.kennung,
          rolle: p.rolle,
          bereichId: p.bereich_id,
        },
      ];
    });
    const folge = ortsfolge(teile, anlage.id, orte)
      .flatMap((e) => e.orte)
      .filter((o) => o.rolle === rolle);
    const i = folge.findIndex((o) => o.code === code);
    const vorher = folge.at(i - 1);
    const naechster = folge[(i + 1) % folge.length];
    if (i < 0 || folge.length < 2 || !vorher || !naechster) return undefined;
    return {
      vorher: { code: vorher.code, kennung: vorher.kennung },
      naechster: { code: naechster.code, kennung: naechster.kennung },
    };
  }
  return undefined;
}
