// Zentrale Einstellungen. Hier lassen sich später GLB-Modelle eintragen.
//
// Jedes Modell ist entweder `null` (→ Platzhalter aus Grundformen) oder ein
// Objekt { url, scale, rotationY, offsetY }. Schlägt das Laden fehl, wird
// automatisch der Platzhalter verwendet.
//
// Beispiel:
//   house: { url: 'models/house.glb', scale: 0.1, rotationY: 0, offsetY: 0 },

export const CONFIG = {
  // Gesamtgröße des Dorfes (1 = ca. 80 cm Durchmesser inkl. Schlittenbahn).
  // Für einen Tisch passt 0.6–1, für den Boden 1.5–3.
  sceneScale: 1,

  models: {
    house: null,   // { url: 'models/house.glb', scale: 1, rotationY: 0, offsetY: 0 }
    tree: null,    // { url: 'models/tree.glb',  scale: 1, rotationY: 0, offsetY: 0 }
    sleigh: null,  // { url: 'models/sleigh.glb', scale: 1, rotationY: 0, offsetY: 0 }
  },

  sleigh: {
    radius: 0.36,     // Meter (vor sceneScale)
    height: 0.0,      // 0 = am Boden; > 0 lässt ihn fliegen
    speed: 0.5,       // Radiant pro Sekunde (≈ 12,5 s pro Runde)
    bobAmplitude: 0.008,
  },

  snow: {
    count: 1200,
    radius: 0.45,
    height: 0.6,
    fallSpeed: 0.08,  // Meter pro Sekunde
    size: 0.008,
  },
};
