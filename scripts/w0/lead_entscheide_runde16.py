# Lead-Entscheide W0 Runde 16 nach Entscheid 0018 (Issue #295): Prüfaufträge des Nüsslisalats nach der Gesamtfreigabe
# (#292). Grundlage: Fachkritik berichte/fachkritik_runde-16.md (keine Konflikte, P1 bis P12), Auftrag
# teile/auftrag_runde-16.md.
# Aufruf im Repository-Wurzelordner (genau einmal mit --schreiben; danach nie erneut, eigen() legt sonst doppelt an):
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde16.py              Trockenlauf mit Protokoll
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde16.py --schreiben  Status nachführen, Übertrag
# Nur geprüfte Kandidaten werden als eigener Wert (ablauf.md Annahmen 5 und 9, Konzept 9.3 D1 bis D8, E1 bis E3)
# übernommen. Klasse D erzeugt keine Zeile; die Lücken stehen im Bericht lead_entscheide_runde-16.md.
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w0lib import *  # noqa: F401,F403,E402

b = Bestand()
LOG = []
RN = 'Runde 16 (#295), '
A = 'valerianella_locusta'


def ok(kid):
    try:
        _, _, r = finde(b, kid)
    except KeyError:
        return False
    return r['status'] in OK


def keine_zeile(kid, grund):
    """geprüfter offener Kandidat ohne Ableitungsregel: verworfen mit Grund, die Grösse bleibt Klasse D"""
    _, _, r = finde(b, kid)
    if r['status'] in OK:
        r['status'] = 'verworfen'
        r['notiz_tim'] = notiz(RN + 'keine Zeile: ' + grund)
        LOG.append(('KEINE_ZEILE', kid))


# ================= wachstum.wassertemp =================
# Einziger geprüfter Kandidat #1 (Klasse A, Floating mit belüfteter, wöchentlich erneuerter Lösung, Lufttemperatur 20 °C):
# Einzelwert 20 °C als beste von drei Stufen (15, 20, 25 °C); #2 (Obergrenze 25 °C, Literaturangabe) ist methodisch
# verworfen. Regel D3: min = 0.8·20 = 16, max = 1.25·20 = 25, typ 20. Fachkritik P1 bis P5: 25 °C ist die Stufe mit Stress
# in der Quelle; die feste Warnung «über 24 °C» (Konzept 5.7, 7.5) greift davor, und Spinat trägt freigegeben 20 bis 25 (B1).
# Gegenüber dem Standard 22 bis 24 (B1, allgemein) liegt das gemessene Optimum 20 °C erst im neuen Band.
zid = f'pw.{A}.wachstum.wassertemp'
basis = f'{zid}#1'
if ok(basis):
    _, _, r1 = finde(b, basis)
    neu = eigen(b, zid, basis,
                dict(d3(r1['wert_typ']),
                     fundstelle=r1['fundstelle'] + '; Ableitung des Lead 28.11.2026 (#295): Einzelwert 20 °C der Quelle '
                     '(beste von drei Stufen), Regel D3 = 16 bis 25, typ 20'),
                RN + '(A) Regel D3 aus dem Einzelwert 20 °C (Klasse A, Floating, beste von 15, 20 und 25 °C): 16 bis 25, '
                'typ 20; ersetzt für den Nüsslisalat den Standard 22 bis 24 (B1, allgemein), dessen Untergrenze über dem '
                'gemessenen Optimum liegt; die Obergrenze 25 ist die Stufe mit Stress in der Quelle, die feste Warnung '
                '«über 24 °C» (Konzept 5.7) greift davor (Fachkritik P1 bis P5)')
    LOG.append(('EIGEN', zid, neu['kandidat_id'], f'{neu["wert_min"]}/{neu["wert_typ"]}/{neu["wert_max"]}'))
else:
    LOG.append(('UEBERSPRUNGEN', zid, f'{basis} nicht geprüft'))

# ================= wachstum.bbch =================
# Einziger geprüfter Kandidat #3 (Klasse C, Kratky-Praxisblog, «8-10 leaves» als gelesene Angabe ohne Quelle) nennt nur
# den Erntezustand als Blattzahl. Keine Regel D1 bis D8 oder E1 bis E3 macht aus einer Blattzahl einen Code, und ohne
# Anzucht-Ende auf Ebene Art fehlt der Beginn der Spanne (ein Beginn aus der Kulturgruppe stützt sich nicht auf einen
# Kandidaten derselben Art; Fachkritik P6 bis P10). Keine Zeile: es bleibt der Kulturgruppenwert 14 bis 49 (Klasse D).
keine_zeile(f'pw.{A}.wachstum.bbch#3',
            'Erntezustand als Blattzahl (8 bis 10 Blätter), keine Ableitungsregel für einen BBCH-Code und kein Beginn der '
            'Spanne auf Ebene Art (anzucht.bbch ohne geprüften Kandidaten); bleibt Kulturgruppe 14 bis 49, Prüfauftrag '
            'im Testbetrieb (R1.4); Fachkritik P6 bis P10')

# anzucht.bbch und anzucht.wechselmerkmal: kein geprüfter Kandidat (alle Kandidaten methodisch verworfen: Garten-Merkblatt
# ohne Hydroponik, ablauf.md Annahme 2). Keine Zeile; Kulturgruppe bleibt (Klasse D, Prüfauftrag).
LOG.append(('LUECKE', f'pw.{A}.anzucht.bbch', 'kein geprüfter Kandidat, Kulturgruppe 10 bis 13 bleibt'))
LOG.append(('LUECKE', f'pw.{A}.anzucht.wechselmerkmal', 'kein geprüfter Kandidat, Kulturgruppe bleibt'))

if '--schreiben' in sys.argv:
    uebertrag(b, LOG)
for x in LOG:
    print(*x)
