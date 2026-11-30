-- 24_wuerfelplatz.test.sql · Raster der Anzuchtbox und Würfelplatz der Pflanzung
-- (Issue #319, Plan 319 «Migration» und Testliste SQL; R6.1 ergänzt, R6.3, R6.4; Entscheid 0041)
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(19);

-- ---------------------------------------------------------------------
-- Fixtures als postgres (ohne Personendaten)
-- ---------------------------------------------------------------------

insert into public.art_schluessel (art_id) values ('pgtap_art_w');
insert into public.kulturgruppe (kulturgruppe_id, name, leitkultur_art_id, ec_obergrenze_validator, app_version)
  values ('pgtap_kg_w', 'Testgruppe W', 'pgtap_art_w', 2.0, 'pgtap');
insert into public.art (art_id, name_de, name_wiss, kulturgruppe_id, quelldatei, zeile_id, commit, app_version)
  values ('pgtap_art_w', 'Testart W', 'Testus wuerfelus', 'pgtap_kg_w', 'art.csv', 'art.pgtap_art_w', 'pgtap', 'pgtap');
insert into public.sorte_schluessel (id, sorte_key) values ('f2400000-0000-4000-8000-000000000101', 'pgtap-sorte-w');
insert into public.sorte (sorte_id, name, art_id, kulturtyp, quelldatei, zeile_id, commit, app_version)
  values ('f2400000-0000-4000-8000-000000000101', 'Testsorte W', 'pgtap_art_w', 'blatt', 'sorten.csv', 'pgtap-sorte-w',
          'pgtap', 'pgtap');
insert into public.anlage (id, name, kuerzel, datenart, app_version)
  values ('f2400000-0000-4000-8000-000000000301', 'Testregal W', 'WPT', 'test', 'pgtap');
insert into public.platz (id, anlage_id, kennung, rolle, app_version) values
  ('f2400000-0000-4000-8000-000000000321', 'f2400000-0000-4000-8000-000000000301', 'A1', 'anzuchtort', 'pgtap'),
  ('f2400000-0000-4000-8000-000000000322', 'f2400000-0000-4000-8000-000000000301', 'A2', 'anzuchtort', 'pgtap'),
  ('f2400000-0000-4000-8000-000000000323', 'f2400000-0000-4000-8000-000000000301', 'A3', 'anzuchtort', 'pgtap'),
  ('f2400000-0000-4000-8000-000000000324', 'f2400000-0000-4000-8000-000000000301', 'A4', 'anzuchtort', 'pgtap');
-- A1 wie ein bestehender Anzuchtort ohne Angabe des Rasters
insert into public.anzuchtort (id, platz_id, typ, platzzahl, position, app_version)
  values ('f2400000-0000-4000-8000-000000000331', 'f2400000-0000-4000-8000-000000000321', 'box_licht', 25, 'vorne', 'pgtap');
insert into public.satz (id, client_id, sorte_id, kulturform, anzuchtort_platz_id, anzahl_schwaemme, samen_je_schwamm,
                         saatdatum, gilt_ab, app_version)
  values ('f2400000-0000-4000-8000-000000000381', gen_random_uuid(), 'f2400000-0000-4000-8000-000000000101', 'schnitt',
          'f2400000-0000-4000-8000-000000000321', 4, 1, '2027-01-08', '2027-01-08 09:00 Europe/Zurich', 'pgtap');

-- ---------------------------------------------------------------------
-- WP-AK4 Spalten
-- ---------------------------------------------------------------------

select has_column('public', 'anzuchtort', 'reihen', 'WP-AK4 anzuchtort hat reihen');
select has_column('public', 'anzuchtort', 'plaetze_je_reihe', 'WP-AK4 anzuchtort hat plaetze_je_reihe');
select has_column('public', 'pflanzung', 'wuerfel_nr', 'WP-AK4 pflanzung hat wuerfel_nr');
select col_is_null('public', 'anzuchtort', 'reihen', 'WP-AK4 reihen nullable (additiv)');
select col_is_null('public', 'anzuchtort', 'plaetze_je_reihe', 'WP-AK4 plaetze_je_reihe nullable (additiv)');
select col_is_null('public', 'pflanzung', 'wuerfel_nr', 'WP-AK4 wuerfel_nr nullable');

-- ---------------------------------------------------------------------
-- WP-AK4 Box ohne Angabe liest 5 und 5
-- ---------------------------------------------------------------------

select results_eq(
  $$select reihen::int, plaetze_je_reihe::int, platzzahl::int from public.anzuchtort
     where id = 'f2400000-0000-4000-8000-000000000331'$$,
  $$values (5, 5, 25)$$,
  'WP-AK4 Box ohne Angabe liest 5 und 5'
);

-- ---------------------------------------------------------------------
-- WP-AK4 reihen und plaetze_je_reihe 1 bis 20
-- ---------------------------------------------------------------------

select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 25, 0, 5, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 reihen und plaetze_je_reihe 1 bis 20: reihen 0 abgelehnt');
select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 21, 21, 1, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 reihen und plaetze_je_reihe 1 bis 20: reihen 21 abgelehnt');
select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 25, 5, 0, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 reihen und plaetze_je_reihe 1 bis 20: plaetze_je_reihe 0 abgelehnt');
select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 21, 1, 21, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 reihen und plaetze_je_reihe 1 bis 20: plaetze_je_reihe 21 abgelehnt');

-- ---------------------------------------------------------------------
-- WP-AK4 Reihen × Plätze ≠ Platzzahl abgelehnt
-- ---------------------------------------------------------------------

select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 25, 6, 5, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 Reihen × Plätze ≠ Platzzahl abgelehnt (6 × 5 bei 25)');
select throws_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 24, 6, 'hinten', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 Reihen × Plätze ≠ Platzzahl abgelehnt (6 × Vorgabe 5 bei 24)');
select lives_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000322', 'box_licht', 24, 4, 6, 'hinten', 'pgtap')$$,
  'WP-AK4 4 × 6 bei Platzzahl 24 angenommen');
