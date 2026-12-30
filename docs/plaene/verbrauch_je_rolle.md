# Verbrauch je Rolle seit 14.11.2026 (M0, Bedingung 10)

Stand 30.12.2026, Stichtag 15.12.2026, 12 Uhr (zuerst 28.11.2026, 11 Uhr, Paket RR14, #279; nachgerechnet mit RR20, #360) · Lead · Grundlage Konzept v1.15 (erste Messung v1.11) Kapitel 12.2 (Rollen, Modelle, Rückfallreihenfolge «Entscheid nach M0 anhand von Verbrauch und bestätigten Prüferbefunden je Rolle»), 12.7 (Pflichtfelder) und 13.5 (M0 Bedingung 10). Die Tabellen «Verbrauch je Rolle» und «Prüferbefunde» zeigen die Endwerte für M0; der Lauf dazu war für den 15.12. geplant und lief am 30.12. (#316). Gezählt ist bis 15.12.2026, 12 Uhr (Wechsel der Kontingentwoche); vom 15. bis 30.12. kamen nur 0.3 Mio. gewichtete Tokens dazu (dieser Lauf).

**Ergebnis 15.12.:** Der Lead verbraucht knapp zwei Drittel (64 %), die Subagents gut ein Drittel (36 %); am 28.11. waren es 67 % und 33 %. Unter den Subagents liegen Testentwickler (10.6 %), Prüfer Fachlogik (7.6 %), W0-Rechercheur (5.1 %) und Planer (4.8 %) vorn; die vier W0-Rollen zusammen 8.6 %, der Routine-Prüfer 3.7 %. Der Anteil von Fable 5.2 am Lead ist von 18 % auf 26 % aller gewichteten Tokens gestiegen (Sitzungen vom 28.11. und vom 6. und 7.12.). Gut drei Viertel des Lead-Verbrauchs (77 %) entstehen durch das wiederholte Lesen des Kontexts langer Sitzungen (Cache-Lesen). Seit 14.11. sind 308 Prüferbefunde bestätigt und 2 verworfen.

## Verfahren

1. **Messung (gemessen):** Die Sitzungsprotokolle von Claude Code auf Tims Rechner (`~/.claude/projects/C--dev-hydrovisor*/`, Hauptsitzungen `*.jsonl`, Subagents `*/subagents/agent-*.jsonl` mit der Rolle aus `agent-*.meta.json`, Feld `agentType`) enthalten je Antwort die Tokenzahlen. Gezählt sind alle Antworten ab 14.11.2026 00:00 UTC, je Nachrichten-ID einmal, getrennt nach Rolle, Modell und Kontingentwoche. Die Hauptsitzung ist der Lead (auch Nebensitzungen des Lead). Das Zählskript liegt ausserhalb des Repositorys, weil es Tims lokales Profil liest; der Rechenweg steht hier vollständig. Nachrechnung am 30.12.: neu geschriebenes Skript nach diesem Rechenweg, Stichtag 15.12.2026 11:00 UTC; es trifft die Wochenwerte vom 28.11. genau (75.9 und 74.0 Mio. für die ersten zwei Wochen, 24.0 und 53.4 Mio. für die anderen Projekte).
2. **Gewichtung (A):** Gewichtete Tokens = Eingabe + 1.25 × Cache-Schreiben + 0.1 × Cache-Lesen + 5 × Ausgabe, nach dem Preisverhältnis der Claude-API innerhalb eines Modells. (A) Das Wochenkontingent zählt im selben Verhältnis. Opus 5.5 und Fable 5.2 sind getrennt ausgewiesen, weil ihr Verhältnis zueinander im Kontingent nicht bekannt ist; die Anteile in der Spalte «Anteil» setzen beide gleich (A).
3. **Umrechnung in Prozent des Wochenkontingents (A):** Das Kontingent gilt für Tims ganzes Konto. Ausser Hydrovisor fallen andere Projekte auf Tims Rechner an (gleich gezählt: 24.0 Mio. vom 14. bis 17.11., 53.4 Mio. vom 17. bis 24.11., 1.0 Mio. ab 24.11.) und Arbeit ausserhalb der lokalen Protokolle (claude.ai, Cloud-Sitzungen), die hier fehlt. Die Woche ab 24.11. (Rücksetzung dienstags 12 Uhr) stand am 28.11. um 11 Uhr bei 4 % (`get_usage`, alle Modelle) mit 12.6 Mio. lokal gezählt; daraus (A) 1 % ≈ mindestens 2.8 Mio. gewichtete Tokens (3.2 Mio. bei genau 4 %, 2.8 Mio. bei 4.49 %). Die Woche 17. bis 24.11. passt dazu (rund 70 %; 68 % um 10 Uhr und 72 % um 10:49 laut #270, beide vom 22.11.; Endwert in `m0_2026-12-15.md` Bedingung 8: 72 %) nur mit rund 70 Mio. ausserhalb der lokalen Protokolle; das ist nicht nachprüfbar. Die Spalte «höchstens % Kontingent» teilt deshalb durch 2.8 Mio. und gibt eine Obergrenze in Prozentpunkten, summiert über alle Wochen; massgebend für den Vergleich der Rollen ist die Spalte «Anteil». Nachtrag 30.12. (A): Der Faktor ist zwischen den Wochen nicht stabil. Die Woche 24.11. bis 1.12. stand am 30.11. bei rund 20 % (PR #324) mit 148.7 Mio. lokal gezählt (rund 7 Mio. je Prozent), die Woche 1. bis 8.12. am 7.12. bei 49 % (PR #359) mit 92.1 Mio. (rund 1.9 Mio. je Prozent, 62 % davon Fable 5.2). Die Spalte «höchstens % Kontingent» rechnet weiter mit 2.8 Mio.; sie taugt nur als grobe Grösse, nicht als Messung des Kontingents.
4. **Pflichtfelder:** Aus allen 69 vom 14.11. bis 15.12. gemergten Pull Requests (`gh pr list --state merged --search "merged:>=2026-11-14"`; 29 bis #276 am 28.11., 40 von #281 bis #359, der letzte am 7.12.) die Felder «Verbrauch in % des Wochenkontingents», «Modell und Denkstufe je Rolle» und «Prüferbefunde bestätigt / verworfen» (Tabelle unten). Die Felder nennen den Stand des ganzen Kontingents beim Öffnen oder den Zuwachs je Paket, nie den Anteil je Rolle; deshalb die Messung nach Schritt 1.

## Verbrauch je Rolle

Stichtag 15.12.2026, 12 Uhr. Die Spalte «Anteil 28.11.» zeigt den Stand der ersten Messung.

| Rolle | Modell und Denkstufe (`.claude/agents/`) | Läufe | Gewichtete Tokens (Mio.) | Anteil | Anteil 28.11. | höchstens % Kontingent (A) | Je Lauf (Mio.) |
|---|---|---|---|---|---|---|---|
| Lead (Hauptsitzung) | Opus 5.5 (Sitzung) | 51 Sitzungsdateien (A: je Datei eine Sitzung) | 147.6 | 37.9 % | 49.0 % | 53 | – |
| Lead (Hauptsitzung) | Fable 5.2 (Sitzung): UX1 bis UX8 vom 14. bis 16.11., Sitzungen vom 28.11., 6.12. und 7.12. | in denselben Sitzungen | 101.9 | 26.2 % | 18.0 % | Fable-Teilgrenze: 82 % am 7.12. (#359) | – |
| testentwickler | Opus 5.5 mittel | 34 | 41.5 | 10.6 % | 10.7 % | 14.8 | 1.22 |
| pruefer_fachlogik | Opus 5.5 hoch | 38 | 29.7 | 7.6 % | 6.5 % | 10.6 | 0.78 |
| w0_rechercheur | Opus 5.5 mittel | 13 | 19.8 | 5.1 % | 4.4 % | 7.1 | 1.52 |
| planer | Opus 5.5 mittel | 19 | 18.6 | 4.8 % | 5.6 % | 6.6 | 0.98 |
| pruefer | Opus 5.5 mittel | 52 | 14.3 | 3.7 % | 2.5 % | 5.1 | 0.28 |
| w0_methodenpruefer | Opus 5.5 hoch | 10 | 5.8 | 1.5 % | 1.5 % | 2.1 | 0.58 |
| w0_fachkritiker | Opus 5.5 hoch | 5 | 4.9 | 1.3 % | 1.0 % | 1.8 | 0.98 |
| w0_quellenpruefer | Opus 5.5 mittel | 10 | 2.7 | 0.7 % | 0.8 % | 1.0 | 0.27 |
| datenbank | Opus 5.5 hoch | 4 | 1.3 | 0.3 % | 0.1 % | 0.5 | 0.33 |
| pruefer_sicherheit | Opus 5.5 hoch | 5 | 1.2 | 0.3 % | 0 % | 0.4 | 0.24 |
| planer_kern | Fable 5.1 mittel | 0 | 0 | 0 % | 0 % | 0 | – |
| w0_redaktor | Fable 5.1 mittel | 0 | 0 | 0 % | 0 % | 0 | – |
| **Summe** | | 190 Subagent-Läufe | **389.4** | 100 % | 100 % (161.5 Mio., 83 Läufe) | | |

(A) Modell und Denkstufe der Subagents stehen wie am 28.11. nach den Rollendateien; die Protokolle nennen für alle Subagent-Antworten Opus 5.5.

Je Kontingentwoche (gewichtete Tokens für Hydrovisor, Anteil der Subagents, davon Fable 5.2, andere Projekte auf Tims Rechner): 14.11. bis 17.11. 75.9 Mio. (Subagents 34 %, Fable 29.0, andere 24.0); 17.11. bis 24.11. 74.0 Mio. (36 %, Fable 0, andere 53.4); 24.11. bis 1.12. 147.6 Mio. (36 %, Fable 15.8, andere 1.0); 1.12. bis 8.12. 91.6 Mio. (37 %, Fable 56.9, andere 0.5); 8.12. bis 15.12. 0.2 Mio. (0 %, Fable 0.2, andere 0.4). Gearbeitet wurde nach dem 24.11. an fünf Tagen: 28.11. (98.8 Mio.), 29.11. (25.5), 30.11. (21.5), 6.12. (71.5) und 7.12. (20.1). Ausgabe-Tokens: Lead 5.3 Mio., alle Subagents zusammen 5.9 Mio.; Cache-Lesen Lead 1918 Mio. (× 0.1 = 191.8 Mio., 77 % des Lead-Verbrauchs von 249.5 Mio.).

## Prüferbefunde je Prüferrolle

Gezählt aus dem Pflichtfeld «Prüferbefunde bestätigt / verworfen» (Wert je Pull Request in der letzten Spalte der Tabelle unten); (A) Befunde mit Schwere (muss, blockierend, sollte, hoch, mittel, gering, niedrig, kann) getrennt von Hinweisen, wo das Feld beides nennt.

| Prüferrolle | Pull Requests mit Angabe | Befunde bestätigt | Hinweise | verworfen | ohne Angabe («folgt», «siehe Prüferkommentar») |
|---|---|---|---|---|---|
| pruefer (Routine), bis 28.11. | 7: #221, #231, #238, #244, #248, #262, #264 | 31 | 1 | 0 | #252, #257, #267, #269, #272, #274, #276; #220 ohne Feld |
| pruefer_fachlogik, bis 28.11. | 14: #222, #233 bis #237, #239, #240, #245, #253, #255, #259, #260, #270 | 51 | 32 | 0 | – |
| pruefer_sicherheit, bis 28.11. | 0 (kein Kern-Paket und keine RLS-Änderung seit 14.11.) | – | – | – | – |
| pruefer (Routine), 28.11. bis 15.12. | 24: #281, #282, #287, #289, #297, #303, #306, #307, #309, #313, #315, #318, #322, #328, #333, #339, #340, #341, #347, #350, #352, #354, #358, #359 | 125 | nicht gezählt | 2 (#347, #350) | Feld «folgt» oder «wird nachgetragen» bei #322, #340, #350: Zahl aus dem Prüferkommentar im Pull Request |
| pruefer_fachlogik, 28.11. bis 15.12. | 14: #283, #284, #291, #293, #298, #300, #301, #320, #324, #329, #331, #338, #349, #351 | 88 | nicht gezählt | 0 | #320, #324: Zahl aus dem Prüferkommentar |
| pruefer_sicherheit, 28.11. bis 15.12. | 3: #285, #311, #331 | 13 | nicht gezählt | 0 | – |
| **Summe seit 14.11.** | 62 Angaben (#331 bei zwei Rollen) | **308** | – | **2** | |

(A) Zählung 28.11. bis 15.12.: Bei mehreren Runden sind die Befunde aller Runden addiert; «offen mit Grund» und «zurückgestellt» zählen nicht als bestätigt und nicht als verworfen. Wo das Feld die Prüferrolle nicht nennt (#291, #293, #300, #329), gilt der Prüfer der Paketklasse. Hinweise zählen nicht als bestätigte Befunde, auch wo das Feld sie unter «bestätigt» führt (#285 zählt 5, #329 2, #338 3); #351 zählt voll mit 5, weil das Feld Befunde und Hinweise nicht trennt. Die Spalte «Hinweise» ist für diesen Zeitraum nicht gezählt, weil die Felder sie uneinheitlich nennen.

## Was daraus folgt (zur Kenntnis für den Entscheid nach M0)

Stand 15.12.: Die Reihenfolge der Rollen ist dieselbe wie am 28.11. Neu ist der Fable-Anteil des Lead: In der Woche 1. bis 8.12. liefen 62 % der gewichteten Tokens auf Fable 5.2, und die Fable-Teilgrenze stand am 7.12. bei 82 % (alle Modelle 49 %). `pruefer_sicherheit` lief fünfmal (#285, #311, #331), `planer_kern` und `w0_redaktor` weiterhin nie. Die folgenden Punkte stehen wie am 28.11.

- Die Rückfallreihenfolge in 12.2 (zuerst Lead für Routine-Pakete auf Sonnet 5.5, dann Testentwickler, dann Denkstufen) trifft die zwei grössten Posten in dieser Reihenfolge, beim Lead allerdings nur insgesamt: Den Anteil des Lead in Routine-Paketen misst diese Auswertung nicht getrennt. Ein Wechsel ist nicht nötig, solange Bedingung 8 hält (Kontingent höchstens 80 %).
- Der grösste Hebel ohne Modellwechsel bleibt die Sitzungslänge des Lead (Cache-Lesen, Regel «Neue Sitzung ab 65 %»).
- Die Prüferrollen liefern bei kleinem Anteil (zusammen 9 %) 82 bestätigte Befunde ohne Verwerfung; «bestätigte Befunde» trennt die Rollen damit nicht. Die sieben Routine-Pull-Requests mit «folgt» nennen ihre Befunde nur im Prüferkommentar.
- Hinweis: `planer_kern` und `w0_redaktor` tragen `claude-fable-5-1`, die Lead-Sitzungen vom 14. bis 16.11. liefen auf Fable 5.2. Beide Rollen liefen seit 14.11. nicht; ein Modellwechsel in den Rollendateien gehört nach 12.2 an einen Meilenstein (M0) und braucht Tims Entscheid (Hebung auf Fable).
- Für Bedingung 8 zählt das ganze Konto: Die anderen Projekte auf Tims Rechner machten in der Woche 17. bis 24.11. rund 42 % der lokal gezählten Tokens aus.
- Nicht erfasst: Cloud-Sitzungen (#221), Arbeit auf claude.ai und Läufe vor dem 14.11. Die Zahlen der laufenden Sitzungen vom 28.11. sind bis 11 Uhr enthalten.

## Pflichtfelder der Pull Requests seit 14.11.2026

Bis #276 Stand 28.11.; ab #281 am 30.12. aus den Pull Requests gelesen (Feldtext wörtlich, über 190 Zeichen gekürzt mit «…»; die letzte Spalte zeigt dort das Feld «Prüferbefunde bestätigt / verworfen» ohne Umrechnung).

| PR | gemergt | Paket-ID und Klasse | Verbrauch in % des Wochenkontingents | Modell und Denkstufe je Rolle | Prüferbefunde (A): Befunde / Hinweise / verworfen |
|---|---|---|---|---|---|
| #220 | 14.11. | Konzept v1.7, Routine (nur Dokumente) | – | Lead-Nebensitzung Opus 5.5 | kein Feld |
| #221 | 14.11. | kamera · Routine | nicht erhoben (Umsetzung in der Cloud-Sitzung) | Lead und Prüfer nach `.claude/agents/` | 5 / 0 / 0 |
| #222 | 14.11. | Nachbesserungen Tütenfotos, N3, N4 (#219), Fachlogik ohne Migration | 70 % (alle Modelle) am 14.11.2026 | Lead Opus 5.5; Planer, Testentwickler, Prüfer Fachlogik laut `.claude/agents/` | 5 / 1 / 0 |
| #231 | 14.11. | UX1 (Usability-Runde vom 14.11.2026), Routine | 78 % (alle Modelle), Fable 35 % | Lead Fable 5.2; Prüfer laut `.claude/agents/pruefer.md` | 6 / 0 / 0 |
| #233 | 14.11. | UC15 (#232), Fachlogik, ohne Migration | 85 % (alle Modelle) beim Öffnen | Lead Opus 5.5 mittel; planer, testentwickler, pruefer_fachlogik nach `.claude/agents/` | 6 / 6 / 0 |
| #234 | 14.11. | UX2 (Usability-Runde vom 14.11.2026), Fachlogik | 83 % (alle Modelle), Fable 41 % | Lead Fable 5.2; Planer, Testentwickler, Prüfer laut `.claude/agents/` (Opus 5.5, mittel bzw. laut Datei) | 3 / 13 / 0 |
| #235 | 14.11. | UX3 (Usability-Runde vom 14.11.2026), Fachlogik | 90 % (alle Modelle), Fable 49 % | Lead Fable 5.2; Planer, Testentwickler, Prüfer laut `.claude/agents/` | 4 / 3 / 0 |
| #236 | 14.11. | UX4 (Usability-Runde vom 14.11.2026), Fachlogik | siehe Statuskommentar im Issue (#226: 94 % alle Modelle, Fable 56 %) | Lead Fable 5.2; Planer, Testentwickler, Prüfer laut `.claude/agents/` | 0 / 3 / 0 |
| #237 | 15.11. | UX5 (Usability-Runde vom 14.11.2026), Fachlogik | 97 % (alle Modelle), Fable 60 %; Start bei rund 94 % | Lead Fable 5.2; Planer, Testentwickler, Prüfer laut `.claude/agents/` | 3 / 2 / 0 |
| #238 | 15.11. | UX7 (Usability-Runde vom 14.11.2026), Routine | 98 % (alle Modelle), Fable 63 %; Start bei 97 % | Lead Fable 5.2; Prüfer laut `.claude/agents/pruefer.md` | 2 / 1 / 0 |
| #239 | 15.11. | UX8 (Usability-Runde vom 14.11.2026), Fachlogik | siehe Statuskommentar im Issue (#230: 99 bis 100 % alle Modelle); Start bei 98 % | Lead Fable 5.2; Planer, Testentwickler, Prüfer laut `.claude/agents/` | 1 / 2 / 0 |
| #240 | 18.11. | UX6 #228, Fachlogik | 5 % (alle Modelle) | Lead, Planer, Testentwickler, Prüfer Fachlogik: Opus 5.5 (Denkstufe der Rollendateien) | 2 / 2 / 0 |
| #244 | 18.11. | RB1, Routine | 9 % (alle Modelle) | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | 4 / 0 / 0 |
| #245 | 18.11. | W0 Runde 11, Fachlogik ohne Migration | rund 5 % für das Paket, Stand rund 14 % (alle Modelle) | Lead Opus 5.5; W0-Rollen, Testentwickler, Prüfer Fachlogik laut `.claude/agents/` | 3 / 0 / 0 |
| #248 | 18.11. | K19, Routine (Dokumente) | rund 2 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | 8 / 0 / 0 |
| #252 | 19.11. | RB2, Routine (Prüftor) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #253 | 19.11. | W0 Runde 12, Fachlogik ohne Migration | rund 5 % für das Paket | Lead Opus 5.5; W0-Rollen, Testentwickler, Prüfer Fachlogik laut `.claude/agents/` | 3 / 0 / 0 |
| #255 | 21.11. | Folgeposten UC15 (#232) nach W0 Runde 12, Fachlogik ohne Migration | rund 2 % | Lead Opus 5.5; Planer, Testentwickler, Prüfer Fachlogik laut `.claude/agents/` | 3 / 0 / 0 |
| #257 | 21.11. | K20, Routine (Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | siehe Prüferkommentar |
| #259 | 21.11. | W0 Runde 13, Fachlogik ohne Migration | rund 10 % (36 % → 46 %, alle Modelle) | Lead Opus 5.5; W0-Rollen laut `.claude/agents/w0_*.md`; Testentwickler und Prüfer laut Agentendatei | 7 / 0 / 0 |
| #260 | 21.11. | Pool P-02 (#249, Entscheid 0030), Fachlogik mit additiver Migration | rund 4 % | Lead Opus 5.5; planer, testentwickler, datenbank, pruefer_fachlogik laut `.claude/agents/` | 7 / 0 / 0 |
| #262 | 21.11. | Restpunkt 2 vom 21.11.2026 (#261), Routine | rund 1 % | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 2 / 0 / 0 |
| #264 | 22.11. | K21 (#263), Routine (Dokumente) | rund 1 % | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 4 / 0 / 0 |
| #267 | 22.11. | RB3, Routine (Prüftor) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #269 | 22.11. | RR13, Routine (Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #270 | 22.11. | W0 Runde 14, Fachlogik ohne Migration | rund 7 % (65 % → 72 %, alle Modelle) | Lead Opus 5.5; W0-Rollen laut `.claude/agents/w0_*.md`; Testentwickler und Prüfer laut Agentendatei | 4 / 0 / 0 |
| #272 | 28.11. | RB4, Routine (Workflow) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #274 | 28.11. | RR13, Routine (Referenzdatei, Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #276 | 28.11. | RR13, Routine (Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | folgt |
| #281 | 28.11. | RR14 (#279), Routine (Dokumente) | Woche ab 24.11.: 4 % (alle Modelle) am 28.11., 11 Uhr, für alle Sitzungen | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 7 / 0 (1 muss: Summe der Läufe; 3 soll: Lead-Zeitraum, Umrechnungsfaktor gegen die Woche ab 24.11., Befunde je PR; 3 kann) |
| #282 | 28.11. | K22 (#280), Routine (Dokumente) | unter 1 % (Woche ab 24.11. bei 4 % alle Modelle am 28.11.) | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 5 / 0 (3 kann behoben, 1 Hinweis Verweise nach dem Ja, 1 Wahl 10.2. Tim vorgelegt) |
| #283 | 28.11. | W0-Korrekturen 28.11.2026, Fachlogik ohne Migration | rund 2 % (3 % → 5 %, alle Modelle) | Lead Opus 5.5; `w0_quellenpruefer`, Testentwickler und `pruefer_fachlogik` laut Agentendatei | 4 / 0 (alle Text, erledigt in ec1e623; Hinweis 5 ohne Korrektur) |
| #284 | 28.11. | Pool vor M2 (Entscheid A), Fachlogik ohne Migration | rund 4 % (3 % → 7 %, alle Modelle) | Lead Opus 5.5; Planer, Testentwickler, Prüfer Fachlogik laut `.claude/agents/` | 4 / 0 (Runde 1: 1 mittel, 3 niedrig, alle behoben in 2c87a1a) |
| #285 | 28.11. | Folgeposten M0 Bedingung 1, Routine (Workflow) | rund 1 % | Lead Opus 5.5; Prüfer Sicherheit laut `.claude/agents/pruefer_sicherheit.md` | 6 / 0 (Prüfer Sicherheit Runde 1: 2 mittel, 3 niedrig, 1 Hinweis behoben; Runde 2 bestanden) |
| #287 | 28.11. | W0 Schritt 5 Passungsmatrix, Routine (Dokument und Skript) | rund 3 % (A, mit drei Prüferläufen) | Lead Fable 5.2; Prüfer laut `.claude/agents/pruefer.md` | 13 / 0 (dazu 5 Hinweise übernommen) |
| #289 | 28.11. | Entscheid 0035, Routine (Dokumente) | unter 1 % | Lead Fable 5.2; Prüfer laut `.claude/agents/pruefer.md` | 3 / 0 (alle gering) |
| #291 | 28.11. | W0 Runde 15 (ausserhalb der Summen), Fachlogik ohne Migration | rund 9 % (12 % → 21 %, alle Modelle) | Lead Fable 5.2; W0-Rollen, Testentwickler und Prüfer laut `.claude/agents/` | 10 / 0 (Runde 1: 2 mittel, 8 gering); Runde 2: 3 Hinweise, 2 übernommen |
| #293 | 28.11. | W0 nach Entscheid 0036, Gesamtfreigabe (ausserhalb der Summen), Fachlogik ohne Migration | Start 21 % (Ende im Issue) | Lead Fable 5.2, ab Prüfer Runde 2 Opus 5.5; Testentwickler und Prüfer laut `.claude/agents/` | Runde 1: 3 / 0 (1 mittel, 2 gering; 4 Hinweise, H4 übernommen); Runde 2: «bestanden», 1 gering und 1 Hinweis übernommen |
| #297 | 28.11. | K23 (#296), Routine (Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 11 / 0 (Runde 1: 2 muss, 3 kann, bei Befund 2 die Begründung korrigiert, die Sache bestätigt: E35; Runde 3: 1 muss, 5 kann) |
| #298 | 28.11. | #294, Fachlogik ohne Migration (ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5; Planer, Testentwickler, Prüfer Fachlogik laut Agentendatei | Runde 1: 13 bestätigt und behoben, 1 Hinweis für Tim (tripart-6 B2), 1 durch dev-seed erledigt; Runde 2: 3 bestätigt und behoben |
| #300 | 28.11. | W0 Runde 16 (ausserhalb der Summen), Fachlogik ohne Migration | Start 2 % (Ende im Issue) | Lead Opus 5.5; W0-Rollen, Testentwickler und Prüfer laut `.claude/agents/` | Runde 1: 4 / 0 (1 mittel, 3 gering) und 2 Hinweise übernommen; Runde 2: «bestanden» |
| #301 | 28.11. | #299, Fachlogik ohne Migration (ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5 (Kurzplan selbst, A); Testentwickler und Prüfer Fachlogik laut Agentendatei | Runde 1: 6 bestätigt und behoben, 2 optionale begründet zurückgestellt; Runde 2: 3 bestätigt und behoben; Runde 3: 2 optionale übernommen |
| #303 | 28.11. | #302, Routine (Folge von #299, ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5 (Kurzplan und Tests selbst, Routine); Prüfer laut Agentendatei | 2 bestätigt und behoben (AK4-Wortlaut im Issue und Plan genauer, Nachtrag in Entscheid 0037), 0 verworfen |
| #306 | 29.11. | Folgeposten #278, Routine | 8 % | Lead Opus 5.5; Prüfer laut `.claude/agents/pruefer.md` | 0 / 0 (Urteil «bestanden») |
| #307 | 29.11. | #305, Routine (nur Dokumente, ausserhalb der Summen) | 7 % alle Modelle, 2 % Fable (29.11.) | Lead Opus 5.5; Prüfer laut Agentendatei | 3 bestätigt und behoben (Verzicht auf den 5-Tage-Nachweis genannt, Nummern in der Ergebniszeile, Kurzplan `docs/plaene/305.md`), 0 verworfen |
| #309 | 29.11. | #308, Routine (nur Dokumente, ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5; Prüfer laut Agentendatei | 5 bestätigt und behoben (Konzeptverweise, Abweichung vom Konzept benannt, Begründung Schritt 9, Kurzplan, 06_tests und pakete.md genannt), 0 verworfen |
| #311 | 29.11. | #310, Routine (Skript, ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5 (Tests selbst, Routine); Prüfer Sicherheit laut Agentendatei | Prüfer Sicherheit: Runde 1 6 bestätigt und behoben, Runde 2 «bestanden» mit 2 niedrigen Befunden und 3 Hinweisen, behoben in 00b2b1a; 0 verworfen |
| #313 | 29.11. | #312, Routine (nur Dokumente, ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5; Prüfer laut Agentendatei | 4 bestätigt und behoben (Grund der fehlenden Tütenfotos: S3-Schlüssel statt Storage-Token, Tims Handgriff, Fundstelle 11.7, Storage-Manifest), 0 verworfen |
| #315 | 29.11. | #314, Routine (nur Dokumente, ausserhalb der Summen) | nicht abgefragt | Lead Opus 5.5; Prüfer laut Agentendatei | 5 bestätigt und behoben (Runde 1: backup.md Einleitung und Ernstfall, Folgen im Ernstfall, Konzept 12.6, Kopf M0, Dashboard; Runde 2: Ernstfall über «Foto ersetzen» statt «Fotos nachtragen … |
| #318 | 29.11. | K24 (#317), Routine (Dokumente) | unter 1 % | Lead Opus 5.5; Prüfer `pruefer` laut `.claude/agents/` | 9 / 0 (Runde 1: 3 mittel, 5 gering; Runde 2: 1 gering; alle behoben) |
| #320 | 30.11. | #319 Nachtrag Endarbeiten am Gestell, Fachlogik mit Migration | 13 % | Lead Opus 5.5; Planer, Testentwickler, Datenbank, Prüfer nach `.claude/agents/` | wird nachgetragen |
| #322 | 30.11. | #321 Rückmeldung Säen, Routine | rund 15 % | Lead Opus 5.5; Prüfer nach `.claude/agents/pruefer.md` | wird nachgetragen |
| #324 | 30.11. | #323 Säen «Box zuerst», Fachlogik | rund 20 % | Lead Opus 5.5; Planer, Testentwickler, Prüfer nach `.claude/agents/` | wird nachgetragen |
| #328 | 6.12. | K25 (#325), Routine (Dokumente) | – | Lead Fable 5.2; Prüfer `pruefer` laut `.claude/agents/` | 15 / 0 |
| #329 | 6.12. | PI Pflege-Intervalle je Anlage (#326), Fachlogik | 7 % (alle Modelle), 11 % (Fable), Stand 6.12.2026 | Lead Fable 5.2; Planer, Testentwickler, Datenbank, Prüfer nach `.claude/agents/` | Runde 1: 4 bestätigt und behoben (1 mittel, 1 niedrig, 2 Hinweise), 3 Hinweise ohne Änderung; Runde 2: 4 Restpunkte (1 niedrig, 3 Hinweise) als #330 |
| #331 | 6.12. | AT Anlage Atlas (#327), Fachlogik (Vorabklärung des Planers: `aufgaben*.ts`, `rechner*.ts` und Tabelle R3.2 unverändert; Prüfer bestätigt) | 14 % (alle Modelle), 21 % (Fable), Stand 6.12.2026 | Lead Fable 5.2; Planer, Testentwickler, Datenbank, Prüfer nach `.claude/agents/` | Runde 1 Fachlogik: 3 mittel, 6 gering, 3 Hinweise; alle behoben bis auf den Hinweis zum breiten Deckel (48 dp, am Honor ansehen). Runde 2 Fachlogik: bestanden, 5 geringe Befunde, alle beho … |
| #333 | 6.12. | AA (#332), Routine | – | Lead Fable 5.2; Prüfer `pruefer` laut `.claude/agents/` | 1 / 0 |
| #338 | 6.12. | UH (#334, Usability-Test vom 6.12.2026, ausserhalb der Summen), Fachlogik | nicht gelesen | Lead Fable 5.2; `planer`, `testentwickler`, `pruefer_fachlogik` laut `.claude/agents/` | N1 bis N3 und H1, H3 bis H6 bestätigt und eingearbeitet; H2, H7 bis H9 als Hinweise im Issue; H10 erledigt (Unit-Lauf wiederholt) |
| #339 | 6.12. | ausserhalb der Summen (Usability-Test vom 6.12.2026), Routine | 23 % (alle Modelle), 35 % (Fable) | Lead: Claude Fable 5.2; Prüfer: Rolle `pruefer` nach `.claude/agents/pruefer.md` | 4 / 0 (alle gering; 1 und 3 behoben, 2 in der Freigabe unten, 4 folgt mit der nächsten Konzeptfassung) |
| #340 | 6.12. | Usability-Test 6.12.2026 (ausserhalb der Summen), Routine | 24 % (alle Modelle), 36 % (Fable) am 6.12.2026 | Lead Fable 5.2; Prüfer nach `.claude/agents/pruefer.md` | folgt im Kommentar des Prüfers |
| #341 | 6.12. | UK (#336, Usability-Test vom 6.12.2026, ausserhalb der Summen), Routine | nicht gelesen | Lead Fable 5.2 (Plan, Tests, Code); `pruefer` laut `.claude/agents/` | 2 geringe Befunde bestätigt und behoben (Gruppe bleibt mit Abweichung offen; Stationszeile im Test genau «Station 4.4: Loch 1–12»); 0 verworfen |
| #347 | 7.12. | ausserhalb der Summen (Usability visuell, Vorschlag 1 vom 6.12.2026), Routine | 33 % (alle Modelle), 53 % (Fable) | Lead: Claude Fable 5.2; Prüfer: Rolle `pruefer` nach `.claude/agents/pruefer.md` | 3 / 1 (Befund 4 ohne Änderung: kein veralteter Kommentar gefunden) |
| #349 | 7.12. | visuelle Darstellung, Vorschlag 2 (ausserhalb `pakete.md`) · Fachlogik | 36 % alle Modelle, 57 % Fable (Stand 7.12.2026, alle Sitzungen) | Lead Fable 5.2 · Planer, Testentwickler, Prüfer Fachlogik nach `.claude/agents/` (Opus 5.5 mittel) | 4 gering bestätigt und behoben (4b1b787) / 0 |
| #350 | 7.12. | Usability visuell, Vorschlag 5 (#346) · Routine | 37 % (alle Modelle), 60 % (Fable) am 7.12.2026 | Lead: Fable 5.2; Prüfer: nach `.claude/agents/pruefer.md` | folgt im Kommentar des Prüfers |
| #351 | 7.12. | VK (#344, Vorschlag 3 aus dem Mockup vom 6.12.2026, ausserhalb der Summen), Fachlogik | nicht gelesen | Lead Fable 5.2 (Code); `planer`, `testentwickler`, `pruefer_fachlogik` laut `.claude/agents/` | 5 geringe Befunde und Hinweise bestätigt, ohne Codeänderung im Plan-Code-Abgleich nachgetragen; 0 verworfen |
| #352 | 7.12. | visuelle Darstellung, Vorschlag 4 (ausserhalb `pakete.md`) · Routine | 42 % alle Modelle, 68 % Fable (Stand 7.12.2026, alle Sitzungen) | Lead (Plan, Tests, Code) Fable 5.2 · Prüfer nach `.claude/agents/pruefer.md` | 6 bestätigt und behoben (2 mittel, 4 gering; Commits 5713ae8, 9. Commit «Untergrenzen zurücksetzen») / 0 |
| #354 | 7.12. | ausserhalb der Summen (Vorschlag vom 7.12.2026), Routine | nicht erhoben | Lead: Fable 5.2 (gegen Ende Opus 5.5 als Ausweichmodell); Prüfer: Opus 5.5, Denkstufe mittel (`.claude/agents/pruefer.md`) | 5 / 0 |
| #358 | 7.12. | #355 (Folgepaket aus #345, ausserhalb `pakete.md`), Routine | nicht gemessen | Lead Fable 5.2; Prüfer nach `.claude/agents/pruefer.md` | Runde 1: 4 bestätigt, 0 verworfen; Runde 2 «bestanden», 1 geringer Befund behoben (f674970); Nachtrag Fristbalken: 3 bestätigt und behoben (4eeb53e) |
| #359 | 7.12. | Restpunkte R1, R2, R4 aus #326 (#330), Routine | 49 % (alle Modelle), 82 % (Fable), Stand 7.12.2026 | Lead Fable 5.2; Prüfer nach `.claude/agents/pruefer.md` | 4 bestätigt (alle gering), 0 verworfen; 3 behoben, Rest im Kommentar |
