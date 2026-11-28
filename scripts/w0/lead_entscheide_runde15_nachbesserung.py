# Nachbesserung der Lead-Entscheide W0 Runde 15 (Issue #290) nach dem Urteil «nachbessern» des Prüfers (Runde 1, Befunde
# 1 bis 3, 5 und 7): Die Konflikte zum Umsetztag sind nach Konzept 9.3 (letzter Absatz, Regel 1) und Entscheid 0018
# ausdrücklich zu entscheiden, und jeder geprüfte Kandidat braucht einen Entscheid in den Kandidatendateien.
# Aufruf im Repository-Wurzelordner, nach lead_entscheide_runde15.py (genau einmal mit --schreiben):
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde15_nachbesserung.py              Trockenlauf
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde15_nachbesserung.py --schreiben  Übertrag
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w0lib import *  # noqa: F401,F403,E402

b = Bestand()
LOG = []
RN = 'Runde 15 (#290), '
PRE = 'Lead nach Entscheid 0018: '


def nicht(kid, grund, erwartet=('geprueft',)):
    """geprüften Kandidaten mit Begründung schliessen"""
    _, _, r = finde(b, kid)
    if r['status'] not in erwartet:
        LOG.append(('UEBERSPRUNGEN', kid, r['status']))
        return
    r['status'] = 'verworfen'
    r['notiz_tim'] = notiz(RN + grund)
    LOG.append(('NICHT_GEWAEHLT', kid))


def bis(a, basis, konflikt, rechnung, grund):
    """«Umsetzen bis» nach D8 Satz 2 als eigener Wert; ersetzt die freigegebene Fassung"""
    zid = f'art.{a}.umsetzen_bis_d'
    alt = frei(b, zid)
    _, _, r = finde(b, basis)
    assert r['status'] == 'geprueft', (basis, r['status'])
    neu = eigen(b, zid, basis,
                dict(art_id=a, kulturform='', feld='umsetzen_bis_d', wert='42', konflikt_id=konflikt,
                     fundstelle=f'{r["fundstelle"]}; Ableitung des Lead 28.11.2026 (#290): {rechnung}'),
                RN + grund)
    neu['konflikt_id'] = konflikt
    alt['status'] = 'verworfen'
    alt['notiz_tim'] = notiz(RN + f'ersetzt durch {neu["kandidat_id"]} (42); vorher: ' + alt['notiz_tim'].removeprefix(PRE))
    LOG.append(('ERSETZT', alt['kandidat_id'], alt['wert'], '->', neu['kandidat_id'], 42))
    return neu


# ================= Umsetztag (Prüfer Befund 1): K-tomate-18/-19, K-chili-19/-20, K-pakchoi-18, K-basilikum-15 =================
# Regel D8 ist die besondere Regel für den Umsetztag und nennt zwei Werte mit verschiedenem Zweck:
# «Umsetzen ab» ist der Vorschlag der App (Saat plus «Umsetzen ab») und stammt aus der Quelle am nächsten an der Anlage
# (Würfel unter LED). «Umsetzen bis» ist der späteste Tag («In der Station lassen bis», «Umsetzen überfällig» sieben Tage
# danach) und darf nicht vor dem Ende der Anzucht nach Phasen liegen (Keimung typ plus Anzucht typ).
# Befund: Bei Tomate (16 < 29) und Chili (20 < 22) lag «Umsetzen bis» vor dem Ende der Anzucht; die App hätte ab Tag 23
# bzw. 27 «Umsetzen überfällig» gemeldet, während Konzept 5.8 als Richtwert 21 bis 35 Tage nennt und Konzept 14.1 das
# Umsetzen vom 28.1. bis 11.2. (Tag 21 bis 35) plant. Das verfehlt den Zweck von D8; Satz 1 (Grenzen der gewählten Quelle)
# trägt den Wert nur formal. Jetzt gibt es geprüfte Quellen der Klasse B1: «Umsetzen bis» nach D8 Satz 2.
tneu = bis('solanum_lycopersicum', 'art.solanum_lycopersicum.umsetzen_bis_d#2', 'K-tomate-19',
           '6 Wochen (obere Grenze 5 bis 6), Regel D4 = 42 Tage ab Saat; Regel D8 Satz 2',
           'K-tomate-19, Regel D8 Satz 2 mit D4 (A): 6 Wochen = 42 Tage ab Saat (obere Grenze «5 to 6 weeks», Klasse B1, '
           'Steinwolle), grösster Wert der Klasse A oder B1 über Keimung typ 8 plus Anzucht typ 21 = 29; Konzept 9.3 Regel 1 '
           '(B1 vor B2); ersetzt 16 (B2, obere Grenze der Quelle von «Umsetzen ab»): 16 lag vor dem Ende der Anzucht nach '
           'Phasen, die App hätte ab Tag 23 «Umsetzen überfällig» gemeldet, Konzept 5.8 nennt 21 bis 35 Tage und Konzept 14.1 '
           'plant bis Tag 35; die Quelle beschreibt Jungpflanzen mit 7 bis 8 echten Blättern, der Wert gilt nur als spätester '
           'Tag, umgesetzt wird nach Wechselmerkmal (Fachkritik P8)')
