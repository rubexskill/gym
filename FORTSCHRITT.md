# Fortschritt Gym-App

Version 11. Bauauftrag (v1), Feedback v2 bis v6 und die Politur sind umgesetzt. Getestet im Browser mit iPhone- und iPad-Maßen, auch ohne Netz und mit gebremstem Prozessor. **Nicht auf einem echten iPhone getestet**, das kann nur Ruben.

## Version 11: Sprach-Trainer im Ohr (Feedback v6)

### Das geht auf dem iPhone nicht (ehrlich)
- **Die Musik nur kurz leiser drehen: geht nicht.** iOS gibt einer Web-App dafür keine Einstellung (im WebKit-Quelltext nachgesehen). Die Stimme kommt **über** die Musik, in voller Musiklautstärke. Darum ist die Stimme auf „Laut“ voreingestellt.
- **Musik läuft weiter und Bildschirm aus: beides zusammen geht nicht.** Deshalb gibt es unter Zahnrad → „Ansagen im Ohr“ zwei Arten:
  - **Musik läuft mit** (voreingestellt): Spotify läuft weiter. Der Bildschirm muss an bleiben (die App hält ihn wach). Sperren, App-Wechsel oder der Stumm-Schalter machen die Ansagen stumm.
  - **Bildschirm aus:** läuft auch gesperrt in der Hosentasche, mit Pause/Weiter auf dem Sperrbildschirm. Dafür **pausiert deine Musik**.
- Im **Krafttraining** läuft immer die Musik weiter (sonst stünde Spotify nach jedem Satz), also nur mit eingeschaltetem Bildschirm.
- Mit Musik gehören die Knöpfe an den AirPods wahrscheinlich weiter Spotify, nicht der App.
- **Live-Puls von der Uhr** bekommt eine Web-App nicht. Stattdessen Anleitung mit deinen Zonen: Puls-Warnung auf der Watch (beim Lauf und unter Pulszonen).

### Das ist neu
- **Ansagen** mit deutscher Stimme, offline in der App. Wenig oder mehr, Lautstärke, aus.
- **Läufe und Intervalle:** Start, „noch 3 Sekunden“, „Jetzt schnell …“, „Jetzt locker traben“, Halbzeit, „Geschafft, jetzt auslaufen“, am Ende kurz die Zahlen. Pro Einheit wird eine fertige Tonspur gebaut, deshalb stimmen die Zeiten auch, wenn das Gerät die App bremst.
- **Beep-Test** nach Léger (Start 8,5 km/h, jede Minute 0,5 km/h schneller): 20 m erklärt, Countdown, Piep je Bahn, „Stufe 6“, Stopp, Level bestätigen, als Test eintragen. Zu finden beim Ziel „Beep-Test“ und unter Läufe.
- **Krafttraining:** „Noch 10 Sekunden“, dann „Nächster Satz: …, 80 Kilo, 8 Wiederholungen“, nach der Übung der Name der nächsten. Zum Schluss Dauer und Sätze, bei „mehr“ auch ein Satz zum Bestwert.

### Geprüft
- Zeiten nachgerechnet: Jeder Piep der Beep-Test-Spur liegt auf 5 ms richtig, über alle 21 Stufen.
- In WebKit als Home-Bildschirm-App die **hörbare Ausgabe mitgeschnitten**: Pieptöne höchstens 0,01 s daneben, über 67 Sekunden kein Weglaufen. App-Wechsel und Überspringen: Ton und Uhr bleiben zusammen.
- „Bildschirm aus“, Sperrbildschirm, AirPods und Spotify **lassen sich nicht nachstellen**, siehe Liste.
- Die Stimme ist erzeugt (Piper, „Thorsten“) und **von keinem Menschen angehört**, nur mit einer Spracherkennung gegengeprüft. Einzelne Übungsnamen, vor allem englische, können seltsam klingen.

### Bitte auf dem iPhone prüfen (AirPods, Spotify läuft)
1. App ganz schließen und zweimal öffnen. Unten auf „Heute“ steht „Version 11“.
2. Spotify an, Zahnrad → „Ansagen im Ohr“ → **Ton testen**. Hörst du die Stimme? Läuft die Musik weiter? Ist die Stimme laut genug?
3. **Stumm-Schalter** an und nochmal testen (vermutlich still).
4. **Krafttraining:** einen Satz abhaken, Handy hinlegen. Kommen „Noch 10 Sekunden“ und der nächste Satz? Ist der Name verständlich? Schreib mir die, die komisch klingen.
5. **Intervall-Uhr mit Musik:** Bleibt der Bildschirm an? Kurz in eine andere App und zurück: stimmen Ansagen und Uhr wieder?
6. **Modus „Bildschirm aus“:** Intervall-Uhr starten, sperren, einstecken. Kommen die Ansagen weiter? Gehen Pause und Weiter auf dem Sperrbildschirm und an den AirPods? Kannst du Spotify danach wieder starten?
7. App ganz schließen, neu öffnen, wieder „Ton testen“ (bei iOS gibt es einen offenen Fehler, bei dem der Ton danach stumm bleibt).
8. **Beep-Test:** die ersten zwei Stufen ausprobieren. Sind die Pieptöne draußen oder in der Halle laut genug?
9. Puls-Warnung auf der Watch einmal nach der Anleitung einstellen.

