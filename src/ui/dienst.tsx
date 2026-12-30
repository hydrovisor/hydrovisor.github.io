// Anmeldung des Service Workers im Modus «prompt»: nie automatisch umschalten, nur melden, dass eine Version wartet.
import { createContext, useContext, useRef, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { SCOPE_PFAD } from '../adressen.ts';
import { APP_COMMIT } from '../konstanten.ts';
import { suchErgebnis, type SuchErgebnis } from './neueVersion.ts';

const PRUEFINTERVALL_MS = 60 * 60 * 1000;
/** so lange wartet die Suche auf Antwort und Installation (Entscheid 0050) */
const SUCHFRIST_MS = 20_000;

/** Commit aus version.json; der Service Worker hält die Datei nicht vor. undefined ohne brauchbare Antwort */
async function serverCommit(): Promise<string | undefined> {
  try {
    const antwort = await fetch(`${SCOPE_PFAD}version.json`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(SUCHFRIST_MS),
    });
    if (!antwort.ok) return undefined;
    const { commit } = (await antwort.json()) as { commit?: unknown };
    return typeof commit === 'string' ? commit : undefined;
  } catch {
    return undefined;
  }
}

/** fragt den Service Worker nach und wartet, bis eine gefundene Version installiert ist; true: eine Version wartet */
async function dienstNachfragen(registrierung: ServiceWorkerRegistration | undefined): Promise<boolean> {
  if (!registrierung) return false;
  const frist = new Promise<void>((fertig) => setTimeout(fertig, SUCHFRIST_MS));
  await Promise.race([registrierung.update().catch(() => undefined), frist]);
  const neu = registrierung.installing;
  if (neu)
    await Promise.race([
      new Promise<void>((fertig) => {
        const pruefen = () => neu.state !== 'installing' && fertig();
        neu.addEventListener('statechange', pruefen);
        pruefen();
      }),
      frist,
    ]);
  return Boolean(registrierung.waiting);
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
  const {
    needRefresh: [wartet],
    updateServiceWorker,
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
    const [server, bereit] = await Promise.all([serverCommit(), dienstNachfragen(dienst.current)]);
    return suchErgebnis({ wartet: bereit, serverCommit: server, eigenerCommit: APP_COMMIT });
  };
  return (
    <NeueVersionKontext.Provider value={{ wartet, uebernehmen: () => updateServiceWorker(true), suchen }}>
      {children}
    </NeueVersionKontext.Provider>
  );
}

export function useNeueVersion(): NeueVersion {
  return useContext(NeueVersionKontext);
}