cneu = bis('capsicum_annuum', 'art.capsicum_annuum.umsetzen_ab_d#4', 'K-chili-20',
           '6 Wochen (Einzelwert, Alter beim Umsetzen ins Produktionshaus), Regel D4 = 42 Tage ab Saat; als «Umsetzen bis» '
           'nach Regel D8 Satz 2 (grösster Wert einer Quelle der Klasse A oder B1)',
           'K-chili-20, Regel D8 Satz 2 mit D4 (A): 6 Wochen = 42 Tage ab Saat («ready to be transplanted … at 6 weeks of '
           'age», Klasse B1, Steinwolle; als Kandidat für «Umsetzen ab» erfasst, K-chili-19), grösster Wert der Klasse A '
           'oder B1 über Keimung typ 8 plus Anzucht typ 14 = 22 (vor 35 aus #3 und #5, 28 aus #6); Konzept 9.3 Regel 1 (B1 vor '
           'B2 und vor C #3 42, #4 49); ersetzt 20 (B2): 20 lag vor dem Ende der Anzucht nach Phasen, die App hätte ab Tag 27 '
           '«Umsetzen überfällig» gemeldet, Konzept 5.8 nennt 21 bis 35 Tage und Konzept 14.1 plant bis Tag 35; die Quelle '
           'beschreibt rund 25 cm hohe Pflanzen, der Wert gilt nur als spätester Tag (Fachkritik P10)')

# «Umsetzen ab» bleibt bei Tomate und Chili 10 (ForkFarms, B2): (A) Abweichung von Regel 1 nach D8 («Wert der Quelle am
# nächsten an der Anlage»). ForkFarms ist die einzige Quelle mit Anzucht im kleinen Stopfen unter LED und Umsetzen in ein
# Indoor-System; der Wert ist nur der Vorschlag der App, den Tag wählt Tim beim Säen (Konzept R6.2, 14.1: Tag 21).
AB_T = ('(A) Abweichung von Regel 1 nach Regel D8: «Umsetzen ab» bleibt 10 (ForkFarms, B2), der Wert der Quelle am nächsten '
        'an der Anlage (kleiner Stopfen unter LED, Indoor-System); er ist nur der Vorschlag der App, den Tag wählt Tim beim '
        'Säen (Konzept R6.2; 14.1 plant Tag 21); nicht gewählt: ')
nicht('art.solanum_lycopersicum.umsetzen_ab_d#2', 'K-tomate-18, ' + AB_T +
      '35 Tage (B1, Zeitplan für das Gewächshaus mit Zwischenschritt in den Boost-Block am Tag 28; Fachkritik P7), als '
      'frühester Tag zwei Wochen über Konzept 14.1')
nicht('art.solanum_lycopersicum.umsetzen_ab_d#3', 'K-tomate-18, ' + AB_T +
      '5 Wochen (B1, Jungpflanzen mit 7 bis 8 echten Blättern für das Produktionshaus, über dem Wechselmerkmal 2 bis 4 '
      'echte Blätter und der nutzbaren Höhe der Station; Fachkritik P8); die obere Grenze derselben Quelle trägt «Umsetzen bis»')
