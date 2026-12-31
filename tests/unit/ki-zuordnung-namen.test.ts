// Issue #380, Befund 1 des Prüfers Sicherheit: Namen der Art nur mit lateinischen Buchstaben
import { describe, expect, it } from 'vitest';
import { antwortPruefen } from '../../src/domain/ki/schema.ts';

const zuordnung = (name_de: string) => {
  const p = antwortPruefen(
    JSON.stringify({
      tuete: { name: 'Probe' },
      zuordnung: { name_de, name_wiss: 'Mentha spicata', kulturgruppe: 'kraut_ausdauernd' },
    }),
  );
  return p.ok ? p.zuordnung : undefined;
};

describe('NS1-AK8 Name der vorgeschlagenen Art', () => {
  it.each([
    'Minze',
    'Grüne Minze',
    'Rosmarin',
    "Jean's Kraut",
    'Pak-Choi',
    'Nüsslisalat (Feldsalat)',
    'Mu\u0308nze',
  ])('NS1-AK8 «%s» gilt', (name) => {
    expect(zuordnung(name)?.name_de).toBe(name.normalize('NFC'));
  });
  it.each([
    ['kyrillisches i', 'Basil\u0456kum'],
    ['umgekehrte Schreibrichtung', 'Min\u202Eze'],
    ['Breite null', 'Min\u200Bze'],
    ['Markup', '<b>Minze</b>'],
  ])('NS1-AK8 %s: kein Vorschlag, die Tütenfelder bleiben', (_, name) => {
    expect(zuordnung(name)).toBeNull();
  });
});

describe('NS1-AK8 enum-Werte in anderer Schreibweise', () => {
  it('NS1-AK8 «Licht» und «Kraut_ausdauernd» gelten wie im Schema', () => {
    const p = antwortPruefen(
      JSON.stringify({
        tuete: { name: 'Probe', keimart: 'Licht' },
        zuordnung: { name_de: 'Minze', name_wiss: 'Mentha spicata', kulturgruppe: 'Kraut_ausdauernd' },
      }),
    );
    expect(p.ok && p.felder.keimart).toBe('licht');
    expect(p.ok && p.zuordnung?.kulturgruppe).toBe('kraut_ausdauernd');
  });
});
