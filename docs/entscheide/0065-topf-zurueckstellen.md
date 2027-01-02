# 0065 Leeren Topf von der Station zurückstellen, Neuerfassen sperren

Datum 2.1.2027 · Auftrag von Tim im Chat («Ja, beides bauen»), Einzelheiten vom Lead entschieden · Issue #414 · ergänzt R8.3 und R9.3, schliesst einen offenen Punkt aus Entscheid 0062

## Ausgangslage

Endet eine Pflanze auf der Station, bleibt ihr leerer 8-cm-Topf dort stehen. «Verschieben» ist ab der Station gesperrt, darum gab es keinen Weg zurück. Seit #407 sperrt ein solcher Topf den Deckeltausch am Heimgefäss und an der Station. Wer das Gefäss stattdessen entfernte und mit anderem Lochbild neu erfasste, verlor den Topf ohne Meldung.

## Entscheid

1. **Taste «Zurückstellen»** in der Leiste unter dem Lochbild, im Loch der Station und im leeren Heimloch. Sie speichert sofort, mit «Rückgängig».
2. **Nur leere Töpfe auf einer Station.** Sämlinge verlassen die Station weiterhin nur über «Umsetzen».
3. **Sperre beim Neuerfassen:** Ein entferntes Gefäss lässt sich nicht mit anderem Lochbild oder anderer Rolle erfassen, solange ein Topf oder eine Pflanze daran hängt. Mit gleichem Deckel und gleicher Rolle bleibt es möglich.

## Annahmen (A, Lead)

- Ist das Heimloch nach einem früheren «Verschieben» besetzt, kommt der Topf in das Loch, das dadurch leer steht. Die Kennung bleibt, «Verschieben» bringt danach beide Töpfe nach Hause.
- Zurückstellen geht auch, wenn Station oder Heimgefäss entfernt ist.
- «Wiederherstellen» der Pflanze holt den Topf wieder auf die Station. Ist er vergeben oder nach einem Deckeltausch weggefallen, steht sie ohne Topf da, mit Hinweis. Steht in ihrem Loch inzwischen ein anderer fremder Topf, sperrt die App das Wiederherstellen, bis er zurückgestellt ist.

## Folgen

- Der Topf geht nicht von selbst zurück; die App zeigt den Weg im Loch.
- Keine Migration: Das Ereignis `verschieben` am Topf ohne Pflanzung gab es schon.
