// Baustein Steckbrief (design-system/components/Steckbrief.md, Plan 401): Foto links, daneben höchstens vier Werte mit
// Symbol, alles ohne Scrollen neben der Hauptaktion. Fehlt ein Wert, steht das Wort «offen».
import type { ReactNode } from 'react';
import type { SymbolName } from '../../domain/symbole.ts';
import { Symbol } from './Symbol.tsx';

export interface SteckbriefWert {
  symbol: SymbolName;
  /** fehlt er, steht «offen» */
  wert?: string | undefined;
  /** was der Wert ist («Keimdauer») oder was er heisst («braucht Licht») */
  text: string;
}

export function Steckbrief({
  label,
  foto,
  werte,
}: {
  label: string;
  foto: ReactNode;
  werte: readonly SteckbriefWert[];
}) {
  return (
    <div className="hv-steckbrief">
      {foto}
      <ul className="hv-steckbrief-werte" aria-label={label}>
        {werte.map((w) => (
          <li key={w.symbol} className="hv-steckbrief-wert">
            <Symbol name={w.symbol} />
            <span>
              {w.wert ? <strong>{w.wert}</strong> : <em>offen</em>} <small>{w.text}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
