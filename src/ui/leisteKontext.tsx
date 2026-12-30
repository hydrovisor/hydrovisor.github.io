// Leiste unten (Entscheid 0025, Plan 212 A2): Eine Maske meldet, dass sie innerhalb ihrer Route einen Ablauf zeigt
// (Säen ab Schritt 2); der App-Rahmen blendet die Leiste dann aus. Ebenso meldet sie eine angefangene Eingabe, solange die
// Leiste steht (Säen Schritt 1 mit gewählter Sorte): die Zeile «Neue Version bereit» trägt dann keinen Knopf (Entscheid 0049).
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const Kontext = createContext<(aus: boolean) => void>(() => undefined);
const EingabeKontext = createContext<(offen: boolean) => void>(() => undefined);

export function LeisteAnbieter({
  children,
}: {
  children: (imAblauf: boolean, eingabeOffen: boolean) => ReactNode;
}) {
  const [imAblauf, setImAblauf] = useState(false);
  const [eingabeOffen, setEingabeOffen] = useState(false);
  return (
    <Kontext.Provider value={setImAblauf}>
      <EingabeKontext.Provider value={setEingabeOffen}>
        {children(imAblauf, eingabeOffen)}
      </EingabeKontext.Provider>
    </Kontext.Provider>
  );
}

/** blendet die Leiste aus, solange `aus` gilt und die Maske steht */
export function useLeisteAus(aus: boolean): void {
  const setzen = useContext(Kontext);
  useEffect(() => {
    setzen(aus);
    return () => setzen(false);
  }, [aus, setzen]);
}

/** meldet eine angefangene Eingabe, die ein Neuladen verwerfen würde, solange `offen` gilt und die Maske steht */
export function useEingabeOffen(offen: boolean): void {
  const setzen = useContext(EingabeKontext);
  useEffect(() => {
    setzen(offen);
    return () => setzen(false);
  }, [offen, setzen]);
}
