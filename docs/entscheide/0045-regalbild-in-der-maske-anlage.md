# 0045 Regalbild gilt auch in der Maske «Anlage»

Datum: 7.12.2026 · Entschieden von: Tim (im Chat, Antwort «Ja, Regalbild gilt» auf die Frage des Leads) · Issue #355

## Ausgangslage

Seit #345 zeichnen «Anlagen» und Heute die Anlage mit dem Baustein `Regalbild` (Tims Wahl «Alle 5» vom 6.12.2026, Vorschlag 4 des Mockups). Die Maske «Anlage» zeichnete ihr Regal weiter mit eigenen Kacheln: Kennung 28 sp, Füllzustand und Prüfstatus je Platz (Konzept v1.15, 6.1 UC1), Ebene 4 in den drei Gruppen «Keimung», «Jungpflanzen» und «Halbbox» (E-F4-1 vom 31.10.2026, `use_cases_f4.md` UC1-AK1), ohne Scrollen bei 360 × 640. Der Prüfer von #355 hielt fest, dass ein einziges Regalbild diesen Vorgaben widerspricht und nur Tim das entscheiden kann.

## Entscheid

Die Maske «Anlage» zeichnet ihr Regal mit dem Baustein `Regalbild`. Es gibt in der App eine einzige Darstellung des Regals. Damit gilt für die Maske «Anlage»:

1. E-F4-1 ist für die Darstellung aufgehoben: Ebene 4 steht als ein Fach mit 4.1 bis 4.5, die Anzuchtboxen A1 bis A4 stehen in der Reihe «Anzucht», W in der Reihe «Messstelle».
2. Die Kennung im Feld hat 20 sp statt mindestens 28 sp; das Feld misst weiter mindestens 72 × 80 dp.
3. Der Füllzustand («leer · bereit», «Lösung 12/14 Tage») steht nicht mehr in der Übersicht, sondern in der Maske «Gefäss» (ein Tipp weiter). Das Feld zeigt Kennung, Symbol und Wort: fällige Aufgabe, «ok», «leer» oder den Prüfstatus («ruht», «nicht geprüft», «Volumen offen»), bei einer belegten Anzuchtbox «belegt / Plätze», bei W «Wasser». Ist am Ort eine Aufgabe fällig, zeigt das Feld die Aufgabe statt des Prüfstatus (sichtbar etwa «überfällig», zugänglicher Name «3.3, prüfen, überfällig»).
4. «Ohne Scrollen» gilt für 13 Gefässe, 4 Anzuchtboxen und W beim Honor-Viewport 360 × 780 statt bei 360 × 640.

## Folgen

- Abweichung vom Wortlaut in Konzept 6.1 (UC1: Kachel mit Füllzustand und Prüfstatus) und in `use_cases_f4.md` UC1-AK1 (28 sp, drei Gruppen); die nächste Fassung des Konzepts übernimmt den Entscheid mit Eintrag in Anhang B.2 und passt UC1-AK1 an.
- `docs/spec/05_masken.md` (Zeile «Anlage») und `design-system/components/Regalbild.md` beschreiben den neuen Stand; die Klasse `hv-regal` ist entfernt.
- Der Test UC1-AK1 prüft die Felder des Regalbilds bei 360 × 780; die Gruppentitel und die 28 sp prüft er nicht mehr.
- `regalbild()` in `src/domain/anlage/uebersicht.ts` braucht die Oberfläche nicht mehr; Aufräumen ist ein Folgepunkt.
