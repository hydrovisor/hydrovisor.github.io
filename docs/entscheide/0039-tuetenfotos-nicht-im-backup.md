# 0039 Tütenfotos nicht im Backup

Datum 29.11.2026 · Entscheid von Tim auf Empfehlung des Lead

**Tims Frage im Chat (29.11.2026):** «Benötigt es diese komplizierte Verschlüsselung oder gibt es einen einfacheren Weg die Tüten auf supabase zu speichern?»

**Empfehlung des Lead:** den S3-Schlüssel nicht anlegen und die Tütenfotos nicht im Backup sichern.

**Tims Wortlaut im Chat (29.11.2026):** «streichen»

## Entscheid

1. **Der S3-Schlüssel des Storage aus Entscheid 0013 wird nicht angelegt.** Das nächtliche Backup sichert Schema, Daten, Zählung und Migrationsliste, aber nicht den Bucket `saattueten`.
2. **Gründe:**
   - Die Tütenfotos liegen im privaten Bucket `saattueten` des Produktionsprojekts. Verloren gingen sie nur, wenn das Projekt selbst verloren ginge.
   - Was die KI aus den Fotos gelesen hat (Name, Art, Keimart, Felder in `ki_feldprotokoll`), steht in der Datenbank und ist im Backup gesichert. Die Tüten selbst hat Tim.
   - Ein S3-Schlüssel des Storage gilt für alle Buckets und alle Operationen, auch Löschen (Entscheid 0013). Ein Schlüssel, der nicht existiert, kann nicht offengelegt werden.
3. **Unverändert:** `backup.yml` mit `age`-Verschlüsselung, Ablage in `hydrovisor-backup`, Wiederherstellungsprobe am M0 und am 1.3.2027. Der Lauf warnt weiterhin «Storage nicht gesichert» und legt `storage-nicht-gesichert.txt` ab; das ist der erwartete Zustand.

## Folgen

- **Abweichung vom Konzept:** Konzept 11.7 und 12.6 (E33, Entscheid 0013) sehen vor, dass der Bucket `saattueten` über die S3-Schnittstelle ins Backup kopiert wird. Der Weg bleibt im Code und lässt sich mit den drei Werten jederzeit einschalten; er bleibt bis auf Weiteres aus. Die Nachführung als Erratum in Anhang B.2 bestimmt Tim bei der nächsten Fassung (A).
- **Im Ernstfall** (Projekt verloren) kommen die Zeilen von `tuetenfoto` und der Fotopfad in `ki_feldprotokoll` ohne Dateien zurück; Saatgut und Säen zeigen dann keine Tütenbilder. Tim nimmt die Fotos im Detail jeder Sorte über die Karte «Tütenfoto» mit «Foto ersetzen» neu auf (UC4, Storno plus neue Zeile); die Tüten liegen bei ihm. «Fotos nachtragen» greift dann nicht, weil die Zeilen mit Pfad wieder da sind und die Sorten nicht als «ohne Foto» gelten.
- Entscheid 0013 erhält einen Nachtrag mit Verweis auf diesen Entscheid.
- `docs/anleitung/backup.md`: Einleitung (Inhalt des Stands), Abschnitt 2 (das Storage-Manifest ist kein Kriterium für «bestanden», solange keine Fotos gesichert werden) und Abschnitt 3 Schritt 4 (Fotos nur hochladen, wenn der Stand welche enthält).
- `docs/plaene/m0_2026-12-15.md`: Zeile 4 und Tims Liste nennen den S3-Schlüssel nicht mehr als offenen Handgriff.
- Dashboard «Hydrovisor Projektstand» (ausserhalb des Repositorys): Schritt P21 (S3-Schlüssel anlegen) entfällt.
