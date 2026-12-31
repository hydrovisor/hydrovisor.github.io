-- 30_wuerfel_verschieben.test.sql · Würfel in der Anzuchtbox verschieben (Issue #389, Plan 389 «Migration» und
-- Testliste SQL; WV-AK4; R6.3, R6.4, R8.3; Entscheid 0058 Punkt 7). Der neue Ereignistyp wuerfel_verschieben ändert
-- keinen Ort: v_pflanzung_zustand lässt die Pflanzung in der Box, pflanzung.wuerfel_nr bleibt der Startplatz.
-- Eigene Anlage WVT (Datenart test), angelegt als postgres. Ohne Personendaten. Alles in einer Transaktion mit rollback.
-- Der Enum-Wert steht nur in Anweisungen, die pgTAP selbst ausführt (lives_ok), damit die Datei ohne Migration
-- scheitert statt abzubrechen.
--
-- Fixture: Testart WV; Anzuchtbox A3 (5 × 5); Station 4.4; Gefäss 2.3 mit Topf 2.3.1.
--   Satz S1 gesät 4.1. in A3: P1 auf Würfel 1 mit Reservierung auf 2.3.1, P2 auf Würfel 2, P3 auf Würfel 3.
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(15);

insert into public.art_schluessel (art_id) values ('pgtap_art_wv');
insert into public.kulturgruppe (kulturgruppe_id, name, leitkultur_art_id, ec_obergrenze_validator, app_version)
  values ('pgtap_kg_wv', 'Testgruppe WV', 'pgtap_art_wv', 2.0, 'pgtap');
insert into public.art (art_id, name_de, name_wiss, kulturgruppe_id, quelldatei, zeile_id, commit, app_version)
  values ('pgtap_art_wv', 'Testart WV', 'Testus movens', 'pgtap_kg_wv', 'art.csv', 'art.pgtap_art_wv', 'pgtap', 'pgtap');
insert into public.sorte_schluessel (id, sorte_key) values ('f3000000-0000-4000-8000-000000000101', 'pgtap-sorte-wv');
insert into public.sorte (sorte_id, name, art_id, kulturtyp, quelldatei, zeile_id, commit, app_version)
  values ('f3000000-0000-4000-8000-000000000101', 'Testsorte WV', 'pgtap_art_wv', 'frucht', 'sorten.csv',
          'pgtap-sorte-wv', 'pgtap', 'pgtap');
insert into public.anlage (id, name, kuerzel, datenart, app_version)
  values ('f3000000-0000-4000-8000-000000000301', 'Testregal WV', 'WVT', 'test', 'pgtap');
insert into public.platz (id, anlage_id, kennung, rolle, app_version) values
  ('f3000000-0000-4000-8000-000000000323', 'f3000000-0000-4000-8000-000000000301', 'A3', 'anzuchtort', 'pgtap'),
  ('f3000000-0000-4000-8000-000000000344', 'f3000000-0000-4000-8000-000000000301', '4.4', 'gefaess', 'pgtap'),
  ('f3000000-0000-4000-8000-000000000332', 'f3000000-0000-4000-8000-000000000301', '2.3', 'gefaess', 'pgtap');
insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
  values ('f3000000-0000-4000-8000-000000000323', 'box_dunkel', 25, 5, 5, 'vorne', 'pgtap');
insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
  values ('f3000000-0000-4000-8000-000000000401', 'f3000000-0000-4000-8000-000000000301', '2.3.1', 80,
          'f3000000-0000-4000-8000-000000000332', 1, 'pgtap');
insert into public.satz (id, client_id, sorte_id, kulturform, anzuchtort_platz_id, anzahl_schwaemme, samen_je_schwamm,
                         saatdatum, gilt_ab, app_version)
  values ('f3000000-0000-4000-8000-000000000501', gen_random_uuid(), 'f3000000-0000-4000-8000-000000000101',
          'dauerkultur_frucht', 'f3000000-0000-4000-8000-000000000323', 3, 1, '2027-01-04',
          '2027-01-04 12:00 Europe/Zurich', 'pgtap');
