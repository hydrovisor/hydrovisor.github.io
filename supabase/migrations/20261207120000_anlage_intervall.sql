-- 20261207120000_anlage_intervall.sql · Standard der Pflege-Intervalle je Anlage und Betriebsart (Issue #326,
-- Plan 326 Abschnitt «Migration», A12; Konzept v1.15 5.3 E45, 8.2, 8.1 Regeln 2 und 3; Entscheid 0043; R5.2, R5.2a;
-- Entwurf docs/spec/02_datenmodell.sql «create table public.anlage_intervall»; Muster 20261113130000_vorrat_ereignis.sql,
-- Rechte wie 20261104170000_tabellenrechte.sql, 20261104171000_service_ohne_delete.sql,
-- 20261104230000_anon_ohne_tabellenrechte.sql und 20261104150000_backup_rollen.sql).
--
-- Additiv: eine neue Tabelle mit Teilindex, RLS-Policies und Rechten; keine bestehende Tabelle, Sicht oder Funktion
-- ändert sich, keine Daten.
--   anlage_intervall  Erfassungstabelle (Einstellung): je Anlage und Betriebsart höchstens eine aktive Zeile mit den
--                     Intervallen Messen, Nachfüllen und Wechseln. Vorbelegung neuer Gefässe und Quelle für «Auf
--                     bestehende Gefässe anwenden»; massgebend für die Aufgaben bleibt gefaess.intervall_*_d. Ohne
--                     aktive Zeile gelten die Startwerte (src/domain/anlage/intervalle.ts).
-- Keine Spalte datenart (gehört zur Anlage), kein gilt_ab (gültig ab erfasst_am), kein storno_grund (wie gefaess),
-- Plan 326 A12. datenart_loeschen() bleibt unverändert: delete from public.anlage entfernt die Zeilen über
-- on delete cascade.
--
-- Rechte (A): Die Default-Privileges der Rolle postgres in public ergeben schon den Sollstand (authenticated genau
-- SELECT, INSERT, UPDATE, DELETE; service_role genau SELECT, INSERT, UPDATE; anon nichts; backup_leser SELECT; kein
-- TRUNCATE). Abschnitt 3 setzt denselben Stand für diese Tabelle trotzdem ausdrücklich, damit er nicht davon abhängt,
-- unter welcher Rolle der Runner die Migration ausführt (Lehre aus #65: lokal und gehostet wichen ab).
--
-- Wiederholbar: Policies mit drop policy if exists, Grants und Revokes sind wiederholbar; create table und create index
-- laufen nur einmal (Migrationsliste).
-- Rückweg (Folgemigration, nur Tim, nicht additiv): drop table public.anlage_intervall; ohne Rückbau ignoriert ein
-- älterer Client die Tabelle, und die Gefässe tragen ihre Intervalle selbst.

-- ---------------------------------------------------------------------
-- 1. Tabelle (Spalten und Checks wie der Entwurf; Wechselpflicht wörtlich wie public.gefaess)
-- ---------------------------------------------------------------------
create table public.anlage_intervall (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,
  anlage_id uuid not null references public.anlage (id) on delete cascade,
  betriebsart public.betriebsart not null,
  intervall_messen_d smallint not null check (intervall_messen_d between 1 and 60),
  intervall_nachfuellen_d smallint check (intervall_nachfuellen_d between 1 and 60),
  intervall_wechseln_d smallint check (intervall_wechseln_d between 1 and 60),
  erfasst_am timestamptz not null default now(),
  app_version text not null,
  storniert_am timestamptz,
  constraint anlage_intervall_wechsel_pflicht
    check (betriebsart in ('kratky', 'kratky_belueftet') or intervall_wechseln_d is not null)
);
comment on table public.anlage_intervall is
  'Standard der Pflege-Intervalle je Anlage und Betriebsart (Konzept v1.15 E45, Entscheid 0043, R5.2a, #326): '
  'Vorbelegung neuer Gefässe und Quelle für «Auf bestehende Gefässe anwenden». Massgebend für die Aufgaben bleibt '
  'gefaess.intervall_*_d. Ohne aktive Zeile gelten die Startwerte (2 / 2 / 14, Kratky 7). Korrektur = Storno plus '
  'neue Zeile (8.1 Regel 2); die Zeilen verschwinden mit der Anlage (on delete cascade).';
comment on column public.anlage_intervall.anlage_id is
  'Anlage, für die der Standard gilt; on delete cascade, damit datenart_loeschen() die Zeilen mit der Anlage entfernt.';
comment on column public.anlage_intervall.betriebsart is
  'Betriebsart, für die der Standard gilt; je Anlage und Betriebsart höchstens eine aktive Zeile (anlage_intervall_aktiv).';
comment on column public.anlage_intervall.intervall_messen_d is
  'Standard für gefaess.intervall_messen_d in Tagen (1 bis 60, R5.2).';
comment on column public.anlage_intervall.intervall_nachfuellen_d is
  'Standard für gefaess.intervall_nachfuellen_d in Tagen (1 bis 60, R5.2); leer bei Kratky.';
comment on column public.anlage_intervall.intervall_wechseln_d is
  'Standard für gefaess.intervall_wechseln_d in Tagen (1 bis 60, R5.2); Pflicht ausser bei Kratky und Kratky belüftet '
  '(anlage_intervall_wechsel_pflicht wie gefaess).';
comment on column public.anlage_intervall.erfasst_am is
  'Zeitpunkt der Einstellung; die Auswertung nennt damit das Datum einer Änderung im Fenster (Konzept 8.6).';
comment on column public.anlage_intervall.storniert_am is
  'Storno (8.1 Regel 2); stornierte Zeilen gelten nicht. Eine Änderung storniert die aktive Zeile und legt eine neue an.';

-- Höchstens eine aktive Zeile je Anlage und Betriebsart (Plan 326 Abschnitt «Migration»)
create unique index anlage_intervall_aktiv on public.anlage_intervall (anlage_id, betriebsart)
  where storniert_am is null;

-- ---------------------------------------------------------------------
-- 2. Zeilensicherheit wie die Schleife in 20261103140000_datenmodell.sql Abschnitt 8 (Erfassungstabelle:
--    lesen, einfügen, ändern; keine Delete-Policy, 8.1 Regel 3)
-- ---------------------------------------------------------------------
alter table public.anlage_intervall enable row level security;

drop policy if exists tim_lesen on public.anlage_intervall;
create policy tim_lesen on public.anlage_intervall for select to authenticated
  using ((select public.ist_tim()));

drop policy if exists tim_einfuegen on public.anlage_intervall;
create policy tim_einfuegen on public.anlage_intervall for insert to authenticated
  with check ((select public.ist_tim()));

-- update: Storno (storniert_am) und erneutes Senden derselben client_id (Upsert aus der Warteschlange)
drop policy if exists tim_aendern on public.anlage_intervall;
create policy tim_aendern on public.anlage_intervall for update to authenticated
  using ((select public.ist_tim()))
  with check ((select public.ist_tim()));

-- ---------------------------------------------------------------------
-- 3. Tabellenrechte ausdrücklich (A, siehe Kopf): gleicher Stand wie die übrigen Tabellen in public
-- ---------------------------------------------------------------------
revoke all on table public.anlage_intervall from anon, authenticated, service_role;
grant select, insert, update, delete on table public.anlage_intervall to authenticated;
grant select, insert, update on table public.anlage_intervall to service_role;
grant select on table public.anlage_intervall to backup_leser;

-- ---------------------------------------------------------------------
-- 4. Rückfall E7 wie 20261104150000_backup_rollen.sql Abschnitt 4: ohne BYPASSRLS eine Policy backup_lesen
--    (nur select, nur backup_leser); mit BYPASSRLS keine
-- ---------------------------------------------------------------------
do $$
declare
  mit_bypass boolean := (select rolbypassrls from pg_roles where rolname = 'backup_leser');
begin
  drop policy if exists backup_lesen on public.anlage_intervall;
  if not mit_bypass then
    create policy backup_lesen on public.anlage_intervall for select to backup_leser using (true);
  end if;
end $$;
