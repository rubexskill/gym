# Figuren rechnen

Hier entstehen Körper, Bewegungen und Übungsbilder. Die App braucht das nicht zum Laufen, nur wer eine Übung hinzufügt.

Nötig: Python 3 mit `numpy`, `scipy`, `bpy` (Blender als Modul) und die MakeHuman-Daten (CC0, im Paket `anny` unter `data/mpfb2`). Pfad in `MPFB2` setzen.

1. `python koerper.py <ordner>` baut den Körper: `app.npz` (für die App) und `fein.npz` (für Bilder).
2. `bewegungen.py`: jede Übung ist eine kleine Funktion mit der Haltung bei `u=0` (Start) und `u=1` (Ende). Neue Übung: hier ergänzen und in `daten/uebungen.json` eintragen.
3. `python bilder.py <ordner>/app.npz <ziel> vorschau <id>` zum Ansehen, `python bilder.py <ordner>/fein.npz <ziel> fertig` für die echten Bilder (etwa 30 s je Bild), danach als WebP nach `bilder/uebungen/`.
4. `python export.py <ordner>/app.npz ../../daten` schreibt `modell.bin` und `bewegungen.json`.
5. Hockey: Die Szenen stehen in `hockey.py`, gerechnet wird in `spieler.py`. `python pruefe_hockey.py <ordner>/app.npz <szene…>` prüft jedes Bild (Hände, Gelenke, Boden, Füße), `python hockey_export.py <ordner>/app.npz ../../daten/hockey.json [szene…]` schreibt die Datei für die App. Welche Übung welche Szene zeigt, steht in `js/hockey.js`. Wie die Bewegungen in echt aussehen (Winkel, Takt, Quellen) steht in [VORLAGEN.md](VORLAGEN.md); die Winkel daraus prüft das Skript mit.
