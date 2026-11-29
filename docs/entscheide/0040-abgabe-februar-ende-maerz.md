# 0040 Abgabe Ende Februar, letzter Pflanzentag 31.3., Anlage am neuen Ort

Datum 29.11.2026 · Entscheid von Tim, geprüft vom Lead

**Tims Wortlaut im Chat (29.11.2026):**

- «Aktuell beabsichtige ich, mein CAS weiterzuführen und das CAS KI-Agenten als Teammitglied ab dem 19.03. am IKF weiterzuführen.»
- «Ich habe ab dem 16.01. den letzten Schultag vom CAS AI Hands-on, kann dann noch parallel weiter anpflanzen und die Tests durchführen.»
- «Aufgrund der aktuellen Situation habe ich mich dazu entschieden, die Arbeit bereits ab Ende Februar abzugeben, so dass ich ab Beginn März entsprechend alle Aufgaben gemacht habe und keine parallelen Schnittstellen zwischen der Abgabe der Arbeit und dann dem neuen CAS haben werde.»
- «Zusätzlich werden wir unseren Wohnsitz noch zügeln, wobei ich beachten muss, dass das Regal bis Ende April abgebaut werden muss.»
- «Abgabedatum noch offen seitens IKF, ich werde sie aber sicher vor dem Beginn des neuen CAS abgeben. Letzter Tag ist der 31.03.36, Ja Dachterrasse wird es geben. Ich erhalte ab Januar einen 3Drucker und werde dann die anlage parallel drucken für Betrieb ab ca. Mai am neuen Ort.»
- Auftrag: «Ja, entwirf 1.14».

Der Lead hat das Konzept v1.13 dagegen geprüft (Kapitel 2.3, 2.4, 4, 8.6, 13, 14, 15, 17, 19). «31.03.36» liest der Lead als 31.3.2027 (A).

## Entscheid

1. **Die Projektarbeit wird Ende Februar 2027 abgegeben**, sicher vor dem Folge-CAS «KI-Agenten als Teammitglied» am IKF ab 19.3.2027 (bisher Ende April). Das Abgabedatum des IKF ist offen (Konzept 17).
2. **Stichtag der Arbeit ist der 21.2.2027, 24:00 Europe/Zurich** (A). Kapitel 6 berichtet erste Erkenntnisse aus P1 und P2 mit den Daten bis dahin. Am 22.2. werden die Auswertungssichten als CSV im Repository abgelegt. Den Weg ohne Produktionszugriff des Lead baut ein Paket in I3 bis 7.2. (A).
3. **Der Testbetrieb läuft weiter bis 31.3.2027** (Nachbetrieb mit P3 bis P5). Das Auswertungsfenster `testbetrieb` bleibt unverändert: kein Seed, keine Migration.
4. **Der 31.3.2027 ist der letzte Tag mit Pflanzen im Regal.** Das Regal wird bis Ende April abgebaut. Gesät wird nur, was nach W0 bis zum 31.3. geerntet ist oder ohne Ernte enden darf. Deshalb entfallen der Folgesatz Eichblatt W5, der Zusatztermin 14.3. und W6; W5 bringt nur den Folgesatz Babyleaf.
5. **Die neue Anlage am neuen Wohnort** druckt Tim ab Januar 2027 parallel und betreibt sie ab etwa Mai 2027. Die Dachterrasse bleibt Etappe C.
6. **Die Projektarbeit braucht rund 20 Stunden** (A) vom 17.1. bis zur Abgabe statt 50 Stunden ab 16.2. Grund: Der Entwurf liegt seit November vor.

## Folgen

- Konzept v1.14 mit E37 bis E40 (PR zu #317). Mit derselben Fassung kommen die Nachführungen aus den Entscheiden 0038 (E41) und 0039 (E42). Die Fassung gilt mit Tims Bestätigung.
- Nach der Bestätigung:
  - `CLAUDE.md` (Kopf, Tabelle «Wo steht was»), `.claude/agents/`, `docs/input/README.md` und `use_cases_f4.md` zeigen auf v1.14.
  - `docs/plaene/pakete.md` erhält in I3 den Schnappschuss vom 22.2. als Paket.
  - `docs/plaene/risiken.md` erhält RR17.
  - Dashboard und Entwurf der Projektarbeit werden nachgeführt (Kapitel 6 «Erste Erkenntnisse», Termine).
- Die festen Kalibriertermine (Tabelle `einstellung`, 24.2. und 24.3.) bleiben.
- Das Mindestziel bis 31.3. bleibt für den Nachbetrieb.
- Keine Änderung an Code, W0 und Seed.

## Nicht entschieden

- Das genaue Abgabedatum des IKF; fällt es vor den 28.2., rückt der Stichtag nach Konzept 17.
- Ob die neue Anlage als zweite Anlage in derselben Datenbank geführt wird. Das Datenmodell kann mehrere Anlagen führen; entschieden wird es in Etappe B.