## Version 10: Hockey-Animationen neu (Feedback v5, Punkt 1)

Vorher recherchiert: Trainertexte, Standbilder aus Coaching-Videos, Bewegungsstudien. Winkel, Takt und Quellen stehen in `werkzeuge/figuren/VORLAGEN.md`. Die Gradzahlen sind zum großen Teil **an Standbildern geschätzt**, nur wenige stammen aus Studien. Ganze Videos ansehen ging nicht.

- **Block neu:** vorher hockte die Figur und der Schläger hing schräg. Jetzt tiefer Ausfallschritt mit links, Schläger flach am Boden quer zum Ball, beide Hände weit auseinander, der Ball bleibt daran liegen. Das hintere Knie bleibt knapp über dem Boden (in der Halle darf man mit dem Knie am Boden nicht spielen).
- **Vier neue Bewegungen:** Abwehrhaltung, Drehen (vom Rückwärtslaufen in den Sprint und zurück), Schiebepass, Pass stoppen. Zusammen jetzt 15.
- **Überarbeitet:** Stechen (längerer Schritt, Arm gestreckt, rechte Hand lässt los) und Schlag (tiefer, größerer Schritt).
- **Neu zugeordnet:** Goblet Squat und Plank → Abwehrhaltung, Ausfallschritte und Medizinball-Wurf → Schiebepass, Seitsprünge und Russian Twist → Drehen, Hammercurls → Stoppen. Unter Plan → deine Position stehen die neuen Bewegungen mit drin.
- **Geprüft:** jede Szene Bild für Bild (Hände am Schläger, Handgelenke, nichts durch den Körper, Füße rutschen nicht, nichts zuckt, Winkel wie in der Vorlage) und auf Bildschirmfotos angesehen.
- **Nebenbei behoben:** In WebKit ließ sich die 3D-Figur im Test nicht zeichnen (eine Shader-Angabe passte nicht zusammen). Auf dem iPhone lief sie offenbar trotzdem, jetzt ist es sauber.

### Bitte auf dem iPhone prüfen
1. App einmal ganz schließen und neu öffnen; unten in den Einstellungen sollte Version 10 stehen.
2. Bankdrücken → „Fürs Hockey“: Sieht das für dich wie ein echter Vorhand-Block aus? Mit dem Finger drehen und von der Seite ansehen.
3. Goblet Squat (Abwehrhaltung), Seitsprünge (Drehen), Ausfallschritte (Schiebepass), Hammercurls (Stoppen): stimmt die Haltung so, wie du sie vom Training kennst?
4. Dips (Stechen) und Russian Twist (Drehen): flüssig, ohne Zucken?
5. Fehlt dir ein Moment aus dem Spiel (z. B. Block mit der Rückhand)?

## Version 9: Feedback v5, Punkte 2 bis 5

### Ziele (Punkt 2)
- **Ursache:** Die Datei `gym-daten/ziele.json` gab es nicht. Nie hat jemand ein Ziel angelegt, und der Trainer-Auftrag kann nur vorhandene Ziele ändern. Jetzt liegen die sechs Ziele dort, ohne Werte.
- Beep-Test, Dunken, Ausdauer, Sprungkraft, Muskeln, Schnelligkeit. Jede Karte öffnet Details, „Ziel und Termin ändern“ setzt Zahl und Datum. Das Dunk-Ziel rechnet die App aus der Reichhöhe, bei Muskeln zählt sie die Sätze.
- Nebenbei behoben: Mit einem Ziel und guter Erholung wäre „Heute“ seit Version 8 nicht mehr fertig gezeichnet worden.

### „Live reden“ (Punkt 4)
- Zahnrad → **Trainer-Chat-Link** (claude.ai/chat/…). Ein Tipp auf „Jetzt live reden“ kopiert eine kurze Zusammenfassung (Ziele, 7 Tage Plan, letzte Trainings, letzte Hinweise) und öffnet den Chat.
- Sätze mit Puls, HRV, Schlaf oder Körpergewicht bleiben weg, die Reichhöhe auch.
- Ohne Link erklärt die App, wie man ihn bekommt. Das alte Projekt „Fitness Coach“ wird nicht mehr geöffnet.

