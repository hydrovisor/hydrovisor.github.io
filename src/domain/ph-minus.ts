// pH-Minus in zwei Formen (Entscheid 0051, Plan 370): flüssig in ml (Produkt ph_minus), Pulver in mg (Produkt
// ph_minus_pulver). Eine Menge trägt ihre Form immer mit, damit mg nie als ml gelesen wird. Rein.
import { mlText } from './rechner-zahlen.ts';

export type PhForm = 'fluessig' | 'pulver';

export const PH_PRODUKT = { fluessig: 'ph_minus', pulver: 'ph_minus_pulver' } as const satisfies Record<
  PhForm,
  string
>;

/** flüssig in Zehnteln ml, Pulver in ganzen mg */
export type PhMenge = { form: 'fluessig'; zehntelMl: number } | { form: 'pulver'; mg: number };

export function phMengeText(m: PhMenge): string {
  return m.form === 'pulver' ? `${String(m.mg)} mg` : mlText(m.zehntelMl);
}

export function istPhMinus(produktId: string): boolean {
  return produktId === PH_PRODUKT.fluessig || produktId === PH_PRODUKT.pulver;
}

/** Ist vor Soll, je Form nur aus ihrer Einheit; anderes Produkt undefined */
export function phMengeAusPosition(p: Readonly<Record<string, unknown>>): PhMenge | undefined {
  if (p['produkt_id'] === PH_PRODUKT.pulver)
    return { form: 'pulver', mg: Math.round(Number(p['ist_mg'] ?? p['soll_mg'] ?? 0)) };
  if (p['produkt_id'] === PH_PRODUKT.fluessig)
    return { form: 'fluessig', zehntelMl: Math.round(Number(p['ist_ml'] ?? p['soll_ml'] ?? 0) * 10) };
  return undefined;
}