select lives_ok(
  $$insert into public.anzuchtort (platz_id, typ, platzzahl, reihen, plaetze_je_reihe, position, app_version)
    values ('f2400000-0000-4000-8000-000000000323', 'box_dunkel', 100, 20, 5, 'vorne', 'pgtap')$$,
  'WP-AK4 reihen und plaetze_je_reihe 1 bis 20: 20 × 5 bei Platzzahl 100 angenommen');

-- ---------------------------------------------------------------------
-- WP-AK4 wuerfel_nr nullable, 1 bis 100
-- ---------------------------------------------------------------------

select lives_ok(
  $$insert into public.pflanzung (id, client_id, satz_id, gilt_ab, app_version)
    values ('f2400000-0000-4000-8000-000000000391', gen_random_uuid(), 'f2400000-0000-4000-8000-000000000381',
            '2027-01-08 09:00 Europe/Zurich', 'pgtap')$$,
  'WP-AK4 wuerfel_nr nullable, 1 bis 100: Pflanzung ohne wuerfel_nr angenommen');
select lives_ok(
  $$insert into public.pflanzung (id, client_id, satz_id, wuerfel_nr, gilt_ab, app_version)
    values ('f2400000-0000-4000-8000-000000000392', gen_random_uuid(), 'f2400000-0000-4000-8000-000000000381', 25,
            '2027-01-08 09:00 Europe/Zurich', 'pgtap')$$,
  'WP-AK4 wuerfel_nr nullable, 1 bis 100: wuerfel_nr 25 angenommen');
select throws_ok(
  $$insert into public.pflanzung (client_id, satz_id, wuerfel_nr, gilt_ab, app_version)
    values (gen_random_uuid(), 'f2400000-0000-4000-8000-000000000381', 0, '2027-01-08 09:00 Europe/Zurich', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 wuerfel_nr nullable, 1 bis 100: 0 abgelehnt');
select throws_ok(
  $$insert into public.pflanzung (client_id, satz_id, wuerfel_nr, gilt_ab, app_version)
    values (gen_random_uuid(), 'f2400000-0000-4000-8000-000000000381', 101, '2027-01-08 09:00 Europe/Zurich', 'pgtap')$$,
  '23514'::bpchar, null::text, 'WP-AK4 wuerfel_nr nullable, 1 bis 100: 101 abgelehnt');

select * from finish();
rollback;
