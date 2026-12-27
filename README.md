# Gym

Meine Trainings-App für iPhone und iPad: Plan des Tages, Sätze antippen, Pausen-Timer, 3D-Figuren, Fortschritt, Ziele und ein Trainer-Chat. Läuft komplett offline, ohne Build-Schritt und ohne eigenen Server.

- **Hier liegt nur Code.** Alle Daten liegen auf dem Gerät und in einem privaten Repo. Training, Chat und Tagesform werden vor dem Hochladen verschlüsselt (AES-GCM).
- Stand, Einrichtung und offene Fragen: [FORTSCHRITT.md](FORTSCHRITT.md)
- Was die App ausmacht: [GESCHMACK.md](GESCHMACK.md)
- Geplanter Claude-Auftrag: [werkzeuge/auftrag](werkzeuge/auftrag/ANLEITUNG.md)
- Figuren neu rechnen: [werkzeuge/figuren](werkzeuge/figuren/README.md)
- Fremdes und Lizenzen: [LIZENZEN.md](LIZENZEN.md)

## Entwickeln
Ein beliebiger Webserver im Ordner reicht, zum Beispiel `python3 -m http.server`.

Tests (Node 20 oder neuer, Playwright mit Chromium):
```
node --test tests/einheit.test.mjs tests/auftrag.test.mjs
node --test tests/browser.test.mjs
```
Bei jeder neuen Version `VERSION` in `js/version.js` **und** `sw.js` hochzählen, neue Dateien in `sw.js` eintragen. Tests nur mit erfundenen Daten.