### Alles antippbar (Punkt 3)
- Jede Karte und jeder Wert öffnet Details: Kennzahlen, Werte mit Verlauf und Erklärung, Balance, Muskeln, Profil, „Daran arbeiten“, Vorschläge, Serie (Wochenzeile), Rekorde, Wochen im Plan. Auch ganz ohne Daten.
- **Selbst gefunden und behoben:** Ein Doppeltipp hat jedes Fenster geöffnet und sofort wieder geschlossen. „Etwa 1 Sätze“ heißt jetzt „1 Satz“.

### Läufe (Punkt 5)
- Unter **Fortschritt → Läufe**: alle Läufe mit Strecke, Dauer, Tempo, Puls, Zeit in den Pulszonen und Intervallen, „Alle“ zeigt die ganze Liste nach Monaten. Antippen öffnet einen Lauf.
- Dazu Umfang je Woche, Tempo bei gleichem Puls, Weg zum Beep-Test, Bestwerte mit Hinweis, Belastung der letzten 7 Tage gegen die 4 Wochen davor, Hockey-Spiele getrennt mit Vergleich.
- Neu: Läufe und Hockey von der Uhr werden bis zu ein Jahr rückwirkend nachgetragen (bisher nur 7 Tage). Krafttraining wie bisher.
- **Grenzen:** Der Kurzbefehl schickt Puls und Strecke nur für die letzten 2 Tage. Ältere Läufe haben darum höchstens, was Athlytic mitbringt. Kilometer und Intervalle sind auf die Minute genau, also ungefähr. Das Beep-Level aus Läufen ist grob geschätzt, erst ein echter Test richtet es aus. Ein Spiel erkennt die App am Termin; im Lauf kannst du „Das war ein Spiel“ umstellen.

### Was du auf dem iPhone prüfen sollst
Getestet ist in WebKit mit iPhone-Maßen als Home-Bildschirm-App, aber nicht auf einem echten iPhone.
1. App ganz schließen und zweimal öffnen. Ganz unten auf „Heute“ steht „Version 9“.
2. **Fortschritt → Ziele:** Stehen dort sechs Ziele? Öffne „Beep-Test“, setz unter „Ziel und Termin ändern“ Level und Datum.
3. **Dunken:** Reichhöhe eintragen, stimmen die fehlenden Zentimeter?
4. **Trainer-Chat-Link:** In Safari claude.ai öffnen, deinen Trainer-Chat wählen, Adresse kopieren (claude.ai/chat/…), in der App unter Zahnrad → „Trainer-Chat-Link“ einfügen.
5. **Trainer → Jetzt live reden:** Kommt „Zusammenfassung kopiert“? Öffnet sich der richtige Chat (Claude-App oder Safari)? Lässt sich der Text einfügen?
6. **Antippen:** Tipp auf Heute, Plan und Fortschritt Karten und Zahlen an. Öffnet alles etwas Sinnvolles? Probier einen Doppeltipp.
7. **Fortschritt → Läufe:** Nach dem nächsten Lauf den Kurzbefehl „Gym“ laufen lassen und die App öffnen. Steht der Lauf da, mit Strecke, Puls und Pulszonen?
8. Nach dem nächsten Intervalltraining: Stimmt die Zahl der erkannten Runden ungefähr?
9. Nach dem nächsten Hockey-Spiel: Steht es unter „Hockey-Spiele“? Wenn nicht: im Lauf „Das war ein Spiel“ antippen.

## Trainer trägt ein (Version 6)
- Der Trainer schlägt Tests, Trainings, Hockey und Angaben (Größe, Reichhöhe, Gewicht, Position) direkt unter seiner Antwort vor. „Eintragen“ oder „Nein“, danach steht „vom Trainer“ dabei und „Rückgängig“ geht jederzeit.
- Unklare Werte lehnt das Werkzeug ab, dann fragt der Trainer nach. Der Prompt bleibt gleich, alles Neue steht in der Anleitung, die der Auftrag jedes Mal liest.
- Neue verschlüsselte Datei `gym-daten/koerper.json`: Angaben, Gewicht, VO₂max.

## Läufe mit Pulszonen (Version 7)
- **Vor dem Lauf** steht die Zielzone mit Pulsbereich auf „Heute“ und im Training. Unter „Pulszonen“ siehst und änderst du die Grenzen.
- **Nach dem Lauf** zeigt die App Soll und Ist („70 % in Zone 2, 11 Min zu schnell“), Zeit je Zone, Tempo und einen Tipp. Vor dem nächsten Lauf erinnert sie daran.
- Gerechnet wird mit Höchstpuls (eigener Wert, sonst gemessen, sonst 208 − 0,7 × Alter) und Ruhepuls aus Athlytic. Ohne Geburtsjahr ist es nur grob geschätzt.
- Der Kurzbefehl „Gym“ holt jetzt Puls, Strecke, VO₂max und Gewicht. Gespeichert werden nur die Minuten im Training, nicht der ganze Tag.
- Der Trainer sieht Dauer, Strecke, Tempo, Puls und Zeit je Zone und passt Zone, Strecke oder Tempo im Plan an.

