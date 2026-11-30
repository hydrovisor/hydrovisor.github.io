-- Würfelraster der Anzuchtboxen und Würfelplatz der Pflanzung (Issue #319, Plan 319, Entscheid 0041).
-- Additiv nach Entscheid 0024: drei neue Spalten, nullable; anzuchtort.reihen und anzuchtort.plaetze_je_reihe mit
-- Vorgabe 5, damit bestehende Zeilen (alle Platzzahl 25, Plan 319 A2) ohne update und ohne Umschreiben der Tabelle
-- 5 × 5 lesen und ältere App-Stände, Fixtures und pgTAP-Tests ohne Raster weiter 5 × 5 schreiben. Der Check
-- «Reihen × Plätze je Reihe = Platzzahl» ist null-tolerant und wird validiert angelegt (ohne not valid, Plan 319 A2);
-- eine Zeile mit anderer Platzzahl als 25 liesse die Migration scheitern, statt still falsche Raster zu speichern.
-- pflanzung.wuerfel_nr ohne Vorgabe: Startplatz beim Säen, kein Zustand (8.1 Regel 2, Plan 319 A11); kein Schutz
-- gegen doppelte Würfel in der Datenbank, die Domäne prüft (Plan 319 A10).
-- Rechte und RLS unverändert: Tabellenrechte gelten je Tabelle (20261104170000_tabellenrechte.sql, Entscheid 0032
-- ohne Spaltenrechte), die Policies über ist_tim() decken neue Spalten ab; Sichten bleiben unverändert.
-- Rückweg (nicht additiv, nur durch Tim): alter table public.anzuchtort drop constraint anzuchtort_raster_platzzahl,
-- drop column reihen, drop column plaetze_je_reihe; alter table public.pflanzung drop column wuerfel_nr; Kommentar
-- der Tabelle anzuchtort aus 20261103140000_datenmodell.sql erneut setzen. Ohne Rückbau ignoriert eine ältere App
-- die Spalten.

alter table public.anzuchtort
  add column reihen smallint default 5 check (reihen between 1 and 20),
  add column plaetze_je_reihe smallint default 5 check (plaetze_je_reihe between 1 and 20);

alter table public.anzuchtort
  add constraint anzuchtort_raster_platzzahl
  check (reihen is null or plaetze_je_reihe is null or reihen * plaetze_je_reihe = platzzahl);

alter table public.pflanzung
  add column wuerfel_nr smallint check (wuerfel_nr between 1 and 100);

comment on table public.anzuchtort is
  'Anzuchtboxen A1 bis A4 (5.8): A1, A2 Lichtkeimer; A3, A4 Dunkelkeimer; Raster Reihen × Plätze je Reihe, Vorgabe 5 × 5 = 25 Würfel, platzzahl = reihen × plaetze_je_reihe (Entscheid 0041); ohne Lösung.';
comment on column public.anzuchtort.reihen is
  'Reihen des Würfelrasters, von links nach rechts gezählt (je Reihe ein Kärtchen), 1 bis 20, Vorgabe 5 (Entscheid 0041). Leer: Rückfall der Domäne, Platzzahl 25 → 5 × 5, sonst 1 Reihe (Plan 319 A3).';
comment on column public.anzuchtort.plaetze_je_reihe is
  'Plätze je Reihe des Würfelrasters, von vorne nach hinten gezählt, 1 bis 20, Vorgabe 5 (Entscheid 0041). Würfelplatz «Reihe.Platz», 1.1 vorne links.';
comment on column public.pflanzung.wuerfel_nr is
  'Würfelplatz beim Säen in eine Anzuchtbox (R6.4, Entscheid 0041): Nummer 1 bis 100, Reihe = (nr − 1) div plaetze_je_reihe + 1, Platz = (nr − 1) mod plaetze_je_reihe + 1, Anzeige «Reihe.Platz». Startplatz, kein Zustand (8.1 Regel 2). Leer bei Direktsaat, voller Box und Altbestand. Kein Schutz gegen doppelte Würfel in der Datenbank (Plan 319 A10).';
