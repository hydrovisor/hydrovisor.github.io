// Anlagen (Entscheid 0025, Plan 212 und 216): Hauptseite der Leiste unten; ab zwei Anlagen wischt Tim von Anlage zu
// Anlage, die Reiter darüber sind der gleichwertige Tipp (Plan 416, Entscheid 0066). Je Anlage eine Karte mit den Ebenen und ihren Gefässen (belegte, reservierte und freie Töpfe), den Anzuchtboxen mit Inhalt und der
// Messstelle. Ein Tipp öffnet Gefäss oder Box, W die Messmaske; der Fuss öffnet das Regalbild der Anlage.
import { Symbol } from '../bausteine/Symbol.tsx';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  anlagenBelegung,
  type BoxBelegung,
  type GefaessBelegung,
  type SortenAnzahl,
  type TopfZahlen,
} from '../../domain/anlage/belegung.ts';
import { regalFelder, regalStand, type RegalFach, type RegalFeld } from '../../domain/anlage/regalbild.ts';
import { anlagenAus, type AnlageZeile, type Teile } from '../../domain/anlage/teile.ts';
import { einstellungenAus } from '../../domain/aufgaben.ts';
import { verteilteAufgaben } from '../../domain/aufgaben-verteilung.ts';
import { ZEITZONE } from '../../domain/zeit.ts';
import { Aufklappzeile } from '../bausteine/Aufklappzeile.tsx';
import { Belegungszeile } from '../bausteine/Belegungszeile.tsx';
import { Card } from '../bausteine/Card.tsx';
import { Regalbild } from '../bausteine/Regalbild.tsx';
import { Reiterband } from '../bausteine/Reiterband.tsx';
import { aufgabenSicher } from './Aufgabenliste.tsx';
import { useBuendel } from '../buendel.tsx';
import { ersetzen, hashZu } from '../router.ts';

const DATENART = { echt: '', demo: 'Demo', test: 'Test' } as const;

/** Anlagen mit aufgeklappter Liste, gemerkt für die Sitzung im Tab */
const LISTE_OFFEN = new Set<string>();

/** «3 belegt · 1 reserviert · 5 frei», Teile mit 0 entfallen; alles 0: «0 frei» */
function topfText(z: TopfZahlen): string {
  const teile = [
    z.belegt > 0 ? `${String(z.belegt)} belegt` : '',
    z.reserviert > 0 ? `${String(z.reserviert)} reserviert` : '',
    z.frei > 0 ? `${String(z.frei)} frei` : '',
  ].filter(Boolean);
  return teile.length > 0 ? teile.join(' · ') : '0 frei';
}

const sortenText = (s: readonly SortenAnzahl[]) =>
  s.length > 0 ? s.map((x) => `${x.sorte} ${String(x.anzahl)}`).join(' · ') : undefined;

function gefaessZeile(g: GefaessBelegung): string {
  if (g.ohneGefaess) return 'kein Gefäss';
  if (g.loecher === 0) return `${String(g.pflanzen)} ${g.pflanzen === 1 ? 'Pflanze' : 'Pflanzen'}`;
  return topfText(g);
}

function boxZeile(b: BoxBelegung): string {
  // Plan 319 A7: Raster vor der Belegung
  const raster = `${String(b.raster.reihen)} × ${String(b.raster.plaetzeJeReihe)}`;
  return `Anzucht ${b.typ} · ${raster} · ${b.belegt > 0 ? `${String(b.belegt)} von ${String(b.platzzahl)}` : 'leer'}`;
}

function AnlageKarte({
  anlage,
  teile,
  faecher,
}: {
  anlage: AnlageZeile;
  teile: Teile;
  faecher: readonly RegalFach<RegalFeld>[];
}) {
  const b = useMemo(() => anlagenBelegung(teile, anlage.id), [teile, anlage.id]);
  // Plan 345 (A5): zuerst das Bild; Belegung, Sorten und Raster je Ort stehen als Liste eingeklappt darunter. Offen
  // bleibt sie bis zum Neuladen, damit «zurück» aus einem Gefäss wieder in der Liste landet.
  const [listeOffen, setListeOffen] = useState(() => LISTE_OFFEN.has(anlage.id));
  const gruppe = (titel: string, summe: string | undefined, kinder: ReactNode) => (
    <section className="hv-anlagen-gruppe" key={titel}>
      <div className="hv-anlagen-gruppe-kopf">
        <h4>{titel}</h4>
        {summe ? <span className="hv-anlagen-gruppe-summe">{summe}</span> : null}
      </div>
      <ul aria-label={titel}>{kinder}</ul>
    </section>
  );
  return (
    <Card
      title={`${anlage.kuerzel} · ${anlage.name}`}
      {...(DATENART[anlage.datenart] ? { meta: DATENART[anlage.datenart] } : {})}
      footer={
        <a
          className="hv-btn hv-btn-secondary hv-btn-block"
          href={hashZu({ name: 'anlage', kuerzel: anlage.kuerzel })}
        >
          <Symbol name="anlage" />
          {`Anlage ${anlage.kuerzel} öffnen`}
        </a>
      }
    >
      <p className="hv-anlagen-summe">{`Töpfe: ${topfText(b)}`}</p>
      {faecher.length > 0 ? <Regalbild name={anlage.name} faecher={faecher} /> : null}
      <Aufklappzeile
        titel="Belegung als Liste"
        offen={listeOffen}
        onWechsel={(offen) => {
          if (offen) LISTE_OFFEN.add(anlage.id);
          else LISTE_OFFEN.delete(anlage.id);
          setListeOffen(offen);
        }}
      />
      {listeOffen ? (
        <>
          {/* #321: Anzucht zuoberst, Tim arbeitet meist von der Anzucht aus */}
          {b.boxen.length > 0
            ? gruppe(
                'Anzuchtboxen',
                undefined,
                b.boxen.map((x) => {
                  const zusatz = sortenText(x.sorten);
                  return (
                    <li key={x.code}>
                      <Belegungszeile
                        kennung={x.kennung}
                        zeile={boxZeile(x)}
                        href={hashZu({ name: 'gefaess', code: x.code })}
                        {...(zusatz ? { zusatz } : {})}
                      />
                    </li>
                  );
                }),
              )
            : null}
          {b.ebenen.map((e) =>
            gruppe(
              e.titel,
              topfText(e),
              e.gefaesse.map((g) => {
                const zusatz = sortenText(g.sorten);
                return (
                  <li key={g.code}>
                    <Belegungszeile
                      kennung={g.kennung}
                      zeile={gefaessZeile(g)}
                      punkte={g.punkte}
                      href={hashZu({ name: 'gefaess', code: g.code })}
                      {...(zusatz ? { zusatz } : {})}
                      {...(g.badge ? { badge: g.badge } : {})}
                    />
                  </li>
                );
              }),
            ),
          )}
          {b.messstellen.length > 0
            ? gruppe(
                'Messstelle',
                undefined,
                b.messstellen.map((w) => (
                  <li key={w.code}>
                    <Belegungszeile
                      kennung={w.kennung}
                      zeile="Leitungswasser"
                      href={hashZu({ name: 'messen', code: w.code })}
                    />
                  </li>
                )),
              )
            : null}
        </>
      ) : null}
    </Card>
  );
}

