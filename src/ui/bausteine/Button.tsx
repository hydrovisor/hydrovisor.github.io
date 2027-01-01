// Baustein Button (design-system/components/Button.md)
import type { ButtonHTMLAttributes } from 'react';
import type { SymbolName } from '../../domain/symbole.ts';
import { Symbol } from './Symbol.tsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'default' | 'compact';
  block?: boolean;
  /** Symbol links neben dem Wort (Symbol.md, Plan 401); ersetzt nie den Text */
  symbol?: SymbolName;
}

export function Button({
  variant = 'primary',
  size = 'default',
  block,
  symbol,
  className,
  children,
  ...rest
}: ButtonProps) {
  const klassen = [
    'hv-btn',
    `hv-btn-${variant}`,
    size === 'compact' && 'hv-btn-compact',
    block && 'hv-btn-block',
    className,
  ];
  return (
    <button type="button" {...rest} className={klassen.filter(Boolean).join(' ')}>
      {symbol ? <Symbol name={symbol} /> : null}
      {children}
    </button>
  );
}