## Werte mit Folgen (Version 8)
| Wert | Folge |
|---|---|
| HRV unter deinem Normalbereich (7 Tage) | Harte Läufe werden locker |
| Zwei Zeichen zugleich (HRV, Ruhepuls, wenig Schlaf) | Gewichte halten statt steigern, nach drei Wochen Training Vorschlag für eine leichte Woche |
| VO₂max, Tempo bei gleichem Puls, Beep-Test | Zeigt, ob das Lauftraining wirkt, und was als Nächstes hilft |
| Test fällig und gut erholt, kein Hockey, morgen kein Spiel | „Guter Tag für deinen Test“ |
| Gewicht | Kraft im Verhältnis zum Körper. Bei schnellem Abnehmen: mehr essen. Die App rät nie zum Abnehmen |
| Reichhöhe und Sprungtest | Zentimeter bis zum Dunk |

- Kommt kein Gewicht von der Waage, fragt die App im Reiter „Trainer“ einmal pro Woche.
- Weggelassen: Muskel- und Fettanteil. Waagen messen das ungenau, und fürs Training folgt daraus nichts.

**Nicht auf dem echten iPhone getestet:** wie iOS die Messungen in den Text schreibt, ob „Gruppieren nach Minute“ überall da ist und ob die Beurer-App das Gewicht weitergibt.

**Bewusst noch nicht gebaut:** Spracherkennung vom Dashboard (`hoeren/`), Kalorien, das große Selbst-Durchtesten.

## Politur 2, nur die bekannten Fehler (Version 5)
| Fehler | In der Gym-App |
|---|---|
| Mikrofon nach Ablehnen nicht mehr erteilbar | Betrifft Gym nicht: Die App fragt nie selbst nach dem Mikrofon, sie nutzt das Diktat der iOS-Tastatur. Fehlt dort das Mikrofon, steht der Weg jetzt bei „Sag's einfach“ |
| Kamera | Fotos kommen über die iOS-Auswahl, die lässt sich immer neu öffnen. Hilfe steht im Monats-Check. Dasselbe Bild lässt sich nach einem Fehler noch einmal wählen |
| Hängt bei „Moment …“ | Gab es hier bei „Gleicht ab …“ und „Prüfe …“, wenn GitHub nicht antwortet. Nach 25 Sekunden kommt jetzt eine klare Meldung, danach geht ein neuer Versuch |
| Tagesplan-Mikro ohne Tastatur, „Gute Nacht“ | Gibt es nur im Dashboard. Gym hat keine Begrüßung. **Muss in `steuerzentrale` behoben werden** |

**Noch offen, auf Rubens Wunsch später:** das große Selbst-Durchtesten aller Abläufe.

**Auf echten Geräten prüfen:** Hockey-Bewegungen flüssig? Text am iPad links ganz da? Trägt sich ein Lauf nach dem Kurzbefehl selbst ein? Zählt Hockey, das als Lauf aufgezeichnet wurde, als Hockey?

## Fürs Hockey (Version 4)
- **Elf echte Bewegungen eines Verteidigers** (seit Version 10 sind es 15) statt einer Pose: Block, hoher Ball, Pass abfangen, Schlenzer, Schlag, Stechen, Ball führen, Antritt, seitlich mitgehen, rückwärts stellen, zurücklaufen. Alle laufen als Schleife.
- **Passend zur Übung:** Bankdrücken zeigt den Block, Schulterdrücken den hohen Ball, Rudern den Schlenzer, Kniebeugen den Antritt, Ausfallschritte das Rückwärtslaufen. Jede Übung hat ihren eigenen Satz.
- **Kein Reiter, wo nichts passt:** Fliegende am Kabel, Hampelmann, Armkreisen, Katze-Kuh, Radfahren, Band auseinanderziehen, Beinpendel und eigene Übungen.
- **Farben:** grün mit blauen Streifen = hier trainiert und im Hockey gebraucht, grün = nur hier trainiert, blau = arbeitet im Hockey mit.
- **Bild für Bild geprüft** (`werkzeuge/figuren/pruefe_hockey.py`): Hände am Schläger, Handgelenke, kein Glied durch den Körper, Schläger und Ball nie unter dem Boden, Füße rutschen nicht. Beim Stechen ist eine Hand am Schläger richtig, sonst immer beide.
- **Körper gegen Körper** zeigt die App bewusst nicht: Schieben mit Schulter oder Schläger ist im Hockey ein Foul. Deshalb zeigt Bankdrücken den Block mit beiden Händen.
- Satz links abgeschnitten (iPad): In 9 Fenstergrößen ließ es sich nicht mehr nachstellen. Zur Sicherheit können sich die Flächen nicht mehr seitlich verschieben.

