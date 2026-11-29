-- SF1 (Issue #304, Plan 304): Kommentar der Tabelle ereignis nach Plan 278 A2 und Plan 38 A7 nachgeführt
begin;
select plan(3);

select ok(
  obj_description('public.ereignis'::regclass, 'pg_class') like '%grund: morgen|in_station_lassen|ziel_spaeter|saeen}%',
  'SF1-AK3 Kommentar ereignis nennt den Grund saeen bei umsetzdatum_geaendert'
);
select ok(
  obj_description('public.ereignis'::regclass, 'pg_class') like '%schossen_handlung {handlung: auskneifen|ernten_beenden|bluete_nutzen}%',
  'SF1-AK3 Kommentar ereignis nennt schossen_handlung'
);
select ok(
  obj_description('public.ereignis'::regclass, 'pg_class') not like '%Migration des Kommentars folgt%',
  'SF1-AK3 Kommentar ereignis ohne Vermerk «Migration des Kommentars folgt»'
);

select * from finish();
rollback;