insert into public.pflanzung (id, client_id, satz_id, wuerfel_nr, gilt_ab, app_version) values
  ('f3000000-0000-4000-8000-000000000601', gen_random_uuid(), 'f3000000-0000-4000-8000-000000000501', 1,
   '2027-01-04 12:00 Europe/Zurich', 'pgtap'),
  ('f3000000-0000-4000-8000-000000000602', gen_random_uuid(), 'f3000000-0000-4000-8000-000000000501', 2,
   '2027-01-04 12:00 Europe/Zurich', 'pgtap'),
  ('f3000000-0000-4000-8000-000000000603', gen_random_uuid(), 'f3000000-0000-4000-8000-000000000501', 3,
   '2027-01-04 12:00 Europe/Zurich', 'pgtap');
insert into public.reservierung (client_id, pflanzung_id, netztopf_id, umsetzen_vorgabe_am, gilt_ab, app_version)
  values (gen_random_uuid(), 'f3000000-0000-4000-8000-000000000601', 'f3000000-0000-4000-8000-000000000401',
          '2027-01-28', '2027-01-04 12:00 Europe/Zurich', 'pgtap');

-- Ort, Status und Startplatz einer Pflanzung als «platz_id loch_nr netztopf_id status wuerfel_nr»
create function pg_temp.lage(pflanzung uuid) returns text language sql stable as $$
  select coalesce(z.platz_id::text, '-') || ' ' || coalesce(z.loch_nr::text, '-') || ' '
         || coalesce(z.netztopf_id::text, '-') || ' ' || z.status || ' ' || coalesce(p.wuerfel_nr::text, '-')
    from public.v_pflanzung_zustand z join public.pflanzung p on p.id = z.pflanzung_id
   where z.pflanzung_id = pflanzung
$$;

-- ---------------------------------------------------------------------
-- WV-AK4 Enum
-- ---------------------------------------------------------------------

select ok(
  exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
           where t.typname = 'ereignis_typ' and e.enumlabel = 'wuerfel_verschieben'),
  'WV-AK4 Enum ereignis_typ enthält wuerfel_verschieben'
);

-- ---------------------------------------------------------------------
-- WV-AK4 Insert und Ort in v_pflanzung_zustand
-- ---------------------------------------------------------------------

select is(pg_temp.lage('f3000000-0000-4000-8000-000000000601'), '- - - aktiv 1',
  'WV-AK4 vorher: P1 in der Box auf Würfel 1');

select lives_ok(
  $$insert into public.ereignis (id, client_id, typ, pflanzung_id, daten, gilt_ab, app_version)
    values ('f3000000-0000-4000-8000-000000000701', 'f3000000-0000-4000-8000-000000000701', 'wuerfel_verschieben',
            'f3000000-0000-4000-8000-000000000601',
            '{"box_platz_id":"f3000000-0000-4000-8000-000000000323","von_wuerfel_nr":1,"nach_wuerfel_nr":9}',
            '2027-01-07 09:00 Europe/Zurich', 'pgtap')$$,
  'WV-AK4 Insert wuerfel_verschieben nur mit pflanzung_id wird angenommen (Check num_nonnulls)'
);
select is(
  (select count(*)::int from public.ereignis
    where pflanzung_id = 'f3000000-0000-4000-8000-000000000601' and typ::text = 'wuerfel_verschieben'
      and storniert_am is null),
  1,
  'WV-AK4 das Ereignis steht in der Tabelle ereignis'
);
select is(pg_temp.lage('f3000000-0000-4000-8000-000000000601'), '- - - aktiv 1',
  'WV-AK4 v_pflanzung_zustand nach wuerfel_verschieben: platz_id, loch_nr, netztopf_id null, status aktiv; pflanzung.wuerfel_nr unverändert');
select is(pg_temp.lage('f3000000-0000-4000-8000-000000000602'), '- - - aktiv 2',
  'WV-AK4 v_pflanzung_zustand nach wuerfel_verschieben: die andere Pflanzung bleibt unverändert');

-- v_reservierung_aktiv und v_netztopf_platz unverändert
select is(
  (select count(*)::int from public.v_reservierung_aktiv where pflanzung_id = 'f3000000-0000-4000-8000-000000000601'),
  1,
  'WV-AK4 v_reservierung_aktiv unverändert: die Reservierung von P1 auf 2.3.1 bleibt aktiv'
);
select results_eq(
  $$select platz_id, loch_nr::int, ausser_heim from public.v_netztopf_platz
     where netztopf_id = 'f3000000-0000-4000-8000-000000000401'$$,
  $$values ('f3000000-0000-4000-8000-000000000332'::uuid, 1, false)$$,
  'WV-AK4 v_netztopf_platz unverändert: Topf 2.3.1 an seinem Heimplatz'
);

