# ❄️ Winterdorf AR

WebXR-AR-Webapp (`immersive-ar`) für Chrome auf Android mit Three.js – ohne Build-Tool.

- **AR starten**-Button, Hit-Test mit Ring auf erkannter Fläche (Tisch/Boden)
- Antippen platziert das Dorf (erneutes Tippen versetzt es), Türen drehen sich zur Kamera
- Winterdorf: 3 Häuser, Tannen, Schneefall (Partikel), Weihnachtsmann-Schlitten mit Rentieren fährt im Kreis
- Ohne AR-Unterstützung: Hinweismeldung + animierte 3D-Vorschau

## Voraussetzungen

- Android-Gerät mit ARCore („Google Play-Dienste für AR“)
- Chrome (aktuelle Version)
- Auslieferung über **HTTPS** (z. B. GitHub Pages)

## Auf GitHub Pages veröffentlichen

1. Repository → *Settings* → *Pages*
2. *Source*: „Deploy from a branch“, Branch wählen, Ordner `/ (root)`
3. Die Seite unter `https://<user>.github.io/<repo>/` auf dem Handy in Chrome öffnen

## Lokal testen

```bash
python3 -m http.server 8000
```

Auf dem Desktop siehst du die Vorschau. Für AR auf dem Handy: `chrome://inspect` → *Port forwarding* `8000 → localhost:8000`,
dann auf dem Handy `http://localhost:8000` öffnen (localhost gilt als sicherer Kontext).

## Struktur

| Datei | Inhalt |
|---|---|
| `index.html` | Seite, Import-Map für Three.js (jsDelivr-CDN, Version 0.170.0) |
| `css/style.css` | UI und DOM-Overlay |
| `js/config.js` | **Einstellungen**: Szenengröße, Schlitten, Schnee, GLB-Pfade |
| `js/models.js` | Platzhalter-Modelle aus Grundformen + `loadModel()` (GLTFLoader) |
| `js/snow.js` | Schneefall-Partikelsystem |
| `js/main.js` | Renderer, WebXR-Session, Hit-Test, Platzierung, Animation |

## Modelle durch GLB ersetzen

1. GLB-Dateien z. B. nach `models/` legen.
2. In `js/config.js` eintragen:

```js
models: {
  house:  { url: 'models/house.glb',  scale: 0.1, rotationY: 0, offsetY: 0 },
  tree:   { url: 'models/tree.glb',   scale: 0.05 },
  sleigh: { url: 'models/sleigh.glb', scale: 0.08, rotationY: Math.PI },
},
```

Konventionen: Einheit Meter, Ursprung unten mittig, Vorderseite bzw. Fahrtrichtung zeigt nach **+Z**
(sonst mit `rotationY` korrigieren). Kann eine Datei nicht geladen werden, wird automatisch der Platzhalter verwendet.

## Größe anpassen

`CONFIG.sceneScale` in `js/config.js`: `1` ≈ 80 cm Durchmesser (Tisch), `2`–`3` für den Boden.
