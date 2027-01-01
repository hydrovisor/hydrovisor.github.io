# 0064 Lösungswechsel kürzen: kein Dünger bis zur Keimung, keine Wartezeit, kein Umrühren

Datum 1.1.2027 · Auftrag von Tim im Chat, Einzelheiten vom Lead entschieden · Issue #410 · Konzept v1.26, E61 · ergänzt Entscheide 0043, 0047 und 0051, ersetzt den Spülhinweis aus 0027

**Tims Wortlaut im Chat (1.1.2027, gekürzt):** «Im Atlas setze ich aktuell direkt die Timung im Atlas-System selbst durch und wir haben gesagt, dass wir dort entsprechend keine Düngermittel bis zur Keimung einsetzen. Diese Schritte sollen generell entfernt werden […]. Zusätzlich konnte ich, wenn ich auf Ändern klicke, den Wert direkt nicht verändern. Ich musste immer zuerst auf Leeren klicken […]. Sehr einfache Schritte wie Umrühren oder 15 Minuten warten etc. müssen in meiner Betrachtung nicht mehr in den Schritten sein. […] die 15 Minuten warten mit Timer und der Sperre bis die weiteren Schritte abgearbeitet werden, sollen entsprechend entfernt werden». (A: im Diktat «Timung», als «Keimung» gelesen)

## Ausgangslage

Beim ersten Ansatz im Atlas (9 × Basilikum, gesät am 30.12.2026) verlangte die App Micro 2.0, Grow 3.0 und Bloom 1.0 ml, weil Keimlinge dort mit der Phase Anzucht zählen (Entscheid 0043, Punkt 10). Tim setzte alle drei von Hand auf 0. Danach sperrte ein Timer die Liste dreimal für 15 Minuten.

## Entscheid

1. **Kein Dünger bis zur Keimung.** Stehen in einem Gefäss mit Direktsaat je Loch (Atlas) nur Keimlinge, hat die Abhakliste fünf Zeilen: 1 Alte Lösung absaugen, 2 Frischwasser, 4 Gerechnet für, 12 pH einstellen, 17 Endmessung. Micro, Grow, Bloom, Kontrollmessung und Restdosis entfallen.
2. **Keine Wartezeit und kein Umrühren.** Die Zeilen 10, 11, 13 und 16 entfallen in allen Gefässen, samt Timer, Sperre und Timer-Push. Tim rührt um und wartet selbst.
3. **Menge ändern.** Die erste Ziffer ersetzt den vorbelegten Wert. «leeren» ist nicht mehr nötig.

## Umsetzung (A, Lead)

- «Generell entfernt» gilt für die Zeit bis zur Keimung. Mit der ersten gekeimten Pflanze kommen Micro, Grow und Bloom mit gerechneter Menge zurück.
- Auch das Nachfüllen rechnet im Atlas bis zur Keimung nur Wasser.
- Die Direktsaat im Regal (3.1 bis 3.3) bleibt beim Ansatz in der Phase Wachstum nach R2.2: Dort gibt es nur einen Ansatz je Satz.
- Auch der Hinweis «danach Messbecher spülen» entfällt. Er ist ebenso selbstverständlich wie das Umrühren.
- Die Zeilennummern bleiben, damit begonnene und alte Wechsel lesbar sind (Lücken 3, 6, 8, 10, 11, 13 und 16).
- Ein Ansatz ohne Dünger sagt nichts über k und zählt darum nicht für «k stabil» (R4.7).
- Nach einer pH-Korrektur im Betrieb (Messen, UC9) bleibt «Nachmessen ab …» mit 15 Minuten und Push. Diese Aufgabe sperrt nichts und gehört nicht zum Ansetzen.
- Die Datenbank rechnet `timer_ende` weiter, niemand liest es für den Lösungswechsel. Keine Migration.

## Folgen

- Der Wechsel mit Dünger hat zehn Zeilen statt vierzehn, ohne Dünger fünf.
- Misst Tim sofort nach dem Mischen, kann die EC noch schwanken. Kontroll- und Endmessung sind dann weniger verlässlich, ebenso der k-Vorschlag daraus. Das Warten liegt bei Tim.
- Nach der Keimung erinnert keine eigene Aufgabe an den ersten Dünger. Er kommt mit dem nächsten Nachfüllen oder mit «Lösung wechseln».
