# 0050 Info: nach neuer Version suchen

Datum 30.12.2026 · Auftrag von Tim im Chat · Issue #367 · ergänzt Entscheid 0049

**Tims Wortlaut im Chat (30.12.2026):** «Vielleicht kannst du mir in dieser Maske einbauen, dass er aktiv ein Skript zur Abfrage der neuesten Version zum Beispiel auslöst, damit ich dies zukünftig auch in dieser Maske anwenden kann.»

## Ausgangslage

Fünf Minuten nach einem Deploy lief auf dem Handy noch die vorherige Version. GitHub Pages liefert jede Datei bis zu 10 Minuten aus dem Zwischenspeicher; die App kann das nicht umgehen und sagte nichts dazu.

## Entscheid

Info bekommt den Knopf «Nach neuer Version suchen» mit Ergebnis.

## Umsetzung (A, Lead)

- Ergebnis «Neue Version bereit»: Die Zeile oben trägt auch in Info «Neu laden» (keine Eingaben, Ergänzung zu 0049); bei offenem Ablauf bleibt der Knopf aus.
- Ergebnis «Du hast die neueste Version» nennt die 10 Minuten, die eine eben veröffentlichte Version brauchen kann.
- «Neu laden» in Info folgt aus Tims Satz «damit ich dies zukünftig auch in dieser Maske anwenden kann».
- Nennt der Server eine jüngere Fassung (Bauzeit `gebaut` in `version.json`) und wartet noch keine Version, zeigt die Maske den Kurzhash und bittet, es in 10 Minuten nochmals zu versuchen.

## Folgen

- Das Konzept bekommt den Nachtrag mit der nächsten Fassung (Anhang B.2), zusammen mit 0049: Suche und «Neu laden» auch in Info statt nur in Heute.
