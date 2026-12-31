# 0047 Atlas: erster Durchgang als Monokultur Basilikum in jedem zweiten Loch

Datum 30.12.2026 · Entscheid von Tim im Chat · ergänzt Entscheid 0043 (dort offen: welche Kräuter Tim im Atlas sät)

**Tims Wortlaut im Chat (30.12.2026):** «Innerhalb der entsprechenden Anlage habe ich grundsätzlich 17 Töpfe. Ich möchte in jedem zweiten jeweils einen vollen Durchgang Basilikum ansehen. Ich möchte, dass dies so aufgenommen wird und ich dies heute direkt so teste, dass ich heute im Atlas eine reine Monokultur Basilikum entsprechend dort anpflanze.» (A: «ansehen» als «ansäen» gelesen)

**Nachtrag von Tim am selben Tag:** «die Linke seite der Box möchte ich Basilikum Genoveser und auf der Rechtens basilic pourpre»

## Entscheid

1. **Im Atlas (AT-1.1) wächst im ersten Durchgang nur Basilikum**, gesät am 30.12.2026 als Direktsaat je Loch.
2. **Belegt ist jedes zweite Loch, die übrigen bleiben leer.**
3. **Links wächst Genoveser, rechts Pourpre** (von vorne gesehen).

## Umsetzung (A, Lead)

- **Löcher:** vorne und in der Mitte die 1., 3. und 5. Stelle von links, hinten die 2., 4. und 6.; so erhalten beide Hälften gleich viel Platz. Nummern der App (spaltenweise, `src/domain/vorlagen/lochbild.ts`):

| Reihe | Genoveser (links) | Pourpre (rechts) |
|---|---|---|
| hinten | 6 | 12, 17 |
| Mitte | 2, 8 | 14 |
| vorne | 1, 7 | 13 |

- **Anzahl:** 5 Genoveser und 4 Pourpre, acht Löcher bleiben frei. Loch 8 liegt genau in der Mitte und geht an Genoveser.
- **Kulturform:** Dauerkultur Blatt (Vorgabe der Art), 2 Samen je Schwamm, 1 Pflanze stehen lassen. Beide Sorten erben dieselben Sollwerte der Art.
- **Ansatz:** am 1.1.2027 nach der festen Kalibrierung. Bis dahin steht Leitungswasser im Tank; die Keimung dauert 5 bis 14 Tage (W0).
- **Erster Schnitt:** Richtwert um den 1.2.2027 (15 Tage bis zum Umsetzen plus 18 Tage danach nach der W0-Quelle), danach rund alle 21 Tage.

## Folgen

- Die Aussaat erfasst Tim in der App; der Lead hat keinen Zugang zur Produktion.
- Der Atlas zählt nicht in die Projektauswertung (Entscheid 0043, Punkt 13). Der Belegungsplan des Regals (Konzept 14.1) ändert sich nicht.
- **Befund:** Die App zeigt bei Direktsaat «Ernte ab» am Tag Saat + 18 (`ersteErnteAb()` in `src/domain/pflanzung/belegung.ts`), hier am 17.1.2027. So ist es in Plan 254 festgelegt. Der W0-Wert zählt aber ab dem Umsetzen; der Termin ist deshalb rund zwei Wochen zu früh.

## Nicht entschieden

- Wann der Durchgang endet und was in die acht freien Löcher kommt.
