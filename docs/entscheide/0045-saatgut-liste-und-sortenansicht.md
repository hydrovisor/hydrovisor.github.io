# 0045 Saatgut: Liste verdichtet, Sortenansicht mit Quelle erst auf Tipp

Datum: 7.12.2026 · Entschieden von: Tim (im Chat: «Ja, beides umsetzen, Quelle erst auf Tipp») · Issue #353

## Ausgangslage

Am Honor ist in «Saatgut» der halbe Bildschirm verbraucht, bevor die erste Sorte kommt (Titel, «Säen», «Tüte erfassen», «Von Hand erfassen», drei Filter auf zwei Zeilen). Die Sortenansicht ist rund fünf Bildschirme lang; Vorrat und Foto-Aktionen stehen vor dem Wissen, und jeder Wert trägt zwei bis fünf Zeilen Quellenlink, dieselbe Quelle mehrfach. Der Vorschlag vom 7.12.2026 (Entwurf mit vier Ansichten) verdichtet die Liste und ordnet die Sortenansicht neu.

## Entscheid

Abweichungen vom Konzept v1.15, UC4 (Saatgut-Manager):

1. «Von Hand erfassen» steht im ersten Schritt von «Tüte erfassen» statt in der Liste.
2. Die Filter «Ohne Foto» und «Aufgebraucht» erscheinen nur mit Treffern (oder gewählt); bleibt nur «Vorrätig», steht «n Sorten vorrätig» statt der Gruppe. «Fotos nachtragen» steht im Filter «Ohne Foto».
3. Die Zeile der Liste zeigt Keimart und Keimdauer; der Status steht nur bei Abweichung als Wort («Recherche offen», «ohne Foto», «aufgebraucht»), «vollständig» nur noch in der Sortenansicht.
4. Sortenansicht: am Wert steht die Evidenzklasse (R1.3 erfüllt), die Quelle öffnet ein Tipp (Blatt «Herkunft») und die Liste «Quellen»; Konzept 11.3 («Tim sieht jeden ergänzten Wert mit Herkunft») gilt damit als erfüllt.

5. «Tüte erfassen» steht als sekundäre Taste im Kopf neben dem Titel (Issue #353 Punkt 1, SV-AK1). «Säen» bleibt die Hauptaktion und die oberste Taste voller Breite mit 68 dp direkt darunter; Entscheid 0026 gilt in diesem Sinn weiter, der Test UC15-AK6 prüft die neue Lage.

Die Zusatzzeile mit Keimart und Keimdauer gilt wie empfohlen (A, von Tim nicht einzeln beantwortet).

## Folgen

- Die nächste Fassung des Konzepts führt UC4 nach, mit Eintrag in Anhang B.2.
- `docs/spec/05_masken.md` nennt die neue Liste und die neue Sortenansicht.
- Neue Bausteine im Design System: Segmente, Kennzahl, Phasentabelle, Quellenzeile, Blatt; die Sortenzeile erhält eine dichte Variante in der Gruppenkarte.
- Bestehende Tests, die die alte Oberfläche festhalten (SG1-AK4, SG1-AK7, VR1-AK5, VR1-AK7, KA1-AK3, KA1-AK4, TF1-AK4, TF1-AK6, UC4-AK9, UC15-AK6), werden so weit nötig angepasst, mit Begründung im Commit und Freigabe durch den Prüfer.
