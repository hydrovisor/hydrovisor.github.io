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
 * auf Masken mit der Leiste unten: ein Neuladen verwirft sonst angefangene Eingaben. In Heute ohne Ablauf steht der
 * Hinweis oben allein.
 */
export function zeileNeueVersion({
  route,
  neueVersionWartet,
  ablaufOffen,
  mitLeiste,
}: HinweisLage & { mitLeiste: boolean }): 'laden' | 'in_heute' | 'nach_ablauf' | undefined {
  if (!neueVersionWartet || ablaufOffen === undefined || OHNE_ZEILE.includes(route.name)) return undefined;
  if (ablaufOffen) return 'nach_ablauf';
  if (route.name === 'heute') return undefined;
  return mitLeiste ? 'laden' : 'in_heute';
}
