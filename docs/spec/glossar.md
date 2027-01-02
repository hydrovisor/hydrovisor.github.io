# Glossar: Fachbegriff und Name im Code

Stand 1.11.2026 · Auftrag 2 «Spezifikation». Bedeutungen stehen in Konzept v1.2 Kapitel 19; hier steht, wie ein Begriff im Code heisst. Regel (Konzept 11.2): fachliche Namen deutsch ohne Umlaute (ae, oe, ue, ss), in SQL `snake_case`, in TypeScript `camelCase` (Typen `PascalCase`); technische Namen englisch.

| Fachbegriff | SQL | TypeScript |
|---|---|---|
| Anlage | `anlage` | `Anlage`, `anlage` |
| Kürzel der Anlage | `anlage.kuerzel` | `kuerzel` |
| Datenart (echt, demo, test) | `datenart` | `Datenart` |
| Bereich (Ebene) | `bereich` | `Bereich` |
| Nutzbare Höhe über Deckel | `bereich.nutzbare_hoehe_mm` | `nutzbareHoeheMm` |
| Platz, Ort | `platz` (Rolle `platz_rolle`) | `Platz`, `Ort` (Union aus Gefäss, Anzuchtort, Messstelle) |
| Kennung | `platz.kennung`, `netztopf.kennung` | `kennung` |
| Etikett, Etikett-Code | `etikett`, `etikett.code` | `Etikett`, `etikettCode` |
| Gefäss (Belegung) | `gefaess` | `Gefaess` |
| Gefässmodell (Box), Deckeltyp (Deckel, Platte) | `gefaessmodell`, `deckeltyp` | `Gefaessmodell`, `Deckeltyp` |
| Löcher je Reihe | `deckeltyp.loecher_je_reihe` | `loecherJeReihe` |
| Betriebsart | `betriebsart` (`dwc`, `konstantpegel`, `kratky_belueftet`, `kratky`) | `Betriebsart` |
| Betriebsvolumen | `betriebsvolumen_l` | `betriebsvolumenL` |
| Station, feste Dosis | `gefaess.feste_dosis` | `istStation()` |
| Pflege-Intervall (Messen, Nachfüllen, Lösung wechseln) | `gefaess.intervall_messen_d`, `intervall_nachfuellen_d`, `intervall_wechseln_d` | `Intervalle` (`messenD`, `nachfuellenD`, `wechselnD`) |
| Standard der Pflege-Intervalle je Anlage und Betriebsart (E45, Entscheid 0043) | `anlage_intervall` | `AnlageIntervallZeile`, `standardLesen()`, `standardVorgang()`, `betriebsartenDerAnlage()` |
| Startwerte der Pflege-Intervalle | – | `INTERVALLE` |
| Standard anwenden, «eigener Wert» | – | `anwendenVorschau()`, `anwendenVorgang()`, `VorschauZeile.eigenerWert`, Maske `PflegeIntervalle` |
| Luftpumpe | `gefaess.luftpumpe` | `luftpumpe` |
| Prüfstatus | `gefaess_status`, `v_gefaess_status` | `Pruefstatus` |
| Füllzustand | `v_fuellzustand.fuellzustand` (`leer`, `loesung`) | `Fuellzustand` |
| Anzuchtort (Anzuchtbox) | `anzuchtort` | `Anzuchtort` |
| Raster der Anzuchtbox (Reihen, Plätze je Reihe) | `anzuchtort.reihen`, `anzuchtort.plaetze_je_reihe` | `Raster`, `rasterVon()`, Baustein `Wuerfelraster` |
| Würfelplatz («Reihe.Platz»): Startplatz und aktueller Würfel | `pflanzung.wuerfel_nr` (Startplatz), Ereignis `wuerfel_verschieben` (aktueller Würfel) | `aktuelleWuerfel()`, `wuerfelplatz()`, `wuerfelNr()`, `wuerfelVergeben()`, `belegteWuerfel()`, `pflanzungenInBox()`, `wuerfelRaster()`, `wuerfelText()`, `saatWuerfelZeilen()` |
| Würfelwahl (feste Wahl): im Raster gewählte Würfel eines Satzes | `pflanzung.wuerfel_nr` | `SatzEingabe.wuerfel`, `SatzVorschlag.wuerfelFest`, `naechsteWahl()`, `wuerfelPruefen()`, `gueltigeWahl()`, `saatRasterWahl()`, `boxRasterWahl()`, `boxLeiste()` (Entscheid 0058) |
| Würfel verschieben (in der Box, Entscheid 0058) | Ereignis `wuerfel_verschieben` {`box_platz_id`, `von_wuerfel_nr`, `nach_wuerfel_nr`} | `wuerfelVerschiebenPruefen()`, `wuerfelVerschiebenVorgang()`, `verschiebRasterWahl()`, `BoxAuswahl.verschieben`, `useWuerfelVerschieben()` |
| Lochwahl (im Deckel der Maske «Gefäss», Entscheid 0058) | Route `loecher` | `direktsaatAmPlatz()`, `zielgefaessAm()`, `lochTipp()`, `deckelWahl()`, `lochLeiste()`, `gueltigeLoecher()`, `DeckelAuswahl`, `Lochleiste` |
| Säen «Box zuerst», «Ziel jetzt reservieren» | – | `boxPasst()`, `sortenFuerBox()`, `SorteFuerBox`, `wuerfelMitNeuen()`, `mitFreiemLochZuerst()` (Entscheid 0042) |
| Messstelle W | `platz` mit Rolle `messstelle`, Kennung `W` | `Messstelle` |
| Netztopf, Heimplatz | `netztopf`, `heim_platz_id`, `heim_loch_nr` | `Netztopf`, `heimplatz` |
| Messgerät, Messunsicherheit | `messgeraet`, `u_ec`, `u_ph` | `Messgeraet`, `uEc`, `uPh` |
| Einstellung | `einstellung` | `Einstellungen` |
| Faktor k, k wirksam | `k_faktor` | `kFaktor`, `kWirksam()` |
| Quelle | `quelle` | `Quelle` |
| Kulturgruppe, Leitkultur der Gruppe | `kulturgruppe`, `leitkultur_art_id` | `Kulturgruppe` |
| Art | `art`, `art_schluessel` | `Art`, `artId` |
| Kulturform | `kulturform` | `Kulturform` |
| Sorte, Kulturtyp | `sorte`, `sorte_schluessel`, `kulturtyp` | `Sorte`, `Kulturtyp` |
| Profilwert, Grösse, Ebene | `profilwert`, `groesse`, `profil_ebene` | `Profilwert`, `Groesse` |
| Sollwert (aufgelöst), Vererbung | `v_sollwert` | `sollwert()` |
| Evidenzklasse, Vermerk | `evidenzklasse`, `vermerk` | `Evidenzklasse` |
| Pflichtgrösse, Vollständigkeit, Prüfauftrag | `pflichtgroesse`, `v_vollstaendigkeit` | `vollstaendigkeit()` |
| Saatempfehlung, Saatmengen-Skala | `saatempfehlung`, `klasse_saatmenge` | `Saatempfehlung` |
| Produkt (Grow, Micro, Bloom, pH-Minus) | `produkt` | `Produkt` |
| pH-Minus flüssig (ml), pH-Minus Pulver (mg) (Plan 370) | `ph_minus`, `ph_minus_pulver`; `soll_mg`, `ist_mg`, `ph_minus_mg` | `PhForm`, `PhMenge`, `phMinusPosition()`, `PhFormWahl` |
| Düngerschema, Herstellerstadium | `duengerschema`, `stadium` | `Duengerschema`, `Stadium` |
| Wissenseintrag (Wissenskarte) | `wissenseintrag` | `Wissenseintrag` |
| Phase | `phase` | `Phase` |
| Saatgut (Packung) | `saatgut` | `Saatgut` |
| Satz, Folgesatz | `satz`, `v_folgesatz` | `Satz`, `istFolgesatz()` |
| Pflanzung, Schwamm | `pflanzung` | `Pflanzung` |
| Pflanzvorgang | `pflanzvorgang` | `Pflanzvorgang` |
| Keimprüfung, Keimansicht, Keimeingabe | Ereignis `keimung` | `keimVorgang()`, `keimAnsicht()`, `KeimEingabe` |
| Keimprüfung je Box, Boxzeile, Wahl der Box | – (Anzeige; Ereignisse wie Keimprüfung) | `heuteZeilen()`, `keimBoxSaetze()`, `keimBoxVorgang()`, `folgeAnzeige()`, `KeimBox`, `KeimBoxWahl`, Maske `KeimungBox` |
| Phasenfrage, Phasenstand, Phasenwechsel | Ereignis `phase_antwort` (`daten.phase`, `daten.antwort`) | `phasenStand()`, `phasenKarten()`, `antwortVorgang()`, `Fragekarte`; Gruppen einer Karte `phasenGruppen()`, `gruppenAntworten()`, `Fragegruppe`; Prognose an einem Tag `phaseAm()` |
| Phasen nachführen, Profilende, Phasenfolge | `v_sollwert` (`dauer`, `wechselmerkmal`, `anwendbar`) | `nachfuehrVorgang()`, `PROFILENDE`, `phasenfolge()`, `NachfuehrZeile` |
| Datumskorrektur, Verlauf, Wissenskarte der Phase | `ersetzt_id`, `wissenseintrag` | `korrekturVorgang()`, `korrekturGrenze()`, `phasenVerlauf()`, `wissenFuer()` |
| Erntekalender (Hauptseite «Ernte», UC15) | – (liest `satz`, `v_pflanzung_zustand`, `ereignis_satz`, `ereignis_pflanzung`, `art_kulturform`, `v_reservierung_aktiv`) | `erntekalender()`, `kalenderFenster()`, `Erntekalender`, `KalenderZeile`, `KalenderFenster`, `Erntefenster`, `ErnteTermin`, `NaechstesEreignis`, `KalenderKennzeichen`, Maske `Erntekalender` |
| Phasenbalken (Baustein) | – | `Phasenbalken`, `PhasenAbschnitt`, `PhasenBuchstabe`, `PHASE_BUCHSTABE`, `PhasenLegende` |
| Erntestand, Ernte möglich, Teilernte, Abernten | Ereignis `ernte` (`daten.art`), `art_kulturform` | `ernteStand()`, `ernteVorgang()`, `ernteUmfang()`, `alleAberntenVorgang()`, `ernteAufgaben()`, `ErnteStand` |
| Kulturfrage, Kultur beenden oder verlängern | Ereignis `kultur_entscheid` am Satz | `kulturEntscheidVorgang()`, `kulturEntscheide()`, `verlaengerungTage()`, `VERLAENGERN_TAGE` |
| Blüte melden, Schossen-Handlung | Ereignisse `beobachtung` {kategorie: schossen}, `schossen_handlung`, `art.schossen_handlung` | `schossenVorgang()`, `SchossenHandlung` |
| Ausfall, Endzustand, Wiederherstellen | Ereignisse `abschluss`, `ernte` ab, `wiederherstellen` | `ausfallVorgang()`, `endzustand()`, `endeWiederherstellenVorgang()`, `endeRueckgaengig()`, `kuerzlichBeendet()` |
| Überlagerung nach dem Speichern | Bündelteile bis zum neuen Bündel | `teileNach()`, `zielbereichZeile()` (Spiegel von `v_zielbereich`) |
| Sollbereich, Pflanzenansicht, Wie weiter? | `v_sollwert` (Herkunft, Evidenzklasse) | `sollbereich()`, `sollText()`, `pflanzenAnsicht()`, `wieWeiter()`, `pflanzenVerlauf()` |
| Keimbilanz (Summe je Packung wie `v_keimrate`) | `v_keimrate.gesaet`, `gekeimt` | `keimbilanz()`, `keimrateGeglaettet()` |
| Keimt nicht, Wiederherstellen | Ereignis `abschluss {grund: keimt_nicht}`, `wiederherstellen` | `wiederherstellenVorgang()` |
| Stationseintritt (aus der Box auf die Station) | Ereignis `verschieben` | `stationsVorbelegung()`, `freieStationsloecher()` |
| Reservierung, geplantes Umsetzdatum, Vorgabe | `reservierung`, `umsetzen_geplant_am`, `umsetzen_vorgabe_am` | `Reservierung`, `umsetzenGeplantAm`, `umsetzenVorgabeAm` |
| Demo- oder Testdaten löschen | `datenart_loeschen()` | `datenartLoeschen` (nur Skript) |
| Direktsaat | `satz.direktsaat_platz_id` | `istDirektsaat()` |
| Passungs-Empfehlung, Einstufung | `pflanzung.einstufung`, `gruende` | `passung()`, `passungText()`, `Einstufung`, `GrundCode` (P1 bis P11), `LeitkulturBezug`, `passungKontext()`, `sortenPassung()`, `gefaessPassung()`, `haeufigsterGrund()`, `GRUND_KURZ` (`src/domain/passung/`) |
| Zielliste beim Säen (Urteil je Zielgefäss, Vorwahl) | – | `zielliste()`, `ZielUrteil`, `zielVorwahl()`, `freiText()`, `OHNE_URTEIL` (`src/domain/pflanzung/zielliste.ts`) |
| Zielbereich, Schnittmenge | `v_zielbereich`, Schnappschuss in `schnappschuss` | `zaehlendePflanzungen()`, `schnittmenge()`, `reservierteImGefaess()`; Zweck Passung `zaehlendeFuerPassung()`, `mindestensWachstum()`, `zielbereichPassung()`, Band-Hilfen `bandSchnitt()`, `restbreite()`, `bandmitte()`, `mindestbreiteEc()` (`src/domain/zielbereich*.ts`) |
| Mischentscheid | `mischentscheid` | `Mischentscheid` |
| Messung, Messart | `messung`, `messart` | `Messung`, `Messart` |
| Bewertung (grün, knapp, ausserhalb) | `bewertung` | `Bewertung` |
| Knapp-Zone | – | `knappZone()` |
| veraltet | nur im Client («unsicher» entfällt seit Entscheid 0053, `v_messung_unsicher` konstant false) | `istVeraltet()` |
| Kalibrierung | `kalibrierung`, `v_kalibrierung_faellig` (ungenutzt seit Entscheid 0053) | – |
| Nährlösungsansatz (Neuansatz, Nachfüllen, pH-Korrektur, Teilwechsel) | `naehrloesungsansatz`, `ansatz_typ` | `Ansatz`, `AnsatzTyp` |
| Abhakliste | `ansatz_schritt` | `Abhakliste` |
| Teil-Dosis, Restdosis | `teil_dosis` | `teilDosis()`, `restdosis()` |
| Inneres Band | – | `inneresBand()` |
| Frischwasser messen, ECWasser | Messart `frischwasser`, `v_ec_wasser` | `ecWasser` |
| Gesamt-EC | `ec_gesamt()` | `ecGesamt()` |
| Säurebedarf, pH-Wirkung | `v_saeurebedarf`, `v_ph_wirkung` | `saeurebedarf()`, `saeureVorschlag()`, `nachfuellSaeure()`, `phWirkung()` |
| Nachfüllsumme | `v_nachfuellsumme` | `nachfuellsumme` |
| Ereignis | `ereignis`, `ereignis_typ` | `Ereignis` |
| Aufgabe, Aufgabenschlüssel (Plan 27) | – (berechnet), `aufgabe_schluessel` | `Aufgabe`, `Rohaufgabe`, `AufgabenTyp` (Tabelle R5.2 Stufe 1), `AufgabenArt` (mit Stromausfall), `Gewicht`, `faelligeAufgaben()`, `alleAufgaben()`, `naechsteAufgabe()`, `nurEcht()`, `titelNachGewicht()`, `aufgabenSchluessel()`, `schluesselLesen()`, `AUFGABEN_TEILE`, `fehlendeTeile()`, `einstellungenAus()` |
| Rundgang (Plan 30) | `ereignis` (`kurzpruefung`), `messung` (`messart` `rundgang`), `naehrloesungsansatz` (`nachfuellen`) | `RundgangPlan`, `RundgangEbene`, `RundgangOrt`, `RundgangStand`, `RundgangSchritt`, `rundgangPlan()`, `ortsfolge()`, `laufwegRang()`, `rundgangStart()`, `nachKurzpruefung()`, `nachMessung()`, `nachNachfuellen()`, `amEnde()`, `rundgangBeenden()`, `kurzpruefungPunkte()`, `kurzpruefungVorgang()`, `nachfuellSchritt()`, `kratkySchritt()`, `nachfuellVorgang()`, `abschlussliste()`, `abschlussKopf()` |
| Heute-Karte (Plan 30) | – (berechnet) | `Ortskarte`, `heuteKarten()`, `ausserhalbOrte()`, `startzeitMedian()` |
| Verteilung der Ansätze, vorziehbar (R5.6, Plan 113) | – (berechnet) | `vorziehbar`, `ANSATZ_TYPEN`, `MAX_ANSAETZE_JE_TAG`, `ansaetzeHeute()`, `verteilen()`, `Verteilt`, `verteilteAufgaben()`, `fruehestens`; Messmaske im Modus Korrektur: `Ablaufmodus.korrektur`, `eingabeAus()` |
| Nach Stromausfall (Plan 30) | `ereignis` (`stromausfall {beginn, ende}`, `anlage_id`) | `StromTyp`, `STROM_TYPEN`, `MORGEN_STROM`, `STROM_GRENZE_STUNDEN`, `stromausfallAufgaben()`, `stromausfallVorgang()` |
| Aufschub (Morgen, Überspringen, Pegel ok) | `aufschub` | `AufschubZeile`, `MORGEN`, `UEBERSPRINGEN`, `ERLEDIGT_KNOPF`, `aufschubVorgang()`, `erledigtVorgang()`, `deckelVorgang()` |
| Keimtermine eines Satzes (Plan 27) | – (berechnet) | `KeimTermin`, `keimTermine()` |
| Tagesliste | `aufgabe_tagesliste` | – (nur Edge Function) |
| Kurzprüfung | Ereignis `kurzpruefung` | `Kurzpruefung` |
| Rundgang | – | `Rundgang` (Ablauf) |
| Wechselblock | – | `wechselblock()` |
| Push-Abo, Sammel-Push, Versand | `push_abo`, `push_versand` | `PushAbo` |
| Etikettaufruf (Scan) | `etikett_aufruf` | – |
| KI-Feldprotokoll | `ki_feldprotokoll` | `KiFeld` |
| Auswertungsfenster | `auswertung_fenster` | – |
| Kalendertag | `kalendertag()` | `kalendertag()` |
| Schreibweg | – | `schreiben()` |
| Offline-Bündel, Warteschlange | – | `buendel`, `warteschlange` (IndexedDB) |
| Vorgang (Schritte einer Erfassung, je Zeile idempotent) | – | `Vorgang`, `Schritt` (`neu`, `storno`) |
| Ergebnis des Schreibens | – | `Schreibergebnis` (`gespeichert`, `abweichend`, `nicht_gespeichert`) |
| Stand des Bündels («Stand: hh:mm») | – | `Buendel.stand`, `standAnzeige()` |
| Messfälligkeit | – | `Messfaelligkeit`, `messFaelligkeit()` |
| Messeingabe (Ziffernblock) | – | `Messeingabe`, `eingabeTippen()` |
| Sammel-Push, Lauf der Function | `push_versand` | `pushLauf()`, `sammelFaellig()`, `wiederholungErlaubt()` |
| Inhalt der Pushes (I1b-06) | – | `sammelInhalt()`, `kurzpruefungOffen()`, `kurzpruefungInhalt()`, `timerInhalt()`, `tageslisteZeilen()` |
| Beschreibung und Kürzung der Bündelteile | – | `BUENDEL_TEILE`, `teileKuerzen()` |
| Zustellung je Tag (UC8-AK8, EK5) | `v_push_zustellung` | `ZustellungTag`, `ek5Anteil()` |
| E-Mail-Rückfall | `einstellung.email_rueckfall` | `Mailer`, «E-Mail, wenn Push fehlt» |
| Push-Stand in Heute | `push_abo`, `push_versand` | `pushStand()`, `PushStand` |
| Quittung der Push | `push_versand.angezeigt_am`, `geoeffnet_am` | `quittieren()`, `signaturText()` |
| Tütenfelder (Schema der Saattüte) | `ki_feld` | `TuetenFelder`, `TUETEN_SCHEMA`, `antwortPruefen()`, `feldTexte()` |
| Zuordnung der Art (Vorschlag der KI, Entscheid 0055) | `art` | `Artzuordnung`, `ANTWORT_SCHEMA`, `artZuordnen()`, `ArtErgebnis`, `kulturtypFuerGruppe()` |
| Tüte lesen (KI-Aufruf mit Ausweichmodell) | `ki_aufruf` | `tueteLesen()`, `KiErgebnis`, `ModellRufer` |
| Übernahme ins Formular, Feldstatus | `ki_feldprotokoll.status` | `kiUebernehmen()`, `feldStatus()` |
| Bewertung im Eval | `ki_feldprotokoll.bewertung_eval` | `feldBewerten()`, `auswerten()`, `defaultWaehlen()` |
| Ort aus dem Etikett-Code | – | `Ort`, `ortAufloesen()`, `messbareOrte()` |
| Edge Functions | `push-taeglich`, `push-quittung`, `ki-tuete` | – |
| Zugriff | `zugang`, `ist_tim()` | – |
| Umsetzen, Sämling, Zieltopf (Plan 33) | Ereignisse `umsetzen`, `umsetzdatum_geaendert`, `ernte`, `abschluss` | `umsetzAnsicht()`, `wieGeplant()`, `umsetzZiele()`, `alleFreienWaehlen()`, `umsetzEingabePruefen()`, `umsetzVorgang()`, `umsetzZusammenfassung()`, `umsetzAufgaben()` |
| Umsetzdatum beim Säen (Plan 278) | `reservierung.umsetzen_vorgabe_am`, `umsetzen_geplant_am`, Ereignis `umsetzdatum_geaendert` (Grund `saeen`) | `umsetzFenster()`, `umsetzFensterSorte()`, `UmsetzFenster`, `UMSETZ_FENSTER_OHNE_BIS` |
| Verschieben, Tausch, Wurzelregel (Plan 33) | Ereignisse `verschieben`, `tausch` (`vorgang_id`) | `verschiebenPruefen()`, `verschiebZiele()`, `verschiebAnsicht()`, `verschiebVorgang()`, `umgesetztAm()`, `HINWEIS_WURZELN` |
| Topf und Deckel (Plan 33) | `v_netztopf_platz`, `netztopf` | `topfOrt()`, `pflanzungenImTopf()`, `lochGroesse()`, `topfPasst()`, `deckelBelegung()`, `DeckelLoch` |
| Deckel-Hilfen und Typen (Plan 33) | – | `lochText()`, `lochArt()`, `lochName()`, `deckelReihen()`, `istStation()`, `UmsetzEingabe`, `Saemling` |
| Hydroponik-Recherche (Plan 37, E8) | `ki_aufruf.zweck`, Vermerk `recherche`, `wissen_app_schreiben('recherche_wert' \| 'recherche_saatempfehlung')` | `rechercheLuecken()`, `wertPruefen()`, `saatPruefen()`, `recherchieren()`, `RechercheErgebnis` |
| Sortenerfassung (Plan 37) | `sorte`, `saatgut`, `ki_feldprotokoll`, `v_vollstaendigkeit` | `SortenFormular`, `formularNachKi()`, `erfassungBauen()`, `sortenListe()`, `sortenDetail()` |
| Tütenfoto (Vorder- oder Rückseite der Saattüte, Plan 207) | `tuetenfoto` | `TuetenfotoZeile`, `aktuelleTuetenfotos()`, `tuetenfotoVorgang()`, `fotoLink()`, `TuetenfotoAnzeige`, Baustein `Tuetenfoto` |
| Saatgut-Manager (Maske «Saatgut», Plan 211) | `sorte`, `saatgut`, `tuetenfoto`, `v_vollstaendigkeit` | `SaatgutZeile`, `saatgutListe()`, `SaatgutFilter`, `saatgutGruppen()`, `saatgutZahlen()`, `NachtragStand`, `nachtragStarten()`, `nachtragWeiter()`, `nachtragPosition()`, `sorteErkennen()`, `sortennameNormalisieren()`, `kulturtypVorschlagen()`, `SaatgutErfassen`, `SaatgutNachtragen`, `SaatgutEintrag` |
| Vorrat einer Sorte (Kein Saatgut mehr, Plan 215) | `vorrat_ereignis` | `VorratTyp`, `VorratEreignisZeile`, `VorratStand`, `vorratStand()`, `vorratAus()`, `vorratVerlauf()`, `vorratVorgang()`, `vorratSenden()`, `VorratKarte` |
| Meldezeile, Meldung mit «Rückgängig machen» (Plan 224) | Storno in `ereignis`, `aufschub` (`storno_grund` `rueckgaengig`) | Baustein `Meldezeile`, `MeldungAnbieter`, `MeldungZeile`, `useMelden()`, `useMeldungSteht()`, `Meldung`, `rueckgaengigVorgang()` |
| Neue Version bereit (Entscheid 0049) | – | `zeileNeueVersion()`, `NeueVersionZeile`, `hinweisNeueVersionZeigen()`, `suchErgebnis()`, `VersionSuchen` (`src/ui/neueVersion.ts`, `NeueVersion.tsx`) |
| Reihenfolge von Heute, Folgeaufgabe «Nächste Aufgabe» (Plan 224) | – | `heuteFolge()`, `HeuteEintrag`, `folgeAufgabe()`, `Folgeaufgabe`, `aufgabeZiel()`, `AufgabenZiel`, `NachSpeichern`, `useHeuteVorher()`, `RueckgaengigTaste` (Plan 401) |
| Steckbrief der Sorte beim Säen, Bestätigung nach dem Säen (Entscheid 0060, #401) | Route `anzucht` in `#/anlagen` | `Steckbrief`, `SteckbriefWert`, `saatErgebnis()` |
| Anlagen wischen, Stand je Anlage im Reiter (Entscheid 0066, #416) | Route `#/anlagen?a=<Kürzel>` | `Reiterband`, `Bandseite`, `regalStand()`, `ersetzen()` |
| Nachbarn eines Gefässes, Pfeile im Kopf (Entscheid 0066, #417) | – | `nachbarOrte()`, `Nachbarort` |
| Aufgabenzeile, Tasten je Aufgabe (Plan 225) | – | Baustein `Aufgabenzeile`, `useAufgabenAktionen()`, `aufgabenTasten()`, `AufgabenTaste`, `Aktion` |
| Kurzprüfung eines Orts, «Wurzeln ok» (Plan 225) | Ereignis `kurzpruefung` | `ortKurzpruefung()`, `lichtLuefterHeute()`, `pruefVorgang()`, `pruefFragen()`, `befundZeilen()`, `KURZ_ABWEICHUNG`, Maske `KurzpruefungOrt`, Route `kurzpruefung` |
| Nachfüllen am Gefäss (Plan 369) | `naehrloesungsansatz` Typ `nachfuellen`, `ec_erwartet_final` | `nachfuellBlatt()`, `ausgangEc()`, `Ausgang` (`messung`, `schaetzung`, `keine`), `ecNachNachfuellen()`, `nachfuellErwartung()`, `NachfuellBlatt` |
| Grundwasser fest, Grundwasser messen (Plan 369) | `v_ec_wasser` (Herkunft `messung`, `andere_anlage`, `annahme`) | `grundwasserEc()`, Aufgabentyp `grundwasser_messen`, `messstelle` |
| Wasserwert prüfen (Plan 386) | keine | Auslöser `wasser_pruefen` in `hinweise()`, `Messkontext.letzteW` |
| Nachfüllen Kratky aus der Aufgabe (Plan 225) | `naehrloesungsansatz` Typ `nachfuellen` | `kratkyNachfuellAufgabe()`, `kratkyAnzeige()`, Maske `NachfuellenOrt`, Route `nachfuellen` |
| Direktsaat je Loch (Anlage Atlas, E46, Plan 327) | `anlage.direktsaat_je_loch`, Ortsereignis `verschieben` ohne Herkunft | `jeLoch()`, `ohneKeimlinge()`, `stehendeAlle()`, `AnlageEingabe.direktsaatJeLoch` |
| Hauptanlage (Kürzel R, sonst älteste echte; Plan 327) | `v_auswertung_platz`, `aufgabe_tagesliste.anlage_id` | `hauptanlage()`, `anlagenAus()` |
| Anlagenauswahl (Konzept 5.1, Plan 327) | – (gerätelokal `hv-anlage`) | `anlagenwahlZeigen()`, `useAnlagenwahl()`, `Anlagenauswahl`, `rundgangAnlage(teile, kuerzel?)` |
| Topfgrösse 40, 50 oder 80 mm (R9.3) | `deckeltyp.topfdurchmesser_mm`, `netztopf.groesse_mm` | `Topfgroesse`, `topfgroesse()`, `lochGroesse()` |
