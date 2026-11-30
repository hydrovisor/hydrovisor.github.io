// Eine Sorte in der Liste «Saatgut» (Plan 211 A11): Sortenzeile als Link mit Tütenbild über einen signierten Link
// (60 s, useTuetenbild). Ohne Foto, ohne Verbindung, während der Link geholt wird oder bei einem Fehler das
// Kamerasymbol.
import type { SaatgutZeile } from '../domain/sorten/saatgut.ts';
import { Sortenzeile } from './bausteine/Sortenzeile.tsx';
import { hashZu } from './router.ts';
import { useTuetenbild } from './tuetenbildLink.ts';

export function SaatgutEintrag({ zeile }: { zeile: SaatgutZeile }) {
  const { bild, fehler } = useTuetenbild(zeile.fotoPfad);
  // Plan 215 A6: aufgebrauchte Sorten nur mit dem Wort «aufgebraucht»
  const zusatz = zeile.ohneFoto && !zeile.aufgebraucht ? `${zeile.status} · ohne Foto` : zeile.status;
  return (
    <Sortenzeile
      titel={zeile.name}
      zusatz={zusatz}
      href={hashZu({ name: 'sorte', sorte: zeile.sorteId })}
      bild={bild}
      onBildFehler={fehler}
    />
  );
}