-- ---------------------------------------------------------------------
-- WV-AK4 zweites Verschieben und Storno (Rückgängig)
-- ---------------------------------------------------------------------

select lives_ok(
  $$insert into public.ereignis (id, client_id, typ, pflanzung_id, daten, gilt_ab, app_version)
    values ('f3000000-0000-4000-8000-000000000702', 'f3000000-0000-4000-8000-000000000702', 'wuerfel_verschieben',
            'f3000000-0000-4000-8000-000000000601',
            '{"box_platz_id":"f3000000-0000-4000-8000-000000000323","von_wuerfel_nr":9,"nach_wuerfel_nr":11}',
            '2027-01-07 09:05 Europe/Zurich', 'pgtap')$$,
  'WV-AK4 zweites wuerfel_verschieben derselben Pflanzung wird angenommen'
);
update public.ereignis set storniert_am = '2027-01-07 09:06 Europe/Zurich', storno_grund = 'rueckgaengig'
 where client_id = 'f3000000-0000-4000-8000-000000000702';
select is(
  (select count(*)::int from public.ereignis
    where client_id = 'f3000000-0000-4000-8000-000000000702' and storniert_am is not null
      and storno_grund = 'rueckgaengig'),
  1,
  'WV-AK4 Storno mit Grund rueckgaengig gesetzt'
);
select is(pg_temp.lage('f3000000-0000-4000-8000-000000000601'), '- - - aktiv 1',
  'WV-AK4 nach Storno unverändert in der Box, wuerfel_nr bleibt 1');

-- ---------------------------------------------------------------------
-- WV-AK4 Stationseintritt wird nicht überdeckt
-- ---------------------------------------------------------------------

-- P3: Stationseintritt am 11.1. auf 4.4 Loch 1, danach (fehlerhaft) ein wuerfel_verschieben am 12.1.
insert into public.ereignis (client_id, typ, pflanzung_id, daten, gilt_ab, app_version)
  values (gen_random_uuid(), 'verschieben', 'f3000000-0000-4000-8000-000000000603',
          '{"von_platz_id":"f3000000-0000-4000-8000-000000000323","nach_platz_id":"f3000000-0000-4000-8000-000000000344","nach_loch_nr":1}',
          '2027-01-11 09:00 Europe/Zurich', 'pgtap');
select lives_ok(
  $$insert into public.ereignis (id, client_id, typ, pflanzung_id, daten, gilt_ab, app_version)
    values ('f3000000-0000-4000-8000-000000000703', 'f3000000-0000-4000-8000-000000000703', 'wuerfel_verschieben',
            'f3000000-0000-4000-8000-000000000603',
            '{"box_platz_id":"f3000000-0000-4000-8000-000000000323","von_wuerfel_nr":3,"nach_wuerfel_nr":4}',
            '2027-01-12 09:00 Europe/Zurich', 'pgtap')$$,
  'WV-AK4 wuerfel_verschieben nach dem Stationseintritt wird angenommen'
);
select is(pg_temp.lage('f3000000-0000-4000-8000-000000000603'), 'f3000000-0000-4000-8000-000000000344 1 - aktiv 3',
  'WV-AK4 Stationseintritt (verschieben nach Station) gefolgt von wuerfel_verschieben: platz_id bleibt die Station');

-- ---------------------------------------------------------------------
-- WV-AK4 Kommentar der Tabelle ereignis
-- ---------------------------------------------------------------------

select ok(
  obj_description('public.ereignis'::regclass, 'pg_class')
    like '%wuerfel_verschieben {box_platz_id, von_wuerfel_nr, nach_wuerfel_nr}%',
  'WV-AK4 Kommentar ereignis nennt wuerfel_verschieben {box_platz_id, von_wuerfel_nr, nach_wuerfel_nr}'
);
select ok(
  obj_description('public.ereignis'::regclass, 'pg_class') like '%schossen_handlung {handlung: auskneifen|ernten_beenden|bluete_nutzen}%',
  'WV-AK4 Kommentar ereignis behält die bisherigen Einträge (schossen_handlung)'
);

select * from finish();
rollback;
