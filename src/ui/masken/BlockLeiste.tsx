// Block-Leiste in der Maske Ansatz (R5.6, Plan 139): Ist das Gefäss Glied eines Wechselblocks und liegt der nächste
// Schritt in einem anderen Gefäss, führt «Weiter mit 2.1: Absaugen» dorthin. Nur ein Vorschlag, keine Sperre (A1).
import { Symbol } from '../bausteine/Symbol.tsx';
import { useEffect, useMemo, useState } from 'react';
import { offeneAblaeufe, type AblaufEintrag } from '../../ablauf/speicher.ts';
import { schrittText, wechselblock } from '../../domain/abhakliste/block.ts';
import type { AblaufStand } from '../../domain/abhakliste/stand.ts';
import { einstellungenAus, type Aufgabe } from '../../domain/aufgaben.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import type { Teile } from '../../domain/teile.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { hashZu } from '../router.ts';

export function BlockLeiste({
  teile,
  platzId,
  stand,
  jetzt,
}: {
  teile: Teile;
  platzId: string;
  stand: AblaufStand;
  jetzt: Date;
}) {
  const [lokal, setLokal] = useState<AblaufEintrag[]>([]);

  // übrige Abläufe beim Öffnen, beim Sichtbarwerden und nach jedem eigenen Haken neu lesen
  const eigeneAktion = stand.letzteAktionAm;
  useEffect(() => {
    let aktiv = true;
    const lesen = () =>
      offeneAblaeufe().then(
        (e) => {
          if (aktiv) setLokal(e);
        },
        () => undefined,
      );
    void lesen();
    const beiSichtbar = () => document.visibilityState === 'visible' && void lesen();
    document.addEventListener('visibilitychange', beiSichtbar);
    return () => {
      aktiv = false;
      document.removeEventListener('visibilitychange', beiSichtbar);
    };
  }, [eigeneAktion]);

  // Aufgaben je Minute rechnen, nicht je Sekunde
  const minute = Math.floor(jetzt.getTime() / 60_000);
  const aufgaben = useMemo<readonly Aufgabe[]>(() => {
    try {
      return verteilteAufgaben(teile, einstellungenAus(teile), new Date(minute * 60_000), ZEITZONE);
    } catch {
      return [];
    }
  }, [teile, minute]);

  const staende = [
    ...lokal.filter((e) => e.art === 'abhakliste' && e.platzId && e.platzId !== platzId),
  ] as unknown as AblaufStand[];
  const block = wechselblock({ teile, aufgaben, lokal: [...staende, stand] }, jetzt, ZEITZONE).find((b) =>
    b.glieder.some((g) => g.platzId === platzId),
  );

  const n = block?.naechster;
  if (n?.art !== 'schritt' || n.platzId === platzId) return null;
  return (
    <a className="hv-btn hv-btn-primary hv-block-leiste" href={hashZu({ name: 'ansatz', code: n.code })}>
      <Symbol name="weiter" />
      {`Weiter mit ${schrittText(n)}`}
    </a>
  );
}
