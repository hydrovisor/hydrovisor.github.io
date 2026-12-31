# 0053 Kalibrierung führt das Messgerät, nicht die App

Datum 31.12.2026 · Auftrag von Tim im Chat · Issue #376 · Konzept v1.18, E53

**Tims Wortlaut im Chat (31.12.2026, gekürzt):** «Auf dieser Ausgangslage möchte ich, dass du im Konzept sämtliche Punkte der Kalibrierung des Messgeräts und innerhalb der App Dependenzen und die Funktionalitäten entfernst. In der neuen Logik der App sollten Messgeräte aufgrund der Herstellerangaben in den geeigneten Zyklen selbst entsprechend eingestellt und kalibriert werden.»

## Ausgangslage

Die App führte vier Dinge zur Kalibrierung: die Aufgaben «Messgerät kalibrieren» und «pH-Kontrolle», eine Maske mit Gegenprobe, die Zeile 0 im Lösungswechsel und die Marke «unsicher» an jeder Messung ohne gültige Kalibrierung.

Der Aquamaster Combo Pen P160 Pro2 erinnert selbst: Nach einer erfolgreichen Kalibrierung zeigt er «CAL✔», nach 30 Tagen verschwindet das Zeichen. Nach einem Elektrodenwechsel verlangt der Hersteller eine neue Kalibrierung. Einen Alarm oder ein einstellbares Intervall beschreibt das Handbuch nicht; ob pH und EC getrennt gezählt werden, lässt es offen. Quelle: [Handbuch P160 Pro2, Seiten 12 bis 15](https://www.manualslib.de/manual/1437626/Aquamaster-Tools-Combo-Pen-P160-Pro2.html?page=13), abgerufen am 31.12.2026.

## Entscheid

Tim kalibriert nach Herstellerangaben und nach der Anzeige am Gerät. App und Konzept führen keine Kalibrierung mehr: keine Aufgabe, keine Push, keine Maske, keine Termine, keine Gegenprobe.

## Umsetzung (A, Lead)

- Die wöchentliche pH-Kontrolle in pH 7.00 entfällt mit, denn sie prüfte nur die Kalibrierung.
- Die Marke «unsicher» entfällt überall. Sie entstand nur aus der Kalibrierung; von Hand liess sie sich nie setzen. «veraltet» bleibt.
- Der Lösungswechsel beginnt mit Zeile 1 «Alte Lösung absaugen». Die übrigen Nummern bleiben, damit angefangene und alte Wechsel lesbar sind.
- «Messstift 12 h einweichen» bleibt in der Einrichtung: Das ist die Vorbereitung vor dem ersten Einsatz, keine Kalibrierung.
- Die Prüfung des Wasserwerts (0.2 bis 1.0 mS/cm) bleibt im Rechner, ihr Hinweis lautet «Messgerät oder Wasser prüfen». Sie greift nur noch in Wechseln, die vor Entscheid 0051 begonnen wurden: Seither entfällt «Frischwasser messen» in der Abhakliste.
- Die Datenbank behält Tabelle, Spalten und Enum-Werte (nur additive Migrationen im Testbetrieb). `v_messung_unsicher` meldet immer `false`; `v_termintreue` lässt alte Zeilen der beiden Aufgabentypen aus.
- `einstellung.feste_kalibriertermine` und die Seed-Konstante bleiben ungenutzt stehen. Eine Änderung am Seed bräuchte Tims Freigabe und brächte nichts.

## Folgen

- Eine verstellte Sonde fällt der App nicht mehr auf. Als Netz bleiben die harten Obergrenzen der Dosis und die Endmessung gegen den erwarteten EC. Die Endmessung läuft mit demselben Gerät; sie zeigt eine Abweichung, nicht ihre Ursache. Die Plausibilität des Wasserwerts zählt nicht mehr dazu (siehe oben).
- Alle Messungen zählen gleich, auch frühere mit der Marke «unsicher». Sie gehen in Sollbereichsquote und k-Vorschlag ein.
- Die Termintreue ab 1.1.2027 enthält keine Kalibrier-Aufgaben.
