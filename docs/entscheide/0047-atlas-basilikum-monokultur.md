# 0047 Atlas: erster Durchgang als Monokultur Basilikum in jedem zweiten Loch

Datum 30.12.2026 · Entscheid von Tim im Chat · ergänzt Entscheid 0043 (dort offen: welche Kräuter Tim im Atlas sät)

**Tims Wortlaut im Chat (30.12.2026):** «Innerhalb der entsprechenden Anlage habe ich grundsätzlich 17 Töpfe. Ich möchte in jedem zweiten jeweils einen vollen Durchgang Basilikum ansehen. Ich möchte, dass dies so aufgenommen wird und ich dies heute direkt so teste, dass ich heute im Atlas eine reine Monokultur Basilikum entsprechend dort anpflanze.» («ansehen» als «ansäen» gelesen, A)

## Entscheid

1. **Im Atlas (AT-1.1) wächst im ersten Durchgang nur Basilikum**, gesät am 30.12.2026 als Direktsaat je Loch.
2. **Belegt ist jedes zweite Loch, die übrigen bleiben leer.**

## Umsetzung (A, Lead)

- **Löcher:** in jeder Reihe die 1., 3. und 5. Stelle von links. Nach der Nummerierung der App (spaltenweise, `src/domain/vorlagen/lochbild.ts`) sind das 1, 2, 3, 7, 8, 9, 13, 14, 15: neun Töpfe, acht bleiben frei. Jede zweite Nummer wäre nicht jedes zweite Loch.
- **Sorte:** Genoveser, eine Sorte für den ganzen Durchgang. **Kulturform:** Dauerkultur Blatt (Vorgabe der Art), 2 Samen je Schwamm, 1 Pflanze stehen lassen.
- **Ansatz:** am 1.1.2027 nach der festen Kalibrierung. Bis dahin steht Leitungswasser im Tank; die Keimung dauert 5 bis 14 Tage (W0).
- **Erster Schnitt:** Richtwert um den 1.2.2027 (15 Tage bis zum Umsetzen plus 18 Tage danach nach der W0-Quelle), danach rund alle 21 Tage.

## Folgen

- Die Aussaat erfasst Tim in der App; der Lead hat keinen Zugang zur Produktion.
- Der Atlas zählt nicht in die Projektauswertung (Entscheid 0043, Punkt 13). Der Belegungsplan des Regals (Konzept 14.1) ändert sich nicht.
- **Befund:** Die App zeigt bei Direktsaat «Ernte ab» am Tag Saat + 18 (`ersteErnteAb()` in `src/domain/pflanzung/belegung.ts`), hier am 17.1.2027. Der W0-Wert zählt ab dem Umsetzen; der Termin ist deshalb rund zwei Wochen zu früh.

## Nicht entschieden

- Wann der Durchgang endet und was in die acht freien Löcher kommt.
