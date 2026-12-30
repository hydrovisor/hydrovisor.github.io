// Service Worker «Hinweis statt Automatik» (docs/spec/04_architektur.md 7, TO7): eine neue Version wird nur in Heute
// und nur ohne laufenden Ablauf angeboten. Ist offen, ob ein Ablauf läuft (undefined), gibt es keinen Hinweis.
import type { Route } from './router.ts';

export interface HinweisLage {
  route: Route;
  neueVersionWartet: boolean;
  ablaufOffen: boolean | undefined;
}

export function hinweisNeueVersionZeigen({ route, neueVersionWartet, ablaufOffen }: HinweisLage): boolean {
  return route.name === 'heute' && neueVersionWartet && ablaufOffen === false;
}

/** Masken ohne Zeile: ohne Sitzung, im Druck und auf der Musterseite (Entscheid 0049) */
const OHNE_ZEILE: readonly Route['name'][] = ['anmelden', 'druck-etiketten', 'muster'];

/**
 * Zeile «Neue Version bereit» in allen Masken (Entscheid 0049). «laden» trägt den Knopf und gilt nur ohne offenen Ablauf
 * auf Masken mit der Leiste unten oder in Info und ohne angefangene Eingabe (`ladenErlaubt`), weil ein Neuladen sie verwirft. In Heute ohne Ablauf steht der
 * Hinweis oben allein.
 */
export function zeileNeueVersion({
  route,
  neueVersionWartet,
  ablaufOffen,
  ladenErlaubt,
}: HinweisLage & { ladenErlaubt: boolean }): 'laden' | 'in_heute' | 'nach_ablauf' | undefined {
  if (!neueVersionWartet || ablaufOffen === undefined || OHNE_ZEILE.includes(route.name)) return undefined;
  if (ablaufOffen) return 'nach_ablauf';
  if (route.name === 'heute') return undefined;
  return ladenErlaubt ? 'laden' : 'in_heute';
}

export type SuchErgebnis =
  { art: 'bereit' } | { art: 'aktuell' } | { art: 'unterwegs'; commit: string } | { art: 'kein_netz' };

/**
 * Ergebnis von «Nach neuer Version suchen» (Entscheid 0050). `serverCommit` stammt aus version.json und fehlt ohne
 * Antwort. «unterwegs»: veröffentlicht, aber auf diesem Gerät noch nicht installiert.
 */
export function suchErgebnis({
  wartet,
  serverCommit,
  eigenerCommit,
}: {
  wartet: boolean;
  serverCommit: string | undefined;
  eigenerCommit: string;
}): SuchErgebnis {
  if (wartet) return { art: 'bereit' };
  if (!serverCommit) return { art: 'kein_netz' };
  return serverCommit === eigenerCommit ? { art: 'aktuell' } : { art: 'unterwegs', commit: serverCommit };
}
