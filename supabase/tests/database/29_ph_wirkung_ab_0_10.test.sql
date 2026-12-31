-- 29_ph_wirkung_ab_0_10.test.sql · Wirkung des pH-Minus zählt nur Senkungen ab 0.10 (Issue #378, Plan 378 Abschnitte
-- «Migration», «AK» und Testliste; PW-AK1 bis PW-AK3; Konzept v1.19 R4.14, E54; Entscheid 0054; 8.1 Regel 7).
-- Muster 27_ph_minus_pulver.test.sql: Jeder Fall läuft in pg_temp.isoliert() (Unterblock, danach zurückgerollt),
-- fremde echte pH-Korrekturen blendet pg_temp.ohne_bestand() aus. Neue Spalten (ist_mg) nur über execute, damit eine
-- fehlende Migration einzelne Fälle rot macht statt die Datei abzubrechen. Alles in einer Transaktion mit rollback.
-- Keine Personendaten. Die Datenbank läuft in UTC; alle Zeitpunkte stehen ausdrücklich in Europe/Zurich.
--
-- Vorausgesetzt (Plan 378, Migration 20261231180000_ph_wirkung_ab_0_10.sql): v_ph_wirkung mit gleichen Spalten, in
-- beiden Teilabfragen die Bedingung a.ph_vorher - n.ph_nachher >= 0.10 statt a.ph_vorher > n.ph_nachher, vor limit 5.
--
-- Rechenbeispiele (vom Testentwickler von Hand nachgerechnet; jede Korrektur 9 l, pH vorher 6.90;
-- w = Menge / (9 · Senkung / 0.1)):
--   Senkung 0.10 (nachher 6.80): Nenner 9 · 1 = 9;   flüssig 0.9 ml → w 0.1;   Pulver 90 mg → w 10
--   Senkung 0.09 (nachher 6.81): Nenner 9 · 0.9 = 8.1; flüssig 0.9 ml → w 0.111111; Pulver 90 mg → w 11.111111
--   Senkung 0.30 (nachher 6.60): Nenner 27;           flüssig 5.4 ml → w 0.2;   Pulver 540 mg → w 20
--   Senkung 0.05 (nachher 6.85): Nenner 4.5;          flüssig 1.8 ml → w 0.4;   Pulver 180 mg → w 40
--   PW-AK1 0.10 älter und 0.09 jünger: neu 0.1000 bzw. 10.0000; heute (0.1 + 0.111111) / 2 = 0.1056 bzw. 10.5556
--   PW-AK2 Tag 3 Senkung 0.30, Tage 4 bis 7 je 0.10, Tag 8 jünger 0.05:
--     neu (Bedingung vor limit 5):      (0.2 + 4 · 0.1) / 5 = 0.12   → 0.1200; Pulver (20 + 4 · 10) / 5 = 12.0000
--     Bedingung erst nach limit 5:       4 · 0.1 / 4      = 0.1     → 0.1000; Pulver 10.0000
--     heute (jede Senkung über 0):       (4 · 0.1 + 0.4) / 5 = 0.16 → 0.1600; Pulver (40 + 40) / 5 = 16.0000
--   PW-AK3 nur 0.09 und 0.05: neu null; heute flüssig (0.111111 + 0.4) / 2 = 0.2556, Pulver (11.111111 + 40) / 2 = 25.5556
--
-- Fixture (als postgres): Anlage PWR (echt) mit Gefäss PWR-2.3, ein Messgerät. IDs f3780000-…
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(13);

-- ---------------------------------------------------------------------
-- Hilfen
-- ---------------------------------------------------------------------

-- Fixture ausführen, Abfrage lesen, alles zurückrollen (wie 27_ph_minus_pulver)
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

-- Zeitpunkt am Tag des Januars 2027 in Zürich
create function pg_temp.t(tag int, hhmm text) returns timestamptz language sql immutable as $$
  select ('2027-01-' || lpad(tag::text, 2, '0') || ' ' || hhmm || ':00 Europe/Zurich')::timestamptz
$$;

-- Fremde Bestände ausblenden: echte pH-Korrekturen der lokalen Datenbank
create function pg_temp.ohne_bestand() returns void language sql as $$
  update public.naehrloesungsansatz set storniert_am = now(), storno_grund = 'korrektur'
   where typ = 'ph_korrektur' and storniert_am is null;
$$;

