-- 20261231200000_wuerfel_verschieben.sql · Ereignistyp wuerfel_verschieben (Issue #389, Plan 389 «Migration»;
-- R6.3, R6.4, R8.3; Entscheid 0058 Punkt 7). Additiv (Plan 389 A2, Entscheid 0024): ein neuer Enum-Wert und der
-- nachgeführte Tabellenkommentar von ereignis; keine Spalte, kein Check, keine Sicht.
--
-- Der Würfel einer Pflanzung in der Anzuchtbox ist kein Ort im Sinn der Ortsereignisse (verschieben, umsetzen, tausch):
-- v_pflanzung_zustand kennt den neuen Typ nicht, die Pflanzung bleibt in der Box. pflanzung.wuerfel_nr bleibt der
-- Startplatz; der aktuelle Würfel ist nach_wuerfel_nr des jüngsten nicht stornierten wuerfel_verschieben derselben Box.
--
-- Wiederholbar (add value if not exists, comment on ersetzt). Der neue Wert wird in dieser Datei nicht verwendet: Ein
-- Enum-Wert darf erst nach dem Commit der Transaktion verwendet werden, in der er entsteht, und der Supabase-Runner
-- fasst jede Datei in eine Transaktion (wie 20261108120000_ansatz_schritt_abbruch.sql).
--
-- Rückweg: Den Enum-Wert entfernt PostgreSQL nur mit einem Neuaufbau des Typs (nicht additiv, Tims Handgriff); er
-- bleibt ungenutzt stehen, falsche Ereignisse werden storniert. Den Kommentar setzt man mit dem Text aus
-- 20261129120000_ereignis_kommentar.sql zurück. Der Kommentar unten ist jener Text wörtlich, ergänzt um wuerfel_verschieben.

alter type public.ereignis_typ add value if not exists 'wuerfel_verschieben';

comment on table public.ereignis is
  'Genau ein Typ je Handlung (8.1 Regel 2). (A4) daten je Typ: aussaat {saatdatum} (Korrektur des Saatdatums); keimung {samen_gesaet, samen_gekeimt, keimtemp_eingehalten, vorherige_pruefung_am}; phase_antwort {phase, antwort: ja|noch_nicht|problem, erwartet_am, nachgefuehrt, ausloesende_pflanzung_id}; verschieben, umsetzen {von_platz_id, von_loch_nr, nach_platz_id, nach_loch_nr}; tausch dasselbe plus vorgang_id, je Topf ein Ereignis (A9); phase_antwort nur am Satz (Check) und gilt für alle Pflanzungen des Satzes; eine Ausnahme in der gebündelten Karte ist eine eigene Antwort für diesen Satz, bei Fruchtgemüse mit ausloesende_pflanzung_id (R1.5); umsetzdatum_geaendert {von, nach, grund: morgen|in_station_lassen|ziel_spaeter|saeen} (saeen: Plan 278 A2) an der Pflanzung oder am Satz (dann für alle Pflanzungen des Satzes); neu_beschriften {von_kennung, nach_kennung}; ernte {art: teil|ab} (ab schliesst die Pflanzung mit Grund geerntet ab); kultur_entscheid {entscheid: beenden|verlaengern, tage} (am Satz); schossen_handlung {handlung: auskneifen|ernten_beenden|bluete_nutzen} (Plan 38 A7); abschluss {grund: geerntet|ausfall|keimt_nicht|ueberzaehlig, text}; wiederherstellen {ereignis_id}; kurzpruefung {punkt: pumpe|luftzone|loesung_topfboden|wurzeln|licht|luefter|wuerfel_feucht, ok, ausnahmen}; gefaesspruefung {schritt: 1..4, ok, volumen_gezaehlt_l}; ruhe {gesetzt}; gefaess_erfasst {} beim Speichern im Assistenten «Gefäss erfassen» (R9.3); sonde_gereinigt {datenart}; als_unsicher_markiert {seit_kalibrierung_id, datenart} (Datenart der gewählten Anlage, Check); stromausfall {beginn, ende}; aufgabe_erledigt {aufgabe_schluessel}; messung_umgehaengt {messung_id, nach_platz_id}; sollwert_geaendert {profilwert_zeile_id}; beobachtung {kategorie: tipburn|mehltau|schossen|wurzeln|sonstiges, text ≤ 200}; leitkultur_gewaehlt {art_id}; wuerfel_verschieben {box_platz_id, von_wuerfel_nr, nach_wuerfel_nr} (alle Pflicht) an der Pflanzung; aktueller Würfel in der Anzuchtbox, kein Ort, pflanzung.wuerfel_nr bleibt der Startplatz (R6.3, R8.3; Plan 389).';
