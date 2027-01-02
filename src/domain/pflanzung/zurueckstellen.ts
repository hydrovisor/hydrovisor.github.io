// Leeren Topf von der Station zurückstellen (Issue #414, Plan 414; R8.3): Endet eine Pflanze auf der Station, bleibt ihr
// 8-cm-Topf dort stehen, und «Verschieben» ist ab der Station gesperrt. Ein Ereignis `verschieben` am Topf ohne
// Pflanzung bringt ihn an seinen Heimplatz. Rein: `jetzt` und IDs von aussen.
import { zeilen, type NetztopfZeile, type PlatzZeile, type Teile } from '../anlage/teile.ts';
import type { Vorgang } from '../datenpfad/erfassung.ts';
import { istStation, topfOrt, type TopfOrt } from './topf.ts';

export interface ZurueckstellZiel {
  topf: TopfOrt;
  platzId: string;
  lochNr: number;
  /** «2.1 Loch 5» */
  text: string;
  /** Heimloch, in dem ein anderer Topf steht; dann ist das Ziel das Loch, das dadurch leer steht */
  besetzt?: string;
}

/** aktive Pflanze im Topf; eine Pflanze ohne eigenen Topf im selben Loch zählt dazu (A4) */
function traegtPflanze(teile: Teile, topf: TopfOrt): boolean {
  return zeilen<{
    status: string;
    netztopf_id: string | null;
    platz_id: string | null;
    loch_nr: number | null;
  }>(teile, 'v_pflanzung_zustand').some(
    (z) =>
      z.status === 'aktiv' &&
      (z.netztopf_id
        ? z.netztopf_id === topf.netztopfId
        : z.platz_id === topf.platzId && Number(z.loch_nr) === topf.lochNr),
  );
}

/**
 * Wohin ein leerer Topf von der Station zurückgeht; undefined mit Pflanze, ausserhalb der Station oder am Heimplatz. Steht
 * im Heimloch nach einem früheren «Verschieben» ein anderer Topf, zählt dessen Heimloch, bis eines leer ist (A2). Auch
 * entfernte Gefässe zählen, sonst gäbe es nach der Sperre beim Neuerfassen keinen Weg zurück (A1).
 */
export function zurueckstellZiel(teile: Teile, netztopfId: string): ZurueckstellZiel | undefined {
  const topf = topfOrt(teile, netztopfId);
  if (!topf || !istStation(teile, topf.platzId) || topf.heimPlatzId === topf.platzId) return undefined;
  if (traegtPflanze(teile, topf)) return undefined;
  const stehend = new Map<string, TopfOrt>(
    zeilen<NetztopfZeile>(teile, 'netztopf').flatMap((n) => {
      const o = n.id === netztopfId ? undefined : topfOrt(teile, n.id);
      return o ? [[`${o.platzId}|${String(o.lochNr)}`, o] as const] : [];
    }),
  );
  const loch = (platzId: string, lochNr: number) =>
    `${zeilen<PlatzZeile>(teile, 'platz').find((p) => p.id === platzId)?.kennung ?? ''} Loch ${String(lochNr)}`;
  const gesehen = new Set<string>();
  let ziel = { platzId: topf.heimPlatzId, lochNr: topf.heimLochNr };
  for (;;) {
    const schluessel = `${ziel.platzId}|${String(ziel.lochNr)}`;
    const dort = stehend.get(schluessel);
    if (!dort) break;
    if (gesehen.has(schluessel)) return undefined;
    gesehen.add(schluessel);
    ziel = { platzId: dort.heimPlatzId, lochNr: dort.heimLochNr };
  }
  if (istStation(teile, ziel.platzId)) return undefined;
  return {
    topf,
    ...ziel,
    text: loch(ziel.platzId, ziel.lochNr),
    ...(gesehen.size > 0 ? { besetzt: loch(topf.heimPlatzId, topf.heimLochNr) } : {}),
  };
}

export function zurueckstellVorgang(
  teile: Teile,
  netztopfId: string,
  ids: () => string,
  jetzt: Date,
): { vorgang: Vorgang; text: string } {
  const ziel = zurueckstellZiel(teile, netztopfId);
  if (!ziel) return { vorgang: [], text: '' };
  const id = ids();
  return {
    text: `Topf ${ziel.topf.kennung} zurück in ${ziel.text}`,
    vorgang: [
      {
        art: 'neu',
        tabelle: 'ereignis',
        felder: {
          client_id: id,
          id,
          typ: 'verschieben',
          netztopf_id: netztopfId,
          gilt_ab: jetzt.toISOString(),
          daten: {
            von_platz_id: ziel.topf.platzId,
            von_loch_nr: ziel.topf.lochNr,
            nach_platz_id: ziel.platzId,
            nach_loch_nr: ziel.lochNr,
          },
        },
      },
    ],
  };
}