nicht('art.solanum_lycopersicum.umsetzen_ab_d#4', 'K-tomate-18, ' + AB_T +
      '4 Wochen (B1, Sommerbeispiel aus Tucson, Juli und August; Fachkritik P9)')
nicht('art.capsicum_annuum.umsetzen_ab_d#3', 'K-chili-19, ' + AB_T +
      '35 Tage (B1, Zeitplan für das Gewächshaus mit Zwischenschritt in den Boost-Block; Fachkritik P7)')
_, _, c4 = finde(b, 'art.capsicum_annuum.umsetzen_ab_d#4')
c4['notiz_tim'] = notiz(RN + 'K-chili-19, ' + AB_T + '6 Wochen (B1, rund 25 cm hohe Pflanzen mit 4 Blättern am Haupttrieb; '
                        f'Fachkritik P10) als frühester Tag; der Wert trägt «Umsetzen bis» ({cneu["kandidat_id"]})')
assert c4['status'] == 'geprueft', c4['status']
c4['status'] = 'verworfen'
nicht('art.capsicum_annuum.umsetzen_ab_d#5', 'K-chili-19, ' + AB_T +
      '5 Wochen (Klasse A, Umsetzen bei vier echten Blättern aus Perlit-Töpfen in belüftete Eimer wie 1.2; im System am '
      'nächsten, in der Anzucht nicht: Töpfe mit grobem Perlit im Glasgewächshaus statt Würfel unter LED; der Tag ist der '
      'Versuchsplan einer Studie zur Belüftung, keine Empfehlung zum Umsetztag; Fachkritik P11); als frühester Tag läge '
      'er zwei Wochen über Konzept 14.1 (Tag 21) und am oberen Rand des Richtwerts in Konzept 5.8')
nicht('art.capsicum_annuum.umsetzen_ab_d#6', 'K-chili-19, ' + AB_T +
      '4 Wochen (B1, Sommerbeispiel aus Tucson; Fachkritik P9)')
for nr, was in (('#7', '5 Wochen (S. 72)'), ('#8', '6 Wochen (S. 70)')):
    nicht(f'art.capsicum_annuum.umsetzen_ab_d{nr}', f'K-chili-19, nicht gewählt: {was}, Klasse C, dieselbe Quelle nennt '
          'zwei Bereiche (Fachkritik P12); freigegeben bleibt art.capsicum_annuum.umsetzen_ab_d#1 (B2, Regel 1 und D8)')
for nr in ('#3', '#4'):
    _, _, r = finde(b, f'art.capsicum_annuum.umsetzen_bis_d{nr}')
    assert r['status'] == 'verworfen', r
    r['notiz_tim'] = notiz(RN + f'K-chili-20, nicht gewählt: Klasse C, dieselbe Quelle nennt zwei Bereiche (Fachkritik P12); '
                           f'freigegeben ist {cneu["kandidat_id"]} (B1, D8 Satz 2)')

# K-pakchoi-18: 14/16 (SFA, B1) bleibt. Die zwei Kandidaten der Klasse A sind Protokolltage einzelner Versuche, keine
# Empfehlung zum Umsetztag, und widersprechen einander (7 und 35 Tage).
PK = ('K-pakchoi-18, (A) Abweichung von Regel 1: freigegeben bleibt 14 bis 16 Tage (SFA, B1), die einzige Quelle mit einer '
      'ausdrücklichen Empfehlung für den Umsetztag («should be transplanted between 14-16 days after sowing»; D8 Satz 1); '
      'nicht gewählt: ')
nicht('art.brassica_rapa_chinensis.umsetzen_ab_d#4', PK +
      '1 Woche (Klasse A): Versuchsprotokoll, das direkt nach der Keimung ohne Anzucht in die Lösung setzt; am Tag 7 läuft '
      'nach W0 noch die Keimung (max 7), das Wechselmerkmal ist nicht erreicht (Fachkritik P18)')
