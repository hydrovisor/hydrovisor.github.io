# 0041 Würfelplätze der Anzuchtboxen: Reihen × Plätze, Würfelplatz «Reihe.Platz»

Datum 30.11.2026 · Angaben von Tim, geprüft und umgesetzt vom Lead (Issue #319)

**Tims Angaben im Chat (30.11.2026), mit einem Bildschirmfoto der Anlagenliste (A1 bis A4 ohne Raster) und einem Foto der Anzuchtbox hell:**

- Die Anzuchtboxen sind immer gleich gross: 5 Reihen mit je 5 Löchern für die Schwämme. Hinten steht je Reihe ein Kärtchen, das er nummerieren kann.
- «links ist die Reihe 1 und der erste Steckplatz ist 1.1, also der nächste bei mir, und der zweite dann 1.2».
- Beim Erfassen einer neuen Anzuchtbox will er die Anzahl Schwämme (Reihen und Plätze je Reihe) eingeben können, falls er grössere Boxen kauft.
- A1 bis A4 sollen bereits so erfasst sein.

Der Lead hat das gegen Konzept v1.14 geprüft (5.8, R6.1, R8.3, Datenmodell `anzuchtort`, Glossar «Schwamm»). Die Nummerierung entspricht der Lochnummerierung der Deckel (Loch 1 vorne links, spaltenweise von vorne nach hinten, E9).

## Entscheid

1. **Raster je Anzuchtbox:** Eine Anzuchtbox hat Reihen (von links nach rechts, Reihe 1 links) und Plätze je Reihe (von vorne nach hinten, Platz 1 vorne beim Gang). Die Platzzahl ist das Produkt. A1 bis A4 haben 5 × 5 = 25 Würfel.
2. **Würfelplatz «Reihe.Platz»:** 1.1 vorne links, 1.2 dahinter, 2.1 vorne in der zweiten Reihe. Würfelnummer n entspricht Reihe ⌈n / Plätze je Reihe⌉ und Platz ((n − 1) mod Plätze je Reihe) + 1. Das ist dieselbe Ordnung wie bei den Lochnummern der Deckel.
3. **Erfassen:** «Anzuchtbox erfassen» fragt Reihen und Plätze je Reihe ab, die Vorgabe ist 5 und 5.
4. **Säen vergibt Würfelplätze** ohne zusätzlichen Tipper (A). Ein Satz beginnt in der ersten ganz freien Reihe und füllt Reihe um Reihe von vorne nach hinten, damit ein Kärtchen möglichst eine Sorte trägt. Reicht der Platz in ganz freien Reihen nicht, nimmt er die übrigen freien Würfel in der Reihenfolge der Nummern. Säen nennt die vergebenen Plätze.
5. **Der Würfelplatz ist der Startort der Pflanzung** (R8.3) und wird beim Säen festgehalten. Jede spätere Ortsänderung bleibt ein Ereignis. Umsetzen und Abschluss geben den Würfel frei.

## Folgen

- Migration additiv nach Entscheid 0024: `anzuchtort.reihen`, `anzuchtort.plaetze_je_reihe`, `pflanzung.wuerfel_nr`, alle nullable. Bestehende Boxen lesen 5 × 5, ohne Änderung bestehender Daten.
- Konzept: Nachführung für die nächste Fassung (5.8 «je 25 Würfel» als Vorgabe 5 × 5, R6.1 «Platzzahl 25» als Reihen × Plätze, Datenmodell `anzuchtort`, Glossar «Würfelplatz»). Bis dahin geht dieser Entscheid den genannten Stellen vor.
- Abnahme 2 am Regal (WP-AK8): Würfelplätze der App gegen die Box A1.

## Nicht entschieden

- Würfel beim Säen von Hand wählen oder innerhalb der Box verschieben. Das ist ein Folgeposten, falls die automatische Vergabe am Regal nicht reicht.
