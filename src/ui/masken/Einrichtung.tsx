// Einrichtungs-Checkliste in Heute (UC0, K29, B-04, 05_masken.md 3.1; Plan 18): acht Punkte in fester Reihenfolge,
// jeder hakt sich durch die Erfassung selbst ab; sind alle erfüllt, verschwindet die Liste.
import { useEffect, useState } from 'react';
import {
  checklisteZeigen,
  einrichtungsStand,
  EINWEICHEN_MS,
  type Punkt,
  punktTaste,
} from '../../domain/einrichtung/checkliste.ts';
import { Button } from '../bausteine/Button.tsx';
import { Symbol } from '../bausteine/Symbol.tsx';
import { Checklist } from '../bausteine/Checklist.tsx';
import { useBuendel } from '../buendel.tsx';
import { abschlussGemerkt, abschlussMerken, einweichenEndeLesen, einweichenStarten } from '../einweichen.ts';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { einrichtungOffenGemerkt, einrichtungOffenMerken } from '../heutePosition.ts';
import { hashZu } from '../router.ts';

function Aktion({
  punkt,
  starten,
  ueberspringen,
}: {
  punkt: Punkt;
  starten: () => void;
  ueberspringen: () => void;
}) {
  const z = punkt.ziel;
  const taste = punktTaste(punkt);
  // #185: wer den Messstift schon eingelegt hat, hakt den Punkt mit «Einweichen überspringen» sofort ab
  const schon = (
    <Button symbol="ueberspringen" variant="secondary" onClick={ueberspringen}>
      Einweichen überspringen
    </Button>
  );
  if (z.art === 'einweichen')
    return punkt.timerEnde === undefined ? (
      <>
        <Button symbol={taste.symbol} variant="secondary" onClick={starten}>
          {taste.text}
        </Button>
        {schon}
      </>
    ) : (
      <>
        <span className="hv-check-menge">Läuft, hakt sich nach 12 Stunden selbst ab</span>
        {schon}
      </>
    );
  if (z.art === 'gefaess-neu')
    return (
      <a
        className="hv-btn hv-btn-secondary"
        href={hashZu({ name: 'gefaess-neu', ...(z.rolle ? { rolle: z.rolle } : {}) })}
      >
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'pruefen')
    return (
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'pruefen', code: z.code })}>
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'anlage-neu')
    return (
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'anlage-neu' })}>
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'vorlagen')
    return (
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'vorlagen' })}>
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'etiketten')
    return (
      <a
        className="hv-btn hv-btn-secondary"
        href={hashZu({ name: 'etiketten', ...(z.kuerzel ? { kuerzel: z.kuerzel } : {}) })}
      >
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'saeen')
    return (
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'saeen' })}>
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  if (z.art === 'messen')
    return (
      <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'messen', code: z.code })}>
        <Symbol name={taste.symbol} />
        {taste.text}
      </a>
    );
  return <span className="hv-check-menge">Ablauf folgt mit einer der nächsten Versionen</span>;
}

/** `eingeklappt`: in Heute stehen fällige Aufgaben, die Liste ist nur eine Zeile mit dem Stand (UX1, Plan 223) */
export function Einrichtung({ eingeklappt = false }: { eingeklappt?: boolean }) {
  const { buendel } = useBuendel();
  const [geoeffnet, setGeoeffnet] = useState(() => einrichtungOffenGemerkt());
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [ende, setEnde] = useState(() => einweichenEndeLesen());
  const [gemerkt] = useState(() => abschlussGemerkt());
  const stand = einrichtungsStand(buendel?.teile, new Date(jetzt), ende);
  const timerLaeuft = stand.punkte.some((p) => p.timerEnde !== undefined);

  // Countdown nur, solange der Timer läuft
  useEffect(() => {
    if (!timerLaeuft) return undefined;
    const uhr = window.setInterval(() => setJetzt(Date.now()), 1000);
    return () => window.clearInterval(uhr);
  }, [timerLaeuft]);

  useEffect(() => {
    if (stand.vollstaendig) abschlussMerken();
  }, [stand.vollstaendig]);

  if (!checklisteZeigen(stand, gemerkt)) return null;
  const starten = () => {
    const neu = Date.now() + EINWEICHEN_MS;
    einweichenStarten(neu);
    setEnde(neu);
    setJetzt(Date.now());
  };
  const ueberspringen = () => {
    const neu = Date.now();
    einweichenStarten(neu);
    setEnde(neu);
    setJetzt(neu);
  };
  const erledigt = stand.punkte.filter((p) => p.erledigt).length;
  const titel = `Einrichtung · ${String(erledigt)} von 8 erledigt`;
  const offen = !eingeklappt || geoeffnet;
  return (
    <section className="hv-einrichtung" aria-labelledby="einrichtung-titel">
      <h2 id="einrichtung-titel" className="hv-einrichtung-titel">
        {eingeklappt ? (
          <Aufklappzeile
            titel={titel}
            offen={offen}
            onWechsel={(o) => {
              einrichtungOffenMerken(o);
              setGeoeffnet(o);
            }}
          />
        ) : (
          titel
        )}
      </h2>
      {offen ? (
        <Checklist
          variante="selbst"
          label="Einrichtung"
          erledigteZusammenfassen
          jetzt={jetzt}
          zeilen={stand.punkte.map((p) => ({
            nr: p.nr,
            titel: p.titel,
            zustand: p.zustand,
            ...(p.timerEnde !== undefined ? { timerEnde: p.timerEnde } : {}),
            ...(p.zustand === 'aktiv'
              ? { aktion: <Aktion punkt={p} starten={starten} ueberspringen={ueberspringen} /> }
              : {}),
          }))}
        />
      ) : null}
    </section>
  );
}