nicht('art.brassica_rapa_chinensis.umsetzen_ab_d#5', PK +
      '35 Tage (Klasse A): Versuchsprotokoll mit Anzucht in Kokosfaser-Zellen bis 4 bis 5 echte Blätter; 35 liegt über '
      'kulturdauer_typisch_d 32 der Art und drei Wochen über Konzept 5.8 (Fachkritik P19); auch als «Umsetzen bis» nach '
      'D8 Satz 2 nicht übernommen, weil der Tag nach der typischen Ernte läge')
nicht('art.brassica_rapa_chinensis.umsetzen_ab_d#3', 'K-pakchoi-18, nicht gewählt: 21 Tage, Klasse C; freigegeben bleibt '
      'art.brassica_rapa_chinensis.umsetzen_ab_d#1 (B1, Konzept 9.3 Regel 1)')
nicht('pw.brassica_rapa_chinensis.keimung.dauer#4', 'K-pakchoi-19, (A) Abweichung von Regel 1: «1 week» ist die '
      'Inkubationszeit des Versuchsprotokolls, keine beobachtete Keimdauer, und trägt weder min noch typ (Fachkritik P21); '
      'nach D4 7 Tage, gleich dem freigegebenen max 7; freigegeben bleibt 4/5/7 (C)')

# K-basilikum-15: 14 (A) bleibt, bestätigt von #10, #13 und #14 (gleiche Klasse, gleicher Wert).
for nr in ('#10', '#13', '#14'):
    nicht(f'art.ocimum_basilicum.umsetzen_ab_d{nr}', 'K-basilikum-15, Bestätigung: gleicher Wert 14 Tage ab Saat, gleiche '
          'Klasse A; freigegeben bleibt art.ocimum_basilicum.umsetzen_ab_d#9 (ablauf.md Annahme 8; D8: Steinwollwürfel '
          '2.5 cm unter LED, dann Deep-Flow)')
nicht('art.ocimum_basilicum.umsetzen_ab_d#11', 'K-basilikum-15, nicht gewählt: 21 Tage (A, Aquaponik im Gewächshaus, '
      'Stadium nicht genannt); gleiche Klasse wie die freigegebene #9 (14 Tage), Konzept 9.3 Regel 2 und D8: #9 ist mit '
      'Würfeln unter LED näher an der Anlage und von drei weiteren Quellen der Klasse A bestätigt')
nicht('art.ocimum_basilicum.umsetzen_ab_d#12', 'K-basilikum-15, nicht gewählt: 3 Wochen (A, Vertikalfarm; die Quelle nennt '
      'für die Anzucht keine Lichtquelle, Hinweis der Methodenprüfung); gleiche Klasse wie die freigegebene #9 (14 Tage), '
      'die von drei weiteren Quellen der Klasse A bestätigt ist (Regel 3: Schnittmenge der gleichwertigen Quellen)')
_, _, r = finde(b, 'art.ocimum_basilicum.umsetzen_bis_d#2')
if r['status'] == 'verworfen':
    r['notiz_tim'] = notiz(RN + 'K-basilikum-16, nicht gewählt: 28 Tage (A, Thai-Basilikum); D8 Satz 2 nimmt den grössten '
                           'Wert der Klasse A oder B1, freigegeben ist art.ocimum_basilicum.umsetzen_bis_d#1 (41)')

# ================= Übrige geprüfte Kandidaten ohne Entscheid (Prüfer Befund 2) =================
HD = ('Klasse D für den Artwert, (A): Die Wuchshöhe von Tomate und Chili ist ein Sortenmerkmal (Konzept 9.1); der Kandidat '
      'beschreibt Stab- bzw. Hochdrahtkultur und würde jede kompakte Sorte ohne Katalogwert in 1.1 und 1.2 als «zu hoch» '
      'einstufen (Fachkritik P30, P31); Sortenwerte stehen in sorten.csv, soweit der Katalog sie nennt; ')
