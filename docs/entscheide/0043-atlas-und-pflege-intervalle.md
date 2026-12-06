# 0043 Anlage «Atlas» und Pflege-Intervalle je Anlage

Datum 6.12.2026 · Entscheid von Tim im Chat auf Vorschlag des Leads · Issues #325 (Konzept v1.15), #326 (Pflege-Intervalle), #327 (Atlas)

**Ausgangslage.** Tim hat ein Tischgerät ATLAS Smart Garden 17 erhalten (Produktseite des Händlers Litrax, gelesen am 6.12.2026: 17 Pods, Tank 8 l, Höhe bis 61 cm, 24 W LED mit Timer, zwei Lüfter, Pumpe im 30-Minuten-Takt) und zwei Fotos des Geräts sowie ein Bild des Netztopfs mit Massen geschickt.

**Tims Wortlaut im Chat (6.12.2026):**

- «Ich möchte dieses als eigene Anlage aufnehmen und bewirtschaften. Das System hat spezielle Netztöpfe, welche nur für das System möglich sind. Dies ermöglicht mir direkt von der Anzucht über alle Phasen alles im gleichen Steckplatz zu erledigen. […] ich werde darin hauptsächlich Gewürze wie Basilikum etc. anpflanzen.»
- Zu den Sorten: «Möchte ich offen lassen, werde ich bei der Aussaat jeweils frei bestimmen. Es sollen alle aus dem Saatgutmanager zur Verfügung stehen.»
- Zu den zwei offenen Löchern: «nur ohne Abdeckung, habe die Deckel als Reserve.»
- Zum Kürzel: «AT ist io.»
- «Ich möchte bei jeder Anlage in Form von Einstellungen die Intervalle der Betriebsart einstellen können. messen und nachfüllen sehe ich z.B. aufgrund meiner Erfahrung nur alle 3 bis 5 Tage und ein Wechsel der kompletten Lösung genügt alle 20 bis 30 Tage je nach Wachstumsphase.»
- Auf den Vorschlag des Leads mit den Annahmen unten und der Frage, ob beides in die nächste Konzeptfassung kommt und zwei Pakete entstehen: «Ja, anlegen».

Der Lead hat das gegen Konzept v1.14 (5.1, 5.3, 5.4, 5.7, 5.8, R2.2, R5.2, 8.2, 8.6) und `docs/spec/02_datenmodell.sql` geprüft.

## Entscheid

### Pflege-Intervalle je Anlage

1. **Standard je Anlage und Betriebsart.** In den Einstellungen stellt Tim je Anlage und Betriebsart die Intervalle für Messen, Nachfüllen und Lösung wechseln ein (ganze Tage, 1 bis 60). Die Werte des Konzepts (2 / 2 / 14, Kratky 7) sind Startwerte.
2. **Neue Gefässe** übernehmen den Standard. **«Auf bestehende Gefässe anwenden»** überträgt ihn nach einer Vorschau auf alle Gefässe der Betriebsart in der Anlage. Gefässe mit eigenem Wert werden nur auf Tims Wahl überschrieben.
3. **Die Aufgaben rechnen weiter mit dem Wert am Gefäss.** Die Aufgaben-Rechnung ändert sich nicht.
4. (A) **Ein Wert je Betriebsart.** Abweichungen je Wachstumsphase stellt Tim am einzelnen Gefäss ein. Ein selbsttätiger Wechsel des Intervalls mit der Phase ist nicht entschieden.

### Anlage Atlas

5. **Zweite echte Anlage «Atlas», Kürzel AT**, indoor, unabhängig vom Regal.
6. **Ein Gefäss 1.1** mit Betriebsvolumen 8 l und einem Deckel mit 17 Löchern in drei versetzten Reihen: vorne 6, Mitte 5, hinten 6 (aus Tims Fotos). Die Abdeckungen freier Löcher werden nicht erfasst.
7. **Topf:** Kragen 40 mm, Körper 25 mm, Höhe 81 mm (Tims Bild). (A) Geführt als Topfgrösse 40 mm. Töpfe 1.1.1 bis 1.1.17, fest an ihrem Loch.
8. (A) **Betriebsart DWC**, weil die Umwälzpumpe die Lösung im Takt bewegt und belüftet. Nutzbare Höhe 610 mm.
9. **Direktsaat je Loch:** Jede Aussaat geschieht im Topf im Loch; die Pflanzung bleibt dort von der Saat bis zur Ernte. Keine Anzuchtbox, keine Station, kein Umsetzen.
10. (A) **Zielbereich ohne Keimlinge:** Pflanzungen in der Keimung zählen nicht zum Zielbereich des Gefässes; stehen nur Keimlinge darin, gilt die Phase Anzucht der gesäten Sorten.
11. **Alle Sorten** aus dem Saatgut sind wählbar. Die Passung warnt, sie sperrt nicht.
12. (A) **Anlagenauswahl:** Sie erscheint mit der zweiten echten Anlage (Konzept 5.1); Heute, Rundgang, Säen, Ernte und Push nennen dann die Anlage.
13. (A) **Die Projektauswertung zählt nur die Anlage R.** Atlas ist echt, erhält Aufgaben und Push, fliesst aber nicht in die Erfolgskriterien, die Pflegezeit und die Termintreue ein.

Die Annahmen (A) standen im Vorschlag, den Tim mit «Ja, anlegen» beantwortet hat. Punkt 13 hat er mit der Fassung am 6.12.2026 bestätigt.

## Folgen

- Konzept: Fassung 1.15 mit E45 (Pflege-Intervalle) und E46 (Atlas), dazu E43 und E44 aus den Entscheiden 0041 und 0042 (#325). Tim hat die Fassung am 6.12.2026 im Chat bestätigt («Bestätigt»), samt den Annahmen.
- Paket #326 Pflege-Intervalle: Fachlogik mit additiver Migration (`anlage_intervall`), 1.0 PT, Ziel 20.12.2026.
- Paket #327 Atlas: Fachlogik mit Migration (Topfgrösse 40 mm in zwei Prüfungen, Sichten der Auswertung), 2.5 PT, Ziel 31.12.2026, nach #326 (`db-lock`). Der Planer meldet vor dem Code, falls Aufgaben-Rechnung oder Passungs-Empfehlung so betroffen sind, dass das Paket als Kern mit Tims Planfreigabe laufen muss.
- Beide Pakete laufen ausserhalb der Summen des Paketplans.
- Die Anlage und das Gefäss erfasst Tim in der App; der Lead hat keinen Zugang zur Produktion.
- Stellt Tim Intervalle im Auswertungsfenster um, sind Termintreue und Sollbereichsquote vor und nach der Änderung nicht direkt vergleichbar. Empfehlung des Leads: vor dem 1.1.2027 einstellen.

## Nicht entschieden

- Welche Kräuter Tim im Atlas sät. Arten ohne W0-Werte brauchen eine W0-Runde (eigener Posten).
- Lichtzeiten des Atlas (stellt Tim am Gerät ein und trägt sie beim Erfassen ein).
- Ob das Wechselintervall später selbsttätig der Phase folgt.
