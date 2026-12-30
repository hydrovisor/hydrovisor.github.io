import { describe, expect, it } from 'vitest';
import { dienstNachfragen, type SuchRegistrierung } from '../../src/ui/dienstSuche.ts';

/** nachgebildeter Service Worker, dessen Zustand der Test setzt */
class Dienst extends EventTarget {
  state: ServiceWorkerState = 'installing';
  setzen(state: ServiceWorkerState) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

const registrierung = (teile: Partial<SuchRegistrierung>): SuchRegistrierung => ({
  update: () => Promise.resolve(),
  installing: null,
  waiting: null,
  ...teile,
});
const nie = () => new Promise<void>(() => undefined);

describe('dienstNachfragen (Entscheid 0050)', () => {
  it('VS-AK1 wartet das Ende der Installation ab und meldet die wartende Version', async () => {
    const neu = new Dienst();
    const r = { ...registrierung({ installing: neu as never }), waiting: null as unknown };
    const suche = dienstNachfragen(r, 5000);
    setTimeout(() => {
      r.waiting = neu;
      neu.setzen('installed');
    }, 5);
    expect(await suche).toBe(true);
  });

  it('VS-AK1 schon installiert, gescheiterte Installation und keine Änderung', async () => {
    const fertig = new Dienst();
    fertig.state = 'installed';
    expect(
      await dienstNachfragen(registrierung({ installing: fertig as never, waiting: fertig }), 5000),
    ).toBe(true);
    const gescheitert = new Dienst();
    const suche = dienstNachfragen(registrierung({ installing: gescheitert as never }), 5000);
    setTimeout(() => gescheitert.setzen('redundant'), 5);
    expect(await suche).toBe(false);
    expect(await dienstNachfragen(registrierung({}), 5000)).toBe(false);
  });

  it('VS-AK1 endet nach der Frist, wenn Antwort oder Installation hängt', async () => {
    expect(await dienstNachfragen(registrierung({ update: nie }), 10)).toBe(false);
    expect(await dienstNachfragen(registrierung({ installing: new Dienst() as never }), 10)).toBe(false);
  });

  it('VS-AK1 ohne Service Worker und ohne Netz', async () => {
    expect(await dienstNachfragen(undefined, 10)).toBe(false);
    const ohneNetz = { update: () => Promise.reject(new TypeError('offline')) };
    expect(await dienstNachfragen(registrierung(ohneNetz), 5000)).toBe(false);
    expect(await dienstNachfragen(registrierung({ ...ohneNetz, waiting: {} }), 5000)).toBe(true);
  });
});