## Verteidiger (Version 4)
- Position „Verteidiger“ hat Rollen: Halle zu zweit (rechts oder links), Feld (außen, innen oder beides). Dazu typische Bewegungen zum Ansehen, passende Läufe und Beinübungen. Von November bis Februar zählt die Halle, sonst das Feld.
- Für Verteidiger in der Halle haben wir keine Studie gefunden. Das steht auch so in der App.

## Trainings von der Uhr (Version 4)
- **Ohne neue Einrichtung:** Was Athlytic exportiert (Art, Beginn, Dauer, Belastung), trägt sich selbst ein, sobald der Kurzbefehl des Dashboards gelaufen ist.
- **Mit eigenem Kurzbefehl** (Einstellungen, „Trainings von der Uhr“) kommen Strecke, Puls und Kalorien dazu, und es geht gleich nach dem Training. Die Seite `kurzbefehl.html` verschlüsselt auf dem iPhone und schreibt `gym-daten/uhr.json`.
- **Zuordnung:** Lauf zur Hockey-Zeit = Hockey. Andere Läufe = geplanter Lauf oder „Lauf“. Krafttraining = geplante Einheit, erledigt, die Sätze trägst du ein. Gehen, Yoga und Ähnliches zählen nicht.
- Doppeltes gibt es nicht, Gelöschtes kommt nicht wieder, eigene Einträge werden nur ergänzt. Rückwirkend gelten sieben Tage.
- **Nicht auf dem echten iPhone getestet:** ob die Aktion „Trainings suchen“ da ist, wie iOS die Angaben schreibt und ob Athlytic Beginn und Art mitgibt.

## Politur (Version 3)
Gemessen im Browser mit 6-fach gebremstem Prozessor, geprüft mit den Maßen von iPhone 15/16, iPhone SE und iPad Pro 11 und 13 (hoch und quer) als Home-Bildschirm-App.

| | Vorher | Nachher |
|---|---|---|
| Fenster öffnen | Das 3D-Modell wurde mitten im Hochgleiten aufgebaut, das Fenster hakte bis zu 0,46 s | 3D wartet, bis das Fenster steht. Während der Bewegung kein Hänger |
| Fenster schließen | Das 3D-Modell wurde beim Zugleiten abgeräumt | Passiert erst danach |
| Tastatur | Das Fenster rückte erst nach, wenn iOS die Tastatur gemeldet hatte | Die App merkt sich die Höhe und gleitet gleich mit. Beim Schließen kein Sprung mehr |
| Tastaturhülle am iPad | – | Kommt keine Tastatur, geht das Fenster von selbst zurück |
| Eingabefelder | Feld rollte mit einer zweiten Bewegung nach | Steht sofort richtig, auch auf dem kleinen iPhone |
| Pausen-Ring | Übergänge überlagerten sich viermal pro Sekunde | Ein ruhiger Schritt, spart Akku |
| Ziehen (Fenster, Prioritäten, Übungen) | – | Kein einziges Bild über 25 ms |
| Bearbeiten | „Minuten“ brach Buchstabe für Buchstabe um | Eigene Zeile |
| Lange Namen | Ragten aus Kacheln, der Titel lief über acht Zeilen | Sauber getrennt, höchstens zwei bis drei Zeilen |
| iPad hochkant | „Dauerlauf“ ragte aus der Kachel, Lücke unter den Übungen | Zwei Kacheln nebeneinander, keine Lücke |
| iPad 13 Zoll hochkant | Drei enge Spalten, „Last gestern“ am Rand | Zwei Spalten mit Luft |
| Leere App | Großes leeres Diagramm, Flamme bei null, „Abstand zum nächsten Spiel“ ohne Spiel | Ruhiger Hinweis, passende Gründe |
| Trainingsbalken | Kleine blaue Punkte bei Supersätzen | Die zwei Übungen sitzen eng beieinander |
| Trainer-Chat | Nachrichten oben hart abgeschnitten | Laufen weich aus |
| Übungsblatt | „Mit dem Finger drehen“ lag unlesbar auf dem Gerät | Eigener Untergrund |
| Meldungen | Lagen hinter der Tastatur | Stehen darüber |
| Zurück aus dem Hintergrund | Pausen-Zeit sprang nach bis zu einer Viertelsekunde um | Sofort richtig, nichts bewegt sich |

Für alles gibt es Tests (`Politur` in `tests/browser.test.mjs`). Wie flüssig 3D läuft, lässt sich hier nicht messen, weil es keinen Grafikchip gibt.

