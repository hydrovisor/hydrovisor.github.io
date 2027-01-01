// Baustein Meldezeile (design-system/components/Meldezeile.md): fest über Leiste und festem Fuss, Text und Aktion
import type { SymbolName } from '../../domain/symbole.ts';
import { Button } from './Button.tsx';

interface MeldezeileProps {
  text: string;
  /** `name` = zugänglicher Name, wenn er mehr sagt als das sichtbare Wort («Rückgängig machen») */
  aktion?: { text: string; name?: string; symbol: SymbolName; onClick: () => void; gesperrt?: boolean };
}

export function Meldezeile({ text, aktion }: MeldezeileProps) {
  return (
    <div className="hv-meldezeile" role="status" aria-live="polite" data-density="regal">
      <span className="hv-meldezeile-text">{text}</span>
      {aktion ? (
        <span className="hv-meldezeile-aktion">
          <Button
            symbol={aktion.symbol}
            aria-label={aktion.name}
            variant="secondary"
            className="hv-btn-gestapelt"
            disabled={aktion.gesperrt === true}
            onClick={aktion.onClick}
          >
            {aktion.text}
          </Button>
        </span>
      ) : null}
    </div>
  );
}
