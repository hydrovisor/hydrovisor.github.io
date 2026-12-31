-- 28_ohne_kalibrierung.test.sql · Kalibrierung führt das Messgerät, nicht die App (Issue #376, Entscheid 0053,
-- Konzept v1.18 E53; OK-AK7, OK-AK8; Migration 20261231120000_ohne_kalibrierung.sql).
-- Muster 25_anlage_intervall.test.sql (zaehle_als) und 26_atlas.test.sql (isoliert: Fixture, Abfrage, zurückrollen).
-- Konten nur synthetisch (UUID ohne E-Mail-Adresse): Tim …000a mit Eintrag in zugang, fremdes Konto …000b ohne.
-- Eigene Anlage R (echt, Hauptanlage) mit IDs f3760000-…; Fenster testbetrieb 7.1. bis 1.4.2027.
-- Alles in einer Transaktion mit rollback. Keine Personendaten. Die Datenbank läuft in UTC; alle Zeitpunkte stehen
-- ausdrücklich in Europe/Zurich.
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(19);

-- ---------------------------------------------------------------------
-- Hilfsfunktionen
-- ---------------------------------------------------------------------

create function pg_temp.als(rolle text, sub uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', sub, 'role', rolle)::text, true);
  execute format('set local role %I', rolle);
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

-- Fixture ausführen, Abfrage lesen, alles zurückrollen (wie 26_atlas.test.sql)
create function pg_temp.isoliert(fixture text, abfrage text) returns text language plpgsql as $$
declare
  ergebnis text;
begin
  begin
    execute fixture;
    execute abfrage into ergebnis;
    ergebnis := coalesce(ergebnis, '(leer)');
    raise exception using errcode = 'HV001', message = 'Fixture zurückrollen';
  exception
    when sqlstate 'HV001' then
      return ergebnis;
    when others then
      return 'Fehler ' || sqlstate || ': ' || sqlerrm;
  end;
end $$;

-- Messung am Platz R-2.1 mit dem angegebenen Messgerät
create function pg_temp.messung(id uuid, geraet uuid, gilt timestamptz) returns void language sql as $$
  insert into public.messung (id, client_id, platz_id, messgeraet_id, messart, ec, bewertung_ph, schnappschuss,
                              gilt_ab, app_version)
  values (id, gen_random_uuid(), 'f3760000-0000-4000-8000-000000000311', geraet, 'aufgabe', 1.2, 'gruen',
          '{"betriebsart":"dwc"}', gilt, 'pgtap')
$$;

-- «unsicher» einer Messung als Text; ohne Zeile «keine Zeile»
create function pg_temp.unsicher(messung uuid) returns text language sql as $$
  select coalesce((select unsicher::text from public.v_messung_unsicher where messung_id = messung), 'keine Zeile')
$$;

-- Termintreue als Text «tag faellig erledigt, …»
create function pg_temp.termintreue() returns text language sql as $$
  select string_agg(tag || ' ' || faellig || ' ' || erledigt_bis_folgetag, ', ' order by tag) from public.v_termintreue
$$;

-- ---------------------------------------------------------------------
-- Fixture als postgres
-- ---------------------------------------------------------------------

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'), ('00000000-0000-4000-8000-00000000000b')
  on conflict (id) do nothing;
insert into public.zugang (user_id, app_version) values ('00000000-0000-4000-8000-00000000000a', 'pgtap')
  on conflict (user_id) do nothing;
insert into public.auswertung_fenster (name, von, bis, app_version)
  values ('testbetrieb', '2027-01-07 00:00 Europe/Zurich', '2027-04-01 00:00 Europe/Zurich', 'pgtap')
  on conflict (name) do nothing;
insert into public.anlage (id, name, kuerzel, datenart, app_version)
  values ('f3760000-0000-4000-8000-000000000301', 'Testregal', 'R', 'echt', 'pgtap');
insert into public.platz (id, anlage_id, kennung, rolle, app_version)
  values ('f3760000-0000-4000-8000-000000000311', 'f3760000-0000-4000-8000-000000000301', '2.1', 'gefaess', 'pgtap');
-- …201 nie kalibriert, …202 Kalibrierung 1.1., …203 Kalibrierung 1.1. und Sonde gereinigt 5.1.,
-- …204 Kalibrierung 1.1. und «als unsicher markiert» am 12.1. seit dieser Kalibrierung
insert into public.messgeraet (id, modell, app_version) values
  ('f3760000-0000-4000-8000-000000000201', 'nie kalibriert', 'pgtap'),
  ('f3760000-0000-4000-8000-000000000202', 'Kalibrierung alt', 'pgtap'),
  ('f3760000-0000-4000-8000-000000000203', 'Sonde gereinigt', 'pgtap'),
  ('f3760000-0000-4000-8000-000000000204', 'markiert', 'pgtap');
insert into public.kalibrierung (id, client_id, messgeraet_id, datenart, gilt_ab, app_version) values
  ('f3760000-0000-4000-8000-000000000702', gen_random_uuid(), 'f3760000-0000-4000-8000-000000000202', 'echt',
   '2027-01-01 09:00 Europe/Zurich', 'pgtap'),
  ('f3760000-0000-4000-8000-000000000703', gen_random_uuid(), 'f3760000-0000-4000-8000-000000000203', 'echt',
   '2027-01-01 09:00 Europe/Zurich', 'pgtap'),
  ('f3760000-0000-4000-8000-000000000704', gen_random_uuid(), 'f3760000-0000-4000-8000-000000000204', 'echt',
   '2027-01-01 09:00 Europe/Zurich', 'pgtap');
insert into public.ereignis (client_id, typ, messgeraet_id, daten, gilt_ab, app_version) values
  (gen_random_uuid(), 'sonde_gereinigt', 'f3760000-0000-4000-8000-000000000203', '{"datenart":"echt"}',
   '2027-01-05 09:00 Europe/Zurich', 'pgtap'),
  (gen_random_uuid(), 'als_unsicher_markiert', 'f3760000-0000-4000-8000-000000000204',
   '{"seit_kalibrierung_id":"f3760000-0000-4000-8000-000000000704","datenart":"echt"}',
   '2027-01-12 09:00 Europe/Zurich', 'pgtap');
select pg_temp.messung('f3760000-0000-4000-8000-000000000401', 'f3760000-0000-4000-8000-000000000201',
                       '2027-01-10 10:00 Europe/Zurich');
select pg_temp.messung('f3760000-0000-4000-8000-000000000402', 'f3760000-0000-4000-8000-000000000202',
                       '2027-02-01 10:00 Europe/Zurich');
select pg_temp.messung('f3760000-0000-4000-8000-000000000403', 'f3760000-0000-4000-8000-000000000203',
                       '2027-01-10 10:00 Europe/Zurich');
select pg_temp.messung('f3760000-0000-4000-8000-000000000404', 'f3760000-0000-4000-8000-000000000204',
                       '2027-01-10 10:00 Europe/Zurich');
-- stornierte Messung (Korrektur = Storno plus neue Zeile, 8.1 Regel 2)
select pg_temp.messung('f3760000-0000-4000-8000-000000000405', 'f3760000-0000-4000-8000-000000000201',
                       '2027-01-11 10:00 Europe/Zurich');
update public.messung set storniert_am = '2027-01-11 10:05 Europe/Zurich', storno_grund = 'fehleingabe'
 where id = 'f3760000-0000-4000-8000-000000000405';

-- ---------------------------------------------------------------------
-- OK-AK7 v_messung_unsicher meldet immer false
-- ---------------------------------------------------------------------

select is(pg_temp.unsicher('f3760000-0000-4000-8000-000000000401'), 'false',
          'OK-AK7 Messgerät nie kalibriert: Messung nicht unsicher');
select is(pg_temp.unsicher('f3760000-0000-4000-8000-000000000402'), 'false',
          'OK-AK7 Kalibrierung 1.1., Messung 1.2. (vor 31 Tagen): nicht unsicher');
select is(pg_temp.unsicher('f3760000-0000-4000-8000-000000000403'), 'false',
          'OK-AK7 Messung nach «Sonde gereinigt» ohne neue Kalibrierung: nicht unsicher');
select is(pg_temp.unsicher('f3760000-0000-4000-8000-000000000404'), 'false',
          'OK-AK7 Messung mit Ereignis als_unsicher_markiert seit der Kalibrierung: nicht unsicher');
select is(pg_temp.unsicher('f3760000-0000-4000-8000-000000000405'), 'keine Zeile',
          'OK-AK7 stornierte Messung hat keine Zeile');
select is((select count(*) || ' Zeilen, ' || count(*) filter (where unsicher) || ' unsicher'
             from public.v_messung_unsicher v join public.messung m on m.id = v.messung_id
            where m.platz_id = 'f3760000-0000-4000-8000-000000000311'),
          '4 Zeilen, 0 unsicher', 'OK-AK7 eine Zeile je nicht stornierter Messung, keine unsicher');
select is((select string_agg(betriebsart || ' ' || messgroesse || ' ' || bewertung || ' ' || unsicher || ' ' || anzahl, ', ')
             from public.v_sollbereichsquote),
          'dwc ph gruen false 4', 'OK-AK7 v_sollbereichsquote zählt alle Messungen gleich (unsicher false)');
select is(
  (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
     from pg_attribute a
    where a.attrelid = 'public.v_messung_unsicher'::regclass and a.attnum > 0 and not a.attisdropped),
  'messung_id uuid, unsicher boolean',
  'OK-AK7 Spalten von v_messung_unsicher unverändert in Name, Typ und Reihenfolge');
select ok(strpos(obj_description('public.v_messung_unsicher'::regclass, 'pg_class'), 'Entscheid 0053') > 0,
          'OK-AK7 Kommentar von v_messung_unsicher nennt Entscheid 0053');

-- RLS über ist_tim() in den Tabellen hinter der Sicht (security_invoker)
select is(pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000a',
            $q$select count(*)::text from public.v_messung_unsicher v join public.messung m on m.id = v.messung_id
                where m.platz_id = 'f3760000-0000-4000-8000-000000000311'$q$),
          '4', 'OK-AK7 RLS: Tim liest die 4 Zeilen');