## Neu in Version 2
**Aussehen und Bedienung**
- A: Mikro sitzt genau mittig im Knopf.
- B: Die Figur bleibt in der Kachel.
- C: Kein Gummiband-Scrollen mehr, nur der Inhalt scrollt.
- D: Leiste ganz unten. Der schwarze Streifen kommt von einem Fehler in iOS (das Fenster der App ist um die Statusleiste zu kurz). Die App gleicht ihn jetzt aus. **Das muss Ruben am iPhone bestätigen.** Unten in den Einstellungen steht eine Zeile mit den Maßen, die hilft, falls der Streifen noch da ist.
- E: Trennlinien sind gerade und dünn. F: In Listen stehen kurze Namen, der volle Name steht im Übungsblatt.

**Inhalt**
1. **Fürs Hockey:** Beim Training und im Übungsblatt zeigt der Knopf „Hockey“ die passende Bewegung. Grün leuchtet, was du gerade trainierst, blau, was im Hockey mitarbeitet. Dazu ein kurzer Satz.
2. **Ausdauer:** 4×4-Intervalle, 15/15, Sprints und lockerer Dauerlauf. Der Wochenplan legt sie um Hockey und Spiele herum, in Wochen ohne Hockey sind es mehr. Die Intervall-Uhr piept bei jedem Wechsel, hakt selbst ab und läuft nach Neuladen oder App-Wechsel richtig weiter. Bei wenig Erholung bietet die App lockeres Laufen an.
3. **Prioritäten:** Vorgabe ist Ausdauer, Sprungkraft, Aussehen. Hockey ist der Rahmen. Vorschläge sind danach sortiert.
4. **Quellen:** „Warum dieser Plan?“ mit antippbaren Studien, auch bei Übungen, Vorschlägen und Zielen. Dabei steht, wer untersucht wurde. Was nur Faustregel ist, steht auch so da.
5. **Dein Profil:** Hockey-Position, Stärken, Schwächen und wie sich deine Sätze anfühlen. Daraus kommen Vorschläge.

## Seit Version 1
1. **Figuren:** eigenes 3D-Modell, 54 Übungen, animiert und drehbar, trainierte Muskeln leuchten. 108 Bilder im selben Stil.
2. **Heute und Training:** Aufwärmen passend zum Tag, Sätze antippen, Aufwärmsätze, Supersätze, Pausen-Timer mit +30 s, leicht/passt/hart, Tauschen, „Kürzer (30 Min)“, Scheiben-Rechner, Steigern oder Halten. Nach einem Neustart geht es genau dort weiter.
3. **Sag's einfach:** versteht Sätze, Spiele, Sport, Tests und Ausfälle ohne KI. Der Rest geht an Claude.
4. **Plan:** Beispielplan Push, Pull, Beine, alles änderbar. Hockey kommt aus dem Dashboard, Spiele trägst du ein, der Plan rückt drumherum.
5. **Athlytic:** Erholung, Schlaf, Belastung, Trend, Tipp für heute, leichte Wochen.
6. **Fortschritt:** Bestwerte, Trends, Balance, „Daran arbeiten“, Vorschläge mit „Übernehmen“, Serie, Rekorde, Monats-Check (Fotos und Maße nur auf dem Gerät).
7. **Ziele und Prioritäten:** Plan in Phasen, Tests, Prognose „Wenn du dranbleibst“, Reihenfolge per Ziehen.
8. **Trainer:** Chat mit Antwort beim nächsten Lauf, „Jetzt live reden“ öffnet dein Claude-Projekt.
9. **Verschlüsselung:** eigenes Gym-Passwort. Ohne Passwort geht nichts Persönliches in die Zentrale.
10. **Claude-Auftrag:** Werkzeug, [Anleitung](werkzeuge/auftrag/ANLEITUNG.md) und [fertiger Prompt](werkzeuge/auftrag/PROMPT.md).

## Als Nächstes
- Auf dem echten iPhone prüfen: Streifen unten, Tastatur, Töne der Intervall-Uhr
- Echten Plan übernehmen (siehe unten)
- Kachel im Dashboard verlinken (siehe unten, ist nur beschrieben)

## Fragen an Ruben
1. Welche Position spielst du? In der App unter Plan → „Deine Position im Hockey“ antippen, dann passen Läufe und Beinübungen dazu.
2. Willst du alle acht Wochen einen Test machen (Sprunghöhe und Strecke in 12 Minuten)? Dann sehen wir, ob der Plan wirkt.
3. Fehlt dir eine Übung? Eigene kannst du anlegen, sie haben aber keine 3D-Figur.

---

# Einrichten, Schritt für Schritt

Teil A reicht, um loszutrainieren.