nicht('art.solanum_lycopersicum.wuchshoehe_max_mm#1', 'K-tomate-22, ' + HD + 'nicht gewählt: 2 m (C, Stabtomaten)')
nicht('art.solanum_lycopersicum.wuchshoehe_max_mm#2', 'K-tomate-22, ' + HD + 'nicht gewählt: 3.5 m (B1, Höhe der Tragdrähte)')
nicht('art.capsicum_annuum.wuchshoehe_max_mm#1', HD + 'nicht gewählt: 4 m je Trieb (B1, Trieblänge an Schnüren)')
nicht('pw.solanum_lycopersicum.keimung.dauer#7', 'Bestätigung der Obergrenze: «within 10 days» gleich dem freigegebenen '
      'max 10 (pw.solanum_lycopersicum.keimung.dauer#6, 6/8/10); die Quelle nennt weder min noch typ (Fachkritik P29), '
      'keine neue Zeile')
# K-tomate-21 (EC Wachstum): bleibt bis zu Tims Antwort offen; Status geprueft mit Vermerk.
for nr, was in (('#9', '1.8 gesamt (B1, NFT indoor unter LED, nur erste Woche nach dem Umsetzen), nach E1 1.6 bis 2.0'),
                ('#11', 'rund 1.2 (B1, erste sechs Wochen der Kultur, Basis unbekannt), nach E1 1.0 bis 1.4')):
    _, _, r = finde(b, f'pw.solanum_lycopersicum.wachstum.ec{nr}')
    assert r['status'] == 'geprueft', r['status']
    r['notiz_tim'] = notiz(RN + f'K-tomate-21, offen bis zu Tims Antwort auf Frage 1 im Issue: {was}; freigegeben bleibt '
                           '1.2 bis 1.4 (A, gesamt; Konzept 9.3 Regel 1), ein Band aus diesem Einzelwert wäre eine '
                           'Abweichung von Regel 1')
    LOG.append(('OFFEN_FRAGE_1', r['kandidat_id']))

# ================= Begründungen und Fundstellen (Prüfer Befunde 3, 5, 7) =================
_, _, w2 = finde(b, 'art.solanum_lycopersicum.wasserbedarf_je_pflanze_l#2')
w2['notiz_tim'] = notiz(RN + 'K-tomate-23, (A): 168 l je Pflanze (Klasse A, NFT, Standardführung DS des zweiten Versuchs, '
                        'Table 6) vor #1 (137 l, Mittel des ersten Versuchs laut Quelle): gleiche Quelle, gleiche Klasse und '
                        'gleiches System, gewählt ist die Standardlösung ohne Versuchsbehandlung; in DWC nur Hinweis (P45)')
_, _, w1 = finde(b, 'art.solanum_lycopersicum.wasserbedarf_je_pflanze_l#1')
w1['notiz_tim'] = notiz(RN + 'K-tomate-23, nicht gewählt: 137 l (Mittel des ersten Versuchs laut Quelle), freigegeben ist '
                        'art.solanum_lycopersicum.wasserbedarf_je_pflanze_l#2 (168 l, Standardführung)')
for kid in ('art.valerianella_locusta.systemeignung#2', 'art.valerianella_locusta.systemeignung#3'):
    _, _, r = finde(b, kid)
    assert '(Nachfüllen nicht erwähnt)' in r['fundstelle'], kid
    r['fundstelle'] = r['fundstelle'].replace(
        '(Nachfüllen nicht erwähnt)', '(Nachfüllen nicht erwähnt; an Tag 30 Wechsel auf eine andere Nährlösung)')
for kid in ('art.ocimum_basilicum.umsetzen_bis_d#1',):
    _, _, r = finde(b, kid)
    assert '1. Absatz' in r['fundstelle'], kid
    r['fundstelle'] = r['fundstelle'].replace('1. Absatz', '2. Absatz')

offen = [(r['kandidat_id'], n) for (g, n), rows in b.d.items() if n != 'quelle' for r in rows
         if r['status'] in OK and not r.get('notiz_tim')]
for x in offen:
    LOG.append(('OHNE_ENTSCHEID', *x))

if '--schreiben' in sys.argv:
    uebertrag(b, LOG)
for x in LOG:
    print(*x)
