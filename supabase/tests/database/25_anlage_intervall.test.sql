-- 25_anlage_intervall.test.sql · Tabelle anlage_intervall: Standard der Pflege-Intervalle je Anlage und Betriebsart
-- (Issue #326, Plan 326 Abschnitte «Migration» und Testliste SQL; PI-AK4; Konzept 5.3 E45, 8.2, Entscheid 0043, R5.2;
-- Migration 20261207120000_anlage_intervall.sql). Muster 22_eigene_aufgabe.test.sql (ausfuehren_als, zaehle_als,
-- ausfuehren_dann). Konten nur synthetisch (UUID ohne E-Mail-Adresse): Tim …000a mit Eintrag in zugang, fremdes Konto
-- …000b ohne. Anlagen QQT (test) und QQE (echt) mit eigenen IDs f3260000-…. Alles in einer Transaktion mit rollback.
-- Die Datenbank läuft in UTC.
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';

-- ---------------------------------------------------------------------
-- Hilfsfunktionen (nur in dieser Sitzung, wie 22_eigene_aufgabe.test.sql)
-- ---------------------------------------------------------------------

create function pg_temp.als(rolle text, sub uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', sub, 'role', rolle)::text, true);
  execute format('set local role %I', rolle);
end $$;

-- Anweisung als Rolle ausführen; Ergebnis «ok <Zeilen>» oder der SQLSTATE des Fehlers
create function pg_temp.ausfuehren_als(rolle text, sub uuid, anweisung text) returns text language plpgsql as $$
declare
  ergebnis text;
  n bigint;
begin
  perform pg_temp.als(rolle, sub);
  begin
    execute anweisung;
    get diagnostics n = row_count;
    ergebnis := 'ok ' || n;
  exception when others then
    ergebnis := sqlstate;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return ergebnis;
end $$;

-- Abfrage (ein Wert) als Rolle; Fehler ergeben «Fehler <SQLSTATE>»
create function pg_temp.zaehle_als(rolle text, sub uuid, abfrage text) returns text language plpgsql as $$
declare
  ergebnis text;
begin
  perform pg_temp.als(rolle, sub);
  begin
    execute abfrage into ergebnis;
  exception when others then
    ergebnis := 'Fehler ' || sqlstate;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return ergebnis;
end $$;

-- Anweisung als Rolle, danach Abfrage als postgres (feste Reihenfolge)
create function pg_temp.ausfuehren_dann(rolle text, sub uuid, anweisung text, abfrage text) returns text language plpgsql as $$
declare
  ergebnis text;
  danach text;
begin
  ergebnis := pg_temp.ausfuehren_als(rolle, sub, anweisung);
  execute abfrage into danach;
  return ergebnis || ', ' || coalesce(danach, '(leer)');
end $$;

-- Kern eines Policy-Ausdrucks wie 00_zugriff.test.sql: «( SELECT ist_tim() AS ist_tim)» ergibt «ist_tim»
create function pg_temp.kern(ausdruck text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(replace(replace(ausdruck, 'public.', ''), ' ', ''), '[()]', '', 'g'),
                        '^SELECT|ASist_tim$', '', 'g')
$$;

-- Einfügen einer Zeile anlage_intervall als Text (id = client_id; Werte null bleiben NULL)
create function pg_temp.einfuegen(id text, anlage_id text, betriebsart text,
                                  messen int, nachfuellen int, wechseln int) returns text
language sql immutable as $$
  select format('insert into public.anlage_intervall (id, client_id, anlage_id, betriebsart, intervall_messen_d, '
                'intervall_nachfuellen_d, intervall_wechseln_d, app_version) values (%L, %L, %L, %L, %L, %L, %L, %L)',
                id, id, anlage_id, betriebsart, messen, nachfuellen, wechseln, 'pgtap')
$$;

select plan(38);

-- ---------------------------------------------------------------------
-- Fixture als postgres
-- ---------------------------------------------------------------------

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'), ('00000000-0000-4000-8000-00000000000b')
  on conflict (id) do nothing;
insert into public.zugang (user_id, app_version) values ('00000000-0000-4000-8000-00000000000a', 'pgtap')
  on conflict (user_id) do nothing;
insert into public.anlage (id, name, kuerzel, datenart, app_version) values
  ('f3260000-0000-4000-8000-000000000001', 'Testanlage', 'QQT', 'test', 'pgtap'),
  ('f3260000-0000-4000-8000-000000000002', 'Echtes Testregal', 'QQE', 'echt', 'pgtap');

-- ---------------------------------------------------------------------
-- PI-AK4 Tabelle, Spalten, Teilindex, RLS
-- ---------------------------------------------------------------------

select has_table('public', 'anlage_intervall', 'PI-AK4 Tabelle anlage_intervall besteht');
select col_not_null('public', 'anlage_intervall', 'client_id', 'PI-AK4 client_id not null');
select col_not_null('public', 'anlage_intervall', 'anlage_id', 'PI-AK4 anlage_id not null');
select col_not_null('public', 'anlage_intervall', 'betriebsart', 'PI-AK4 betriebsart not null');
select col_not_null('public', 'anlage_intervall', 'intervall_messen_d', 'PI-AK4 intervall_messen_d not null');

select ok(exists (select 1 from pg_indexes
                   where schemaname = 'public' and tablename = 'anlage_intervall'
                     and indexname = 'anlage_intervall_aktiv'
                     and indexdef ~ 'UNIQUE' and indexdef ~ '\(anlage_id, betriebsart\)'
                     and indexdef ~ 'WHERE \(storniert_am IS NULL\)'),
          'PI-AK4 Teilindex anlage_intervall_aktiv: höchstens eine aktive Zeile je Anlage und Betriebsart');

select ok((select relrowsecurity from pg_class where oid = 'public.anlage_intervall'::regclass),
          'PI-AK4 RLS nur über ist_tim(): RLS ist auf anlage_intervall aktiv');

select is((select coalesce(string_agg(policyname || ' ' || cmd, ', ' order by policyname), '')
             from pg_policies
            where schemaname = 'public' and tablename = 'anlage_intervall' and policyname <> 'backup_lesen'),
          'tim_aendern UPDATE, tim_einfuegen INSERT, tim_lesen SELECT',
          'PI-AK4 RLS nur über ist_tim(): Policies genau tim_lesen, tim_einfuegen, tim_aendern, keine für delete');

select is((select count(*)::int from pg_policies
            where schemaname = 'public' and tablename = 'anlage_intervall' and policyname <> 'backup_lesen'
              and not (roles = '{authenticated}'::name[]
                       and (qual is null or pg_temp.kern(qual) = 'ist_tim')
                       and (with_check is null or pg_temp.kern(with_check) = 'ist_tim'))),
          0, 'PI-AK4 RLS nur über ist_tim(): jede Policy für authenticated mit Ausdruck ist_tim');

-- ---------------------------------------------------------------------
-- PI-AK4 zweite aktive Zeile je Anlage und Betriebsart abgelehnt, nach Storno erlaubt
-- ---------------------------------------------------------------------

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000a1', 'f3260000-0000-4000-8000-000000000001', 'dwc', 2, 2, 14)),
          'ok 1', 'PI-AK4 zweite aktive Zeile abgelehnt: Tim legt den Standard DWC an');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000a2', 'f3260000-0000-4000-8000-000000000001', 'dwc', 4, 4, 25)),
          '23505', 'PI-AK4 zweite aktive Zeile je Anlage und Betriebsart abgelehnt (23505)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000a3', 'f3260000-0000-4000-8000-000000000001',
                              'konstantpegel', 2, 2, 14)),
          'ok 1', 'PI-AK4 zweite aktive Zeile abgelehnt, andere Betriebsart derselben Anlage erlaubt');

