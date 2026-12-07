// Eine Sorte in der Liste «Saatgut» (Plan 211 A11): Sortenzeile als Link mit Tütenbild über einen signierten Link
// (60 s, useTuetenbild). Ohne Foto, ohne Verbindung, während der Link geholt wird oder bei einem Fehler das
// Kamerasymbol. Seit Plan 353 (Entscheid 0045): Zusatzzeile mit Keimart und Keimdauer, ein abweichender Status steht
// als Wort im Kennzeichen (zusatzzeile()).
import { keimwerte, zusatzzeile } from '../domain/sorten/ansicht.ts';
import type { SaatgutZeile } from '../domain/sorten/saatgut.ts';
import type { Teile } from '../domain/teile.ts';
import { Sortenzeile } from './bausteine/Sortenzeile.tsx';
import { hashZu } from './router.ts';
import { useTuetenbild } from './tuetenbildLink.ts';

export function SaatgutEintrag({ zeile, teile }: { zeile: SaatgutZeile; teile: Teile }) {
  const { bild, fehler } = useTuetenbild(zeile.fotoPfad);
  const keim = keimwerte(teile, zeile.sorteId);
  const zusatz = zusatzzeile({
    aufgebraucht: zeile.aufgebraucht,
    vollstaendig: zeile.vollstaendig,
    ohneFoto: zeile.ohneFoto,
    keimart: keim.keimart,
    keimdauer: keim.keimdauer,
  });
  return (
    <Sortenzeile
      titel={zeile.name}
      zusatz={zusatz.art === 'wissen' ? zusatz.text : undefined}
      kennzeichen={zusatz.art === 'status' ? zusatz.woerter : undefined}
      href={hashZu({ name: 'sorte', sorte: zeile.sorteId })}
      bild={bild}
      onBildFehler={fehler}
    />
  );
}