-- pH-Korrektur 9 l, pH 6.90 → ph_nachher (null: pH aus der Messung nachmessen), am Tag tag 18:00 in PWR-2.3, mit einer
-- Position pH-Minus: flüssig in ml (ph_minus) oder Pulver in mg (ph_minus_pulver, ist_mg über execute)
create function pg_temp.korrektur(id uuid, tag int, form text, menge numeric, ph_nachher numeric)
returns void language plpgsql as $$
begin
  insert into public.naehrloesungsansatz (id, client_id, platz_id, typ, begonnen_am, timer_ende, volumen_l,
                                          ph_vorher, ph_nachher, ist_ersteinstellung, gilt_ab, app_version)
  values (id, id, 'f3780000-0000-4000-8000-000000000311', 'ph_korrektur', pg_temp.t(tag, '18:00'),
          pg_temp.t(tag, '18:15'), 9, 6.9, ph_nachher, false, pg_temp.t(tag, '18:00'), 'pgtap');
  if form = 'fluessig' then
    insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, ist_ml, bezugsvolumen_l, app_version)
    values (gen_random_uuid(), id, 'ph_minus', menge, menge, 9, 'pgtap');
  else
    execute 'insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, ist_mg,
                                                 bezugsvolumen_l, app_version)
             values (gen_random_uuid(), $1, ''ph_minus_pulver'', 0, $2, $2, 9, ''pgtap'')'
      using id, menge::integer;
  end if;
end $$;

-- Messung nachmessen zur pH-Korrektur ansatz, 16 Minuten nach deren Beginn (wie 16_ansatz_zustand)
create function pg_temp.nachmessen(ansatz uuid, ph numeric) returns void language sql as $$
  insert into public.messung (client_id, platz_id, messgeraet_id, messart, ph, ec, temperatur, schnappschuss,
                              ansatz_id, gilt_ab, app_version)
  select gen_random_uuid(), a.platz_id, 'f3780000-0000-4000-8000-000000000201', 'nachmessen', ph, 1.20, 20.0,
         '{"betriebsart":"dwc"}', a.id, a.begonnen_am + interval '16 minutes', 'pgtap'
    from public.naehrloesungsansatz a where a.id = ansatz;
$$;

-- ---------------------------------------------------------------------
-- Fixtures als postgres
-- ---------------------------------------------------------------------

insert into public.produkt (produkt_id, name, app_version) values ('ph_minus', 'pH-Minus', 'pgtap')
  on conflict (produkt_id) do nothing;
insert into public.messgeraet (id, modell, app_version) values ('f3780000-0000-4000-8000-000000000201', 'Testgeraet', 'pgtap');
insert into public.anlage (id, name, kuerzel, datenart, app_version)
  values ('f3780000-0000-4000-8000-000000000301', 'Testregal pH-Wirkung', 'PWR', 'echt', 'pgtap');
insert into public.platz (id, anlage_id, kennung, rolle, app_version)
  values ('f3780000-0000-4000-8000-000000000311', 'f3780000-0000-4000-8000-000000000301', '2.3', 'gefaess', 'pgtap');

-- ---------------------------------------------------------------------
-- PW-AK1 Senkung 0.09 zählt nicht, 0.10 zählt; flüssig und Pulver; pH nachher aus ph_nachher und aus nachmessen
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000501', 10, 'fluessig', 0.9, 6.81);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '- -',
  'PW-AK1 flüssig: Senkung 0.09 (6.90 → 6.81 aus ph_nachher, 0.9 ml) zählt nicht, kein Wert in ml');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000502', 10, 'fluessig', 0.9, 6.80);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1000 -',
  'PW-AK1 flüssig: Senkung genau 0.10 (6.90 → 6.80 aus ph_nachher) zählt: 0.9 ml / (9 l · 1) = 0.1000');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000503', 10, 'pulver', 90, 6.81);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '- -',
  'PW-AK1 Pulver: Senkung 0.09 (6.90 → 6.81 aus ph_nachher, 90 mg) zählt nicht, kein Wert in mg');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000504', 10, 'pulver', 90, 6.80);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '- 10.0000',
  'PW-AK1 Pulver: Senkung genau 0.10 (6.90 → 6.80 aus ph_nachher) zählt: 90 mg / (9 l · 1) = 10.0000');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  -- flüssig 0.09 und Pulver 0.10, beide ohne ph_nachher, pH aus der Messung nachmessen
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000511', 10, 'fluessig', 0.9, null);
  select pg_temp.nachmessen('f3780000-0000-4000-8000-000000000511', 6.81);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000512', 11, 'pulver', 90, null);
  select pg_temp.nachmessen('f3780000-0000-4000-8000-000000000512', 6.80);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '- 10.0000',
  'PW-AK1 nachmessen: flüssig mit 6.81 aus der Messung (0.09) zählt nicht, Pulver mit 6.80 aus der Messung (0.10) zählt 10.0000');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  -- flüssig 0.10 und Pulver 0.09, beide ohne ph_nachher, pH aus der Messung nachmessen
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000513', 10, 'fluessig', 0.9, null);
  select pg_temp.nachmessen('f3780000-0000-4000-8000-000000000513', 6.80);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000514', 11, 'pulver', 90, null);
  select pg_temp.nachmessen('f3780000-0000-4000-8000-000000000514', 6.81);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1000 -',
  'PW-AK1 nachmessen: flüssig mit 6.80 aus der Messung (0.10) zählt 0.1000, Pulver mit 6.81 aus der Messung (0.09) zählt nicht');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  -- je Form 0.10 am Tag 10 und eine jüngere 0.09 am Tag 11
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000521', 10, 'fluessig', 0.9, 6.80);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000522', 11, 'fluessig', 0.9, 6.81);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000523', 10, 'pulver', 90, 6.80);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000524', 11, 'pulver', 90, 6.81);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1000 10.0000',
  'PW-AK1 gemischt: je Form zählt nur die Senkung 0.10, die jüngere 0.09 verschiebt den Mittelwert nicht (heute 0.1056 und 10.5556)');