select is(pg_temp.ausfuehren_dann('authenticated', '00000000-0000-4000-8000-00000000000a',
            $q$update public.anlage_intervall set storniert_am = now()
                where client_id = 'f3260000-0000-4000-8000-0000000000a1' and storniert_am is null$q$,
            $q$select (storniert_am is not null)::text from public.anlage_intervall
                where id = 'f3260000-0000-4000-8000-0000000000a1'$q$),
          'ok 1, true', 'PI-AK4 nach Storno erlaubt: Tim storniert die Zeile über update storniert_am');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000a4', 'f3260000-0000-4000-8000-000000000001', 'dwc', 4, 4, 25)),
          'ok 1', 'PI-AK4 zweite aktive Zeile nach Storno der ersten erlaubt');

-- ---------------------------------------------------------------------
-- PI-AK4 Werte 0 und 61 abgelehnt, 1 und 60 erlaubt; DWC ohne Wechselintervall abgelehnt
-- ---------------------------------------------------------------------

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b1', 'f3260000-0000-4000-8000-000000000002', 'dwc', 0, 2, 14)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Messen 0 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b2', 'f3260000-0000-4000-8000-000000000002', 'dwc', 61, 2, 14)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Messen 61 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b3', 'f3260000-0000-4000-8000-000000000002', 'dwc', 2, 0, 14)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Nachfüllen 0 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b4', 'f3260000-0000-4000-8000-000000000002', 'dwc', 2, 61, 14)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Nachfüllen 61 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b5', 'f3260000-0000-4000-8000-000000000002', 'dwc', 2, 2, 0)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Wechseln 0 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b6', 'f3260000-0000-4000-8000-000000000002', 'dwc', 2, 2, 61)),
          '23514', 'PI-AK4 Werte 0 und 61 abgelehnt: Wechseln 61 (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b7', 'f3260000-0000-4000-8000-000000000002', 'dwc', 2, 2, null)),
          '23514', 'PI-AK4 DWC ohne Wechselintervall abgelehnt (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000b8', 'f3260000-0000-4000-8000-000000000002',
                              'konstantpegel', 2, 2, null)),
          '23514', 'PI-AK4 DWC ohne Wechselintervall abgelehnt: auch Konstantpegel ohne Wechsel (23514)');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000c1', 'f3260000-0000-4000-8000-000000000002', 'dwc', 1, 60, 60)),
          'ok 1', 'PI-AK4 Werte 1 und 60 erlaubt: DWC 1 / 60 / 60');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000c2', 'f3260000-0000-4000-8000-000000000002',
                              'konstantpegel', 60, 1, 1)),
          'ok 1', 'PI-AK4 Werte 1 und 60 erlaubt: Konstantpegel 60 / 1 / 1');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000c3', 'f3260000-0000-4000-8000-000000000002',
                              'kratky', 7, null, null)),
          'ok 1', 'PI-AK4 Kratky ohne Nachfüllen und Wechsel erlaubt');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000c4', 'f3260000-0000-4000-8000-000000000002',
                              'kratky_belueftet', 7, null, null)),
          'ok 1', 'PI-AK4 Kratky belüftet ohne Nachfüllen und Wechsel erlaubt');

