# 0056 Keimart geklärt: Tomate dunkel, Petersilie und Pak Choi licht

Datum: 31.12.2026 · Beauftragt von Tim (Chat: «prüfe ob hell oder dunkelkeimer, bereinige die Wiedersprüche, dieser Entscheid ist elementar.») und bestätigt mit der Vorrangregel (Chat, 31.12.2026: «Ja, beides») · Issue #384 · ersetzt die Zuordnung der Tomate aus Erratum E3 · Bezug Entscheide 0018, 0022 · Konzept v1.21, Erratum E56

## Ausgangslage

Die Keimart bestimmt die Anzuchtbox: Lichtkeimer A1 und A2 (weiss, ohne Deckel), Dunkelkeimer A3 und A4 (schwarz, Deckel zu). Der Abgleich aller elf Arten zwischen Konzept v1.20 (5.8, 14.1, E3), W0 (`pw.<art>.keimung.keimart`) und den Wissenskarten ergab drei Widersprüche. Die App folgt W0.

| Art | Konzept v1.20 | W0 und App |
|---|---|---|
| Tomate | licht, A1 (Tims Angabe vom 30.10.2026, E3) | dunkel, A3 |
| Petersilie | dunkel, A3 | licht, A1 |
| Pak Choi | licht, A1 | dunkel, A3 |

## Entscheid

| Art | Keimart | Box | Sicherheit |
|---|---|---|---|
| Tomate | dunkel | A3 | hoch |
| Chili, Paprika | dunkel (unverändert) | A3 | mittel |
| Petersilie | licht | A1 | hoch |
| Pak Choi | licht | A1 | mittel |

Die übrigen Arten stimmen überein und bleiben: Salat und Basilikum licht; Schnittlauch, Nüsslisalat, Spinat, Mangold und Randen dunkel.

## Belege

Gelesen sind Abstracts und frei zugängliche Seiten, nicht die Volltexte.

- **Tomate.** Samen keimen nach dem Quellen in völliger Dunkelheit; starkes dauerndes Rotlicht hemmt, sehr schwaches fördert (Appenroth u. a. 2005, doi:10.1111/j.1365-3040.2005.01455.x). Drei Sorten sind als dunkelkeimend beschrieben, Dunkelrot hemmt (Mancinelli u. a. 1967, doi:10.1104/pp.42.3.333). Licht verzögert die Keimung bei jeder geprüften Temperatur (Nakamura u. a. 1955, doi:10.2503/jjshs.24.17). Die Tabelle der Iowa State University führt Tomate unter «Dunkelheit nötig». Hydroponische Praxis im Schaumstoffwürfel: frankiesgarten.de, Dunkelkeimer (W0-Zeile, Klasse C).
- **Chili, Paprika.** Iowa State University und frankiesgarten.de: dunkel. Nakamura u. a. 1955: Glühlicht verzögert, Leuchtstofflicht nicht. Dagegen keimte die Sorte ‘Papri King’ in vitro mit 16 h Licht besser (Hernández-Amasifuen u. a. 2019), und wilde Herkünfte keimten im Dunkeln schlecht (Hernández-Verdugo u. a. 2001, doi:10.1023/a:1013234100003). Für Kultursorten überwiegt «dunkel»; Wärme zählt mehr als Licht (A).
- **Petersilie.** Im Steinwollwürfel keimte sie unter Licht besser (Virginia Tech, SPES-466, W0-Zeile, Klasse B1). Auch ‘Imperial Curled’ keimte im Licht zu einem höheren Anteil als im Dunkeln (Thomas 1996, doi:10.1007/BF00024379). Dagegen: Iowa State University und frankiesgarten.de (dunkel).
- **Pak Choi.** Licht förderte die Keimung von Brassica rapa subsp. chinensis, die Autoren empfehlen die Saat an der Oberfläche (Motsa u. a. 2015, doi:10.1016/j.sajb.2015.03.185). In einem zweiten Versuch gab es am Ende praktisch keinen Unterschied (Zelenkov u. a. 2019, doi:10.18619/2072-9146-2019-6-146-150). Dagegen: frankiesgarten.de (dunkel, ohne Versuch).

## Regel für W0

Entscheid 0022 lässt nicht hydroponische Quellen für die Keimart nur zu, wo keine hydroponische Zeile vorliegt. Für den Pak Choi wäre damit die Praxisseite vor dem Keimversuch gegangen. Neu gilt nur für `keimung.keimart` (A): Ein begutachteter Keimversuch an derselben Art geht einer Praxisquelle der Klasse C ohne Versuch vor, auch wenn er nicht hydroponisch ist. Er bleibt bei Klasse C. Hydroponische Quellen der Klassen A und B gehen weiter vor. Begründung: Ob Licht die Keimung fördert, ist eine Eigenschaft des Samens und hängt kaum vom Wurzelmedium ab (wie 0022 Punkt 2).

## Folgen

- Konzept v1.21 mit E56: 5.8, 9.1, 14.1. Kapazität in Welle 1: A1 mit 8 Würfeln (Lollo 3, Eissalat 3, Petersilie 2), A3 mit 17 (Tomate 8, Chili 8, Schnittlauch 1), je von 25.
- «Deckel öffnen» für A3 richtet sich jetzt nach der Tomate (Keimdauer ab 6 Tagen). Chili und Schnittlauch bleiben danach je Satz abgedeckt, bis auch sie keimen.
- W0: neue Zeile für den Pak Choi, dazu die Wissenskarte. Tomate, Chili und Petersilie bleiben in W0 unverändert.
- Die App schlägt für Tomate, Chili und Petersilie schon heute die richtige Box vor. Für den Pak Choi stimmt der Vorschlag erst nach dem nächsten scharfen Seed (Tims Auftrag, Entscheid 0017); gesät wird er nach Plan am 4.2.2027.
- Prüfung am Regal: Keimen Tomate oder Chili bis Tag 14 schlecht, folgt eine Korrektur als neue W0-Zeile.

## Verworfen

- **Tomate in A1 lassen.** Sie würde wohl auch dort keimen, aber offen unter 15 Stunden Licht im hemmenden Bereich und mit trocknerem Würfel (A).
- **Pak Choi im Konzept auf «dunkel» setzen.** Damit wäre kein Seed nötig, aber die Angabe stünde gegen den einzigen Versuch mit einem Unterschied.