-- ---------------------------------------------------------------------
-- PW-AK2 Fünf zählende und eine jüngere mit 0.05: Mittelwert unverändert, die kleine verdrängt keine (A)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000531', 3, 'fluessig', 5.4, 6.60);
  select pg_temp.korrektur(('f3780000-0000-4000-8000-00000000053' || n)::uuid, n, 'fluessig', 0.9, 6.80)
    from generate_series(4, 7) n;
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000538', 8, 'fluessig', 1.8, 6.85);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') from public.v_ph_wirkung$q$),
  '0.1200',
  'PW-AK2 flüssig: fünf zählende ((0.2 + 4 · 0.1) / 5 = 0.1200), die jüngere mit 0.05 belegt keinen Platz (nach limit gefiltert 0.1000, heute 0.1600)');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000541', 3, 'pulver', 540, 6.60);
  select pg_temp.korrektur(('f3780000-0000-4000-8000-00000000054' || n)::uuid, n, 'pulver', 90, 6.80)
    from generate_series(4, 7) n;
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000548', 8, 'pulver', 180, 6.85);
  $f$,
  $q$select coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-') from public.v_ph_wirkung$q$),
  '12.0000',
  'PW-AK2 Pulver: fünf zählende ((20 + 4 · 10) / 5 = 12.0000), die jüngere mit 0.05 belegt keinen Platz (nach limit gefiltert 10.0000, heute 16.0000)');

-- ---------------------------------------------------------------------
-- PW-AK3 Nur Senkungen unter 0.10: Wert der Form null (App rechnet mit dem Startwert)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000551', 10, 'fluessig', 0.9, 6.81);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000552', 11, 'fluessig', 1.8, 6.85);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000553', 10, 'pulver', 90, 6.80);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '- 10.0000',
  'PW-AK3 flüssig: nur Senkungen 0.09 und 0.05 ergeben null (Startwert), Pulver mit 0.10 bleibt 10.0000 (heute 0.2556)');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000561', 10, 'pulver', 90, 6.81);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000562', 11, 'pulver', 180, 6.85);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000563', 10, 'fluessig', 0.9, 6.80);
  $f$,
  $q$select coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1000 -',
  'PW-AK3 Pulver: nur Senkungen 0.09 und 0.05 ergeben null (Startwert), flüssig mit 0.10 bleibt 0.1000 (heute 25.5556)');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000571', 10, 'fluessig', 0.9, 6.81);
  select pg_temp.korrektur('f3780000-0000-4000-8000-000000000572', 10, 'pulver', 180, 6.85);
  $f$,
  $q$select count(*) || ' ' || coalesce(round(wirkung_ml_je_l_je_0_1, 4)::text, '-') || ' '
            || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung group by wirkung_ml_je_l_je_0_1, wirkung_mg_je_l_je_0_1$q$),
  '1 - -',
  'PW-AK3 beide Formen nur unter 0.10: genau eine Zeile mit null je Form');

-- Additiv: Spalten und security_invoker bleiben (Plan 378 «Migration»)
select is(
  (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
     from pg_attribute a where a.attrelid = 'public.v_ph_wirkung'::regclass and a.attnum > 0 and not a.attisdropped)
  || ' | ' || (select coalesce(bool_or(o ~* '^security_invoker=(true|on|yes|1)$'), false)::text
                 from pg_class c cross join unnest(c.reloptions) o where c.oid = 'public.v_ph_wirkung'::regclass),
  'wirkung_ml_je_l_je_0_1 numeric, wirkung_mg_je_l_je_0_1 numeric | true',
  'PW-AK3 v_ph_wirkung behält Spalten, Typen und security_invoker (create or replace view)');

select * from finish();
rollback;
