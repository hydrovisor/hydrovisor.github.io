# 0058 Zuerst das Feld wählen, dann die Handlung

Datum 31.12.2026 · von Tim im Claude-Chat freigegeben («Das passt so.») · Issues #388, #389, #390 · ändert Entscheide 0041 und 0042

## Ausgangslage

Tim wollte in A3 Prairie Fire in 1.3 und 1.4 säen. Die App gab 2.1 und 2.2 vor, ändern ging nicht. Die Vergabe nimmt zuerst ganz freie Reihen (R6.4), das Würfelraster war nur Anzeige (Entscheid 0041, «Nicht entschieden»), und die Seite einer Sorte hatte kein «Säen».

## Entscheid

1. **Grundsatz:** zuerst das Feld wählen, dann die Handlung.
2. **Anzuchtbox:** Das Raster steht zuoberst. Freie Würfel sind antippbar, mehrere wählbar; unten erscheint «2 Würfel säen». Danach wählt Tim nur noch das Saatgut, prüft die Samen je Schwamm und speichert. Die gewählten Würfel bleiben fest, ihre Zahl ergibt die Schwämme.
3. **Belegter Würfel:** unten Sorte und Phase mit «Keimung prüfen» und «Pflanze öffnen». Die Knöpfe über dem Raster entfallen.
4. **Saatgut:** Die Seite einer Sorte erhält «Säen» mit vorgewählter Sorte. Der Vorschlag der App ist im Raster per Tipp änderbar.
5. **Reihen:** Zwei Sorten in einer Reihe sind erlaubt. Der automatische Vorschlag strebt weiter eine Sorte je Reihe an.
6. **Belegte Würfel** sind beim Säen nie wählbar, auch nicht bei mehreren Sorten im selben Vorgang.
7. **Verschieben in der Box (#389):** Ein belegter Würfel erhält «Verschieben», dann tippt Tim einen freien Würfel an, mit Rückgängig. `pflanzung.wuerfel_nr` bleibt der Startplatz und wird nie geändert; der aktuelle Würfel kommt aus einem Ereignis (Konzept 8.1 Regel 2, R8.3).
8. **Löcher (#390):** gleiche Bedienung in Gefässen und im Atlas. Ein freies Loch führt zum Säen, wo Direktsaat möglich ist; ein belegtes Loch zeigt die Handlungen.

## Was sich an früheren Entscheiden ändert

- **0041 Punkt 4** (Vergabe ohne zusätzlichen Tipper) gilt weiter als Vorschlag, wenn Tim keine Würfel wählt. «Nicht entschieden» ist mit den Punkten 2, 4 und 7 entschieden.
- **0042 Punkt 1 und 3** («Säen beginnt mit der Sorte», E-F4-2): Säen beginnt aus der Box mit dem Würfel, aus Saatgut mit der Sorte.

## Annahmen (A, Lead)

- Aus der Box gewählte Würfel halten die Box fest, auch wenn die Keimart nicht passt; ein Hinweis warnt ohne Sperre.
- Ein im selben Vorgang für eine andere Sorte vorgemerkter Würfel ist nicht wählbar, bis er bei jener Sorte abgewählt ist.
- «Keimung prüfen» erscheint nur, solange die Prüfung offen ist.
- Pflanzen ohne Würfelplatz (gesät vor Entscheid 0041) stehen unter dem Raster mit denselben Handlungen.

## Folgen

- `docs/spec/05_masken.md` 3.3 und 3.6, R6.4 in `docs/spec/01_fachregeln.md` und `design-system/components/Wuerfelraster.md` werden mit den Paketen nachgeführt.
- Konzept: nachgeführt in der Fassung 1.24 mit E59 (5.8, UC1, UC5, UC6, 6.3, R8.3, R12.1, 8.2, 10, 19; Entwurf vom 1.1.2027); Tim bestätigt die Fassung. Bis dahin geht dieser Entscheid den genannten Stellen vor.
- Nachtrag 31.12.2026 (#390): Punkt 8 ist umgesetzt. Das Lochbild ist die Auswahl (05 3.3, `Deckel.md`); Säen per Loch geht, wo Direktsaat möglich ist (R6.1), ein belegtes Loch zeigt seine Handlungen statt die Pflanze direkt zu öffnen.
