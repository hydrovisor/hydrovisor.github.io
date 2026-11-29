// #310 Verdeckte Eingabe der Wiederherstellungsprobe: Auswahl des Geheimnisses und Verwerfen nach Enter.
// Keine echten Geheimnisse: Schlüssel und Token sind Testwerte ohne Bedeutung.
import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RUHE_MS, geheimnisAuswaehlen, verdecktLesen } from '../../scripts/backup-regeln.mjs';

const AGE = 'AGE-SECRET-KEY-1' + 'Q'.repeat(58);
const SBP = 'sbp_' + '0123456789abcdef0123456789abcdef01234567';

it('RR17-AK1 wählt den age-Schlüssel auch bei doppeltem Einfügen, Leerzeichen und Steuerfolgen', () => {
  expect(geheimnisAuswaehlen(AGE, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(`  ${AGE}${AGE}\n`, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(`\u001b[200~${AGE}\u001b[201~`, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen('# created: 2026-11-29\n' + AGE + '\r\n', 'age')).toBe(AGE);
});

it('RR17-AK1 wählt das Token auch bei doppeltem Einfügen und Steuerfolgen', () => {
  expect(geheimnisAuswaehlen(SBP, 'sbp')).toBe(SBP);
  expect(geheimnisAuswaehlen(SBP + SBP, 'sbp')).toBe(SBP);
  expect(geheimnisAuswaehlen(`\u001b[200~ ${SBP} \u001b[201~`, 'sbp')).toBe(SBP);
});

it('RR17-AK1 bleibt ohne Treffer leer', () => {
  expect(geheimnisAuswaehlen('', 'age')).toBe('');
  expect(geheimnisAuswaehlen('sk-ant-irgendwas', 'sbp')).toBe('');
  expect(geheimnisAuswaehlen('sbp_kurz', 'sbp')).toBe('');
  expect(geheimnisAuswaehlen(SBP, 'age')).toBe('');
  expect(geheimnisAuswaehlen(undefined as unknown as string, 'sbp')).toBe('');
});

class FakeEin extends EventEmitter {
  roh: boolean[] = [];
  pausiert = false;
  setRawMode(an: boolean) {
    this.roh.push(an);
  }
  resume() {
    this.pausiert = false;
  }
  pause() {
    this.pausiert = true;
  }
  setEncoding() {}
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it('RR17-AK2 verwirft nach Enter weitere Eingabe, bis sie ruht, und gibt erst dann die Konsole zurück', async () => {
  const ein = new FakeEin();
  const ausgabe: string[] = [];
  const geleert = vi.fn();
  const p = verdecktLesen({
    ein,
    aus: { write: (t: string) => void ausgabe.push(t) },
    frage: 'Token: ',
    zwischenablageLeeren: geleert,
    abbrechen: () => {},
  });
  ein.emit('data', SBP + '\r' + SBP.slice(0, 20));
  // noch im Raw-Modus: der Rest gelangt nicht an die Shell
  expect(ein.roh).toEqual([true]);
  vi.advanceTimersByTime(RUHE_MS - 50);
  ein.emit('data', SBP.slice(20) + '\r\n');
  vi.advanceTimersByTime(RUHE_MS - 50);
  expect(ein.roh).toEqual([true]);
  vi.advanceTimersByTime(60);
  await expect(p).resolves.toBe(SBP);
  expect(ein.roh).toEqual([true, false]);
  expect(ein.pausiert).toBe(true);
  expect(geleert).toHaveBeenCalledTimes(1);
  expect(ausgabe.join('')).not.toContain('sbp_');
});

it('RR17-AK2 liest bei Ctrl-V die Zwischenablage nur, wenn das Terminal noch nichts eingefügt hat', async () => {
  const ein = new FakeEin();
  const ablage = vi.fn(() => SBP);
  const p = verdecktLesen({
    ein,
    aus: { write: () => {} },
    frage: '',
    zwischenablageLesen: ablage,
    abbrechen: () => {},
  });
  ein.emit('data', SBP + '\u0016\r');
  vi.advanceTimersByTime(RUHE_MS + 10);
  await expect(p).resolves.toBe(SBP);
  expect(ablage).not.toHaveBeenCalled();

  const ein2 = new FakeEin();
  const p2 = verdecktLesen({
    ein: ein2,
    aus: { write: () => {} },
    frage: '',
    zwischenablageLesen: ablage,
    abbrechen: () => {},
  });
  ein2.emit('data', '\u0016\r');
  vi.advanceTimersByTime(RUHE_MS + 10);
  await expect(p2).resolves.toBe(SBP);
  expect(ablage).toHaveBeenCalledTimes(1);
});
