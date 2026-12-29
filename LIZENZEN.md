# Lizenzen

Alles Fremde in dieser App. Es wird nichts zur Laufzeit nachgeladen.

## Körpermodell (`daten/modell.bin`, `daten/bewegungen.json`, `bilder/`)
Grundkörper, Skelett und Gewichte: **MakeHuman** (Grundnetz und Formen, CC0 1.0, frei ohne Bedingungen), bezogen über das Python-Paket `anny` (Ordner `data/mpfb2`).
Muskelkarte, Kopf, Schuhe, Hose, Bewegungen und Geräte sind selbst gerechnet (`werkzeuge/figuren/`). Die Bilder rechnet Blender (`bpy`), das Programm selbst ist nicht Teil der App.

## Inter (Schrift, `fonts/inter.woff2`)
SIL Open Font License 1.1, Volltext in `fonts/LICENSE-Inter.txt`. Quelle: npm `@fontsource-variable/inter` 6.0.0.

## Stimme der Ansagen (`ton/stimme.mp3`)
Erzeugt mit [Piper](https://github.com/OHF-Voice/piper1-gpl) (GPL-3.0, nur als Werkzeug benutzt, nicht Teil der App) und dem Modell `de_DE-thorsten-medium`. Der Datensatz dahinter, [Thorsten-Voice](https://www.thorsten-voice.de/) von Thorsten Müller, steht unter CC0.

## Eigener Code aus dem Dashboard
Grundmodule wie Abgleich, Fenster und Verschlüsselung stammen aus `rubexskill/steuerzentrale`.