## A. App auf iPhone und iPad
1. Auf github.com das Repo `gym` öffnen → **Settings** → **Pages**. Bei „Source“ **Deploy from a branch** wählen, bei „Branch“ **main** und **/(root)**, dann **Save**.
2. Zwei Minuten warten. Auf dem iPhone in Safari `https://rubexskill.github.io/gym/` öffnen.
3. **Teilen** → **Zum Home-Bildschirm** → **Hinzufügen**.
4. Die App über das neue Symbol öffnen, einmal mit WLAN. Danach läuft sie auch ohne Netz.

## B. Mit der Zentrale verbinden
1. In der App auf das **Zahnrad** tippen → **Schlüssel holen**. Die vier Schritte stehen dort.
2. Schlüssel einfügen → **Verbinden**. Dein Hockey erscheint in der Woche.
3. Darunter ein **neues Gym-Passwort** ausdenken: mindestens 12 Zeichen, besser vier zufällige Wörter. **Im Passwort-Manager speichern.** Vergisst du es, sind die Daten in der Zentrale nicht mehr lesbar.
4. Darunter bei „Athlytic“ einmal das **Gesundheits-Passwort vom Dashboard** eingeben.
5. Auf dem iPad A2 bis B3 wiederholen, mit demselben Gym-Passwort. Schritt 4 ist dort nicht nötig.

Beide Passwörter und den Schlüssel nie in einen Chat schreiben.

## C. Stündlicher Claude-Auftrag
Erst nach Teil B.

**Eigene Umgebung anlegen**
1. claude.ai/code öffnen, unten auf den Namen der Umgebung tippen und eine **neue Umgebung** anlegen. Name: **Gym**.
2. „Network access“: **Limited**.
3. Bei „Environment variables“ eine Zeile eintragen, hinter dem = dein Gym-Passwort: `GYM_PASSWORT=…`
4. Speichern. Diese Umgebung nur für den Gym-Auftrag benutzen.

**Auftrag anlegen**
1. claude.ai/code/routines öffnen → **New task**.
2. Name: **Gym-Trainer**. Als Prompt den Text aus [PROMPT.md](werkzeuge/auftrag/PROMPT.md) einfügen.
3. Bei „Repository“ **beide** auswählen: `gym` und `zentrale`.
4. Bei „Cloud environment“ **Gym** auswählen.
5. Zeitplan erst einmal auf stündlich. Unter „Advanced settings“ → „Connectors“ alle entfernen.
6. **Create**.
7. Neben dem Namen im Menü **Edit** → beim Zeitplan **Custom** und das hier eintragen: `CRON_TZ=Europe/Berlin 7 7-22 * * *` (jede Stunde um sieben nach, 7 bis 22 Uhr).
8. In der App im Reiter „Trainer“ eine Testfrage schicken, kurz warten, dann im Auftrag **Run now**. Ein paar Minuten später steht die Antwort in der App.

Die Knöpfe können inzwischen etwas anders heißen (Stand der Anleitung: 27.12.2026). Jeder Lauf verbraucht etwas von deinem Claude-Limit, ohne Neues nur sehr wenig. Wird es zu viel, nimm `7-22/2` statt `7-22` für alle zwei Stunden.

## D. Trainer-Chat für „Live reden“
1. In **Safari** claude.ai öffnen, einen neuen Chat anfangen und den Text unten als erste Nachricht schicken.
2. Die Adresse oben kopieren (claude.ai/chat/…). Nicht „Teilen“, das gibt einen Link, in dem man nicht schreiben kann.
3. In der Gym-App: **Zahnrad** → „Trainer-Chat-Link“ einfügen. Jetzt führt „Jetzt live reden“ dorthin, die Zusammenfassung fügst du im Chat ein.

```
Du bist mein Trainer für Kraft, Hockey und Sprungkraft. Antworte auf Deutsch, kurz, konkret und ehrlich, mit Grund.

Meine Gym-App speichert in meinem privaten GitHub-Repo rubexskill/zentrale im Ordner gym-daten/. Hast du dort Zugriff, lies zuerst gym-daten/README.md und dann:
- plan.json: mein Trainingsplan
- ziele.json: Ziele und Prioritäten, die Reihenfolge zählt
- vorschlaege.json: Vorschläge und was ich angenommen oder abgelehnt habe
- stand.json: meine Trends in Prozent
Die anderen Dateien (Training, Chat, Athlytic) sind verschlüsselt. Versuch nicht, sie zu öffnen, und frag mich nie nach einem Passwort. Brauchst du Werte, frag mich danach. Hast du keinen Zugriff auf GitHub, frag mich nach dem, was du brauchst.

Regeln: Hockey geht vor. Am Tag vor Hockey oder einem Spiel keine schweren Beine. Bei starken oder anhaltenden Schmerzen: Pause und zum Arzt oder zur Physiotherapie.

Wenn wir den Plan ändern, gib mir am Ende diesen Block zum Kopieren. Ich schicke ihn in der Gym-App im Reiter „Trainer“ ab, dann wird er übernommen:

TRAININGSPLAN
Einheit: Push
- Bankdrücken | 3 × 6–8 | Pause 150 s
- Seitheben | 3 × 12–15 | Pause 60 s
Einheit: Pull
- ...
ENDE
Bei kleinen Änderungen reicht ein Satz: „Ändere: …“.
```

