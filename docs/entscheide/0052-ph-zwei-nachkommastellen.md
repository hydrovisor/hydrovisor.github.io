# 0052 pH mit zwei Nachkommastellen

Datum 30.12.2026 · Auftrag von Tim im Chat · Issue #371 · die Nummer 0051 ist auf `paket/369-nachfuellen` vergeben

**Tims Wortlaut im Chat (30.12.2026):** «Und falls wir es nicht auf 2 Kommastellen entsprechend PHEC und die anderen Werte abbilden können, passe dies bitte im Konzept und im entsprechenden Code auf GitHub durchgängig an, damit ich zukünftig auf 2 Nachkommastellen die Werte genau angeben kann.»

## Ausgangslage

Die Messmaske nahm EC mit zwei, pH und °C mit einer Nachkommastelle an. Die Datenbank speichert den pH schon mit zwei (`messung.ph numeric(4,2)`), gerechnet wird in Hundertsteln.

Der Messstift Aquamaster Combo Pen P160 Pro2 löst laut Anleitung so auf: pH 0.01 oder 0.1, EC 0.01 oder 0.1 mS/cm, Temperatur nur 0.1 °C. Umgeschaltet wird, indem man MODE 5 Sekunden hält. Die Genauigkeit beim pH bleibt ± 0.1. Quelle: [Anleitung P160 Pro2](https://storage.googleapis.com/allegro-offer-attachments/53a1340a2d2936b7a04ee153136dee63247d9653d74c7a82b098361b9d719a88), abgerufen am 30.12.2026.

## Entscheid

Erfassung und Anzeige folgen der Anzeige des Messstifts: pH und EC mit zwei Nachkommastellen, °C mit einer.

## Umsetzung (A, Lead)

- Im pH-Feld springt der Fokus nach der zweiten Nachkommastelle auf EC. «6», «1», «weiter» ergibt weiterhin 6.10; beim Verlassen eines Felds ergänzt die App angefangene Nachkommastellen mit Nullen.
- «Vorher», Ergebniszone, Bestätigung, Rückfrage, Rundgang-Abschluss und der pH-Vorschlag («erwartet 6.58») zeigen zwei Nachkommastellen. Hinweise nennen das Sollband ebenso («Sollwert deiner Anlage 6.00–6.50», wie bisher schon beim EC). Zielbänder in der Gefässansicht bleiben kurz («pH 5.8–6.3»).
- Die Tasten ± ändern weiterhin um 0.1.
- °C bleibt bei einer Stelle, weil der Messstift keine zweite zeigt. Eine zweite Stelle bräuchte zudem eine nicht additive Migration (`temperatur numeric(3,1)`).

## Folgen

- Die Bewertung bleibt gleich (R10.2, u_pH 0.10): Die zweite Stelle macht die Anzeige feiner, nicht die Messung genauer. Neu kommen Werte zwischen den Zehnteln vor, zum Beispiel 6.60 grün und 6.61 «Knapp daneben».
- Eine Messung braucht eine Berührung mehr. Rundgang-AK1a steigt von 10 auf 11, AK1b von 11 auf 12; AK1c hält die 13.
- Die Wirkung w des pH-Minus (`v_ph_wirkung`, R4.14) mittelt über gemessene pH-Senkungen. Bisher war die kleinste zählende Senkung 0.10, neu sind auch 0.01 bis 0.09 möglich, also weniger als die Messgenauigkeit. Eine solche Korrektur macht w bis zu zehnmal zu gross. Die Schwelle braucht eine eigene Änderung an der Sicht und ist hier nicht enthalten.
- Ältere Messungen erscheinen mit angehängter Null (6.1 als 6.10).
- Das Konzept bekommt den Nachtrag als eigene Fassung (Anhang B.2, E52).
