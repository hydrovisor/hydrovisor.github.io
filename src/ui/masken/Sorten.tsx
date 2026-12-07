// Maske «Saatgut» (Saatgut-Manager, Issue #211, Plan 211; bisher «Sorten», UC4; Schreibtisch, Standarddichte): Liste
// nach Gemüse. Seit Plan 353 (Entscheid 0045): Kopf in einer Zeile mit «Tüte erfassen», «Säen» als oberste Taste
// (Entscheid 0026), Filter als eine Zeile Segmente (ein Filter ohne Treffer fehlt, solange er nicht gewählt ist; bleibt
// nur «Vorrätig», steht «n Sorten vorrätig»), «Fotos nachtragen» nur im Filter «Ohne Foto», je Gemüse eine Karte mit
// dichten Zeilen. Die Abläufe «Tüte erfassen» und «Fotos nachtragen» sind Ansichten dieser Maske ohne eigene Route
// (Plan 211 A1); «Von Hand erfassen» steht im ersten Schritt von «Tüte erfassen».
import { useState } from 'react';
import {
  nachtragStarten,
  saatgutGruppen,
  saatgutListe,
  saatgutZahlen,
  type NachtragStand,
  type SaatgutFilter,
} from '../../domain/sorten/saatgut.ts';
import { Button } from '../bausteine/Button.tsx';
import { Segmente, type Segment } from '../bausteine/Segmente.tsx';
import { KameraSymbol } from '../bausteine/Sortenzeile.tsx';
import { jetzt } from '../bundeldaten.ts';
import { useBuendel } from '../buendel.tsx';
import { useLeisteAus } from '../leisteKontext.tsx';
import { hashZu } from '../router.ts';
import { SaatgutEintrag } from '../SaatgutEintrag.tsx';
import '../sorten.css';
import { SaatgutErfassen } from './SaatgutErfassen.tsx';
import { SaatgutNachtragen } from './SaatgutNachtragen.tsx';

type Ansicht = { art: 'liste' } | { art: 'erfassen' } | { art: 'nachtragen'; start: NachtragStand };

export function Sorten() {
  const { buendel, liest } = useBuendel();
  const [ansicht, setAnsicht] = useState<Ansicht>({ art: 'liste' });
  const [filter, setFilter] = useState<SaatgutFilter>('vorraetig');
  const liste = buendel ? saatgutListe(buendel.teile, jetzt()) : [];
  // in den Abläufen ohne Leiste unten (Entscheid 0025, wie Säen ab Schritt 2)
  useLeisteAus(ansicht.art !== 'liste');
  const zurListe = () => {
    setAnsicht({ art: 'liste' });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  };

  if (ansicht.art === 'erfassen') return <SaatgutErfassen onSchliessen={zurListe} />;
  if (ansicht.art === 'nachtragen')
    return <SaatgutNachtragen start={ansicht.start} onSchliessen={zurListe} />;

  const zahlen = saatgutZahlen(liste);
  const gruppen = saatgutGruppen(liste, filter);
  const teile = buendel?.teile ?? {};
  // ein Filter ohne Treffer fehlt, solange er nicht gewählt ist (Entscheid 0045 Punkt 2)
  const segmente: Segment[] = [
    { wert: 'vorraetig', wort: 'Vorrätig', zahl: zahlen.vorraetig },
    ...(zahlen.ohneFoto > 0 || filter === 'ohne_foto'
      ? [{ wert: 'ohne_foto', wort: 'Ohne Foto', zahl: zahlen.ohneFoto }]
      : []),
    ...(zahlen.aufgebraucht > 0 || filter === 'aufgebraucht'
      ? [{ wert: 'aufgebraucht', wort: 'Aufgebraucht', zahl: zahlen.aufgebraucht }]
      : []),
  ];
  return (
    <main className="hv-seite hv-saatgut-seite">
      <header className="hv-seite-kopf hv-saatgut-kopf">
        <h1 className="hv-seite-titel">Saatgut</h1>
        <Button variant="secondary" onClick={() => setAnsicht({ art: 'erfassen' })}>
          <KameraSymbol />
          Tüte erfassen
        </Button>
      </header>
      {/* Säen führt in einen Regal-Ablauf: Taste in Regal-Grösse 68 dp (Plan 232, A) */}
      <a className="hv-btn hv-btn-primary hv-btn-block" data-density="regal" href={hashZu({ name: 'saeen' })}>
        Säen
      </a>
      {liest && !buendel ? <p>Saatgut wird geladen.</p> : null}
      {buendel && liste.length === 0 ? <p>Noch keine Sorte erfasst.</p> : null}
      {liste.length > 0 && segmente.length > 1 ? (
        <Segmente
          label="Filter"
          segmente={segmente}
          gewaehlt={filter}
          onWahl={(w) => setFilter(w === 'ohne_foto' || w === 'aufgebraucht' ? w : 'vorraetig')}
        />
      ) : null}
      {liste.length > 0 && segmente.length === 1 ? (
        <p className="hv-saatgut-zahl">
          {zahlen.vorraetig === 1 ? '1 Sorte vorrätig' : `${String(zahlen.vorraetig)} Sorten vorrätig`}
        </p>
      ) : null}
      {filter === 'ohne_foto' && zahlen.ohneFoto > 0 ? (
        <Button
          variant="secondary"
          block
          onClick={() => setAnsicht({ art: 'nachtragen', start: nachtragStarten(liste) })}
        >
          {`Fotos nachtragen · ${String(zahlen.ohneFoto)} ohne Foto`}
        </Button>
      ) : null}
      {liste.length > 0 && gruppen.length === 0 ? <p>Keine Sorte in diesem Filter.</p> : null}
      {gruppen.map((g, i) => (
        <section
          key={g.gemuese}
          className="hv-saatgut-gruppe"
          aria-labelledby={`saatgut-gruppe-${String(i)}`}
        >
          <h2 id={`saatgut-gruppe-${String(i)}`} className="hv-saatgut-gruppe-titel">
            {g.gemuese}
          </h2>
          <ul className="hv-sortengruppe">
            {g.sorten.map((s) => (
              <li key={s.sorteId}>
                <SaatgutEintrag key={s.fotoPfad ?? 'ohne'} zeile={s} teile={teile} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