export function Anlagen({
  kuerzel,
  anzucht,
}: {
  /** Plan 416: gezeigte Anlage; ohne Angabe die aus `anzucht`, sonst die erste (Hauptanlage) */
  kuerzel?: string;
  /** Plan 401: Kürzel der Anlage, deren Anzuchtboxen beim Öffnen im Bild stehen («Weiter säen») */
  anzucht?: string;
}) {
  const { buendel, liest } = useBuendel();
  const teile = buendel?.teile;
  const anlagen = useMemo(() => anlagenAus(teile), [teile]);
  // fällige Aufgaben wie in Heute, einmal je Bündel; die Felder des Regalbilds zeigen sie je Ort (Plan 345)
  const [jetzt] = useState(() => Date.now());
  const faellig = useMemo(
    () =>
      teile
        ? aufgabenSicher(
            () => verteilteAufgaben(teile, einstellungenAus(teile), new Date(jetzt), ZEITZONE),
            [],
          )
        : [],
    [teile, jetzt],
  );
  const karten = useMemo(
    () => anlagen.map((anlage) => ({ anlage, faecher: regalFelder(teile, anlage.id, faellig) })),
    [anlagen, teile, faellig],
  );
  const gewaehlt = kuerzel ?? anzucht;
  const gezeigt = (anlagen.find((a) => a.kuerzel === gewaehlt) ?? anlagen[0])?.kuerzel;
  // einmal je Öffnen, sobald die Karte steht; eine Anlage ohne Anzuchtboxen (Direktsaat je Loch) zeigt ihr Regalbild
  const liste = useRef<HTMLDivElement>(null);
  const offen = useRef(anzucht);
  useEffect(() => {
    if (!offen.current) return;
    const karte = liste.current?.querySelector(`[data-seite="${offen.current}"]`);
    if (!karte) return;
    offen.current = undefined;
    (karte.querySelector('[data-art="anzucht"]') ?? karte).scrollIntoView({ block: 'center' });
  });
  return (
    <main className="hv-seite hv-anlagen">
      <h1 className="hv-seite-titel">Anlagen</h1>
      {anlagen.length === 0 ? (
        liest && !buendel ? (
          <p>Daten werden geladen</p>
        ) : (
          <Card
            title="Noch keine Anlage"
            footer={
              <a className="hv-btn hv-btn-secondary" href={hashZu({ name: 'anlage-neu' })}>
                <Symbol name="plus" />
                Anlage anlegen
              </a>
            }
          />
        )
      ) : (
        <div ref={liste} className="hv-anlagen-liste">
          {gezeigt !== undefined && karten.length > 1 ? (
            <Reiterband
              label="Anlagen"
              gezeigt={gezeigt}
              // nur die Ansicht: die Anlage für Rundgang, Säen und Stromausfall (anlagenwahl.tsx) bleibt (Plan 416 A3)
              onWechsel={(k) => ersetzen({ name: 'anlagen', kuerzel: k })}
              seiten={karten.map(({ anlage, faecher }) => {
                const stand = regalStand(faecher);
                return {
                  schluessel: anlage.kuerzel,
                  // ab drei Reitern passt nur das Kürzel; die Karte nennt beides
                  ...(karten.length > 2
                    ? { name: anlage.kuerzel, titel: `${anlage.kuerzel}, ${anlage.name}` }
                    : { name: anlage.name }),
                  stand: stand.text,
                  warnt: stand.ueberfaellig,
                  inhalt: <AnlageKarte anlage={anlage} teile={teile} faecher={faecher} />,
                };
              })}
            />
          ) : (
            karten.map(({ anlage, faecher }) => (
              <div key={anlage.id} data-seite={anlage.kuerzel}>
                <AnlageKarte anlage={anlage} teile={teile} faecher={faecher} />
              </div>
            ))
          )}
        </div>
      )}
      {/* #332: auch mit bestehender Anlage erreichbar (zweite Anlage, etwa Atlas) */}
      {anlagen.length > 0 ? (
        <a className="hv-btn hv-btn-secondary hv-btn-block" href={hashZu({ name: 'anlage-neu' })}>
          <Symbol name="plus" />
          Anlage anlegen
        </a>
      ) : null}
    </main>
  );
}