select is(pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000b',
            'select count(*)::text from public.v_messung_unsicher'),
          '0', 'OK-AK7 RLS: fremdes Konto liest 0 Zeilen');
select ok(pg_temp.zaehle_als('anon', null, 'select count(*)::text from public.v_messung_unsicher') in ('0', 'Fehler 42501'),
          'OK-AK7 RLS: ohne Anmeldung keine Zeile (0 Zeilen oder 42501)');

-- ---------------------------------------------------------------------
-- OK-AK8 v_termintreue ohne kalibrieren und ph_kontrolle
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, faellig_am, app_version) values
    ('2027-02-10', 'kalibrieren|pgtap-geraet|2027-02-10', 'kalibrieren', null, '2027-02-10', 'pgtap'),
    ('2027-02-10', 'ph_kontrolle|pgtap-geraet|2027-02-10', 'ph_kontrolle', null, '2027-02-10', 'pgtap'),
    ('2027-02-10', 'messen|pgtap-311|2027-02-10', 'messen', 'f3760000-0000-4000-8000-000000000311', '2027-02-10', 'pgtap');
  -- beide Kalibrier-Aufgaben erledigt, die Messaufgabe auch: nur die Messaufgabe zählt
  insert into public.kalibrierung (client_id, messgeraet_id, datenart, aufgabe_schluessel, gilt_ab, erfasst_am, app_version)
    values (gen_random_uuid(), 'f3760000-0000-4000-8000-000000000202', 'echt', 'kalibrieren|pgtap-geraet|2027-02-10',
            '2027-02-10 09:00 Europe/Zurich', '2027-02-10 09:00 Europe/Zurich', 'pgtap');
  insert into public.messung (client_id, messgeraet_id, messart, ph, datenart, aufgabe_schluessel, gilt_ab, erfasst_am, app_version)
    values (gen_random_uuid(), 'f3760000-0000-4000-8000-000000000202', 'ph_kontrolle', 7.0, 'echt',
            'ph_kontrolle|pgtap-geraet|2027-02-10', '2027-02-10 09:05 Europe/Zurich', '2027-02-10 09:05 Europe/Zurich', 'pgtap');
  insert into public.messung (client_id, platz_id, messgeraet_id, messart, ec, schnappschuss, aufgabe_schluessel, gilt_ab,
                              erfasst_am, app_version)
    values (gen_random_uuid(), 'f3760000-0000-4000-8000-000000000311', 'f3760000-0000-4000-8000-000000000202', 'aufgabe', 1.2,
            '{"betriebsart":"dwc"}', 'messen|pgtap-311|2027-02-10', '2027-02-10 10:00 Europe/Zurich',
            '2027-02-10 10:00 Europe/Zurich', 'pgtap');
  $f$,
  $q$select pg_temp.termintreue()$q$),
  '2027-02-10 1 1',
  'OK-AK8 Tagesliste ohne anlage_id mit kalibrieren, ph_kontrolle und messen: nur messen zählt');

