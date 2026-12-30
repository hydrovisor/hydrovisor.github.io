// Anmeldung des Service Workers im Modus «prompt»: nie automatisch umschalten, nur melden, dass eine Version wartet.
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { SCOPE_PFAD } from '../adressen.ts';
import { APP_COMMIT, APP_GEBAUT } from '../konstanten.ts';
import { dienstNachfragen } from './dienstSuche.ts';
import { suchErgebnis, type Build, type SuchErgebnis } from './neueVersion.ts';

const PRUEFINTERVALL_MS = 60 * 60 * 1000;
/** so lange wartet die Suche auf Antwort und Installation (Entscheid 0050) */
const SUCHFRIST_MS = 20_000;

/** Stand aus version.json; der Service Worker hält die Datei nicht vor. undefined ohne brauchbare Antwort */
async function serverStand(): Promise<Build | undefined> {
  try {
    const antwort = await fetch(`${SCOPE_PFAD}version.json`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(SUCHFRIST_MS),
    });
    if (!antwort.ok) return undefined;
    const { commit, gebaut } = (await antwort.json()) as { commit?: unknown; gebaut?: unknown };
    // ohne Bauzeit: Fassung vor Entscheid 0050, also älter als diese
    return typeof commit === 'string'
      ? { commit, gebaut: typeof gebaut === 'number' ? gebaut : 0 }
      : undefined;
  } catch {
    return undefined;
  }
}

interface NeueVersion {
  wartet: boolean;
  /** aktiviert die wartende Version und lädt die Seite neu */
  uebernehmen: () => Promise<void>;
  /** sucht jetzt nach einer neuen Version (Entscheid 0050) */
  suchen: () => Promise<SuchErgebnis>;
}

const NeueVersionKontext = createContext<NeueVersion>({
  wartet: false,
  uebernehmen: async () => {},
  suchen: () => Promise.resolve({ art: 'aktuell' }),
});

export function DienstAnbieter({ children }: { children: ReactNode }) {
  const dienst = useRef<ServiceWorkerRegistration | undefined>(undefined);
  // von der Suche gefunden: die Zeile hängt so nicht allein an der Meldung von workbox-window
  const [gefunden, setGefunden] = useState(false);
  const {
    needRefresh: [gemeldet],
  } = useRegisterSW({
    onRegisteredSW(_url, registrierung) {
      if (!registrierung) return;
      dienst.current = registrierung;
      const pruefen = () => void registrierung.update().catch(() => undefined);
      setInterval(pruefen, PRUEFINTERVALL_MS);
      document.addEventListener(
        'visibilitychange',
        () => document.visibilityState === 'visible' && pruefen(),
      );
    },
  });
  const suchen = async () => {
    dienst.current ??= await navigator.serviceWorker?.getRegistration().catch(() => undefined);
    const [server, wartet] = await Promise.all([
      serverStand(),
      dienstNachfragen(dienst.current, SUCHFRIST_MS),
    ]);
    if (wartet) setGefunden(true);
    return suchErgebnis({ wartet, server, eigener: { commit: APP_COMMIT, gebaut: APP_GEBAUT } });
  };
  const uebernehmen = async () => {
    dienst.current ??= await navigator.serviceWorker?.getRegistration().catch(() => undefined);
    const wartend = dienst.current?.waiting;
    // wartet keine mehr, hat ein zweites Fenster (App und Chrome-Tab) sie schon übernommen: Neuladen genügt
    if (!wartend) return window.location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    wartend.postMessage({ type: 'SKIP_WAITING' });
  };
  return (
    <NeueVersionKontext.Provider value={{ wartet: gemeldet || gefunden, uebernehmen, suchen }}>
      {children}
    </NeueVersionKontext.Provider>
  );
}

export function useNeueVersion(): NeueVersion {
  return useContext(NeueVersionKontext);
}
