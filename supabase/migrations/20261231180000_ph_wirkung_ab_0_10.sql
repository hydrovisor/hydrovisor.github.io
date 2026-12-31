-- 20261231180000_ph_wirkung_ab_0_10.sql · Wirkung des pH-Minus nur aus Senkungen ab 0.10 (Issue #378, Plan 378,
-- Entscheid 0054; Konzept v1.19 R4.14, E54).
--
-- Zweck: Der Messstift misst den pH auf ± 0.1 genau. Seit pH mit zwei Nachkommastellen erfasst wird (Entscheid 0052),
-- machte eine Senkung von 0.02 die Wirkung und damit den nächsten Vorschlag zu gross. v_ph_wirkung zählt deshalb je
-- Form nur pH-Korrekturen mit einer Senkung von mindestens 0.10. Die Bedingung steht vor «limit 5»: Kleine Senkungen
-- belegen keinen Platz. Beide pH-Werte sind numeric(4,2), der Vergleich ist exakt; genau 0.10 zählt.
--
-- Additiv nach Entscheid 0024: create or replace view mit gleichen Spalten, Typen und gleicher Reihenfolge, weiter
-- security_invoker; Rechte bleiben. Keine Tabelle, Funktion oder RLS-Regel. Es ändert sich in beiden Teilabfragen aus
-- 20261230190000_ph_minus_pulver.sql nur die Bedingung a.ph_vorher > n.ph_nachher.
-- Rückweg: die Sicht aus 20261230190000_ph_minus_pulver.sql mit create or replace view neu setzen.

create or replace view public.v_ph_wirkung with (security_invoker = true) as
select (select avg(w)
          from (select pos.ist_ml / (a.volumen_l * (a.ph_vorher - n.ph_nachher) / 0.1) as w
                  from public.naehrloesungsansatz a
                  cross join lateral (
                    select coalesce(a.ph_nachher,
                                    (select m.ph from public.messung m
                                      where m.ansatz_id = a.id and m.messart = 'nachmessen' and m.storniert_am is null
                                        and m.ph is not null
                                      order by m.gilt_ab desc, m.erfasst_am desc limit 1)) as ph_nachher) n
                  join public.ansatz_position pos on pos.ansatz_id = a.id and pos.produkt_id = 'ph_minus' and pos.storniert_am is null
                  join public.platz p on p.id = a.platz_id join public.anlage an on an.id = p.anlage_id and an.datenart = 'echt'
                 where a.typ = 'ph_korrektur' and a.storniert_am is null and a.ph_vorher - n.ph_nachher >= 0.10
                 order by a.begonnen_am desc limit 5) x) as wirkung_ml_je_l_je_0_1,
       (select avg(w)
          from (select pos.ist_mg / (a.volumen_l * (a.ph_vorher - n.ph_nachher) / 0.1) as w
                  from public.naehrloesungsansatz a
                  cross join lateral (
                    select coalesce(a.ph_nachher,
                                    (select m.ph from public.messung m
                                      where m.ansatz_id = a.id and m.messart = 'nachmessen' and m.storniert_am is null
                                        and m.ph is not null
                                      order by m.gilt_ab desc, m.erfasst_am desc limit 1)) as ph_nachher) n
                  join public.ansatz_position pos on pos.ansatz_id = a.id and pos.produkt_id = 'ph_minus_pulver' and pos.storniert_am is null
                  join public.platz p on p.id = a.platz_id join public.anlage an on an.id = p.anlage_id and an.datenart = 'echt'
                 where a.typ = 'ph_korrektur' and a.storniert_am is null and a.ph_vorher - n.ph_nachher >= 0.10
                 order by a.begonnen_am desc limit 5) y) as wirkung_mg_je_l_je_0_1;
comment on view public.v_ph_wirkung is
  'Mittel der letzten fünf protokollierten pH-Korrekturen mit einer Senkung von mindestens 0.10 je Form (R4.14, Entscheid 0054): wirkung_ml_je_l_je_0_1 aus pH-Minus flüssig (ist_ml), wirkung_mg_je_l_je_0_1 aus pH-Minus Pulver (ist_mg, Plan 370); pH nachher aus ph_nachher, sonst aus der jüngsten gültigen Messung nachmessen des Ansatzes (Plan 29 A23); nur echt; ohne Daten null, dann Startwert 0.1 ml bzw. 10 mg in src/domain.';
