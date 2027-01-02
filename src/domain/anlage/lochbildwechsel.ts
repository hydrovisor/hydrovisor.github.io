// Was an den Löchern eines Gefässes hängt, bevor sich sein Lochbild oder seine Rolle ändert (R8.3, R9.3; Plan 21, Plan 407,
// Plan 414): Pflanzen, Reservierungen und Töpfe zwischen zwei Gefässen. Gemeinsam für «Gefäss ändern», «Gefäss
// erfassen» und «Gefäss entfernen». Rein.
import { deckelBelegung, topfOrt } from '../pflanzung/topf.ts';
import { zurueckstellZiel } from '../pflanzung/zurueckstellen.ts';
import { sorteDesSatzes } from '../sorten/titel.ts';
import { zeilen, type Teile } from './teile.ts';

export interface Lochbild {
  topfdurchmesser_mm: number;
  loecher_je_reihe: readonly number[];
}

/** gleich = gleiche Lochzahl und gleiche Topfgrösse; die Aufteilung in Reihen zählt nicht (Plan 21 A8) */
export function lochbildGleich(a: Lochbild, b: Lochbild): boolean {
  const zahl = (l: Lochbild) => l.loecher_je_reihe.reduce((x, y) => x + y, 0);
  return a.topfdurchmesser_mm === b.topfdurchmesser_mm && zahl(a) === zahl(b);
}

export interface PflanzeAmPlatz {
  art: 'pflanzung' | 'reservierung';
  pflanzungId: string;
  satzId: string;
}

/**
 * Aktive Pflanzungen am Platz (Ortsereignis, sonst Ort des Satzes) und aktive Reservierungen auf Töpfe mit
 * Heimplatz hier (Plan 21 «Pflanzen am Platz»).
 */
export function pflanzenAmPlatz(teile: Teile, platzId: string): PflanzeAmPlatz[] {
  const saetze = zeilen<{
    id: string;
    anzuchtort_platz_id: string | null;
    direktsaat_platz_id: string | null;
    storniert_am: string | null;
  }>(teile, 'satz').filter((s) => s.storniert_am === null);
  const satzOrt = new Map(saetze.map((s) => [s.id, s.anzuchtort_platz_id ?? s.direktsaat_platz_id]));
  const zustaende = zeilen<{
    pflanzung_id: string;
    satz_id: string;
    status: string;
    platz_id: string | null;
  }>(teile, 'v_pflanzung_zustand').filter((p) => p.status === 'aktiv');
  const ergebnis: PflanzeAmPlatz[] = zustaende
    .filter((p) => (p.platz_id ?? satzOrt.get(p.satz_id)) === platzId)
    .map((p) => ({ art: 'pflanzung', pflanzungId: p.pflanzung_id, satzId: p.satz_id }));
  const toepfeHier = new Set(
    zeilen<{ id: string; heim_platz_id: string; storniert_am: string | null }>(teile, 'netztopf')
      .filter((n) => n.storniert_am === null && n.heim_platz_id === platzId)
      .map((n) => n.id),
  );
  // Töpfe mit Heimplatz hier, die mit einer aktiven Pflanzung anderswo stehen (Prüfer Runde 1, Befund 7)
  for (const z of zustaende)
    if (
      (z as { netztopf_id?: string | null }).netztopf_id &&
      toepfeHier.has(String((z as { netztopf_id?: string | null }).netztopf_id)) &&
      !ergebnis.some((e) => e.pflanzungId === z.pflanzung_id)
    )
      ergebnis.push({ art: 'pflanzung', pflanzungId: z.pflanzung_id, satzId: z.satz_id });
  const satzVon = new Map(
    zeilen<{ id: string; satz_id: string }>(teile, 'pflanzung').map((p) => [p.id, p.satz_id]),
  );
  for (const z of zustaende) if (!satzVon.has(z.pflanzung_id)) satzVon.set(z.pflanzung_id, z.satz_id);
  for (const r of zeilen<{ pflanzung_id: string; netztopf_id: string; storniert_am?: string | null }>(
    teile,
    'v_reservierung_aktiv',
  ))
    if ((r.storniert_am ?? null) === null && toepfeHier.has(r.netztopf_id))
      ergebnis.push({
        art: 'reservierung',
        pflanzungId: r.pflanzung_id,
        satzId: satzVon.get(r.pflanzung_id) ?? '',
      });
  return ergebnis;
}

/** Sorten der Sätze mit Gemüse, ohne Wiederholung */
export function sortenDer(teile: Teile, satzIds: readonly string[]): string[] {
  return [...new Set(satzIds.map((id) => sorteDesSatzes(teile, id) ?? 'Satz'))];
}

/**
 * Töpfe ohne Pflanze zwischen diesem und einem anderen Gefäss, mit Kennung und Ort. Das Angleichen der Töpfe ergäbe mit
 * einem fremden hier zwei Töpfe im selben Loch oder nähme ihm das Loch; ein eigener anderswo verschwände still von dort
 * (Plan 405 A2, Plan 407).
 */
export function toepfeUnterwegs(teile: Teile, platzId: string): { netztopfId: string; text: string }[] {
  return deckelBelegung(teile, platzId).flatMap((l) => {
    const ort = l.netztopfId && l.zustand !== 'belegt' ? topfOrt(teile, l.netztopfId) : undefined;
    if (!ort) return [];
    if (ort.platzId === platzId && ort.heimPlatzId !== platzId)
      return [
        { netztopfId: ort.netztopfId, text: `Topf ${ort.kennung} steht noch in Loch ${String(l.lochNr)}` },
      ];
    return l.abwesend && ort.platzId !== platzId
      ? [
          {
            netztopfId: ort.netztopfId,
            text: `Topf ${l.abwesend.replace(' auf ', ' steht noch auf ')}`,
          },
        ]
      : [];
  });
}

/**
 * Was ein anderes Lochbild hindert: zuerst Pflanzen und Reservierungen, sonst Töpfe zwischen zwei Gefässen.
 * `toepfe_station`: alle davon gehen mit «Zurückstellen» heim
 */
export function lochbildHindernis(
  teile: Teile,
  platzId: string,
): { art: 'pflanzen' | 'toepfe_station' | 'toepfe'; grund: string } | undefined {
  const pflanzen = pflanzenAmPlatz(teile, platzId);
  if (pflanzen.length > 0) {
    const sorten = sortenDer(
      teile,
      pflanzen.map((p) => p.satzId),
    );
    return { art: 'pflanzen', grund: `im Gefäss stehen Pflanzen (${sorten.join(', ')})` };
  }
  const unterwegs = toepfeUnterwegs(teile, platzId);
  if (unterwegs.length === 0) return undefined;
  return {
    art: unterwegs.every((u) => zurueckstellZiel(teile, u.netztopfId)) ? 'toepfe_station' : 'toepfe',
    grund: unterwegs.map((u) => u.text).join(', '),
  };
}
