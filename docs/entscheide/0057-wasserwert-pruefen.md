# 0057 Messstelle W prüft den Wasserwert

Datum 31.12.2026 · Auftrag von Tim im Chat · Issue #386 · schliesst den offenen Punkt aus Konzept v1.19, E54

**Frage des Lead:** «Soll ich diese Warnung jetzt nachrüsten?» **Tims Antwort (31.12.2026):** «Warnung nachrüsten».

## Ausgangslage

Seit Entscheid 0051 gilt die letzte Messung an der Messstelle W als fester Grundwasserwert für alle Dosen. Mit der Zeile «Frischwasser messen» entfiel die Prüfung 0.2 bis 1.0 und Abweichung über 0.15. An der Messstelle W warnte die App nur ab 1.0; ein Messfehler wie 0.72 statt 0.50 blieb bis zur nächsten Messung nach 90 Tagen unbemerkt.

## Entscheid

Die Messmaske der Messstelle W zeigt «Messgerät oder Wasser prüfen», wenn die EC

- unter 0.20 liegt oder
- mehr als 0.15 neben dem bisherigen Grundwasserwert liegt; der Hinweis nennt beide Werte. Genau 0.15 warnt nicht.

Ab 1.00 bleibt der Hinweis «Risiko von Nährstoffblockaden: Ausgangswasser prüfen» und geht vor.

## Umsetzung (A, Lead)

- Schwellen wie bis Konzept v1.18.
- Vergleichswert nach R4.1: letzte W-Messung der eigenen, sonst einer anderen Anlage derselben Datenart. Gegen die Annahme 0.5 wird nicht verglichen, sie ist keine Messung.
- Hinweis statt Sperre: das Wasser kann sich wirklich geändert haben. Er bleibt nach dem Speichern neben «Rückgängig machen» stehen.
- Vor dem Speichern erscheint er, sobald die EC vollständig getippt ist; bei einer angefangenen EC («0.7») erst mit der Bestätigung.

## Folgen

- Keine Migration, der Rechner ändert nicht.
- Die nächste Fassung des Konzepts führt R10.5 (Zeile «Frischwasser-EC»), RR11 und den offenen Punkt aus E54 nach, mit Eintrag in Anhang B.2. Die Nummer 0056 gehört zu #384.
