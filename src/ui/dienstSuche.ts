// Suche nach einer neuen Version am Service Worker (Entscheid 0050), getrennt von React für die Unit-Tests

/** Teil von ServiceWorkerRegistration, den die Suche braucht */
export interface SuchRegistrierung {
  update: () => Promise<unknown>;
  readonly installing: Pick<ServiceWorker, 'state' | 'addEventListener'> | null;
  readonly waiting: unknown;
}

/**
 * Fragt den Service Worker nach und wartet, bis eine gefundene Version installiert ist; eine gemeinsame Frist für beides.
 * true: eine Version wartet.
 */
export async function dienstNachfragen(
  registrierung: SuchRegistrierung | undefined,
  fristMs: number,
): Promise<boolean> {
  if (!registrierung) return false;
  let uhr: ReturnType<typeof setTimeout> | undefined;
  const frist = new Promise<void>((fertig) => {
    uhr = setTimeout(fertig, fristMs);
  });
  await Promise.race([registrierung.update().catch(() => undefined), frist]);
  const neu = registrierung.installing;
  if (neu)
    await Promise.race([
      new Promise<void>((fertig) => {
        const pruefen = () => {
          if (neu.state !== 'installing') fertig();
        };
        neu.addEventListener('statechange', pruefen);
        pruefen();
      }),
      frist,
    ]);
  clearTimeout(uhr);
  return Boolean(registrierung.waiting);
}
