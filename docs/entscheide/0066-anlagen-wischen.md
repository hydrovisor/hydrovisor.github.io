# 0066 Anlagen wischen mit Reitern, Pfeile am Gefäss

Datum 2.1.2027 · von Tim im Claude-Chat entschieden · Issues #416 und #417 · ergänzt Entscheid 0060 Punkt 3, ändert Entscheid 0025 Punkt 4 und 5

## Ausgangslage

Tim störten die zwei grossen Tasten «Indoor · 2» und «Outdoor · 0» über dem Regalbild. Beide Anlagen stehen drinnen, «Outdoor» führte auf eine leere Seite, und der Atlas lag unter der ganzen Karte des Regals. Er bat um eine kritische Prüfung, wo Wischen in der App sinnvoll ist, «nicht möglichst viel».

Zwei Agenten prüften alle Masken unabhängig. Beide fanden nur eine Stelle: den Wechsel von Anlage zu Anlage. Der Lead legte einen bedienbaren Entwurf vor (<https://claude.ai/artifact/9uig5HAcPVzS9YM5jzXwSH>) mit Reitern (empfohlen) oder Punkten und mit Pfeilen am Gefäss.

**Tims Wortlaut im Chat (2.1.2027):** «Die Reiter empfinde ich als sinnvoll, setze alles gemäß Vorschlag um. Pfeile ebenfalls umsetzen.»

## Entscheid

1. **Anlagen:** Die Wahl «Indoor» und «Outdoor» entfällt. Ab zwei Anlagen wischt Tim von Anlage zu Anlage. Darüber steht je Anlage ein Reiter mit Name und Fälligkeit («1 überfällig», «2 heute», «nichts fällig»); ein Tipp darauf ist der gleichwertige Weg. Ab drei Anlagen trägt der Reiter das Kürzel. Mit einer Anlage gibt es weder Reiter noch Band.
2. **Gefäss und Anzuchtbox:** zwei Pfeile neben der Kennung führen zum Nachbarn in der Reihenfolge des Laufwegs. Kein Wischen: Die Gefässe sehen sich ähnlich, und «Leeren» speichert auf derselben Maske sofort.
3. **Regeln für Wischgesten:** Erlaubt sind sie im Tütenfoto und in «Anlagen». Wischen wechselt nur zwischen gleichartigen Ansichten, hat immer einen gleichwertigen Tipp und speichert nie. Je Maske hat die Geste eine Bedeutung. Was verborgen ist und dringend wäre, zeigt der Reiter.
4. **Überall sonst bleibt Wischen ausgeschlossen:** Heute (Aufgaben wegwischen), Messen, Rundgang, Lösungswechsel, Nachfüllen, Säen von Sorte zu Sorte, Keimung, Umsetzen, Verschieben, Pflanze, Erntekalender, Filter in Saatgut, Leiste unten und alle Eingabemasken.

## Was sich an früheren Entscheiden ändert

- **0025 Punkt 4:** `#/anlagen?standort=outdoor` gibt es nicht mehr; die alte Adresse öffnet «Anlagen». Neu nennt `#/anlagen?a=<Kürzel>` die gezeigte Anlage.
- **0025 Punkt 5:** Der leere Zustand «Noch keine Outdoor-Anlage» entfällt. Die Dachterrasse wird als Anlage angelegt und ist dann der nächste Reiter; beim Anlegen wählt Tim Indoor oder Outdoor wie bisher.
- **0060 Punkt 3:** Die Ausnahme gilt neu für zwei Stellen.

## Annahmen (A, Lead)

- Blättern stellt die Anlage für Rundgang, Säen und Stromausfall nicht um.
- Gezählt werden im Reiter die Orte, die das Regalbild als überfällig oder heute zeigt.
- Der Wechsel legt keinen Eintrag im Verlauf an, weder in «Anlagen» noch am Gefäss.
- Nach dem letzten Gefäss folgt wieder das erste; Anzuchtboxen und Gefässe bilden je eine eigene Reihe.

## Folgen

- Neuer Baustein `Reiterband` (`design-system/components/Reiterband.md`).
- Konzept: Fassung 1.28 mit E63 (6.1 UC1, 6.3, 10), von Tim beauftragt am 2.1.2027.
- Keine Migration; `anlage.standort` bleibt.
- Abnahme 2 am Honor prüft Wischen und Pfeile mit nassen Fingern und die Zurück-Geste am Bildschirmrand.