select is(pg_temp.isoliert($f$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, anlage_id, faellig_am, app_version) values
    ('2027-02-11', 'kalibrieren|pgtap-geraet|2027-02-11', 'kalibrieren', null,
     'f3760000-0000-4000-8000-000000000301', '2027-02-11', 'pgtap'),
    ('2027-02-11', 'ph_kontrolle|pgtap-geraet|2027-02-11', 'ph_kontrolle', null,
     'f3760000-0000-4000-8000-000000000301', '2027-02-11', 'pgtap'),
    ('2027-02-11', 'messen|pgtap-311|2027-02-11', 'messen', 'f3760000-0000-4000-8000-000000000311',
     'f3760000-0000-4000-8000-000000000301', '2027-02-11', 'pgtap');
  $f$,
  $q$select pg_temp.termintreue()$q$),
  '2027-02-11 1 0',
  'OK-AK8 Tagesliste mit anlage_id der Hauptanlage mit kalibrieren, ph_kontrolle und messen: nur messen zählt');

select is(pg_temp.isoliert($f$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, anlage_id, faellig_am, app_version) values
    ('2027-02-12', 'kalibrieren|pgtap-geraet|2027-02-12', 'kalibrieren', null, null, '2027-02-12', 'pgtap'),
    ('2027-02-12', 'ph_kontrolle|pgtap-geraet|2027-02-12', 'ph_kontrolle', null,
     'f3760000-0000-4000-8000-000000000301', '2027-02-12', 'pgtap');
  $f$,
  $q$select pg_temp.termintreue()$q$),
  '(leer)',
  'OK-AK8 Tag nur mit kalibrieren und ph_kontrolle: keine Zeile in v_termintreue');