## E. Deinen echten Plan übernehmen
Im Gym-Trainer-Chat schreiben: „Gib mir meinen Plan als TRAININGSPLAN-Block“, das Format steht oben. Den Block in der Gym-App im Reiter **Trainer** abschicken. Beim nächsten Lauf ist er drin. Oder du änderst den Beispielplan selbst unter „Plan“.

---

# Entscheidungen

## Ist eine Umgebungsvariable sicher genug für das Gym-Passwort?
**Ja, aber nur in einer eigenen Umgebung „Gym“, nicht in „Default“.** Stand der Claude-Doku vom 27.12.2026:
- Umgebungsvariablen sind kein Tresor: Wer die Umgebung benutzen darf, kann sie lesen, und jede Sitzung darin auch. In „Default“ hätte jede deiner Claude-Code-Sitzungen das Passwort. In einer eigenen, persönlichen Umgebung nur dieser eine Auftrag.
- Die sichereren „Network secrets“ passen hier nicht: Sie werden nur an Webseiten geschickt, das Werkzeug kann damit nichts entschlüsseln.
- „Limited“ sperrt fremde Server, damit kann kaum etwas abfließen.
- Das Werkzeug entschlüsselt nur im Arbeitsspeicher, gibt das Passwort nie aus und lehnt Gesundheitsangaben in offenen Dateien ab.

**Was du wissen solltest:** Damit Claude antworten kann, sieht er im Lauf deinen Chat und deine letzten Trainings. Das steht dann im Verlauf dieser Sitzung in deinem Claude-Konto. Athlytic sieht er nur als Wort („Erholung mittel“), nie als Zahl.

**Plan B:** Lass `GYM_PASSWORT` weg. Der Auftrag macht dann nur die Morgen-Auswertung mit `stand.json` (Trends in Prozent, ohne Gewichte und Tagesform). Den Chat kann er dann nicht beantworten, dafür gibt es „Jetzt live reden“.

**Passwort loswerden:** Umgebung „Gym“ löschen.

## Kleineres
- `plan.json`, `ziele.json`, `vorschlaege.json` und `stand.json` liegen offen in der privaten Zentrale, damit auch andere Claude-Chats planen können. `training.json`, `inbox.json`, `trainer.json` und `athlytic.json` sind verschlüsselt.
- Die App schreibt nur in `gym-daten/`. Aus `dashboard-daten/` liest sie nur.
- Fotos und Maße aus dem Monats-Check verlassen das Gerät nie. Löschst du die App, sind sie weg.
- Die 3D-Figuren sind selbst gerechnet, nichts kommt von anderen Servern.

---

# Für das Dashboard: Gym-Kachel verlinken
Nur beschrieben, in `steuerzentrale` ist nichts geändert.

1. **`js/kacheln/gym.js`, Fenster „Gym & Health“:** ganz oben im `inhalt` einen Knopf einfügen:
   `<a class="knopf blau" href="../gym/?von=dashboard#heute">Gym-App öffnen</a>`
2. **Wahlweise direkt:** In `aktionen.gym` statt des Fensters `location.href = '../gym/?von=dashboard#heute'`. Das Fenster mit Schlaf und Puls bräuchte dann einen eigenen Weg, zum Beispiel den Titel der Kachel.
3. **`manifest.json`:** `"scope": "./"` auf `"scope": "/"` ändern. Sonst öffnet das iPhone den Link voraussichtlich in einem Browser-Fenster über dem Dashboard. `id` und `start_url` bleiben. Bitte am Gerät testen.
4. `VERSION` in `js/version.js` und `sw.js` hochzählen.

Mit `?von=dashboard` zeigt die Gym-App oben links „‹ Dashboard“ als Rückweg.

Mögliche Ziele: `#heute`, `#training` (ein laufendes Training geht auf), `#plan`, `#fortschritt`, `#trainer`, `#sagen`.

**Haken auf dem iPhone:** Apps auf dem Home-Bildschirm haben getrennte Speicher. Über das Dashboard geöffnet, ist die Gym-App wie ein weiteres Gerät: einmal Schlüssel und Gym-Passwort eingeben, danach gleicht sie sich ab. Ein gerade laufendes Training siehst du dort nicht. Im Gym also immer das Gym-Symbol nehmen.
