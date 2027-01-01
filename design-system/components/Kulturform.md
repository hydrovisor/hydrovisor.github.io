# Kulturform

Block im Detail einer Sorte (Säen; Entscheid 0023, Konzept R1.2): zeigt die Kulturform, die gilt, und was sie bewirkt. Eine Wahl gibt es erst nach «Kulturform ändern».

- Fläche `surface-raised`, Rand `line`, Radius `radius-lg`, Innenabstand `space-2` und `space-3` (`hv-kulturform`); knapp, damit der Block unter dem Steckbrief ohne Scrollen sichtbar bleibt (Plan 401).
- Ruhezustand: die Form fett (17 px) mit Badge «Vorgabe», «Wie letztes Mal» oder «geändert» (`hv-kulturform-titel`); die Beschriftung «Kulturform» ist nur für Vorlesehilfen da. Dann was die Form heisst («junge Blätter, die Pflanze wird einmal geerntet») und die Erntezeile (`hv-kulturform-wirkung`, Stil `small`, Erntezeile `ink-muted`): «einmal ernten, erste Ernte ab etwa Tag 14, fertig nach etwa 16 Tagen». Fehlen Werte: «Termine noch offen».
- Nur bei mehreren erlaubten Formen ein sekundärer Knopf «Kulturform ändern» (`hv-btn-secondary hv-btn-compact`). Er öffnet eine `Choice` mit `einzeln` (untereinander), jede Option mit der Erntezeile als Zusatz; die Vorgabe trägt «· Vorgabe» im Titel. Ein Tipp wählt und schliesst die Auswahl.
- Props: `form`, `formen`, `herkunft` (`vorgabe`, `letztes_mal`, `geaendert`), `vorgabe`, `ernte(form)`, `onWahl(form)`.
