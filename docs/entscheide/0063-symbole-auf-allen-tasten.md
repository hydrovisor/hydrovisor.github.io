# 0063 Symbole auf allen Tasten

Datum 1.1.2027 · Auftrag von Tim im Chat, Entwurf (Heute, Gefäss, Messen, Pflanze, Umsetzen in Hell und Dunkel) und Übertragung auf alle Masken von Tim am 1.1.2027 mit «ja» bestätigt · Issue #408 · führt Entscheid 0060 Punkt 6 aus

## Ausgangslage

Seit #401 tragen die Tasten in «Säen» und in den Bestätigungen ein Symbol, die übrigen Masken zeigten nur Text. 319 von 358 Tasten im Quelltext hatten keines.

## Entscheid

1. **Jede Taste mit einer Handlung trägt Symbol und Wort**, im Regal und am Schreibtisch. Das Symbol steht links neben dem Wort und ersetzt es nie.
2. **Gleiche Handlung, gleiches Symbol; kein Symbol für zwei Handlungen.** Massgebend ist die Tabelle «Tasten» in `design-system/components/Symbol.md`. Ein Test vergleicht den Quelltext mit ihr.
3. **Ohne Symbol** bleiben Ziffernblock, Auswahl, Würfel, Löcher, Kacheln, Antworten auf eine Frage, Auf- und Zuklappen und reine Textlinks (`Button.md` «Ohne Symbol»).
4. **«Säen» hat ein eigenes Symbol** (Samen über der Furche). Der Keimling steht nur noch für «Keimung prüfen»; seit #401 stand er für beides.
5. **Symbol über dem Wort**, wo daneben kein Platz ist: in den dichten Aufgabenzeilen von Heute, in der Meldezeile, im Wechselblock und bei «Speichern» neben «über ⅓» und «unter ⅓».
6. **Kürzere Wörter:** «Umsetzen bestätigen» heisst sichtbar «Umsetzen», «Rückgängig machen» überall «Rückgängig». Die zugänglichen Namen bleiben.

## Annahmen (A, Lead)

- Sechs Handlungen ausserhalb des Entwurfs haben im selben Stil ein eigenes Symbol erhalten: Anmelden, App installieren, Nach oben springen, Nachlesen («Info öffnen», «Anleitung»), Zu den Einstellungen, Aus Dateien wählen.
- «Am Ende korrigieren» im Rundgang gilt als Aufschieben, «Box wechseln» als Ziel wählen, «Kein Saatgut mehr» als Beenden.
- «Prüfen» in einer Aufgabenzeile trägt das Symbol dessen, was geprüft wird: den Keimling bei der Keimung, sonst das Klemmbrett.

## Folgen

- `Symbol.md`, `Button.md`, `Meldezeile.md` und `docs/spec/05_masken.md` sind nachgeführt.
- Eine neue Taste nimmt ein Wort der Tabelle oder ergänzt sie; sonst scheitert `tests/unit/tasten-symbol.test.ts`.
- Vorschlag fürs Konzept 6.3: «Jede Taste mit einer Handlung trägt Symbol und Wort; gleiche Handlung, gleiches Symbol.»
