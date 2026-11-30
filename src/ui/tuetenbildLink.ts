// Signierter Link zum Tütenbild (Plan 211 A11, #321): ohne Pfad, ohne Verbindung oder während der Link geholt wird
// kein Bild (der Baustein zeigt das Kamerasymbol); lädt das Bild nicht, wird einmal neu signiert, danach bleibt der
// Platzhalter (wie Plan 207 A8). Gemeinsam für «Saatgut» und Säen Schritt 1.
import { useEffect, useState } from 'react';
import { fotoLink } from '../daten/ki.ts';

export function useTuetenbild(pfad: string | undefined): { bild: string | undefined; fehler: () => void } {
  const [versuch, setVersuch] = useState(0);
  const [link, setLink] = useState<{ schluessel: string; url?: string | undefined }>();
  const schluessel = `${pfad ?? ''}#${String(versuch)}`;

  useEffect(() => {
    if (!pfad || versuch > 1) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    let aktiv = true;
    void fotoLink(pfad).then((url) => {
      if (aktiv) setLink({ schluessel, url });
    });
    return () => {
      aktiv = false;
    };
  }, [pfad, versuch, schluessel]);

  const bild = link?.schluessel === schluessel && versuch <= 1 ? link.url : undefined;
  return { bild, fehler: () => setVersuch((v) => v + 1) };
}
