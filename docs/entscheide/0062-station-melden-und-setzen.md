# 0062 Station verständlich melden und nachträglich setzen

Datum 1.1.2027 · Auftrag von Tim im Chat, Einzelheiten vom Lead entschieden · Issue #405 · ergänzt Konzept 8.2 und R6.1

## Ausgangslage

Tim hat am 1.1.2027 in der Anlage IHD Prairie Fire gesät und sah «Station am 8.1.: frei 0 von 0» und «Zu wenig Platz auf der Station». Die App fand in der Anlage keinen einzigen Stationsplatz und behandelte das wie eine volle Station. Sie riet zu einem späteren Saatdatum, das es nie geben konnte. Der 8.1. war der erwartete Keimtag. «Feste Dosis (Station)» liess sich nur beim Erfassen eines Gefässes setzen.

## Entscheid

1. **Meldung:** Ohne Station oder ohne Station der benötigten Topfgrösse zeigt «Säen» einmal einen Hinweis mit dem nächsten Schritt. Eine volle Station warnt wie bisher. Säen bleibt immer möglich.
2. **Keimung:** «Keimung prüfen» unterscheidet «keine Station» von «Station voll». Ohne Station entfallen der Stationsschritt und die Frist von 4 Tagen.
3. **Umsetzen ohne Station:** Ein gekeimter Schwamm in der Box bietet in der Pflanze «Umsetzen» an, auch ohne Zieltopf. Vorher gab es dafür keinen Einstieg.
4. **Umschalten in «Gefäss ändern»:** «Feste Dosis (Station)» lässt sich bei Konstantpegel ein- und ausschalten.
5. **Neue Belegung, keine Korrektur:** Mit der festen Dosis wechselt die Rolle des Gefässes, damit auch Ansatz, Kontrollband und Zielgefässe. Die neue Belegung gilt ab jetzt, Vergangenes bleibt, wie es war. Prüfstatus, Füllzustand und Intervalle bleiben.
6. **Sperre:** Solange Pflanzen oder Reservierungen am Gefäss hängen, lehnt die App das Umschalten ab und nennt Sorten und nächsten Schritt. Das gilt auch bei 5 cm.

## Annahmen (A, Lead)

- Ein fremder Topf ohne Pflanze auf dem Gefäss sperrt das Umschalten ebenfalls, sonst gäbe es zwei Töpfe im selben Loch. Dasselbe gilt für einen eigenen Topf, der auf einem anderen Gefäss steht; er verschwände sonst dort.
- Ein entferntes Gefäss zählt nicht als Station.
- In einer Anlage mit Direktsaat je Loch (Atlas) gibt es keine Station, darum weder Meldung noch Schalter.
- Steht Lösung im Gefäss, sagt ein Hinweis, dass die feste Dosis erst ab dem nächsten Ansatz gilt.

## Folgen

- `docs/spec/01_fachregeln.md` (R6.1, R8.3, R9.3) und `docs/spec/05_masken.md` sind nachgeführt.
- Konzept: nachgeführt in der Fassung 1.27 mit E62 (8.2; von Tim bestätigt am 1.1.2027).
- Offen: Ohne Zieltopf erscheint in Heute keine Aufgabe «Umsetzen». Ein fremder Topf ohne Pflanze liess sich auf einer Station nicht zurückstellen; seit #414 geht das mit einer Taste ([0065](0065-topf-zurueckstellen.md)).
