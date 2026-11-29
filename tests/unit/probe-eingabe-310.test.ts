// #310 Verdeckte Eingabe der Wiederherstellungsprobe: Auswahl des Geheimnisses, Schwärzen von Meldungen, Verwerfen
// nach Enter, Ctrl-V und Ctrl+C. Keine echten Geheimnisse: Schlüssel und Token sind Testwerte ohne Bedeutung.
import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  HINWEIS_UNGUELTIG,
  RUHE_MS,
  geheimnisAuswaehlen,
  geheimnisseSchwaerzen,
  verdecktLesen,
} from '../../scripts/backup-regeln.mjs';

const AGE = 'AGE-SECRET-KEY-1' + 'Q'.repeat(58);
const SBP = 'sbp_' + '0123456789abcdef0123456789abcdef01234567';

it('RR17-AK1 wählt den age-Schlüssel auch bei doppeltem Einfügen, Leerzeichen und Steuerfolgen', () => {
  expect(geheimnisAuswaehlen(AGE, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(`  ${AGE}${AGE}\n`, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(`\u001b[200~${AGE}\u001b[201~`, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen('# created: 2026-11-29\n' + AGE + '\r\n', 'age')).toBe(AGE);
});

it('RR17-AK1 nimmt bei unvollständigem erstem Exemplar das vollständige zweite', () => {
  expect(geheimnisAuswaehlen(AGE.slice(0, -1) + AGE, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(AGE.slice(0, -3) + AGE, 'age')).toBe(AGE);
  expect(geheimnisAuswaehlen(SBP.slice(0, -2) + SBP, 'sbp')).toBe(SBP);
  // erstes Exemplar nur aus dem Präfix
  expect(geheimnisAuswaehlen('AGE-SECRET-KEY-1' + AGE, 'age')).toBe(AGE);
});

it('RR17-AK1 wählt das Token auch bei doppeltem Einfügen, Steuerfolgen und mit Formatpräfix', () => {
  expect(geheimnisAuswaehlen(SBP, 'sbp')).toBe(SBP);
  expect(geheimnisAuswaehlen(SBP + SBP, 'sbp')).toBe(SBP);
  expect(geheimnisAuswaehlen(`\u001b[200~ ${SBP} \u001b[201~`, 'sbp')).toBe(SBP);
  const oauth = 'sbp_oauth_' + SBP.slice(4);
  expect(geheimnisAuswaehlen(oauth, 'sbp')).toBe(oauth);
  const v0 = 'sbp_v0_' + SBP.slice(4);
  expect(geheimnisAuswaehlen(v0, 'sbp')).toBe(v0);
});

it('RR17-AK1 bleibt ohne Treffer leer', () => {
  expect(geheimnisAuswaehlen('', 'age')).toBe('');
  expect(geheimnisAuswaehlen('sk-ant-irgendwas', 'sbp')).toBe('');
  expect(geheimnisAuswaehlen('sbp_kurz', 'sbp')).toBe('');
  expect(geheimnisAuswaehlen(AGE.slice(0, -1), 'age')).toBe('');
  expect(geheimnisAuswaehlen(SBP, 'age')).toBe('');
  expect(geheimnisAuswaehlen(undefined as unknown as string, 'sbp')).toBe('');
});

it('RR17-AK1 schwärzt Schlüssel und Token in Meldungen', () => {
  const meldung = geheimnisseSchwaerzen(`Invalid checksum in ${AGE.toLowerCase()} und ${SBP}`);
  expect(meldung).not.toContain('qqqq');
  expect(meldung).not.toContain(SBP.slice(4));
  expect(meldung).toContain('AGE-SECRET-KEY-…');
  expect(meldung).toContain('sbp_…');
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

const nurSbp = (w: string) => geheimnisAuswaehlen(w, 'sbp') !== '';
const nurAge = (w: string) => geheimnisAuswaehlen(w, 'age') !== '';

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
    vollstaendig: nurSbp,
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
  expect(ein.listenerCount('data')).toBe(0);
});

it('RR17-AK2 übersteht einen Zeilenumbruch vor dem Schlüssel (Kopfzeile der Schlüsseldatei)', async () => {
  const ein = new FakeEin();
  const p = verdecktLesen({
    ein,
    aus: { write: () => {} },
    frage: '',
    abbrechen: () => {},
    vollstaendig: nurAge,
  });
  ein.emit('data', '# created: 2026-11-29\r\n' + AGE + '\r');
  vi.advanceTimersByTime(RUHE_MS + 10);
  const wert = await p;
  expect(geheimnisAuswaehlen(wert, 'age')).toBe(AGE);
});

it('RR17-AK2 zeigt bei Enter ohne gültigen Wert einen Hinweis und liest weiter', async () => {
  const ein = new FakeEin();
  const ausgabe: string[] = [];
  const p = verdecktLesen({
    ein,
    aus: { write: (t: string) => void ausgabe.push(t) },
    frage: '',
    abbrechen: () => {},
    vollstaendig: nurSbp,
  });
  ein.emit('data', 'sbp_kurz\r');
  expect(ausgabe.join('')).toContain(HINWEIS_UNGUELTIG);
  expect(ein.roh).toEqual([true]);
  ein.emit('data', SBP + '\r');
  vi.advanceTimersByTime(RUHE_MS + 10);
  expect(geheimnisAuswaehlen(await p, 'sbp')).toBe(SBP);
});

it('RR17-AK2 löst beim Ende der Eingabe (EOF) leer auf und räumt auf', async () => {
  const ein = new FakeEin();
  const p = verdecktLesen({ ein, aus: { write: () => {} }, frage: '', abbrechen: () => {} });
  ein.emit('data', SBP.slice(0, 10));
  ein.emit('end');
  await expect(p).resolves.toBe('');
  expect(ein.roh).toEqual([true, false]);
  expect(ein.listenerCount('data')).toBe(0);
});

it('RR17-AK3 liest bei Ctrl-V die Zwischenablage nur, wenn das Terminal noch nichts eingefügt hat', async () => {
  const ein = new FakeEin();
  const ablage = vi.fn(() => SBP);
  const p = verdecktLesen({
    ein,
    aus: { write: () => {} },
    frage: '',
    zwischenablageLesen: ablage,
    abbrechen: () => {},
    vollstaendig: nurSbp,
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
    vollstaendig: nurSbp,
  });
  ein2.emit('data', '\u0016\r');
  vi.advanceTimersByTime(RUHE_MS + 10);
  await expect(p2).resolves.toBe(SBP);
  expect(ablage).toHaveBeenCalledTimes(1);
});

it('RR17-AK3 räumt bei Ctrl+C auf: Raw-Modus aus, Zwischenablage geleert, dann Abbruch', () => {
  const ein = new FakeEin();
  const geleert = vi.fn();
  const abbrechen = vi.fn();
  void verdecktLesen({
    ein,
    aus: { write: () => {} },
    frage: '',
    zwischenablageLeeren: geleert,
    abbrechen,
    vollstaendig: nurSbp,
  });
  ein.emit('data', SBP.slice(0, 10) + '\u0003');
  expect(ein.roh).toEqual([true, false]);
  expect(geleert).toHaveBeenCalledTimes(1);
  expect(abbrechen).toHaveBeenCalledTimes(1);
  expect(ein.listenerCount('data')).toBe(0);
});

it('RR17-AK3 räumt bei Ctrl+C auch während des Verwerfens nach Enter auf', () => {
  const ein = new FakeEin();
  const geleert = vi.fn();
  const abbrechen = vi.fn();
  void verdecktLesen({
    ein,
    aus: { write: () => {} },
    frage: '',
    zwischenablageLeeren: geleert,
    abbrechen,
    vollstaendig: nurSbp,
  });
  ein.emit('data', SBP + '\r');
  ein.emit('data', '\u0003');
  vi.advanceTimersByTime(RUHE_MS + 10);
  expect(ein.roh).toEqual([true, false]);
  expect(geleert).toHaveBeenCalledTimes(1);
  expect(abbrechen).toHaveBeenCalledTimes(1);
  expect(ein.listenerCount('data')).toBe(0);
});