-- ---------------------------------------------------------------------
-- PI-AK4 RLS nur über ist_tim(): fremdes Konto liest 0 Zeilen und schreibt nicht; anon nichts; kein Löschen
-- ---------------------------------------------------------------------

select is(pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            $q$select count(*)::text from public.anlage_intervall
                where anlage_id in ('f3260000-0000-4000-8000-000000000001', 'f3260000-0000-4000-8000-000000000002')$q$),
          '7', 'PI-AK4 RLS nur über ist_tim(): Tim liest seine 7 Zeilen (eine storniert)');

select is(pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000b',
            'select count(*)::text from public.anlage_intervall'),
          '0', 'PI-AK4 RLS nur über ist_tim(): fremdes Konto liest 0 Zeilen');

select is(pg_temp.ausfuehren_als('authenticated', '00000000-0000-4000-8000-00000000000b',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000d1', 'f3260000-0000-4000-8000-000000000001',
                              'kratky', 7, null, null)),
          '42501', 'PI-AK4 RLS nur über ist_tim(): fremdes Konto schreibt nicht (42501)');

select is(pg_temp.ausfuehren_dann('authenticated', '00000000-0000-4000-8000-00000000000b',
            $q$update public.anlage_intervall set storniert_am = now()
                where client_id = 'f3260000-0000-4000-8000-0000000000a4'$q$,
            $q$select (storniert_am is null)::text from public.anlage_intervall
                where id = 'f3260000-0000-4000-8000-0000000000a4'$q$),
          'ok 0, true', 'PI-AK4 RLS nur über ist_tim(): fremdes Konto storniert nicht (0 Zeilen, Zeile bleibt aktiv)');

