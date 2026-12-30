# 0051 Düngerrechner je Gefäss, Grundwasser fest, pH-Minus als Pulver und flüssig

Datum 30.12.2026 · Entscheid von Tim im Chat · Issues #369 und #370 · ändert Konzept R4.3, R4.6, R4.9, R4.13 und R4.14

**Tims Wortlaut im Chat (30.12.2026):** «Das können wir so umsetzen. Grundsätzlich nehme ich deine Empfehlungen an und wir setzen um, wie von dir vorgeschlagen.» Zu pH-Minus: «Es sollte in Milligramm möglich sein, da ich eine Pulvervariante habe und für ph- zusätzlich auch eine entsprechende flüssige Variante. Ich möchte beide anwenden können.»

## Ausgangslage

Der Rechner fürs Nachfüllen steckt im Rundgang und erscheint nur, wenn «Messen und nachfüllen» fällig ist. Tim will ihn am Gefäss, jederzeit, mit der Nachfüllmenge als Eingabe. pH-Minus kennt die App nur flüssig in ml.

## Entscheid

1. **Nachfüllen am Gefäss (Variante A):** Knopf «Nachfüllen» neben «Messen» auf jeder Gefässseite ausser Kratky, als Blatt über dem Gefäss, ohne fällige Aufgabe (#369).
2. **Ältere Messung (R4.9):** Der Rechner darf mit einer älteren Messung rechnen und nennt das Ergebnis dann «Schätzung». Bisher galt nur eine Messung desselben Tages.
3. **Grundwasser fest (R4.6):** EC und pH der letzten Wassermessung gelten für alle Anlagen; «Frischwasser messen» (Zeile 3) entfällt beim Lösungswechsel. Erinnerung ans Nachmessen alle drei Monate.
4. **Keimlinge im Atlas (R4.3):** gleiche Teile Micro, Grow und Bloom, bis Tim die Phase Wachstum bestätigt.
5. **pH-Minus in zwei Formen (R4.13, R4.14):** Pulver in mg und flüssig in ml, beide wählbar beim Nachfüllwasser, bei der pH-Korrektur und beim Lösungswechsel (#370).

## Umsetzung (A, Lead)

- Hat eine Anlage eine eigene Wassermessung, geht diese vor; sonst gilt die letzte Wassermessung einer anderen Anlage derselben Datenart.
- Obergrenzen (R4.4, 1.5 · D_Ansatz) und der Weg für Kratky (R4.10) bleiben unverändert.
- Wirkung und Säurebedarf werden je Form getrennt gemittelt.
- Startwert Pulver 10 mg je Liter je 0.1 pH. Herleitung: Der Hersteller nennt 1 g auf 5 bis 6 l (terraaquatica.com, pH Regulators, abgerufen 30.12.2026) ohne pH-Senkung und Wasserhärte; der Startwert erreicht die obere Menge (200 mg je Liter) erst bei einer Senkung um 2.0 pH. Gegeben wird zuerst höchstens die Hälfte, nachgemessen nach 15 min.
- Pulver wird auf 10 mg gerundet.
- Die Nummern der Abhakliste bleiben (Lücke 3 wie 6 und 8 nach Entscheid 0027).

## Folgen

- Das Konzept bekommt den Nachtrag mit der nächsten Fassung (Anhang B.2) nach PR #357.
- Bis die ersten Korrekturen mit Pulver erfasst sind, ist seine Menge nur ein Startwert.

## Nicht entschieden

- Welches Pulver Tim genau hat und wie fein die Waage misst; danach richten sich Startwert und Rundung.
