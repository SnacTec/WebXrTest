# ❄️ Schnee im Zimmer (WebXR AR)

WebXR-AR-Webapp (`immersive-ar`) für Chrome auf Android mit Three.js – ohne Build-Tool.
Lässt es in deinem Zimmer schneien.

- **AR starten**-Button, Hit-Test mit Ring auf dem erkannten Boden
- Antippen startet den Schneefall: Bereich mit 8 m Radius um dich herum, Flocken fallen aus 4 m Höhe bis zum Boden
- Statuszeile im AR-Modus; nach 8 s ohne Fläche erscheint „Keine Fläche? Hier platzieren“
- Ohne AR-Unterstützung: Hinweismeldung + Vorschau im Browser

## Voraussetzungen

- Android-Gerät mit ARCore („Google Play-Dienste für AR“), aktuelles Chrome
- Auslieferung über **HTTPS** (z. B. GitHub Pages)

## Auf GitHub Pages veröffentlichen

1. Repository → *Settings* → *Pages*
2. *Source*: „Deploy from a branch“, Branch wählen, Ordner `/ (root)`
3. `https://<user>.github.io/<repo>/` auf dem Handy in Chrome öffnen

## Einstellungen

Alles in `js/config.js`:

| Wert | Bedeutung |
|---|---|
| `count` | Anzahl Flocken (Standard 12000) |
| `radius` | Radius des Schneebereichs in Metern |
| `height` | Höhe, aus der die Flocken fallen (4 m) |
| `fallSpeed` | Fallgeschwindigkeit in m/s |
| `sway` | seitliches Taumeln |
| `size` | Flockengröße in Metern |
| `maxPixelSize` | Größenbegrenzung für Flocken direkt vor der Kamera |

## Struktur

| Datei | Inhalt |
|---|---|
| `index.html` | Seite, Import-Map für Three.js (jsDelivr, Version 0.170.0) |
| `css/style.css` | UI und DOM-Overlay |
| `js/config.js` | Einstellungen |
| `js/snow.js` | Schneefall-Partikelsystem |
| `js/main.js` | Renderer, WebXR-Session, Hit-Test, Start des Schneefalls |