select ok(pg_temp.zaehle_als('anon', null, 'select count(*)::text from public.anlage_intervall')
            in ('0', 'Fehler 42501'),
          'PI-AK4 RLS nur über ist_tim(): anon sieht keine Zeile (0 Zeilen oder 42501)');

select is(pg_temp.ausfuehren_dann('authenticated', '00000000-0000-4000-8000-00000000000a',
            $q$delete from public.anlage_intervall where anlage_id = 'f3260000-0000-4000-8000-000000000001'$q$,
            $q$select count(*)::text from public.anlage_intervall where anlage_id = 'f3260000-0000-4000-8000-000000000001'$q$),
          'ok 0, 3', 'PI-AK4 RLS nur über ist_tim(): Löschen durch authenticated ohne Wirkung (8.1 Regel 3)');

-- TO2: zweiter Upsert mit derselben client_id ergibt keine zweite Zeile
select is(pg_temp.ausfuehren_dann('authenticated', '00000000-0000-4000-8000-00000000000a',
            pg_temp.einfuegen('f3260000-0000-4000-8000-0000000000a4', 'f3260000-0000-4000-8000-000000000001', 'dwc', 4, 4, 25)
              || ' on conflict (client_id) do nothing',
            $q$select count(*)::text from public.anlage_intervall where client_id = 'f3260000-0000-4000-8000-0000000000a4'$q$),
          'ok 0, 1', 'PI-AK4 TO2 zweiter Upsert mit derselben client_id ergibt keine zweite Zeile');

-- Spalten ohne datenart, gilt_ab und storno_grund (Plan 326 A12)
select hasnt_column('public', 'anlage_intervall', 'datenart', 'PI-AK4 keine Spalte datenart (gehört zur Anlage)');
select hasnt_column('public', 'anlage_intervall', 'gilt_ab', 'PI-AK4 keine Spalte gilt_ab (gültig ab erfasst_am)');

-- ---------------------------------------------------------------------
-- PI-AK4 datenart_loeschen('test') entfernt die Zeilen mit der Anlage
-- ---------------------------------------------------------------------

set local role service_role;
select lives_ok($$select public.datenart_loeschen('test')$$,
                'PI-AK4 datenart_loeschen(test) läuft mit Zeilen anlage_intervall durch');
reset role;

select is((select count(*)::text from public.anlage_intervall
            where anlage_id = 'f3260000-0000-4000-8000-000000000001'),
          '0', 'PI-AK4 datenart_loeschen(test) entfernt die Zeilen mit der Anlage');

select is((select count(*)::text from public.anlage_intervall
            where anlage_id = 'f3260000-0000-4000-8000-000000000002'),
          '4', 'PI-AK4 datenart_loeschen(test) lässt die Zeilen der echten Anlage stehen');

select * from finish();
rollback;