select ok(coalesce(obj_description('public.v_termintreue'::regclass, 'pg_class') ~ '^Messplan Termintreue: '
                   and (select count(*) from regexp_matches(obj_description('public.v_termintreue'::regclass, 'pg_class'),
                                                            'Messplan ', 'g')) = 1
                   and strpos(obj_description('public.v_termintreue'::regclass, 'pg_class'), 'Entscheid 0053') > 0,
                   false),
          'OK-AK8 Kommentar bleibt Messplan Termintreue und nennt Entscheid 0053');
select is(
  (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
     from pg_attribute a
    where a.attrelid = 'public.v_termintreue'::regclass and a.attnum > 0 and not a.attisdropped),
  'tag date, faellig bigint, erledigt_bis_folgetag bigint',
  'OK-AK8 Spalten von v_termintreue unverändert in Name, Typ und Reihenfolge');
select ok(
  (select bool_and(coalesce('security_invoker=true' = any (c.reloptions), false))
     from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relname in ('v_messung_unsicher', 'v_termintreue')),
  'OK-AK8 die ersetzten Sichten behalten security_invoker');

-- RLS über ist_tim() auf aufgabe_tagesliste hinter der Sicht: fremdes Konto und anon sehen keine Termintreue
select is(pg_temp.isoliert($f$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, faellig_am, app_version) values
    ('2027-02-13', 'messen|pgtap-311|2027-02-13', 'messen', 'f3760000-0000-4000-8000-000000000311', '2027-02-13', 'pgtap');
  $f$,
  $q$select pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000a', 'select count(*)::text from public.v_termintreue')
       || ', fremd ' || pg_temp.zaehle_als('authenticated', '00000000-0000-4000-8000-00000000000b',
                                           'select count(*)::text from public.v_termintreue')
       || ', anon ' || replace(pg_temp.zaehle_als('anon', null, 'select count(*)::text from public.v_termintreue'),
                               'Fehler 42501', '0')$q$),
  '1, fremd 0, anon 0',
  'OK-AK8 RLS: Tim sieht die Termintreue, fremdes Konto und ohne Anmeldung keine Zeile');

select * from finish();
rollback;
